import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  InitialCostCategory,
  InitialCostItem,
  PayerType,
  ShareLifeState,
} from '../types';
import {
  calculateInitialSummary,
  formatYen,
  getInitialCostItemAmount,
} from '../utils/calculations';
import { SortableItem, SortableList, reorderByIds } from './SortableList';

interface InitialCostTabProps {
  state: ShareLifeState;
  onUpdate: (updater: (prev: ShareLifeState) => ShareLifeState) => void;
}

const CATEGORY_LABELS: Record<InitialCostCategory, string> = {
  housing: '物件契約',
  moving: '引っ越し',
  other: 'その他',
};

export function InitialCostTab({ state, onUpdate }: InitialCostTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<InitialCostCategory>('other');

  const summary = calculateInitialSummary(state);

  const updateProperty = (field: 'rent' | 'managementFee' | 'propertyName', value: string | number) => {
    onUpdate((prev) => ({
      ...prev,
      property: {
        ...prev.property,
        [field]: value,
      },
    }));
  };

  const updateItem = (id: string, patch: Partial<InitialCostItem>) => {
    onUpdate((prev) => ({
      ...prev,
      initialCosts: prev.initialCosts.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      initialCosts: prev.initialCosts.filter((item) => item.id !== id),
    }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: InitialCostItem = {
      id: `init-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      calcType: 'fixed',
      amount: Number(newAmount) || 0,
      multiplier: 0,
      payer: 'split',
      enabled: true,
    };
    onUpdate((prev) => ({
      ...prev,
      initialCosts: [...prev.initialCosts, item],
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
      {/* 合計サマリーバー */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-bold text-slate-500">初期費用合計</span>
          <span className="text-xl font-extrabold text-rose-600">
            {formatYen(summary.grandTotal.total)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {state.partners.partnerA.name}:{' '}
            <strong className="text-slate-700">
              {formatYen(summary.grandTotal.partnerA)}
            </strong>
          </span>
          <span>
            {state.partners.partnerB.name}:{' '}
            <strong className="text-slate-700">
              {formatYen(summary.grandTotal.partnerB)}
            </strong>
          </span>
        </div>
      </div>

      {/* 物件の基本条件 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">物件の基本条件</h3>
        <p className="mt-0.5 text-[11px] text-slate-400">
          家賃を入れると敷金・礼金・仲介手数料などが自動計算されます
        </p>

        <div className="mt-3 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-500">物件メモ</label>
            <input
              type="text"
              value={state.property.propertyName}
              onChange={(e) => updateProperty('propertyName', e.target.value)}
              placeholder="例: 〇〇駅 1LDK"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium focus:border-rose-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">家賃（円）</label>
              <input
                type="number"
                inputMode="numeric"
                value={state.property.rent || ''}
                onChange={(e) => updateProperty('rent', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold focus:border-rose-400 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">管理費・共益費（円）</label>
              <input
                type="number"
                inputMode="numeric"
                value={state.property.managementFee || ''}
                onChange={(e) =>
                  updateProperty('managementFee', Number(e.target.value) || 0)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold focus:border-rose-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 購入リストを含めるトグル */}
      <label className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <div>
          <p className="text-sm font-bold text-slate-700">家具・家電の予算を含める</p>
          <p className="text-[11px] text-slate-400">
            購入リスト合計: {formatYen(summary.checklist.total)}
          </p>
        </div>
        <input
          type="checkbox"
          checked={state.includeChecklistInInitial}
          onChange={(e) =>
            onUpdate((prev) => ({
              ...prev,
              includeChecklistInInitial: e.target.checked,
            }))
          }
          className="h-5 w-5 accent-rose-500"
        />
      </label>

      {/* 初期費用項目一覧 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-700">初期費用の内訳</h3>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> 項目を追加
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-2.5"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="項目名（例: 消毒・抗菌施工費）"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-rose-400 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="金額（円）"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-rose-400 focus:outline-none"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as InitialCostCategory)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-rose-400 focus:outline-none"
              >
                <option value="housing">物件契約</option>
                <option value="moving">引っ越し</option>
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
                className="rounded-xl bg-rose-500 px-4 py-1.5 text-xs font-bold text-white shadow-sm"
              >
                追加する
              </button>
            </div>
          </form>
        )}

        <SortableList
          items={state.initialCosts}
          onReorder={(activeId, overId) =>
            onUpdate((prev) => ({
              ...prev,
              initialCosts: reorderByIds(prev.initialCosts, activeId, overId),
            }))
          }
        >
          <div className="space-y-2.5">
            {state.initialCosts.map((item) => {
              const calculated = getInitialCostItemAmount(item, state.property);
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
                            className="mt-1.5 h-4 w-4 shrink-0 accent-rose-500"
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
                              className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-slate-800 focus:border-rose-300 focus:bg-white focus:outline-none"
                            />
                            <select
                              value={item.category}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  category: e.target.value as InitialCostCategory,
                                })
                              }
                              className="rounded-md border border-transparent bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 focus:border-rose-300 focus:bg-white focus:outline-none"
                            >
                              {(
                                Object.keys(CATEGORY_LABELS) as InitialCostCategory[]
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
                            {formatYen(calculated)}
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

                      {item.enabled && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.id, {
                                  calcType:
                                    item.calcType === 'fixed'
                                      ? 'rentMultiplier'
                                      : 'fixed',
                                })
                              }
                              className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600"
                            >
                              {item.calcType === 'rentMultiplier'
                                ? '家賃倍率'
                                : '定額'}
                            </button>

                            {item.calcType === 'rentMultiplier' ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  value={item.multiplier}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      multiplier: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold"
                                />
                                <span className="text-xs text-slate-500">ヶ月分</span>
                              </div>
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
                                  className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold"
                                />
                                <span className="text-xs text-slate-500">円</span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, { payer: cyclePayer(item.payer) })
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              item.payer === 'split'
                                ? 'bg-rose-50 text-rose-600'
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
