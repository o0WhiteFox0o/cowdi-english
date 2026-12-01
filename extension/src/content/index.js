// extension/src/content/index.js
// Content Script — Lắng nghe Double-click, Bôi đen văn bản (kể cả Textarea / Shadow DOM / SPA), Phím tắt Alt+D

import { DEFAULT_SETTINGS, LIMITS, MSG_TYPES, STORAGE_KEYS } from '../shared/constants.js';
import { cleanDomain } from '../shared/storage.js';
import { DictTooltipController } from './DictTooltip.js';

// Chống khởi tạo trùng lặp khi vừa tiêm tự động qua chrome.scripting vừa khai báo manifest
if (!window.__COWDI_DICT_LOADED__) {
  window.__COWDI_DICT_LOADED__ = true;
  initCowdiDictContent();
}

function initCowdiDictContent() {
  let currentSettings = { ...DEFAULT_SETTINGS };
  let mouseUpTimer = null;

  const currentHost = cleanDomain(window.location.hostname);

  function isExtensionActiveOnPage() {
    if (!currentSettings.enabled) return false;
    if (!currentHost) return true;
    const disabled = (currentSettings.disabledDomains || []).map(cleanDomain);
    return !disabled.includes(currentHost);
  }

  /** Lấy phần tử thực sự dưới con trỏ (kể cả bên trong open Shadow DOM của trang web) */
  function getDeepTarget(event) {
    const path = typeof event?.composedPath === 'function' ? event.composedPath() : [];
    return (path[0] instanceof Element ? path[0] : null) || (event?.target instanceof Element ? event.target : null);
  }

  /** Tuyệt đối bỏ qua ô nhập mật khẩu */
  function isPasswordInput(el) {
    return el instanceof HTMLInputElement && String(el.type || '').toLowerCase() === 'password';
  }

  /** Kiểm tra xem người dùng có đang thao tác trong vùng soạn thảo văn bản không */
  function isEditableElement(el) {
    if (!el || !(el instanceof Element)) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return Boolean(el.closest('input, textarea, [contenteditable="true"], [contenteditable=""]'));
  }

  function makeFallbackMouseRect(mouseEvent) {
    const x = typeof mouseEvent?.clientX === 'number' ? mouseEvent.clientX : window.innerWidth / 2;
    const y = typeof mouseEvent?.clientY === 'number' ? mouseEvent.clientY : 100;
    return {
      left: Math.max(8, x - 12),
      right: Math.min(window.innerWidth - 8, x + 12),
      top: Math.max(8, y - 14),
      bottom: Math.min(window.innerHeight - 8, y + 14),
      width: 24,
      height: 28,
    };
  }

  /** Tách câu ngữ cảnh từ chuỗi văn bản lớn chứa từ đang chọn */
  function pickSentenceContaining(fullText, selected) {
    const cleanFull = String(fullText || '').replace(/\s+/g, ' ').trim();
    const cleanSel = String(selected || '').trim();
    if (!cleanFull || !cleanSel) return '';
    const sentences = cleanFull.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleanFull];
    const lowerSel = cleanSel.toLowerCase();
    for (const s of sentences) {
      const trimmed = s.trim();
      if (trimmed.toLowerCase().includes(lowerSel) && trimmed.length >= cleanSel.length) {
        return trimmed.slice(0, LIMITS.MAX_CONTEXT_SENTENCE_CHARS);
      }
    }
    return cleanFull.slice(0, LIMITS.MAX_CONTEXT_SENTENCE_CHARS);
  }

  /** Rút trích câu ngữ cảnh chứa vùng từ đang chọn từ DOM */
  function extractContextSentence(selection) {
    try {
      const anchorNode = selection?.anchorNode;
      if (!anchorNode) return '';
      const containerEl =
        anchorNode.nodeType === Node.TEXT_NODE ? anchorNode.parentElement : anchorNode;
      const blockEl =
        containerEl?.closest?.('p, li, blockquote, h1, h2, h3, h4, td, article, div') ||
        containerEl;
      return pickSentenceContaining(blockEl?.textContent, selection.toString());
    } catch {
      return '';
    }
  }

  /**
   * Đọc văn bản đang bôi đen từ:
   * 1) Ô <textarea> / <input> văn bản (như khung nguồn Google Translate)
   * 2) Open Shadow DOM của các ứng dụng SPA hiện đại (Google AI Studio, Lit...)
   * 3) window.getSelection() tiêu chuẩn
   */
  function getSelectionInfo(mouseEvent) {
    const deepTarget = getDeepTarget(mouseEvent);
    if (isPasswordInput(deepTarget) || isPasswordInput(document.activeElement)) {
      return null;
    }

    // Trường hợp 1: Bôi đen bên trong <textarea> hoặc <input> văn bản
    const activeEl =
      deepTarget instanceof HTMLTextAreaElement || deepTarget instanceof HTMLInputElement
        ? deepTarget
        : document.activeElement;

    if (
      (activeEl instanceof HTMLTextAreaElement || activeEl instanceof HTMLInputElement) &&
      !isPasswordInput(activeEl) &&
      typeof activeEl.selectionStart === 'number' &&
      typeof activeEl.selectionEnd === 'number' &&
      activeEl.selectionEnd > activeEl.selectionStart
    ) {
      const rawText = activeEl.value
        .slice(activeEl.selectionStart, activeEl.selectionEnd)
        .trim()
        .replace(/\s+/g, ' ');
      if (rawText && rawText.length <= LIMITS.MAX_QUERY_CHARS && /[a-zA-ZÀ-ỹ]/.test(rawText)) {
        return {
          text: rawText,
          rect: makeFallbackMouseRect(mouseEvent),
          contextSentence: pickSentenceContaining(activeEl.value, rawText),
          inEditable: true,
        };
      }
    }

    // Trường hợp 2: Selection trong ShadowRoot (nếu trình duyệt hỗ trợ) hoặc window.getSelection()
    let sel = null;
    const rootNode = deepTarget?.getRootNode?.();
    if (rootNode && rootNode !== document && typeof rootNode.getSelection === 'function') {
      sel = rootNode.getSelection();
    }
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      sel = window.getSelection();
    }
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;

    const rawText = sel.toString().trim().replace(/\s+/g, ' ');
    if (!rawText || rawText.length > LIMITS.MAX_QUERY_CHARS) return null;
    if (!/[a-zA-ZÀ-ỹ]/.test(rawText)) return null;

    let rect = null;
    try {
      const range = sel.getRangeAt(0);
      const r = range.getBoundingClientRect();
      if (r && (r.width > 0 || r.height > 0)) {
        rect = r;
      }
    } catch {
      // ignore range rect error
    }

    return {
      text: rawText,
      rect: rect || makeFallbackMouseRect(mouseEvent),
      contextSentence: extractContextSentence(sel),
      inEditable: isEditableElement(deepTarget),
    };
  }

  const tooltip = new DictTooltipController({
    getVoiceAccent: () => currentSettings.voiceAccent || 'en-US',
    onLookupRequest: async ({ text, anchorRect, contextSentence }) => {
      tooltip.showLoadingCard({ text, anchorRect });
      try {
        const response = await chrome.runtime.sendMessage({
          type: MSG_TYPES.LOOKUP_TEXT,
          text,
          sl: 'auto',
          tl: currentSettings.targetLang || 'vi',
        });
        tooltip.showResultCard({
          response,
          anchorRect,
          contextSentence,
          autoSpeak: Boolean(currentSettings.autoSpeak),
        });
      } catch {
        tooltip.showResultCard({
          response: {
            ok: false,
            error: 'Tiện ích vừa được cập nhật. Hãy bấm F5 tải lại trang này để tiếp tục dùng.',
          },
          anchorRect,
          contextSentence,
          autoSpeak: false,
        });
      }
    },
  });

  // Nạp cấu hình ban đầu từ chrome.storage.local
  chrome.storage?.local?.get([STORAGE_KEYS.SETTINGS], (res) => {
    if (res?.[STORAGE_KEYS.SETTINGS]) {
      currentSettings = { ...DEFAULT_SETTINGS, ...res[STORAGE_KEYS.SETTINGS] };
    }
  });

  // Lắng nghe thay đổi cấu hình trực tiếp từ Popup mà không cần reload trang
  chrome.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[STORAGE_KEYS.SETTINGS]?.newValue) {
      currentSettings = { ...DEFAULT_SETTINGS, ...changes[STORAGE_KEYS.SETTINGS].newValue };
      if (!isExtensionActiveOnPage()) {
        tooltip.hideAll();
      }
    }
  });

  // Dùng Capture Phase ({ capture: true }) để không bị SPA ngoài chặn bằng stopPropagation()

  // 1. Double-click: dịch nhanh 1 từ tiếng Anh
  window.addEventListener(
    'dblclick',
    (e) => {
      if (!isExtensionActiveOnPage() || tooltip.isEventInside(e)) return;

      clearTimeout(mouseUpTimer);
      setTimeout(() => {
        const info = getSelectionInfo(e);
        if (!info) return;

        // Nếu đang ở trong ô soạn thảo (<textarea>, contenteditable): chỉ hiện nút nổi nhỏ để không cản gõ phím
        if (info.inEditable) {
          if (currentSettings.selectionBubble) {
            tooltip.showSelectionBubble({
              anchorRect: info.rect,
              selectedText: info.text,
              contextSentence: info.contextSentence,
            });
          }
          return;
        }

        if (currentSettings.dblClickWord && /^[a-zA-Z][a-zA-Z'\-]{0,31}$/.test(info.text)) {
          tooltip.onLookupRequest({
            text: info.text,
            anchorRect: info.rect,
            contextSentence: info.contextSentence,
          });
        }
      }, 20);
    },
    { capture: true }
  );

  // 2. Bôi đen văn bản (mouseup): hiện nút nổi 28×28 px sau 150ms
  window.addEventListener(
    'mouseup',
    (e) => {
      if (tooltip.isEventInside(e) || !isExtensionActiveOnPage()) return;

      clearTimeout(mouseUpTimer);
      mouseUpTimer = setTimeout(() => {
        if (tooltip.cardEl) return;

        const info = getSelectionInfo(e);
        if (!info) return;

        const isSingleWord = /^[a-zA-Z][a-zA-Z'\-]{0,31}$/.test(info.text);
        if (
          currentSettings.selectionBubble &&
          (info.inEditable || !isSingleWord || !currentSettings.dblClickWord)
        ) {
          tooltip.showSelectionBubble({
            anchorRect: info.rect,
            selectedText: info.text,
            contextSentence: info.contextSentence,
          });
        }
      }, 150);
    },
    { capture: true }
  );

  // 3. Đóng thẻ khi click ra ngoài, gõ phím hoặc nhấn Esc
  window.addEventListener(
    'mousedown',
    (e) => {
      if (!tooltip.isEventInside(e)) {
        tooltip.hideAll();
      }
    },
    { capture: true }
  );

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        tooltip.hideAll();
        return;
      }
      // Phím tắt Alt + D dịch ngay kể cả trong ô nhập liệu
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyD') {
        if (!isExtensionActiveOnPage()) return;
        const info = getSelectionInfo(e);
        if (info) {
          e.preventDefault();
          tooltip.onLookupRequest({
            text: info.text,
            anchorRect: info.rect,
            contextSentence: info.contextSentence,
          });
        }
        return;
      }
      // Nếu người dùng bắt đầu gõ chữ trong ô soạn thảo thì tự ẩn nút nổi cho đỡ vướng
      if (tooltip.bubbleEl && !e.altKey && !e.ctrlKey && !e.metaKey && e.key.length === 1) {
        tooltip.hideBubble();
      }
    },
    { capture: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      if (!tooltip.bubbleEl && !tooltip.cardEl) return;
      if (Math.abs(window.scrollY - tooltip.lastScrollY) > 160) {
        tooltip.hideAll();
      }
    },
    { passive: true }
  );

  // 4. Nhận lệnh dịch từ Context Menu chuột phải hoặc chrome.commands
  chrome.runtime?.onMessage?.addListener((msg) => {
    if (msg?.type === MSG_TYPES.TRIGGER_SELECTION_TRANSLATE) {
      const info = getSelectionInfo(null);
      if (info) {
        tooltip.onLookupRequest({
          text: msg.text || info.text,
          anchorRect: info.rect,
          contextSentence: info.contextSentence,
        });
      } else if (msg.text) {
        tooltip.onLookupRequest({
          text: msg.text,
          anchorRect: makeFallbackMouseRect(null),
          contextSentence: '',
        });
      }
    }
  });

  // 5. Cầu nối đăng nhập tự động trên tên miền Cowdi (không phụ thuộc EXTENSION_ID cứng)
  setupCowdiWebAuthBridge();
}

