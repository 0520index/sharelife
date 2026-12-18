import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  MonthlyCostCategory,
  MonthlyCostItem,
  PayerType,
  ShareLifeState,
} from '../types';
import {
  calculateMonthlySummary,
  formatYen,
  getMonthlyCostItemAmount,
} from '../utils/calculations';
import { SortableItem, SortableList, reorderByIds } from './SortableList';

interface MonthlyCostTabProps {
  state: ShareLifeState;
  onUpdate: (updater: (prev: ShareLifeState) => ShareLifeState) => void;
}

const CATEGORY_LABELS: Record<MonthlyCostCategory, string> = {
  housing: '住居費',
  utilities: '光熱・通信',
  living: '食費・日用品',
  savings: '積立・その他',
};

export function MonthlyCostTab({ state, onUpdate }: MonthlyCostTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<MonthlyCostCategory>('living');

  const summary = calculateMonthlySummary(state);

  const updateItem = (id: string, patch: Partial<MonthlyCostItem>) => {
    onUpdate((prev) => ({
      ...prev,
      monthlyCosts: prev.monthlyCosts.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      monthlyCosts: prev.monthlyCosts.filter((item) => item.id !== id),
    }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: MonthlyCostItem = {
      id: `mon-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      amount: Number(newAmount) || 0,
      payer: 'split',
      enabled: true,
    };
    onUpdate((prev) => ({
      ...prev,
      monthlyCosts: [...prev.monthlyCosts, item],
    }));
    setNewName('');
    setNewAmount('');
    setShowAddForm(false);
  };

  const cyclePayer = (current: PayerType): PayerType => {
    if (current === 'split') return 'partnerA';
    if (current === 'partnerA') return 'partnerB';
    return 'split';
  };

  const getPayerLabel = (payer: PayerType) => {
    if (payer === 'split') return '2人で分担';
    if (payer === 'partnerA') return `${state.partners.partnerA.name}負担`;
    return `${state.partners.partnerB.name}負担`;
  };

  return (
    <div className="space-y-4 pb-6">
      {/* 合計サマリー */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-bold text-slate-500">毎月の生活費合計</span>
          <span className="text-xl font-extrabold text-indigo-600">
            {formatYen(summary.total)}
            <span className="ml-0.5 text-xs font-medium text-slate-400">/月</span>
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {state.partners.partnerA.name}:{' '}
            <strong className="text-slate-700">{formatYen(summary.partnerA)}</strong>
          </span>
          <span>
            {state.partners.partnerB.name}:{' '}
            <strong className="text-slate-700">{formatYen(summary.partnerB)}</strong>
          </span>
        </div>
      </div>

      {/* 年間目安カード */}
      <div className="rounded-2xl bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
        <div className="flex items-center justify-between">
          <span className="font-medium">年間の生活費目安（12ヶ月）</span>
          <span className="text-sm font-extrabold">{formatYen(summary.total * 12)}</span>
        </div>
      </div>

      {/* 項目一覧 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-700">毎月の内訳</h3>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> 項目を追加
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="項目名（例: サブスク・外食費）"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="月額（円）"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as MonthlyCostCategory)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
              >
                <option value="housing">住居費</option>
                <option value="utilities">光熱・通信</option>
                <option value="living">食費・日用品</option>
                <option value="savings">積立・その他</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-500"
              >
                キャンセル
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm"
              >
                追加する
              </button>
            </div>
          </form>
        )}

        <SortableList
          items={state.monthlyCosts}
          onReorder={(activeId, overId) =>
            onUpdate((prev) => ({
              ...prev,
              monthlyCosts: reorderByIds(prev.monthlyCosts, activeId, overId),
            }))
          }
        >
          <div className="space-y-2.5">
            {state.monthlyCosts.map((item) => {
              const amount = getMonthlyCostItemAmount(item, state.property);
              return (
                <SortableItem key={item.id} id={item.id}>
                  {(dragHandle) => (
                    <div
                      className={`rounded-2xl border bg-white p-3.5 shadow-sm transition-opacity ${
                        item.enabled
                          ? 'border-slate-200/80'
                          : 'border-slate-100 opacity-55'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          {dragHandle}
                          <input
                            type="checkbox"
                            checked={item.enabled}
                            onChange={(e) =>
                              updateItem(item.id, { enabled: e.target.checked })
                            }
                            className="mt-1.5 h-4 w-4 shrink-0 accent-indigo-600"
                            aria-label="この項目を含める"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) =>
                                updateItem(item.id, { name: e.target.value })
                              }
                              placeholder="項目名"
                              className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-slate-800 focus:border-indigo-300 focus:bg-white focus:outline-none"
                            />
                            <select
                              value={item.category}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  category: e.target.value as MonthlyCostCategory,
                                })
                              }
                              className="rounded-md border border-transparent bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 focus:border-indigo-300 focus:bg-white focus:outline-none"
                            >
                              {(
                                Object.keys(CATEGORY_LABELS) as MonthlyCostCategory[]
                              ).map((key) => (
                                <option key={key} value={key}>
                                  {CATEGORY_LABELS[key]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-sm font-extrabold text-slate-800">
                            {formatYen(amount)}
                          </span>
                          {!item.linkedToRent && (
                            <button
                              type="button"
                              onClick={() => deleteItem(item.id)}
                              aria-label="削除"
                              className="rounded-lg p-1 text-slate-300 hover:bg-slate-100 hover:text-rose-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {item.enabled && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                          {item.linkedToRent ? (
                            <span className="text-[11px] text-slate-400">
                              物件条件（家賃+管理費）と自動連動中
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={item.amount || ''}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    amount: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-right text-xs font-bold"
                              />
                              <span className="text-xs text-slate-500">円 / 月</span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, { payer: cyclePayer(item.payer) })
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              item.payer === 'split'
                                ? 'bg-indigo-50 text-indigo-600'
                                : item.payer === 'partnerA'
                                  ? 'bg-sky-50 text-sky-600'
                                  : 'bg-amber-50 text-amber-600'
                            }`}
                          >
                            {getPayerLabel(item.payer)}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </SortableItem>
              );
            })}
          </div>
        </SortableList>
      </section>
    </div>
  );
}
