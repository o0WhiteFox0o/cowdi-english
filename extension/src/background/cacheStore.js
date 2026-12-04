// extension/src/background/cacheStore.js
// Bộ nhớ đệm LRU Cache cho kết quả tra cứu (Tối đa 500 mục, TTL 30 ngày, Schema v2)

import { LIMITS, STORAGE_KEYS } from '../shared/constants.js';
import { storageGet, storageSet } from '../shared/storage.js';

const CACHE_SCHEMA_VERSION = 2;

export function buildCacheKey(sl, tl, query) {
  const norm = String(query || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return `${sl || 'auto'}:${tl || 'vi'}:${norm}`;
}

async function loadRawCache() {
  const raw = await storageGet(STORAGE_KEYS.CACHE, null);
  if (
    !raw ||
    raw.v !== CACHE_SCHEMA_VERSION ||
    !Array.isArray(raw.order) ||
    typeof raw.items !== 'object'
  ) {
    return { v: CACHE_SCHEMA_VERSION, order: [], items: {} };
  }
  return raw;
}

export async function getCachedLookup(sl, tl, query, now = Date.now()) {
  if (!query || query.length > LIMITS.MAX_CACHEABLE_CHARS) return null;
  const key = buildCacheKey(sl, tl, query);
  const store = await loadRawCache();
  const item = store.items[key];
  if (!item) return null;

  if (now - (item.cachedAt || 0) > LIMITS.CACHE_TTL_MS) {
    delete store.items[key];
    store.order = store.order.filter((k) => k !== key);
    await storageSet(STORAGE_KEYS.CACHE, store);
    return null;
  }

  if (store.order[0] !== key) {
    store.order = [key, ...store.order.filter((k) => k !== key)];
    await storageSet(STORAGE_KEYS.CACHE, store);
  }

  return item;
}

export async function setCachedLookup(sl, tl, query, data, now = Date.now()) {
  if (!query || query.length > LIMITS.MAX_CACHEABLE_CHARS || !data) return;
  const key = buildCacheKey(sl, tl, query);
  const store = await loadRawCache();

  store.items[key] = {
    ...data,
    cachedAt: now,
  };
  store.order = [key, ...store.order.filter((k) => k !== key)];

  while (store.order.length > LIMITS.MAX_CACHE_ENTRIES) {
    const evictedKey = store.order.pop();
    if (evictedKey) {
      delete store.items[evictedKey];
    }
  }

  await storageSet(STORAGE_KEYS.CACHE, store);
}
