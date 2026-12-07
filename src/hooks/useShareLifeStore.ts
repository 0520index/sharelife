import type { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_STATE } from '../data/defaultData';
import {
  fetchRoomData,
  generateRoomCode,
  isSupabaseConfigured,
  supabase,
  upsertRoomData,
} from '../lib/supabase';
import { ShareLifeState } from '../types';

const STORAGE_KEY = 'sharelife_state_v1';
const ROOM_CODE_KEY = 'sharelife_room_code_v1';
const POLL_INTERVAL_MS = 3000;

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function normalizeState(parsed: Partial<ShareLifeState>): ShareLifeState {
  return {
    ...DEFAULT_STATE,
    ...parsed,
    partners: {
      partnerA: { ...DEFAULT_STATE.partners.partnerA, ...parsed.partners?.partnerA },
      partnerB: { ...DEFAULT_STATE.partners.partnerB, ...parsed.partners?.partnerB },
    },
    splitSettings: { ...DEFAULT_STATE.splitSettings, ...parsed.splitSettings },
    property: { ...DEFAULT_STATE.property, ...parsed.property },
    todos: Array.isArray(parsed.todos) ? parsed.todos : DEFAULT_STATE.todos,
  };
}

function loadInitialState(): ShareLifeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ShareLifeState>;
    return normalizeState(parsed);
  } catch {
    return DEFAULT_STATE;
  }
}

function loadInitialRoomCode(): string | null {
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom && urlRoom.trim().length >= 4) {
    const normalized = urlRoom.trim().toUpperCase();
    localStorage.setItem(ROOM_CODE_KEY, normalized);
    return normalized;
  }
  return localStorage.getItem(ROOM_CODE_KEY);
}

function isNewerState(remote: ShareLifeState, local: ShareLifeState): boolean {
  const remoteAt = Date.parse(remote.updatedAt || '');
  const localAt = Date.parse(local.updatedAt || '');
  if (Number.isNaN(remoteAt)) return false;
  if (Number.isNaN(localAt)) return true;
  return remoteAt > localAt;
}

