/**
 * Lưu tiến độ dở dang trong một ải (6 màn) vào localStorage để người học
 * không bao giờ phải học lại từ màn 1 khi tải lại trang, thoát ra vào lại,
 * hay bị trình duyệt điện thoại đóng tab giữa chừng.
 */

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

export function sessionKey(userId, lessonId) {
  return `cowdi_ss_session:${userId || 'anon'}:${lessonId}`;
}

function getStore(kind) {
  try {
    if (typeof globalThis === 'undefined') return null;
    return kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
  } catch {
    return null;
  }
}

function isValidSession(parsed, now = Date.now()) {
  if (!parsed || !Array.isArray(parsed.mix?.screens) || parsed.mix.screens.length === 0) {
    return false;
  }
  const idx = Number(parsed.currentIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= parsed.mix.screens.length) {
    return false;
  }
  if (parsed.savedAt && now - Number(parsed.savedAt) > SESSION_TTL_MS) {
    return false;
  }
  return true;
}

export function loadLessonSession(userId, lessonId, { now = Date.now(), storage } = {}) {
  if (!lessonId) return null;
  const key = sessionKey(userId, lessonId);
  const local = storage || getStore('local');
  const legacySession = storage ? null : getStore('session');

  for (const store of [local, legacySession]) {
    if (!store) continue;
    try {
      const raw = store.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (isValidSession(parsed, now)) {
        // Nếu đọc từ sessionStorage cũ → sao lưu sang localStorage luôn
        if (store === legacySession && local) {
          try {
            local.setItem(key, JSON.stringify({ ...parsed, savedAt: parsed.savedAt || now }));
          } catch { /* bỏ qua */ }
        }
        return parsed;
      }
      store.removeItem(key);
    } catch { /* bỏ qua */ }
  }
  return null;
}

export function saveLessonSession(userId, lessonId, state, { now = Date.now(), storage } = {}) {
  if (!lessonId || !state) return;
  const key = sessionKey(userId, lessonId);
  const payload = JSON.stringify({ ...state, savedAt: now });
  const local = storage || getStore('local');
  try {
    local?.setItem(key, payload);
  } catch { /* bỏ qua */ }
  if (!storage) {
    try {
      getStore('session')?.setItem(key, payload);
    } catch { /* bỏ qua */ }
  }
}

export function clearLessonSession(userId, lessonId, { storage } = {}) {
  if (!lessonId) return;
  const key = sessionKey(userId, lessonId);
  const local = storage || getStore('local');
  try { local?.removeItem(key); } catch { /* bỏ qua */ }
  if (!storage) {
    try { getStore('session')?.removeItem(key); } catch { /* bỏ qua */ }
  }
}
