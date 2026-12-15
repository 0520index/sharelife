import { registerSW } from 'virtual:pwa-register';

export type UpdateNotice =
  | { type: 'available' }
  | { type: 'updated' }
  | null;

type Listener = (notice: UpdateNotice) => void;

const VERSION_KEY = 'sharelife_app_version';
const listeners = new Set<Listener>();

let currentNotice: UpdateNotice = null;
let updateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;

function emit(notice: UpdateNotice) {
  currentNotice = notice;
  listeners.forEach((listener) => listener(notice));
}

export function getUpdateNotice(): UpdateNotice {
  return currentNotice;
}

export function subscribeUpdateNotice(listener: Listener): () => void {
  listeners.add(listener);
  listener(currentNotice);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissUpdateNotice() {
  emit(null);
}

export async function applyAppUpdate() {
  if (updateSW) {
    await updateSW(true);
    return;
  }
  window.location.reload();
}

export function initAppUpdate() {
  const buildId = import.meta.env.VITE_APP_BUILD_ID as string | undefined;
  if (buildId) {
    const previous = localStorage.getItem(VERSION_KEY);
    if (previous && previous !== buildId) {
      emit({ type: 'updated' });
    }
    localStorage.setItem(VERSION_KEY, buildId);
  }

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      emit({ type: 'available' });
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdate = () => {
        void registration.update();
      };

      // 起動直後と、アプリを開いた／前面に戻したときに更新を確認
      checkForUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
      window.addEventListener('focus', checkForUpdate);
    },
  });
}
