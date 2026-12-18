import { ChevronDown, ChevronUp } from 'lucide-react';

interface ReorderButtonsProps {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function ReorderButtons({
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: ReorderButtonsProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <button
        type="button"
        onClick={onMoveUp}
        disabled={!canMoveUp}
        aria-label="上に移動"
        className="px-1 py-0.5 text-slate-500 enabled:active:bg-slate-200 disabled:text-slate-200"
      >
        <ChevronUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onMoveDown}
        disabled={!canMoveDown}
        aria-label="下に移動"
        className="border-t border-slate-200 px-1 py-0.5 text-slate-500 enabled:active:bg-slate-200 disabled:text-slate-200"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
