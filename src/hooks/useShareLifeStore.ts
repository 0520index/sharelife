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

export function useShareLifeStore() {
  const [state, setState] = useState<ShareLifeState>(loadInitialState);
  const [roomCode, setRoomCode] = useState<string | null>(loadInitialRoomCode);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  // リモートから受け取った更新は再送信しないためのフラグ
  const isRemoteUpdateRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  const channelRef = useRef<RealtimeChannel | null>(null);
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

  // ルームのデータを保存し、成功したら同じルームの他端末へ変更を配信する
  const pushRoom = useCallback(async (code: string, next: ShareLifeState) => {
    const { error } = await upsertRoomData(code, next);
    if (error) {
      setSyncStatus('error');
      setSyncError(error);
      return;
    }
    setSyncStatus('synced');
    setSyncError(null);

    if (channelRoomRef.current === code && channelRef.current) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'state',
        payload: { state: next },
      });
    }
  }, []);

  // 変更があったら少し待ってから保存（デバウンス）
  useEffect(() => {
    if (!isSupabaseConfigured || !roomCode) {
      setSyncStatus('local');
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
    }, 600);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [state, roomCode, pushRoom]);

  // ルームへの参加: 初回取得 + 他端末からの変更を Broadcast で受信
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !roomCode) return;

    let cancelled = false;
    setSyncStatus('syncing');

    const channel = supabase
      .channel(`sharelife:${roomCode}`)
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        const next = (payload as { state?: ShareLifeState }).state;
        if (!next) return;
        isRemoteUpdateRef.current = true;
        setState(normalizeState(next));
        setSyncStatus('synced');
      })
      .subscribe();

    channelRef.current = channel;
    channelRoomRef.current = roomCode;

    fetchRoomData(roomCode).then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setSyncStatus('error');
        setSyncError(error);
        return;
      }
      if (data) {
        isRemoteUpdateRef.current = true;
        setState(normalizeState(data));
        setSyncStatus('synced');
        setSyncError(null);
      } else {
        // まだDBに無いルームなら、現在の内容を保存する
        void pushRoom(roomCode, stateRef.current);
      }
    });

    return () => {
      cancelled = true;
      channelRef.current = null;
      channelRoomRef.current = null;
      void supabase?.removeChannel(channel);
    };
  }, [roomCode, pushRoom]);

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
    if (isSupabaseConfigured) {
      const { error } = await upsertRoomData(newCode, state);
      if (error) {
        setSyncStatus('error');
        setSyncError(error);
      } else {
        setSyncStatus('synced');
        setSyncError(null);
      }
    }
    setRoomCode(newCode);
    return newCode;
  }, [state]);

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
      setState(data);
    }

    localStorage.setItem(ROOM_CODE_KEY, normalized);
    setRoomCode(normalized);
    return { ok: true, message: 'ルームに参加しました' };
  }, []);

  const leaveRoom = useCallback(() => {
    localStorage.removeItem(ROOM_CODE_KEY);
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
      setState({ ...parsed, updatedAt: new Date().toISOString() });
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
