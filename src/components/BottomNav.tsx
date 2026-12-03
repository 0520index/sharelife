import {
  Calculator,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Home,
  Settings,
} from 'lucide-react';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'ホーム', icon: Home },
  { id: 'initial', label: '初期', icon: Calculator },
  { id: 'monthly', label: '毎月', icon: CalendarClock },
  { id: 'checklist', label: '購入', icon: CheckSquare },
  { id: 'todo', label: 'やること', icon: ClipboardList },
  { id: 'settings', label: '設定', icon: Settings },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md safe-bottom">
      <div className="mx-auto flex max-w-md items-center justify-around px-1 py-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors ${
                isActive
                  ? 'text-rose-600'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-transform ${
                  isActive ? 'scale-110 stroke-[2.3]' : 'stroke-[1.8]'
                }`}
              />
              <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
