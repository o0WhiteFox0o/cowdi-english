// extension/src/shared/storage.js
// Lớp truy cập chrome.storage.local an toàn (có in-memory fallback khi chạy unit test Node)

import { DEFAULT_SETTINGS, LIMITS, STORAGE_KEYS } from './constants.js';
import { normalizeWordId } from './lemmatizer.js';

const memoryFallback = {};

function getChromeStorage() {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

export async function storageGet(key, fallbackValue = null) {
  const area = getChromeStorage();
  if (!area) {
    return key in memoryFallback ? memoryFallback[key] : fallbackValue;
  }
  return new Promise((resolve) => {
    area.get([key], (res) => {
      if (chrome.runtime?.lastError) {
        resolve(fallbackValue);
        return;
      }
      resolve(res && key in res ? res[key] : fallbackValue);
    });
  });
}

export async function storageSet(key, value) {
  const area = getChromeStorage();
  if (!area) {
    memoryFallback[key] = value;
    return;
  }
  return new Promise((resolve) => {
    area.set({ [key]: value }, () => resolve());
  });
}

export async function getSettings() {
  const saved = await storageGet(STORAGE_KEYS.SETTINGS, null);
  return {
    ...DEFAULT_SETTINGS,
    ...(saved && typeof saved === 'object' ? saved : {}),
    disabledDomains: Array.isArray(saved?.disabledDomains) ? saved.disabledDomains : [],
  };
}

export async function updateSettings(patch) {
  const current = await getSettings();
  const next = {
    ...current,
    ...(patch && typeof patch === 'object' ? patch : {}),
  };
  await storageSet(STORAGE_KEYS.SETTINGS, next);
  return next;
}

export function cleanDomain(rawHostOrUrl) {
  if (!rawHostOrUrl) return '';
  try {
    if (rawHostOrUrl.includes('://')) {
      return new URL(rawHostOrUrl).hostname.toLowerCase().replace(/^www\./, '');
    }
  } catch {
    // ignore URL parse error
  }
  return String(rawHostOrUrl).trim().toLowerCase().replace(/^www\./, '').split('/')[0];
}

export async function toggleDomainDisabled(rawDomain) {
  const domain = cleanDomain(rawDomain);
  const current = await getSettings();
  if (!domain) return current;
  const set = new Set(current.disabledDomains.map(cleanDomain));
  if (set.has(domain)) {
    set.delete(domain);
  } else {
    set.add(domain);
  }
  return updateSettings({ disabledDomains: Array.from(set) });
}

export async function getAuthState() {
  const raw = await storageGet(STORAGE_KEYS.AUTH, null);
  if (!raw || typeof raw !== 'object') {
    return {
      token: null,
      user: null,
      apiBase: null,
      webOrigin: null,
      lastSyncAt: null,
      wordStatusMap: {},
    };
  }
  return {
    token: raw.token || null,
    user: raw.user || null,
    apiBase: raw.apiBase || null,
    webOrigin: raw.webOrigin || null,
    lastSyncAt: raw.lastSyncAt || null,
    wordStatusMap: raw.wordStatusMap && typeof raw.wordStatusMap === 'object' ? raw.wordStatusMap : {},
  };
}

export async function setAuthState(nextAuth) {
  await storageSet(STORAGE_KEYS.AUTH, nextAuth);
  return nextAuth;
}

export async function getSavedWordsStore() {
  const raw = await storageGet(STORAGE_KEYS.SAVED_LOCAL, null);
  if (!raw || typeof raw !== 'object' || typeof raw.itemsByWordId !== 'object') {
    return { itemsByWordId: {} };
  }
  return raw;
}

export async function getActiveSavedWordsList() {
  const store = await getSavedWordsStore();
  return Object.values(store.itemsByWordId)
    .filter((item) => item && !item.deleted)
    .sort((a, b) => (b.updatedAt || b.savedAt || 0) - (a.updatedAt || a.savedAt || 0));
}

/**
 * Dựng object detail chuẩn Sổ tay từ v5.0 (§5) từ kết quả tra cứu của Cowdi Dict:
 * { alt[≤5], defs[≤4]{pos,vi,example}, cowdi{topicVi,tip,example,exampleVi}|null, v: 1 }
 */
export function buildSavedDetail(res) {
  if (!res || typeof res !== 'object') return null;
  const alt = Array.isArray(res.alternatives)
    ? res.alternatives.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
    : [];
  const defs = Array.isArray(res.definitions)
    ? res.definitions
        .filter((d) => d && (d.meaningVi || d.vi || d.definition))
        .slice(0, 4)
        .map((d) => {
          const item = {
            pos: String(d.pos || '').trim().slice(0, 40),
            vi: String(d.meaningVi || d.vi || d.definition || '').trim().slice(0, 300),
          };
          const ex = String(d.example || '').trim().slice(0, 300);
          if (ex) item.example = ex;
          return item;
        })
    : [];
  const cowdi = res.cowdi && typeof res.cowdi === 'object'
    ? {
        topicVi: String(res.cowdi.topicVi || '').trim().slice(0, 120),
        tip: String(res.cowdi.memoryTip || res.cowdi.tip || '').trim().slice(0, 400),
        example: String(res.cowdi.example || '').trim().slice(0, 300),
        exampleVi: String(res.cowdi.exampleVi || '').trim().slice(0, 300),
      }
    : null;
  if (!alt.length && !defs.length && !cowdi) return null;
  return { alt, defs, cowdi, v: 1 };
}

/**
 * Khi người dùng tra lại 1 từ ĐÃ lưu: cập nhật detail và đánh dấu pending để gửi lại lên server (§5).
 */
export async function refreshSavedWordDetail(lookupResult) {
  const wordId = normalizeWordId(lookupResult?.lemma || lookupResult?.q);
  const detail = buildSavedDetail(lookupResult);
  if (!wordId || !detail) return false;
  const store = await getSavedWordsStore();
  const existing = store.itemsByWordId[wordId];
  if (!existing || existing.deleted) return false;
  store.itemsByWordId[wordId] = {
    ...existing,
    detail,
    lookupCount: (existing.lookupCount || 1) + 1,
    updatedAt: Date.now(),
    syncStatus: 'pending',
  };
  await storageSet(STORAGE_KEYS.SAVED_LOCAL, store);
  return true;
}

export async function isWordSaved(rawWord) {
  const wordId = normalizeWordId(rawWord);
  if (!wordId) return false;
  const store = await getSavedWordsStore();
  const existing = store.itemsByWordId[wordId];
  return Boolean(existing && !existing.deleted);
}

/**
 * Bật/tắt lưu từ vào sổ từ local (hỗ trợ cả khách tối đa 500 từ và user đã đăng nhập tối đa 5.000 từ)
 */
export async function toggleSaveWord(payload) {
  const wordId = normalizeWordId(payload?.wordId || payload?.word);
  if (!wordId) {
    return { ok: false, error: 'Từ không hợp lệ.' };
  }

  const [store, auth] = await Promise.all([getSavedWordsStore(), getAuthState()]);
  const existing = store.itemsByWordId[wordId];
  const now = Date.now();

  // Nếu đang được lưu -> chuyển sang bỏ lưu
  if (existing && !existing.deleted) {
    if (existing.syncStatus === 'synced' && auth.token) {
      store.itemsByWordId[wordId] = {
        ...existing,
        deleted: true,
        updatedAt: now,
        syncStatus: 'pending',
      };
    } else {
      delete store.itemsByWordId[wordId];
    }
    await storageSet(STORAGE_KEYS.SAVED_LOCAL, store);
    return { ok: true, saved: false, wordId };
  }

  // Kiểm tra giới hạn số từ đang lưu
  const activeCount = Object.values(store.itemsByWordId).filter((x) => x && !x.deleted).length;
  const maxAllowed = auth.token ? LIMITS.MAX_USER_SAVED : LIMITS.MAX_GUEST_SAVED;
  if (activeCount >= maxAllowed) {
    return {
      ok: false,
      code: 'SAVED_LIMIT_REACHED',
      error: auth.token
        ? `Sổ từ đã đầy (${maxAllowed}/${maxAllowed}). Hãy ôn và dọn bớt các từ đã thuộc.`
        : `Sổ từ tạm trên máy đã đầy (${maxAllowed} từ). Đăng nhập Cowdi để mở rộng lên 5.000 từ!`,
    };
  }

  const entry = {
    wordId,
    word: String(payload.word || wordId).trim().slice(0, 128),
    phonetic: String(payload.phonetic || '').trim().slice(0, 128),
    meaningVi: String(payload.meaningVi || '').trim().slice(0, 500),
    pos: String(payload.pos || '').trim().slice(0, 64),
    contextSentence: String(payload.contextSentence || '').trim().slice(0, LIMITS.MAX_CONTEXT_SENTENCE_CHARS),
    detail: payload.detail || existing?.detail || null,
    sourceDomain: cleanDomain(payload.sourceDomain || '').slice(0, 191),
    sourceTitle: String(payload.sourceTitle || '').trim().slice(0, 255),
    lookupCount: (existing?.lookupCount || 0) + 1,
    savedAt: existing?.savedAt || now,
    updatedAt: now,
    deleted: false,
    syncStatus: 'pending',
  };

  store.itemsByWordId[wordId] = entry;
  await storageSet(STORAGE_KEYS.SAVED_LOCAL, store);
  return { ok: true, saved: true, wordId, item: entry, totalSaved: activeCount + 1 };
}

export async function deleteSavedWordById(rawWordId) {
  const wordId = normalizeWordId(rawWordId);
  if (!wordId) return { ok: false };
  const [store, auth] = await Promise.all([getSavedWordsStore(), getAuthState()]);
  const existing = store.itemsByWordId[wordId];
  if (!existing) return { ok: true };

  if (existing.syncStatus === 'synced' && auth.token) {
    store.itemsByWordId[wordId] = {
      ...existing,
      deleted: true,
      updatedAt: Date.now(),
      syncStatus: 'pending',
    };
  } else {
    delete store.itemsByWordId[wordId];
  }
  await storageSet(STORAGE_KEYS.SAVED_LOCAL, store);
  return { ok: true, wordId };
}

export async function recordRecentLookup(item) {
  if (!item?.q || item.q.length > 80) return;
  const list = (await storageGet(STORAGE_KEYS.RECENT, [])) || [];
  const norm = normalizeWordId(item.q);
  const filtered = Array.isArray(list)
    ? list.filter((x) => normalizeWordId(x?.q) !== norm)
    : [];

  filtered.unshift({
    q: String(item.q).trim().slice(0, 80),
    lemma: item.lemma || norm,
    phonetic: item.phonetic || '',
    translatedText: String(item.translatedText || '').slice(0, 200),
    lookedUpAt: Date.now(),
  });

  await storageSet(STORAGE_KEYS.RECENT, filtered.slice(0, LIMITS.MAX_RECENT_ITEMS));
}

export async function getRecentLookups() {
  const list = await storageGet(STORAGE_KEYS.RECENT, []);
  return Array.isArray(list) ? list : [];
}
