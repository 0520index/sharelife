import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ShareLifeState } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export interface FetchRoomResult {
  data: ShareLifeState | null;
  error: string | null;
}

// テーブルを直接読まず、ルームコードを渡して関数経由で取得する
export async function fetchRoomData(roomCode: string): Promise<FetchRoomResult> {
  if (!supabase) return { data: null, error: 'Supabaseが設定されていません' };

  const { data, error } = await supabase.rpc('sharelife_get_room', {
    p_room_code: roomCode.trim().toUpperCase(),
  });

  if (error) return { data: null, error: error.message };
  return { data: (data as ShareLifeState | null) ?? null, error: null };
}

// テーブルを直接書かず、ルームコードを渡して関数経由で保存する
export async function upsertRoomData(
  roomCode: string,
  state: ShareLifeState
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabaseが設定されていません' };

  const { error } = await supabase.rpc('sharelife_upsert_room', {
    p_room_code: roomCode.trim().toUpperCase(),
    p_data: state,
  });

  return { error: error ? error.message : null };
}
