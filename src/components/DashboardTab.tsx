import {
  ArrowRight,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CloudOff,
  Home,
  Users,
} from 'lucide-react';
import { SyncStatus } from '../hooks/useShareLifeStore';
import { ShareLifeState, TabId } from '../types';
import {
  calculateInitialSummary,
  calculateMonthlySummary,
  formatYen,
  getPartnerARatio,
} from '../utils/calculations';

interface DashboardTabProps {
  state: ShareLifeState;
  roomCode: string | null;
  syncStatus: SyncStatus;
  onNavigate: (tab: TabId) => void;
}

export function DashboardTab({
  state,
  roomCode,
  syncStatus,
  onNavigate,
}: DashboardTabProps) {
  const initial = calculateInitialSummary(state);
  const monthly = calculateMonthlySummary(state);
  const ratioA = getPartnerARatio(state);
  const ratioB = 100 - ratioA;

  const purchasedCount = state.checklist.filter((c) => c.purchased).length;
  const totalChecklist = state.checklist.length;
  const checklistProgress =
    totalChecklist > 0 ? Math.round((purchasedCount / totalChecklist) * 100) : 0;

  const todos = state.todos ?? [];
  const doneTodos = todos.filter((t) => t.done).length;
  const todoProgress =
    todos.length > 0 ? Math.round((doneTodos / todos.length) * 100) : 0;

  return (
    <div className="space-y-4 pb-6">
      {/* ヘッダーカード */}
      <div className="rounded-3xl bg-gradient-to-br from-rose-500 via-rose-500 to-pink-600 p-5 text-white shadow-lg shadow-rose-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <Home className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-rose-100">同棲スタート計画</p>
              <h2 className="text-sm font-bold leading-tight">
                {state.property.propertyName || 'マイホーム計画'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm active:scale-95"
          >
            {syncStatus === 'synced' ? (
              <>
                <Cloud className="h-3.5 w-3.5" />
                <span>同期中</span>
              </>
            ) : (
              <>
                <CloudOff className="h-3.5 w-3.5" />
                <span>{roomCode ? '同期待機' : 'ローカル'}</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-rose-100">
            初期費用の合計{state.includeChecklistInInitial ? '（家具・家電含む）' : ''}
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">
            {formatYen(initial.grandTotal.total)}
          </p>
        </div>

        {/* 2人の初期費用負担 */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <p className="truncate text-[11px] text-rose-100">
              {state.partners.partnerA.name}
            </p>
            <p className="mt-0.5 text-lg font-bold">
              {formatYen(initial.grandTotal.partnerA)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <p className="truncate text-[11px] text-rose-100">
              {state.partners.partnerB.name}
            </p>
            <p className="mt-0.5 text-lg font-bold">
              {formatYen(initial.grandTotal.partnerB)}
            </p>
          </div>
        </div>
      </div>

      {/* 毎月の生活費カード */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">毎月の生活費</h3>
              <p className="text-[11px] text-slate-400">
                家賃 {formatYen(state.property.rent + state.property.managementFee)} 含む
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('monthly')}
            className="flex items-center gap-0.5 text-xs font-semibold text-indigo-600"
          >
            詳細 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-3 text-2xl font-extrabold text-slate-800">
          {formatYen(monthly.total)}
          <span className="ml-1 text-xs font-medium text-slate-400">/ 月</span>
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
          <div>
            <p className="truncate text-[11px] text-slate-400">
              {state.partners.partnerA.name}
            </p>
            <p className="text-sm font-bold text-slate-700">
              {formatYen(monthly.partnerA)}
            </p>
          </div>
          <div>
            <p className="truncate text-[11px] text-slate-400">
              {state.partners.partnerB.name}
            </p>
            <p className="text-sm font-bold text-slate-700">
              {formatYen(monthly.partnerB)}
            </p>
          </div>
        </div>
      </div>

      {/* 負担割合 & 家具家電進捗 */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm active:scale-[0.99]"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Users className="h-4 w-4 text-rose-500" />
            <span>負担割合</span>
          </div>
          <p className="mt-2 text-lg font-extrabold text-slate-800">
            {ratioA}% <span className="text-slate-300">:</span> {ratioB}%
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {state.splitSettings.mode === 'equal'
              ? '折半（50:50）'
              : state.splitSettings.mode === 'income'
                ? '収入比で自動計算'
                : 'カスタム比率'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('checklist')}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm active:scale-[0.99]"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>購入リスト</span>
          </div>
          <p className="mt-2 text-lg font-extrabold text-slate-800">
            {purchasedCount}
            <span className="text-sm font-medium text-slate-400">
              {' '}
              / {totalChecklist}件
            </span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${checklistProgress}%` }}
            />
          </div>
        </button>
      </div>

      {/* やることリスト進捗カード */}
      <button
        type="button"
        onClick={() => onNavigate('todo')}
        className="w-full rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-violet-500" />
            <h3 className="text-sm font-bold text-slate-800">引っ越しやることリスト</h3>
          </div>
          <span className="text-xs font-extrabold text-violet-600">
            {doneTodos} / {todos.length} 完了
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{ width: `${todoProgress}%` }}
          />
        </div>
      </button>

      {/* 初期費用の内訳ミニサマリー */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-rose-500" />
            <h3 className="text-sm font-bold text-slate-800">初期費用の内訳</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('initial')}
            className="flex items-center gap-0.5 text-xs font-semibold text-rose-600"
          >
            編集 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">物件・引っ越し等</span>
            <span className="font-bold text-slate-800">
              {formatYen(initial.baseInitial.total)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">
              家具・家電・日用品
              {!state.includeChecklistInInitial && (
                <span className="ml-1 text-[10px] text-slate-400">(合計外)</span>
              )}
            </span>
            <span className="font-bold text-slate-800">
              {formatYen(initial.checklist.total)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
