// extension/src/background/index.js
// Background Service Worker (Manifest V3) — Điều phối dịch thuật, Context Menu, Phím tắt & Đồng bộ Server

import { MSG_TYPES } from '../shared/constants.js';
import {
  cleanDomain,
  deleteSavedWordById,
  getActiveSavedWordsList,
  getAuthState,
  getRecentLookups,
  getSavedWordsStore,
  getSettings,
  refreshSavedWordDetail,
  toggleDomainDisabled,
  toggleSaveWord,
  updateSettings,
} from '../shared/storage.js';
import { syncAuthFromWebBridge, syncSavedWordsWithServer } from './syncClient.js';
import { loadCowdiLexicon, lookupText } from './translator.js';

const CONTEXT_MENU_ID = 'cowdi-dict-selection';

chrome.runtime.onInstalled.addListener(async () => {
  loadCowdiLexicon().catch(() => {});
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: 'Dịch với Cowdi Dict: "%s"',
      contexts: ['selection'],
    });
  });

  // Trong môi trường phát triển (khi có quyền scripting), tiêm vào các tab mở sẵn
  if (chrome.scripting?.executeScript) {
    try {
      const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
      for (const tab of tabs) {
        if (!tab.id) continue;
        chrome.scripting
          .executeScript({
            target: { tabId: tab.id, allFrames: true },
            files: ['content.js'],
          })
          .catch(() => {});
      }
    } catch {
      // ignore restricted tabs
    }
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID && tab?.id && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      type: MSG_TYPES.TRIGGER_SELECTION_TRANSLATE,
      text: info.selectionText,
    }).catch(() => {});
  }
});

chrome.commands?.onCommand.addListener((command, tab) => {
  if (command === 'translate-selection' && tab?.id) {
    chrome.tabs.sendMessage(tab.id, {
      type: MSG_TYPES.TRIGGER_SELECTION_TRANSLATE,
    }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case MSG_TYPES.LOOKUP_TEXT: {
        const res = await lookupText({
          text: msg.text,
          sl: msg.sl || 'auto',
          tl: msg.tl || 'vi',
        });
        if (res?.ok && res?.saved) {
          refreshSavedWordDetail(res)
            .then((updated) => { if (updated) syncSavedWordsWithServer().catch(() => {}); })
            .catch(() => {});
        }
        sendResponse(res);
        return;
      }

      case MSG_TYPES.TOGGLE_SAVE_WORD: {
        const res = await toggleSaveWord(msg.payload || {});
        if (res.ok) {
          syncSavedWordsWithServer().catch(() => {});
        }
        sendResponse(res);
        return;
      }

      case MSG_TYPES.DELETE_SAVED_WORD: {
        const res = await deleteSavedWordById(msg.wordId);
        if (res.ok) {
          syncSavedWordsWithServer().catch(() => {});
        }
        sendResponse(res);
        return;
      }

      case MSG_TYPES.COWDI_AUTH_TOKEN: {
        // Chỉ chấp nhận cầu nối token từ tab thuộc tên miền Cowdi hoặc localhost
        const senderUrl = sender?.tab?.url || '';
        const host = cleanDomain(senderUrl);
        const trusted =
          !sender?.tab ||
          host === 'cowdi.net' ||
          host.endsWith('.cowdi.net') ||
          host === 'cowdi.vn' ||
          host.endsWith('.cowdi.vn') ||
          host === 'localhost' ||
          host === '127.0.0.1';
        if (!trusted) {
          sendResponse({ ok: false, error: 'Untrusted origin' });
          return;
        }
        const res = await syncAuthFromWebBridge({
          token: msg.token || null,
          apiBase: msg.apiBase,
          webOrigin: msg.webOrigin,
        });
        sendResponse(res);
        return;
      }

      case MSG_TYPES.SYNC_NOW: {
        const syncRes = await syncSavedWordsWithServer({ forceFullPull: Boolean(msg.force) });
        const [savedWords, auth] = await Promise.all([
          getActiveSavedWordsList(),
          getAuthState(),
        ]);
        sendResponse({
          ok: Boolean(syncRes?.ok),
          syncError: syncRes?.error || null,
          savedWords,
          auth: {
            loggedIn: Boolean(auth.token),
            user: auth.user,
            webOrigin: auth.webOrigin,
            lastSyncAt: auth.lastSyncAt,
          },
        });
        return;
      }

      case MSG_TYPES.GET_STATE: {
        const [settings, savedWords, recent, auth, rawStore] = await Promise.all([
          getSettings(),
          getActiveSavedWordsList(),
          getRecentLookups(),
          getAuthState(),
          getSavedWordsStore(),
        ]);

        // Tự kích hoạt đồng bộ ngầm nếu đang đăng nhập và có mục chờ hoặc quá 60s chưa đồng bộ
        if (auth.token) {
          const hasPending = Object.values(rawStore.itemsByWordId).some(
            (x) => x?.syncStatus === 'pending'
          );
          const lastMs = auth.lastSyncAt ? new Date(auth.lastSyncAt).getTime() : 0;
          if (hasPending || Date.now() - lastMs > 60_000) {
            syncSavedWordsWithServer().catch(() => {});
          }
        }

        const currentDomain = cleanDomain(msg.url || msg.domain || '');
        const isDomainDisabled = currentDomain
          ? settings.disabledDomains.map(cleanDomain).includes(currentDomain)
          : false;

        sendResponse({
          ok: true,
          settings,
          savedWords,
          recent,
          auth: {
            loggedIn: Boolean(auth.token),
            user: auth.user,
            webOrigin: auth.webOrigin,
            lastSyncAt: auth.lastSyncAt,
          },
          currentDomain,
          isDomainDisabled,
        });
        return;
      }

      case MSG_TYPES.UPDATE_SETTINGS: {
        const settings = await updateSettings(msg.patch || {});
        sendResponse({ ok: true, settings });
        return;
      }

      case MSG_TYPES.TOGGLE_DOMAIN: {
        const settings = await toggleDomainDisabled(msg.domain || '');
        const domain = cleanDomain(msg.domain || '');
        const isDomainDisabled = domain
          ? settings.disabledDomains.map(cleanDomain).includes(domain)
          : false;
        sendResponse({ ok: true, settings, isDomainDisabled });
        return;
      }

      default:
        sendResponse({ ok: false, error: 'Unknown message type' });
    }
  })().catch((err) => {
    sendResponse({ ok: false, error: err?.message || 'Lỗi xử lý nền.' });
  });

  return true;
});

// Vẫn hỗ trợ song song externally_connectable nếu Web truyền trực tiếp
chrome.runtime.onMessageExternal?.addListener((msg, sender, sendResponse) => {
  if (msg?.type === MSG_TYPES.COWDI_AUTH_TOKEN) {
    syncAuthFromWebBridge({
      token: msg.token || null,
      apiBase: msg.apiBase,
      webOrigin: msg.webOrigin || (sender?.url ? new URL(sender.url).origin : null),
    })
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  return false;
});
