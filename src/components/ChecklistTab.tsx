import { Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  ChecklistCategory,
  ChecklistItem,
  PayerType,
  ShareLifeState,
} from '../types';
import {
  calculateInitialSummary,
  formatYen,
  getChecklistItemAmount,
} from '../utils/calculations';
import { SortableItem, SortableList, reorderByIds } from './SortableList';

interface ChecklistTabProps {
  state: ShareLifeState;
  onUpdate: (updater: (prev: ShareLifeState) => ShareLifeState) => void;
}

const CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  appliance: '家電',
  furniture: '家具',
  daily: '日用品',
  other: 'その他',
};

export function ChecklistTab({ state, onUpdate }: ChecklistTabProps) {
  const [filter, setFilter] = useState<'all' | ChecklistCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [newCategory, setNewCategory] = useState<ChecklistCategory>('appliance');

  const { checklist: summary } = calculateInitialSummary(state);
  const purchasedCount = state.checklist.filter((c) => c.purchased).length;

  const filteredItems =
    filter === 'all'
      ? state.checklist
      : state.checklist.filter((item) => item.category === filter);

  const updateItem = (id: string, patch: Partial<ChecklistItem>) => {
    onUpdate((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((item) => item.id !== id),
    }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: ChecklistItem = {
      id: `chk-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      budget: Number(newBudget) || 0,
      actualPrice: null,
      purchased: false,
      payer: 'split',
    };
    onUpdate((prev) => ({
      ...prev,
      checklist: [...prev.checklist, item],
    }));
    setNewName('');
    setNewBudget('');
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
      {/* サマリー */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-bold text-slate-500">
            購入リスト合計（{purchasedCount}/{state.checklist.length} 購入済）
          </span>
          <span className="text-xl font-extrabold text-emerald-600">
            {formatYen(summary.total)}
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

      {/* カテゴリフィルター */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'appliance', 'furniture', 'daily', 'other'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              filter === cat
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            {cat === 'all' ? 'すべて' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* 追加ボタン & フォーム */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-bold text-slate-700">家具・家電・日用品</h3>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" /> アイテム追加
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="アイテム名（例: 掃除機・炊飯器）"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
              placeholder="予算（円）"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ChecklistCategory)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            >
              <option value="appliance">家電</option>
              <option value="furniture">家具</option>
              <option value="daily">日用品</option>
              <option value="other">その他</option>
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
              className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              追加する
            </button>
          </div>
        </form>
      )}

      {/* アイテム一覧 */}
      <SortableList
        items={filteredItems}
        onReorder={(activeId, overId) =>
          onUpdate((prev) => ({
            ...prev,
            checklist: reorderByIds(prev.checklist, activeId, overId),
          }))
        }
      >
        <div className="space-y-2.5">
          {filteredItems.map((item) => (
            <SortableItem key={item.id} id={item.id}>
              {(dragHandle) => (
                <div
                  className={`rounded-2xl border bg-white p-3.5 shadow-sm transition-all ${
                    item.purchased
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      {dragHandle}
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, { purchased: !item.purchased })
                        }
                        aria-label={item.purchased ? '未購入に戻す' : '購入済みにする'}
                        className="mt-0.5"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            item.purchased
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {item.purchased && (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          )}
                        </span>
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(item.id, { name: e.target.value })
                          }
                          placeholder="アイテム名"
                          className={`w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold focus:border-emerald-300 focus:bg-white focus:outline-none ${
                            item.purchased
                              ? 'text-slate-400 line-through'
                              : 'text-slate-800'
                          }`}
                        />
                        <select
                          value={item.category}
                          onChange={(e) =>
                            updateItem(item.id, {
                              category: e.target.value as ChecklistCategory,
                            })
                          }
                          className="rounded-md border border-transparent bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 focus:border-emerald-300 focus:bg-white focus:outline-none"
                        >
                          {(Object.keys(CATEGORY_LABELS) as ChecklistCategory[]).map(
                            (key) => (
                              <option key={key} value={key}>
                                {CATEGORY_LABELS[key]}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-sm font-extrabold text-slate-800">
                        {formatYen(getChecklistItemAmount(item))}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        aria-label="削除"
                        className="rounded-lg p-1 text-slate-300 hover:bg-slate-100 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-slate-400">予算</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={item.budget || ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              budget: Number(e.target.value) || 0,
                            })
                          }
                          className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-slate-400">実費</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          placeholder="-"
                          value={item.actualPrice ?? ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              actualPrice:
                                e.target.value === ''
                                  ? null
                                  : Number(e.target.value) || 0,
                            })
                          }
                          className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateItem(item.id, { payer: cyclePayer(item.payer) })
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        item.payer === 'split'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.payer === 'partnerA'
                            ? 'bg-sky-50 text-sky-600'
                            : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      {getPayerLabel(item.payer)}
                    </button>
                  </div>
                </div>
              )}
            </SortableItem>
          ))}
        </div>
      </SortableList>
    </div>
  );
}
