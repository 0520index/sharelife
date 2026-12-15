import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  applyAppUpdate,
  dismissUpdateNotice,
  subscribeUpdateNotice,
  UpdateNotice,
} from '../lib/appUpdate';

export function UpdateBanner() {
  const [notice, setNotice] = useState<UpdateNotice>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => subscribeUpdateNotice(setNotice), []);

  useEffect(() => {
    if (notice?.type !== 'updated') return;
    const timer = window.setTimeout(() => dismissUpdateNotice(), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;

  if (notice.type === 'updated') {
    return (
      <div className="fixed left-1/2 top-3 z-50 w-[min(92vw,24rem)] -translate-x-1/2 rounded-2xl border border-emerald-200 bg-white px-3.5 py-3 shadow-lg shadow-emerald-100/70">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <RefreshCw className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-800">最新版に更新されました</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              アプリを開いたタイミングで新しいバージョンが反映されています。
            </p>
          </div>
          <button
            type="button"
            onClick={dismissUpdateNotice}
            aria-label="閉じる"
            className="rounded-lg p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed left-1/2 top-3 z-50 w-[min(92vw,24rem)] -translate-x-1/2 rounded-2xl border border-rose-200 bg-white px-3.5 py-3 shadow-lg shadow-rose-100/70">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <RefreshCw className={`h-4 w-4 ${updating ? 'animate-spin' : ''}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-800">新しいバージョンがあります</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            開いたときに更新を検知しました。反映すると最新の機能・修正が使えます。
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={updating}
              onClick={async () => {
                setUpdating(true);
                try {
                  await applyAppUpdate();
                } finally {
                  setUpdating(false);
                }
              }}
              className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm active:scale-95 disabled:opacity-60"
            >
              {updating ? '更新中…' : '今すぐ更新'}
            </button>
            <button
              type="button"
              onClick={dismissUpdateNotice}
              className="rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-500"
            >
              あとで
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
