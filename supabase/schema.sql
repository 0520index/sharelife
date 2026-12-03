-- ShareLife: ルーム同期の設定（何度実行しても安全です）
--
-- 方針:
--   * テーブルへの直接アクセス（SELECT / INSERT / UPDATE）は anon / authenticated に一切許可しない
--   * データの読み書きは「ルームコードを引数に取る関数（RPC）」経由のみ
--   * そのため、ルームコードを知らない人は他のルームのデータを読むことも列挙することもできない

-- 1. テーブル
create table if not exists public.sharelife_rooms (
  room_code text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. 直接アクセスの遮断
--    RLS を有効化し、ポリシーを作らない = anon / authenticated はテーブルを直接操作できない
alter table public.sharelife_rooms enable row level security;
revoke all on public.sharelife_rooms from anon, authenticated;

-- 以前のバージョンで作成した（全件公開の）ポリシーを削除
drop policy if exists "Allow public read by room_code" on public.sharelife_rooms;
drop policy if exists "Allow public insert" on public.sharelife_rooms;
drop policy if exists "Allow public update" on public.sharelife_rooms;

-- テーブル変更の監視（Realtime）は使わないので対象から外す（未登録でもエラーにしない）
do $$
begin
  alter publication supabase_realtime drop table public.sharelife_rooms;
exception
  when others then null;
end $$;

-- 3. ルーム取得（存在しなければ NULL を返す）
create or replace function public.sharelife_get_room(p_room_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select r.data
  from public.sharelife_rooms r
  where r.room_code = upper(p_room_code)
  limit 1;
$$;

-- 4. ルーム保存（作成・更新）
create or replace function public.sharelife_upsert_room(p_room_code text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_room_code is null or length(p_room_code) not between 4 and 12 then
    raise exception 'invalid room code';
  end if;

  if pg_column_size(p_data) > 500000 then
    raise exception 'data too large';
  end if;

  insert into public.sharelife_rooms (room_code, data, updated_at)
  values (upper(p_room_code), p_data, now())
  on conflict (room_code)
  do update set
    data = excluded.data,
    updated_at = excluded.updated_at;
end;
$$;

-- 5. 関数の実行権限（PUBLIC からは剥奪し、anon / authenticated のみ許可）
revoke all on function public.sharelife_get_room(text) from public;
revoke all on function public.sharelife_upsert_room(text, jsonb) from public;
grant execute on function public.sharelife_get_room(text) to anon, authenticated;
grant execute on function public.sharelife_upsert_room(text, jsonb) to anon, authenticated;
