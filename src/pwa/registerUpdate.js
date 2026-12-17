// src/pwa/registerUpdate.js
// Quản lý cập nhật PWA êm ái (GEMINI-MULTI-DEVICE v1.1 §1.2b)
// - Tự kiểm tra SW + /version.json khi mở app, khi quay lại foreground (visibilitychange), và mỗi 30 phút.
// - Tự reload ngay nếu người dùng KHÔNG đang ở giữa bài học; nếu đang trong bài thì đợi chuyển màn/thoát bài.

const UPDATE_INTERVAL_MS = 30 * 60 * 1000;
const RELOAD_GUARD_KEY = 'cowdi_pwa_reloaded_at';

let pendingReload = false;
let activeLessonLock = false;
let initialized = false;

export function setActiveLessonReloadLock(locked) {
  activeLessonLock = Boolean(locked);
  if (!activeLessonLock && pendingReload) {
    triggerSafeReload();
  }
}

export function flushPendingPwaReload() {
  if (pendingReload) {
    triggerSafeReload();
  }
}

function canReloadNow() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
    if (Date.now() - last < 15000) return false;
  } catch { /* ignore */ }
  return true;
}

function triggerSafeReload() {
  if (!canReloadNow()) return;
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch { /* ignore */ }
  pendingReload = false;
  window.location.reload();
}

function scheduleUpdateReload() {
  pendingReload = true;
  if (!activeLessonLock) {
    triggerSafeReload();
  }
}

async function checkVersionJson() {
  if (typeof __BUILD_ID__ === 'undefined' || !__BUILD_ID__ || __BUILD_ID__ === 'dev') return;
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.build && data.build !== __BUILD_ID__) {
      scheduleUpdateReload();
    }
  } catch {
    // Mất mạng — bỏ qua
  }
}

export function initPwaUpdate() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Bắt lỗi tải lazy chunk sau khi bản mới đã xoá cache cũ (§5.6)
  window.addEventListener('vite:preloadError', (ev) => {
    ev?.preventDefault?.();
    if (canReloadNow()) {
      try { sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now())); } catch { /* ignore */ }
      window.location.reload();
    }
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  let swReg = null;
  let hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    scheduleUpdateReload();
  });

  navigator.serviceWorker
    .register('/sw.js', { scope: '/' })
    .then((reg) => {
      swReg = reg || null;
      if (swReg) {
        swReg.addEventListener('updatefound', () => {
          const installing = swReg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              scheduleUpdateReload();
            }
          });
        });
        swReg.update().catch(() => {});
      }
    })
    .catch(() => {});

  const checkAll = () => {
    if (swReg) swReg.update().catch(() => {});
    checkVersionJson();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkAll();
    }
  });

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      checkAll();
    }
  }, UPDATE_INTERVAL_MS);
}
