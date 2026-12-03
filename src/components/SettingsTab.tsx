import {
  Cloud,
  Copy,
  Download,
  LogOut,
  RefreshCw,
  RotateCcw,
  Share2,
  Upload,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { SyncStatus } from '../hooks/useShareLifeStore';
import { ShareLifeState, SplitMode } from '../types';
import { getPartnerARatio } from '../utils/calculations';

interface SettingsTabProps {
  state: ShareLifeState;
  roomCode: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  isSupabaseConfigured: boolean;
  onUpdate: (updater: (prev: ShareLifeState) => ShareLifeState) => void;
  onCreateRoom: () => Promise<string>;
  onJoinRoom: (code: string) => Promise<{ ok: boolean; message: string }>;
  onLeaveRoom: () => void;
  onReset: () => void;
  onImportJson: (json: string) => boolean;
}

export function SettingsTab({
  state,
  roomCode,
  syncStatus,
  syncError,
  isSupabaseConfigured,
  onUpdate,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onReset,
  onImportJson,
}: SettingsTabProps) {
  const [joinInput, setJoinInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const ratioA = getPartnerARatio(state);
  const ratioB = 100 - ratioA;

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2500);
  };

  const handleCopyShareLink = async () => {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    await navigator.clipboard.writeText(url);
    showToast('共有リンクをコピーしました！パートナーに送ってください');
  };

  const handleCreateRoom = async () => {
    const code = await onCreateRoom();
    showToast(`共有ルーム「${code}」を作成しました`);
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onJoinRoom(joinInput);
    showToast(res.message);
    if (res.ok) setJoinInput('');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sharelife-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('バックアップJSONを保存しました');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result || ''));
      showToast(ok ? 'データを読み込みました' : 'ファイルの形式が正しくありません');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearCacheAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } finally {
      window.location.reload();
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {feedback && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-lg">
          {feedback}
        </div>
      )}

      {/* 2人のプロフィール */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-rose-500" />
          <h3 className="text-sm font-bold text-slate-800">2人の設定</h3>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="space-y-2 rounded-xl bg-sky-50/60 p-3">
            <label className="text-[11px] font-bold text-sky-700">パートナーA</label>
            <input
              type="text"
              value={state.partners.partnerA.name}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  partners: {
                    ...prev.partners,
                    partnerA: { ...prev.partners.partnerA, name: e.target.value },
                  },
                }))
              }
              className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-sm font-bold"
            />
            <div>
              <span className="text-[10px] text-slate-500">手取り月収目安（円）</span>
              <input
                type="number"
                inputMode="numeric"
                value={state.partners.partnerA.income || ''}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    partners: {
                      ...prev.partners,
                      partnerA: {
                        ...prev.partners.partnerA,
                        income: Number(e.target.value) || 0,
                      },
                    },
                  }))
                }
                className="mt-0.5 w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl bg-amber-50/60 p-3">
            <label className="text-[11px] font-bold text-amber-700">パートナーB</label>
            <input
              type="text"
              value={state.partners.partnerB.name}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  partners: {
                    ...prev.partners,
                    partnerB: { ...prev.partners.partnerB, name: e.target.value },
                  },
                }))
              }
              className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-sm font-bold"
            />
            <div>
              <span className="text-[10px] text-slate-500">手取り月収目安（円）</span>
              <input
                type="number"
                inputMode="numeric"
                value={state.partners.partnerB.income || ''}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    partners: {
                      ...prev.partners,
                      partnerB: {
                        ...prev.partners.partnerB,
                        income: Number(e.target.value) || 0,
                      },
                    },
                  }))
                }
                className="mt-0.5 w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 負担割合の設定 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">負担割合の計算方法</h3>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'equal', label: '折半 50:50' },
              { id: 'income', label: '収入比' },
              { id: 'ratio', label: 'カスタム' },
            ] as { id: SplitMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onUpdate((prev) => ({
                  ...prev,
                  splitSettings: { ...prev.splitSettings, mode: opt.id },
                }))
              }
              className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                state.splitSettings.mode === opt.id
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-sky-600">
              {state.partners.partnerA.name}: {ratioA}%
            </span>
            <span className="text-amber-600">
              {state.partners.partnerB.name}: {ratioB}%
            </span>
          </div>
          <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-amber-400">
            <div
              className="h-full bg-sky-500 transition-all"
              style={{ width: `${ratioA}%` }}
            />
          </div>

          {state.splitSettings.mode === 'ratio' && (
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={state.splitSettings.partnerARatio}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  splitSettings: {
                    ...prev.splitSettings,
                    partnerARatio: Number(e.target.value),
                  },
                }))
              }
              className="mt-3 w-full accent-rose-500"
            />
          )}
        </div>
      </section>

      {/* クラウド同期（2人のスマホでリアルタイム共有） */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-rose-500" />
            <h3 className="text-sm font-bold text-slate-800">
              2人のスマホでリアルタイム同期
            </h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              syncStatus === 'synced'
                ? 'bg-emerald-50 text-emerald-700'
                : syncStatus === 'error'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            {syncStatus === 'synced'
              ? '同期済み'
              : syncStatus === 'syncing'
                ? '同期中...'
                : syncStatus === 'error'
                  ? 'エラー'
                  : 'ローカル保存'}
          </span>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            <p className="font-bold">現在はローカル保存モードです</p>
            <p className="mt-1 leading-relaxed text-[11px]">
              クラウド同期を有効にするには、プロジェクトの <code className="rounded bg-amber-100 px-1">.env</code> に Supabase のURLとキーを設定し、<code className="rounded bg-amber-100 px-1">supabase/schema.sql</code> を実行してください。
            </p>
          </div>
        )}

        {syncError && (
          <p className="mt-2 text-xs text-rose-600">同期エラー: {syncError}</p>
        )}

        {roomCode ? (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
              <div>
                <p className="text-[10px] text-slate-400">共有ルームコード</p>
                <p className="text-lg font-extrabold tracking-widest text-slate-800">
                  {roomCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <Copy className="h-3.5 w-3.5" /> リンクをコピー
              </button>
            </div>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-500"
            >
              <LogOut className="h-3.5 w-3.5" /> ルームから退出する
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <button
              type="button"
              onClick={handleCreateRoom}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 py-2.5 text-xs font-bold text-white shadow-sm active:scale-[0.99]"
            >
              <Share2 className="h-4 w-4" /> 新しい共有ルームを作成する
            </button>

            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="ルームコードを入力（例: AB12CD）"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase focus:border-rose-400 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white"
              >
                参加
              </button>
            </form>
          </div>
        )}
      </section>

      {/* バックアップ・初期化 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">データ管理</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700"
          >
            <Download className="h-3.5 w-3.5" /> JSON保存
          </button>
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700">
            <Upload className="h-3.5 w-3.5" /> JSON読込
            <input
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleClearCacheAndReload}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 active:scale-[0.99]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> キャッシュをクリアして最新版に更新
        </button>

        <button
          type="button"
          onClick={() => {
            if (window.confirm('入力内容を初期値にリセットしますか？')) {
              onReset();
              showToast('初期値にリセットしました');
            }
          }}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600"
        >
          <RotateCcw className="h-3.5 w-3.5" /> データを初期値に戻す
        </button>
      </section>
    </div>
  );
}
