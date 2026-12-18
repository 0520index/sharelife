import { Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  ShareLifeState,
  TodoAssignee,
  TodoItem,
  TodoTiming,
} from '../types';
import { SortableItem, SortableList, reorderByIds } from './SortableList';

interface TodoTabProps {
  state: ShareLifeState;
  onUpdate: (updater: (prev: ShareLifeState) => ShareLifeState) => void;
}

type FilterType = 'all' | 'before' | 'after' | 'undone';

const TIMING_LABELS: Record<TodoTiming, string> = {
  before: '引っ越し前',
  after: '引っ越し後',
};

export function TodoTab({ state, onUpdate }: TodoTabProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTiming, setNewTiming] = useState<TodoTiming>('before');
  const [newAssignee, setNewAssignee] = useState<TodoAssignee>('both');

  const todos = state.todos ?? [];
  const doneCount = todos.filter((t) => t.done).length;
  const progress = todos.length > 0 ? Math.round((doneCount / todos.length) * 100) : 0;

  const beforeTodos = todos.filter((t) => t.timing === 'before');
  const afterTodos = todos.filter((t) => t.timing === 'after');

  const filterList = (list: TodoItem[]) => {
    if (filter === 'undone') return list.filter((t) => !t.done);
    return list;
  };

  const updateItem = (id: string, patch: Partial<TodoItem>) => {
    onUpdate((prev) => ({
      ...prev,
      todos: (prev.todos ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      todos: (prev.todos ?? []).filter((item) => item.id !== id),
    }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: TodoItem = {
      id: `todo-${Date.now()}`,
      title: newTitle.trim(),
      timing: newTiming,
      assignee: newAssignee,
      done: false,
    };
    onUpdate((prev) => ({
      ...prev,
      todos: [...(prev.todos ?? []), item],
    }));
    setNewTitle('');
    setShowAddForm(false);
  };

  const cycleAssignee = (current: TodoAssignee): TodoAssignee => {
    if (current === 'both') return 'partnerA';
    if (current === 'partnerA') return 'partnerB';
    return 'both';
  };

  const getAssigneeLabel = (assignee: TodoAssignee) => {
    if (assignee === 'both') return '2人とも';
    if (assignee === 'partnerA') return state.partners.partnerA.name;
    return state.partners.partnerB.name;
  };

  const renderSection = (timing: TodoTiming, list: TodoItem[]) => {
    const visible = filterList(list);
    const sectionDone = list.filter((t) => t.done).length;

    return (
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                timing === 'before' ? 'bg-amber-500' : 'bg-sky-500'
              }`}
            />
            <h3 className="text-sm font-bold text-slate-800">
              {TIMING_LABELS[timing]}の手続き
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {sectionDone} / {list.length} 完了
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 py-5 text-center text-xs text-slate-400">
            該当するタスクはありません
          </div>
        ) : (
          <SortableList
            items={visible}
            onReorder={(activeId, overId) =>
              onUpdate((prev) => ({
                ...prev,
                todos: reorderByIds(prev.todos ?? [], activeId, overId),
              }))
            }
          >
            <div className="space-y-2">
              {visible.map((item) => (
                <SortableItem key={item.id} id={item.id}>
                  {(dragHandle) => (
                    <div
                      className={`rounded-2xl border bg-white p-3.5 shadow-sm transition-all ${
                        item.done
                          ? 'border-violet-200/80 bg-violet-50/30'
                          : 'border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          {dragHandle}
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, { done: !item.done })}
                            aria-label={item.done ? '未完了に戻す' : '完了にする'}
                            className="mt-0.5"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                item.done
                                  ? 'border-violet-500 bg-violet-500 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {item.done && (
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              )}
                            </span>
                          </button>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              updateItem(item.id, { title: e.target.value })
                            }
                            placeholder="やること"
                            className={`w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold leading-snug focus:border-violet-300 focus:bg-white focus:outline-none ${
                              item.done
                                ? 'text-slate-400 line-through'
                                : 'text-slate-800'
                            }`}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          aria-label="削除"
                          className="rounded-lg p-1 text-slate-300 hover:bg-slate-100 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <select
                          value={item.timing}
                          onChange={(e) =>
                            updateItem(item.id, {
                              timing: e.target.value as TodoTiming,
                            })
                          }
                          className="rounded-md border border-transparent bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 focus:border-violet-300 focus:bg-white focus:outline-none"
                        >
                          <option value="before">{TIMING_LABELS.before}</option>
                          <option value="after">{TIMING_LABELS.after}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(item.id, {
                              assignee: cycleAssignee(item.assignee),
                            })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.assignee === 'both'
                              ? 'bg-violet-50 text-violet-700'
                              : item.assignee === 'partnerA'
                                ? 'bg-sky-50 text-sky-600'
                                : 'bg-amber-50 text-amber-600'
                          }`}
                        >
                          担当: {getAssigneeLabel(item.assignee)}
                        </button>
                      </div>
                    </div>
                  )}
                </SortableItem>
              ))}
            </div>
          </SortableList>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-4 pb-6">
      {/* 進捗サマリーバー */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-bold text-slate-500">
            手続きの進捗（{doneCount} / {todos.length} 完了）
          </span>
          <span className="text-lg font-extrabold text-violet-600">{progress}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* フィルター + 追加ボタン */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'すべて' },
              { id: 'before', label: '引っ越し前' },
              { id: 'after', label: '引っ越し後' },
              { id: 'undone', label: '未完了' },
            ] as { id: FilterType; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                filter === f.id
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-500'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="flex shrink-0 items-center gap-1 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" /> 追加
        </button>
      </div>

      {/* 追加フォーム */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-2.5 rounded-2xl border border-violet-200 bg-violet-50/40 p-3.5"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="やること（例: 住民票を2通取る）"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-400 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newTiming}
              onChange={(e) => setNewTiming(e.target.value as TodoTiming)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold focus:border-violet-400 focus:outline-none"
            >
              <option value="before">引っ越し前</option>
              <option value="after">引っ越し後</option>
            </select>
            <select
              value={newAssignee}
              onChange={(e) => setNewAssignee(e.target.value as TodoAssignee)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold focus:border-violet-400 focus:outline-none"
            >
              <option value="both">担当: 2人とも</option>
              <option value="partnerA">担当: {state.partners.partnerA.name}</option>
              <option value="partnerB">担当: {state.partners.partnerB.name}</option>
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
              className="rounded-xl bg-violet-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              追加する
            </button>
          </div>
        </form>
      )}

      {/* 引っ越し前・後セクション */}
      {(filter === 'all' || filter === 'before' || filter === 'undone') &&
        renderSection('before', beforeTodos)}
      {(filter === 'all' || filter === 'after' || filter === 'undone') &&
        renderSection('after', afterTodos)}
    </div>
  );
}
