// src/features/card/pendingCardWords.js — Hàng đợi thẻ đã quét trước khi đăng nhập (spec §3.3)
// Tối đa 50 khoá, không trùng, lưu trong localStorage['cowdi.pendingCardWords'].

import { isValidCardKey } from '../../../shared/card-key.js';

export const PENDING_CARD_WORDS_KEY = 'cowdi.pendingCardWords';
export const CARD_RETURN_TO_KEY = 'cowdi.returnTo';
export const MAX_PENDING_CARD_WORDS = 50;

function getStorage(storage) {
  if (storage) return storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

export function todayIsoDate(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Đọc danh sách thẻ đang chờ lưu sau đăng nhập.
 * @returns {Array<{ key: string, scannedAt: string }>}
 */
export function readPendingCardWords(storage = null) {
  const store = getStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(PENDING_CARD_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item === 'string') return { key: item, scannedAt: todayIsoDate() };
        if (item && typeof item.key === 'string') {
          return { key: item.key, scannedAt: String(item.scannedAt || todayIsoDate()) };
        }
        return null;
      })
      .filter((item) => item && isValidCardKey(item.key))
      .slice(0, MAX_PENDING_CARD_WORDS);
  } catch {
    return [];
  }
}

/**
 * Thêm 1 khoá thẻ vào hàng đợi chờ đăng nhập (không trùng, tối đa 50 khoá).
 */
export function addPendingCardWord(key, scannedAt = todayIsoDate(), storage = null) {
  if (!isValidCardKey(key)) return readPendingCardWords(storage);
  const store = getStorage(storage);
  const current = readPendingCardWords(store);
  const filtered = current.filter((item) => item.key !== key);
  const next = [...filtered, { key, scannedAt: String(scannedAt || todayIsoDate()) }];
  const trimmed = next.length > MAX_PENDING_CARD_WORDS
    ? next.slice(next.length - MAX_PENDING_CARD_WORDS)
    : next;

  if (store) {
    try {
      store.setItem(PENDING_CARD_WORDS_KEY, JSON.stringify(trimmed));
    } catch {
      /* ignore quota */
    }
  }
  return trimmed;
}

/**
 * Lấy toàn bộ danh sách chờ và xoá khỏi storage sau khi đồng bộ vào sổ tay.
 */
export function consumePendingCardWords(storage = null) {
  const store = getStorage(storage);
  const list = readPendingCardWords(store);
  if (store) {
    try {
      store.removeItem(PENDING_CARD_WORDS_KEY);
    } catch {
      /* ignore */
    }
  }
  return list;
}

/**
 * Lưu đường dẫn `/w/{key}` để AuthCallbackPage quay lại sau đăng nhập Google.
 */
export function saveCardReturnTo(key, storage = null) {
  if (!isValidCardKey(key)) return;
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.setItem(CARD_RETURN_TO_KEY, `/w/${key}`);
  } catch {
    /* ignore */
  }
}

/**
 * Đọc và xoá `returnTo` hợp lệ (chỉ chấp nhận đường dẫn `/w/{key}`).
 */
export function consumeCardReturnTo(storage = null) {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const val = store.getItem(CARD_RETURN_TO_KEY);
    store.removeItem(CARD_RETURN_TO_KEY);
    if (typeof val === 'string' && /^\/w\/[a-z0-9-]{1,40}$/.test(val)) {
      return val;
    }
    return null;
  } catch {
    return null;
  }
}
