// extension/src/background/syncClient.js
// Đồng bộ hai chiều Sổ từ (cowdi_dict_saved_local <-> MySQL user_saved_words) & Xác thực JWT

import { STORAGE_KEYS } from '../shared/constants.js';
import { normalizeWordId } from '../shared/lemmatizer.js';
import {
  getAuthState,
  getSavedWordsStore,
  setAuthState,
  storageSet,
} from '../shared/storage.js';

const DEFAULT_PROD_API = 'https://cowdi.net';
const BATCH_LIMIT = 100;
let activeSyncPromise = null;

function resolveApiBase(auth) {
  return String(auth?.apiBase || DEFAULT_PROD_API).replace(/\/+$/, '');
}

/**
 * Xác thực JWT từ cầu nối trang Web Cowdi thông qua GET /auth/status
 * rồi kích hoạt gộp toàn bộ sổ từ local lên tài khoản.
 */
export async function syncAuthFromWebBridge({ token, apiBase, webOrigin }) {
  const prev = await getAuthState();
  const nextApiBase = String(apiBase || prev.apiBase || DEFAULT_PROD_API).replace(/\/+$/, '');
  const nextWebOrigin = String(webOrigin || prev.webOrigin || 'https://cowdi.net').replace(/\/+$/, '');

  if (!token) {
    await setAuthState({
      token: null,
      user: null,
      apiBase: nextApiBase,
      webOrigin: nextWebOrigin,
      lastSyncAt: null,
      wordStatusMap: {},
    });
    return { ok: true, loggedIn: false };
  }

  // Nếu token không đổi và đã có user thì chỉ cập nhật origin rồi kích hoạt sync nhẹ
  if (prev.token === token && prev.user?.id) {
    if (prev.apiBase !== nextApiBase || prev.webOrigin !== nextWebOrigin) {
      await setAuthState({ ...prev, apiBase: nextApiBase, webOrigin: nextWebOrigin });
    }
    syncSavedWordsWithServer().catch(() => {});
    return { ok: true, loggedIn: true, user: prev.user };
  }

  try {
    const res = await fetch(`${nextApiBase}/auth/status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok || !data?.loggedIn || !data?.user) {
      return { ok: false, loggedIn: false };
    }

    const userChanged = prev.user?.id && prev.user.id !== data.user.id;
    const userObj = {
      id: data.user.id,
      displayName: data.user.display_name || data.user.email || 'Học viên Cowdi',
      avatarUrl: data.user.avatar_url || '',
    };

    await setAuthState({
      token,
      user: userObj,
      apiBase: nextApiBase,
      webOrigin: nextWebOrigin,
      lastSyncAt: userChanged ? null : prev.lastSyncAt,
      wordStatusMap: userChanged ? {} : prev.wordStatusMap || {},
    });

    // Đẩy ngay mọi từ đã lưu tạm ở máy lúc chưa đăng nhập lên tài khoản Cowdi
    await syncSavedWordsWithServer({ forceFullPull: Boolean(userChanged || !prev.lastSyncAt) });
    return { ok: true, loggedIn: true, user: userObj };
  } catch {
    return { ok: false, loggedIn: false, error: 'Không kết nối được máy chủ Cowdi.' };
  }
}

/**
 * Đồng bộ vi sai (Delta Sync) với POST /api/dict/sync
 */
export async function syncSavedWordsWithServer({ forceFullPull = false } = {}) {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const auth = await getAuthState();
    if (!auth.token) {
      return { ok: false, reason: 'not_authenticated' };
    }

    const apiBase = resolveApiBase(auth);
    const store = await getSavedWordsStore();
    const pendingAll = Object.values(store.itemsByWordId).filter(
      (item) => item && item.syncStatus === 'pending'
    );

    let lastSyncAt = forceFullPull ? null : auth.lastSyncAt || null;
    let latestServerTime = lastSyncAt;
    let latestWordStatusMap = auth.wordStatusMap || {};

    // Chia lô tối đa 100 mục/request theo đặc tả SDD §6.3
    const batches = [];
    if (pendingAll.length === 0) {
      batches.push([]);
    } else {
      for (let i = 0; i < pendingAll.length; i += BATCH_LIMIT) {
        batches.push(pendingAll.slice(i, i + BATCH_LIMIT));
      }
    }

    for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
      const batch = batches[bIdx];
      const isLastBatch = bIdx === batches.length - 1;

      const res = await fetch(`${apiBase}/api/dict/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          lastSyncAt: isLastBatch ? lastSyncAt : new Date().toISOString(),
          changes: batch,
        }),
      });

      if (res.status === 401) {
        // Token hết hạn -> xoá token nhưng giữ nguyên sổ từ local
        await setAuthState({
          ...auth,
          token: null,
          user: null,
        });
        return { ok: false, code: 'UNAUTHORIZED' };
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          code: data?.code || `HTTP_${res.status}`,
          error: data?.error || 'Đồng bộ tạm gián đoạn.',
        };
      }

      // Đánh dấu các mục trong batch đã đồng bộ (xoá hẳn các mục deleted: true)
      const freshStore = await getSavedWordsStore();
      for (const sent of batch) {
        const cur = freshStore.itemsByWordId[sent.wordId];
        if (!cur) continue;
        // Chỉ cập nhật nếu người dùng không vừa sửa đè mới hơn trong lúc mạng đang gọi
        if (cur.updatedAt === sent.updatedAt) {
          if (cur.deleted) {
            delete freshStore.itemsByWordId[sent.wordId];
          } else {
            freshStore.itemsByWordId[sent.wordId] = {
              ...cur,
              syncStatus: 'synced',
            };
          }
        }
      }

      // Gộp các bản ghi mới từ server (từ thiết bị khác hoặc lần đầu đăng nhập)
      if (Array.isArray(data.items)) {
        for (const srv of data.items) {
          const wId = normalizeWordId(srv.wordId || srv.word);
          if (!wId) continue;
          const localCur = freshStore.itemsByWordId[wId];
          if (localCur && localCur.syncStatus === 'pending') continue;

          freshStore.itemsByWordId[wId] = {
            wordId: wId,
            word: srv.word || wId,
            phonetic: srv.phonetic || '',
            meaningVi: srv.meaningVi || '',
            pos: srv.pos || '',
            contextSentence: srv.contextSentence || '',
            sourceDomain: srv.sourceDomain || '',
            sourceTitle: srv.sourceTitle || '',
            lookupCount: srv.lookupCount || 1,
            savedAt: srv.savedAt ? new Date(srv.savedAt).getTime() : Date.now(),
            updatedAt: srv.updatedAt ? new Date(srv.updatedAt).getTime() : Date.now(),
            deleted: false,
            syncStatus: 'synced',
          };
        }
      }

      await storageSet(STORAGE_KEYS.SAVED_LOCAL, freshStore);
      latestServerTime = data.serverTime || new Date().toISOString();
      if (data.wordStatusMap && typeof data.wordStatusMap === 'object') {
        latestWordStatusMap = data.wordStatusMap;
      }
    }

    const updatedAuth = await getAuthState();
    if (updatedAuth.token) {
      await setAuthState({
        ...updatedAuth,
        lastSyncAt: latestServerTime,
        wordStatusMap: latestWordStatusMap,
      });
    }

    return { ok: true, lastSyncAt: latestServerTime };
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}