function setupCowdiWebAuthBridge() {
  const host = window.location.hostname.toLowerCase();
  const isCowdiDomain =
    host === 'cowdi.net' ||
    host.endsWith('.cowdi.net') ||
    host === 'cowdi.vn' ||
    host.endsWith('.cowdi.vn') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  if (!isCowdiDomain) return;

  const relayAuthToBackground = () => {
    try {
      const datasetApi = document.documentElement?.dataset?.cowdiApi || '';
      const token = window.localStorage.getItem('cowdi_jwt');
      // Trên localhost, chỉ đồng bộ khi thực sự là ứng dụng Cowdi (có dataset.cowdiApi hoặc khóa cowdi_jwt)
      if ((host === 'localhost' || host === '127.0.0.1') && !datasetApi && token === null) {
        return;
      }
      const apiBase =
        datasetApi ||
        (host === 'localhost' || host === '127.0.0.1'
          ? 'http://localhost:3001'
          : window.location.origin);

      chrome.runtime
        ?.sendMessage({
          type: MSG_TYPES.COWDI_AUTH_TOKEN,
          token: token || null,
          apiBase,
          webOrigin: window.location.origin,
        })
        .catch(() => {});
    } catch {
      // ignore storage restriction
    }
  };

  // Kiểm tra lúc trang vừa tải xong & sau 800ms (chờ React AuthProvider gắn dataset.cowdiApi)
  relayAuthToBackground();
  setTimeout(relayAuthToBackground, 800);

  window.addEventListener('cowdi:auth-sync', relayAuthToBackground);
  window.addEventListener('storage', (e) => {
    if (e.key === 'cowdi_jwt') relayAuthToBackground();
  });
}