export function useShareLifeStore() {
  const [state, setState] = useState<ShareLifeState>(loadInitialState);
  const [roomCode, setRoomCode] = useState<string | null>(loadInitialRoomCode);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured && loadInitialRoomCode() ? 'syncing' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  // リモートから受け取った更新は再送信しないためのフラグ
  const isRemoteUpdateRef = useRef(false);
  // 初回のルーム取得が終わるまで、ローカル内容でサーバーを上書きしない
  const roomReadyRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const channelReadyRef = useRef(false);
  const channelRoomRef = useRef<string | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // LocalStorage へ常に保存
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 容量超過などは無視
    }
  }, [state]);

  const applyRemoteState = useCallback((remote: ShareLifeState) => {
    if (!isNewerState(remote, stateRef.current)) return false;
    isRemoteUpdateRef.current = true;
    setState(normalizeState(remote));
    setSyncStatus('synced');
    setSyncError(null);
    return true;
  }, []);

  // ルームのデータを保存し、成功したら同じルームの他端末へ変更を配信する
  const pushRoom = useCallback(async (code: string, next: ShareLifeState) => {
    const { error } = await upsertRoomData(code, next);
    if (error) {
      setSyncStatus('error');
      setSyncError(error);
      return false;
    }
    setSyncStatus('synced');
    setSyncError(null);

    if (
      channelRoomRef.current === code &&
      channelRef.current &&
      channelReadyRef.current
    ) {
      try {
        await channelRef.current.send({
          type: 'broadcast',
          event: 'state',
          payload: { state: next },
        });
      } catch {
        // Broadcast 失敗時はポーリングで補完される
      }
    }
    return true;
  }, []);

  // 変更があったら少し待ってから保存（デバウンス）
  useEffect(() => {
    if (!isSupabaseConfigured || !roomCode) {
      setSyncStatus('local');
      return;
    }
    if (!roomReadyRef.current) {
      // 初回取得が終わるまではローカルでサーバーを上書きしない
      return;
    }
    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void pushRoom(roomCode, state);
    }, 500);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [state, roomCode, pushRoom]);

  // ルームへの参加: 初回取得 + Broadcast 受信 + ポーリングフォールバック
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !roomCode) {
      roomReadyRef.current = false;
      return;
    }

    let cancelled = false;
    roomReadyRef.current = false;
    channelReadyRef.current = false;
    setSyncStatus('syncing');

    const channel = supabase
      .channel(`sharelife:${roomCode}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        const next = (payload as { state?: ShareLifeState }).state;
        if (!next) return;
        applyRemoteState(next);
      })
      .subscribe((status) => {
        channelReadyRef.current = status === 'SUBSCRIBED';
      });

    channelRef.current = channel;
    channelRoomRef.current = roomCode;

    const pullLatest = async (markReady: boolean) => {
      const { data, error } = await fetchRoomData(roomCode);
      if (cancelled) return;

      if (error) {
        setSyncStatus('error');
        setSyncError(error);
        if (markReady) {
          // 取得失敗でもローカル編集はできるようにする
          roomReadyRef.current = true;
        }
        return;
      }

      if (data) {
        applyRemoteState(data);
        // 同じ updatedAt でも同期状態は更新する
        if (!isNewerState(data, stateRef.current)) {
          setSyncStatus('synced');
          setSyncError(null);
        }
      } else if (markReady) {
        // まだDBに無いルームなら、現在の内容を保存する
        await pushRoom(roomCode, stateRef.current);
      }

      if (markReady) {
        roomReadyRef.current = true;
      }
    };

    void pullLatest(true);

    // Broadcast が届かない端末向けのポーリング
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void pullLatest(false);
    }, POLL_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void pullLatest(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      roomReadyRef.current = false;
      channelReadyRef.current = false;
      channelRef.current = null;
      channelRoomRef.current = null;
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisible);
      void supabase?.removeChannel(channel);
    };
  }, [roomCode, pushRoom, applyRemoteState]);

  const updateState = useCallback(
    (updater: (prev: ShareLifeState) => ShareLifeState) => {
      setState((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const createRoom = useCallback(async () => {
    const newCode = generateRoomCode();
    localStorage.setItem(ROOM_CODE_KEY, newCode);
    // 作成直後は現在のローカル状態を正として保存する
    roomReadyRef.current = false;
    if (isSupabaseConfigured) {
      const ok = await pushRoom(newCode, state);
      if (ok) {
        roomReadyRef.current = true;
      }
    } else {
      roomReadyRef.current = true;
    }
    setRoomCode(newCode);
    return newCode;
  }, [state, pushRoom]);

  const joinRoom = useCallback(async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { ok: false, message: 'ルームコードを入力してください' };

    if (isSupabaseConfigured) {
      const { data, error } = await fetchRoomData(normalized);
      if (error) {
        return { ok: false, message: `参加に失敗しました: ${error}` };
      }
      if (!data) {
        return { ok: false, message: '指定されたルームが見つかりませんでした' };
      }
      isRemoteUpdateRef.current = true;
      roomReadyRef.current = false;
      setState(normalizeState(data));
    }

    localStorage.setItem(ROOM_CODE_KEY, normalized);
    setRoomCode(normalized);
    return { ok: true, message: 'ルームに参加しました' };
  }, []);

  const leaveRoom = useCallback(() => {
    localStorage.removeItem(ROOM_CODE_KEY);
    roomReadyRef.current = false;
    setRoomCode(null);
    setSyncStatus('local');
    setSyncError(null);
  }, []);

  const resetToDefault = useCallback(() => {
    updateState(() => ({ ...DEFAULT_STATE }));
  }, [updateState]);

  const importJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as ShareLifeState;
      if (!parsed.partners || !parsed.initialCosts || !parsed.monthlyCosts) {
        return false;
      }
      setState(normalizeState({ ...parsed, updatedAt: new Date().toISOString() }));
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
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
  };
}
