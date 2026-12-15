import { useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { ChecklistTab } from './components/ChecklistTab';
import { DashboardTab } from './components/DashboardTab';
import { InitialCostTab } from './components/InitialCostTab';
import { MonthlyCostTab } from './components/MonthlyCostTab';
import { SettingsTab } from './components/SettingsTab';
import { TodoTab } from './components/TodoTab';
import { UpdateBanner } from './components/UpdateBanner';
import { useShareLifeStore } from './hooks/useShareLifeStore';
import { TabId } from './types';

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'ShareLife',
  initial: '初期費用の計算',
  monthly: '毎月の生活費',
  checklist: '購入チェックリスト',
  todo: 'やることリスト',
  settings: '設定・2人で共有',
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const {
    state,
    updateState,
    roomCode,
    syncStatus,
    syncError,
    isSupabaseConfigured,
    createRoom,
    joinRoom,
    leaveRoom,
    resetToDefault,
    importJson,
  } = useShareLifeStore();

  return (
    <div className="min-h-dvh bg-slate-50">
      <UpdateBanner />
      <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-slate-50 shadow-xl shadow-slate-200/60">
        {/* トップバー */}
        <header className="flex items-center justify-between px-4 pt-4 pb-2">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-800">
            {TAB_TITLES[activeTab]}
          </h1>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
            同棲シミュレーター
          </span>
        </header>

        {/* メインコンテンツ */}
        <main className="flex-1 px-4 pb-24">
          {activeTab === 'dashboard' && (
            <DashboardTab
              state={state}
              roomCode={roomCode}
              syncStatus={syncStatus}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'initial' && (
            <InitialCostTab state={state} onUpdate={updateState} />
          )}
          {activeTab === 'monthly' && (
            <MonthlyCostTab state={state} onUpdate={updateState} />
          )}
          {activeTab === 'checklist' && (
            <ChecklistTab state={state} onUpdate={updateState} />
          )}
          {activeTab === 'todo' && (
            <TodoTab state={state} onUpdate={updateState} />
          )}
          {activeTab === 'settings' && (
            <SettingsTab
              state={state}
              roomCode={roomCode}
              syncStatus={syncStatus}
              syncError={syncError}
              isSupabaseConfigured={isSupabaseConfigured}
              onUpdate={updateState}
              onCreateRoom={createRoom}
              onJoinRoom={joinRoom}
              onLeaveRoom={leaveRoom}
              onReset={resetToDefault}
              onImportJson={importJson}
            />
          )}
        </main>

        {/* 下部ナビゲーション */}
        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
      </div>
    </div>
  );
}

export default App;
