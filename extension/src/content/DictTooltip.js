// extension/src/content/DictTooltip.js
// Quản lý nút nổi & Thẻ dịch trong Shadow DOM (Dùng Logo Cowdi + SVG thuần, không emoji, chống XSS)

import { MSG_TYPES, WORD_STATUS_UI } from '../shared/constants.js';
import { buildSavedDetail } from '../shared/storage.js';
import { createSvgElement } from '../shared/icons.js';
import tooltipCss from './tooltip.css?inline';

export class DictTooltipController {
  constructor({ onLookupRequest, getVoiceAccent }) {
    this.onLookupRequest = onLookupRequest;
    this.getVoiceAccent = getVoiceAccent;
    this.hostEl = null;
    this.shadow = null;
    this.bubbleEl = null;
    this.cardEl = null;
    this.currentAudio = null;
    this.lastScrollY = 0;
  }

  getLogoUrl() {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
      return chrome.runtime.getURL('icons/icon-48.png');
    }
    return '';
  }

  createBrandLogo() {
    const url = this.getLogoUrl();
    if (url) {
      const img = document.createElement('img');
      img.className = 'cd-brand-logo';
      img.src = url;
      img.alt = 'Cowdi';
      return img;
    }
    return createSvgElement('bookmark', { size: 16 });
  }

  ensureShadowRoot() {
    if (this.hostEl && document.documentElement.contains(this.hostEl)) {
      return this.shadow;
    }
    this.hostEl = document.createElement('cowdi-dict-root');
    this.hostEl.style.all = 'initial';
    this.shadow = this.hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = tooltipCss;
    this.shadow.appendChild(styleEl);

    document.documentElement.appendChild(this.hostEl);
    return this.shadow;
  }

  isEventInside(event) {
    if (!this.hostEl) return false;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    return path.includes(this.hostEl);
  }

  hideBubble() {
    if (this.bubbleEl) {
      this.bubbleEl.remove();
      this.bubbleEl = null;
    }
  }

  hideCard() {
    if (this.cardEl) {
      this.cardEl.remove();
      this.cardEl = null;
    }
    this.stopSpeaking();
  }

  hideAll() {
    this.hideBubble();
    this.hideCard();
  }

  speak(text, rate = 0.95, audioUrl = '') {
    this.stopSpeaking();
    // Ưu tiên phát file ghi âm chuẩn từ điển nếu nghe tốc độ thường và có audioUrl
    if (audioUrl && rate >= 0.9 && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(audioUrl);
        audio.playbackRate = 1.0;
        this.currentAudio = audio;
        audio.play().catch(() => {
          this.speakViaWebSpeech(text, rate);
        });
        return;
      } catch {
        // fallback xuống Web Speech API
      }
    }
    this.speakViaWebSpeech(text, rate);
  }

  speakViaWebSpeech(text, rate = 0.95) {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = this.getVoiceAccent?.() || 'en-US';
      utter.rate = rate;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech error
    }
  }

  stopSpeaking() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }

  showSelectionBubble({ anchorRect, selectedText, contextSentence }) {
    this.hideAll();
    const root = this.ensureShadowRoot();
    this.lastScrollY = window.scrollY;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cd-bubble';
    btn.title = 'Dịch với Cowdi Dict (Alt+D)';
    btn.appendChild(this.createBrandLogo());

    const left = Math.min(
      window.innerWidth - 42,
      Math.max(8, Math.round(anchorRect.right + 6))
    );
    const top = Math.min(
      window.innerHeight - 42,
      Math.max(8, Math.round(anchorRect.bottom + 6))
    );
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;

    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.hideBubble();
      this.onLookupRequest({
        text: selectedText,
        anchorRect,
        contextSentence,
      });
    });

    root.appendChild(btn);
    this.bubbleEl = btn;
  }

  positionCard(card, anchorRect) {
    const cardWidth = Math.min(356, window.innerWidth - 24);
    let left = Math.round(anchorRect.left);
    if (left + cardWidth > window.innerWidth - 12) {
      left = window.innerWidth - cardWidth - 12;
    }
    left = Math.max(12, left);

    card.style.left = `${left}px`;
    const spaceBelow = window.innerHeight - anchorRect.bottom;
    if (spaceBelow >= 240 || anchorRect.top < 200) {
      card.style.top = `${Math.min(window.innerHeight - 80, Math.round(anchorRect.bottom + 8))}px`;
    } else {
      card.style.top = '12px';
      requestAnimationFrame(() => {
        if (!this.cardEl) return;
        const h = card.getBoundingClientRect().height;
        const flippedTop = Math.max(12, Math.round(anchorRect.top - h - 8));
        card.style.top = `${flippedTop}px`;
      });
    }
  }

  showLoadingCard({ text, anchorRect }) {
    this.hideAll();
    const root = this.ensureShadowRoot();
    this.lastScrollY = window.scrollY;

    const card = document.createElement('div');
    card.className = 'cd-card';

    const header = document.createElement('div');
    header.className = 'cd-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'cd-title-group';
    titleGroup.appendChild(this.createBrandLogo());

    const title = document.createElement('span');
    title.className = 'cd-word-title';
    title.textContent = text.length > 36 ? `${text.slice(0, 36)}…` : text;
    titleGroup.appendChild(title);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cd-btn-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.hideAll());

    header.append(titleGroup, closeBtn);

    const body = document.createElement('div');
    body.className = 'cd-body';
    const loading = document.createElement('div');
    loading.className = 'cd-loading';
    loading.textContent = 'Đang tra nghĩa...';
    body.appendChild(loading);

    card.append(header, body);
    root.appendChild(card);
    this.cardEl = card;
    this.positionCard(card, anchorRect);
  }

  setSaveButtonState(btn, isSaved) {
    btn.classList.toggle('is-saved', Boolean(isSaved));
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    btn.appendChild(
      isSaved
        ? createSvgElement('check', { size: 13 })
        : createSvgElement('star', { size: 13, filled: false })
    );
    const label = document.createElement('span');
    label.textContent = isSaved ? 'Đã lưu' : 'Lưu';
    btn.appendChild(label);
  }

  showResultCard({ response, anchorRect, contextSentence, autoSpeak }) {
    this.hideBubble();
    if (this.cardEl) {
      this.cardEl.remove();
      this.cardEl = null;
    }

    const root = this.ensureShadowRoot();
    this.lastScrollY = window.scrollY;

    const card = document.createElement('div');
    card.className = 'cd-card';

    if (!response?.ok || !response.result) {
      const header = document.createElement('div');
      header.className = 'cd-header';
      const titleGroup = document.createElement('div');
      titleGroup.className = 'cd-title-group';
      titleGroup.appendChild(this.createBrandLogo());
      const title = document.createElement('span');
      title.className = 'cd-word-title';
      title.textContent = 'Cowdi Dict';
      titleGroup.appendChild(title);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'cd-btn-close';
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', () => this.hideAll());
      header.append(titleGroup, closeBtn);

      const body = document.createElement('div');
      body.className = 'cd-body';
      const errEl = document.createElement('div');
      errEl.className = 'cd-error';
      errEl.textContent = response?.error || 'Không thể dịch văn bản này.';
      body.appendChild(errEl);

      card.append(header, body);
      root.appendChild(card);
      this.cardEl = card;
      this.positionCard(card, anchorRect);
      return;
    }

    const res = response.result;
    if (res.isWordMode) {
      this.buildWordCard(card, res, contextSentence);
      if (autoSpeak) {
        this.speak(res.cowdi?.word || res.q, 0.95, res.audioUrl);
      }
    } else {
      this.buildSentenceCard(card, res);
    }

    root.appendChild(card);
    this.cardEl = card;
    this.positionCard(card, anchorRect);
  }

  buildWordCard(card, res, contextSentence) {
    const header = document.createElement('div');
    header.className = 'cd-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'cd-title-group';
    titleGroup.appendChild(this.createBrandLogo());

    const title = document.createElement('span');
    title.className = 'cd-word-title';
    const rawLower = String(res.q || '').trim().toLowerCase();
    if (res.lemma && res.lemma !== rawLower) {
      title.textContent = `${res.q} `;
      const arrow = document.createElement('span');
      arrow.className = 'cd-lemma-arrow';
      arrow.textContent = `→ ${res.lemma}`;
      title.appendChild(arrow);
    } else {
      title.textContent = res.cowdi?.word || res.q;
    }
    titleGroup.appendChild(title);

    const actions = document.createElement('div');
    actions.className = 'cd-actions';

    if (res.wordStatus && WORD_STATUS_UI[res.wordStatus]) {
      const st = WORD_STATUS_UI[res.wordStatus];
      const pill = document.createElement('span');
      pill.className = 'cd-status-pill';
      const dot = document.createElement('span');
      dot.className = 'cd-status-dot';
      dot.style.backgroundColor = st.color;
      const lbl = document.createElement('span');
      lbl.textContent = st.label;
      pill.append(dot, lbl);
      actions.appendChild(pill);
    }

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'cd-btn cd-btn-save';
    this.setSaveButtonState(saveBtn, Boolean(res.saved));

    saveBtn.addEventListener('click', async () => {
      const primaryPos = res.definitions?.[0]?.pos || '';
      const primaryMeaning = res.cowdi?.meaningVi || res.translatedText;

      const reply = await chrome.runtime.sendMessage({
        type: MSG_TYPES.TOGGLE_SAVE_WORD,
        payload: {
          wordId: res.lemma || res.q,
          word: res.cowdi?.word || res.lemma || res.q,
          phonetic: res.phonetic || '',
          pos: primaryPos,
          meaningVi: primaryMeaning,
          contextSentence:
            contextSentence ||
            res.cowdi?.example ||
            res.definitions?.[0]?.example ||
            '',
          detail: buildSavedDetail(res),
          sourceDomain: window.location.hostname,
          sourceTitle: document.title,
        },
      });

      if (reply?.ok) {
        this.setSaveButtonState(saveBtn, Boolean(reply.saved));
      } else if (reply?.error) {
        saveBtn.title = reply.error;
      }
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cd-btn-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.hideAll());

    actions.append(saveBtn, closeBtn);
    header.append(titleGroup, actions);

    // Hàng phiên âm IPA + nút Nghe / Chậm (SVG thuần)
    const phoneticRow = document.createElement('div');
    phoneticRow.className = 'cd-phonetic-row';

    if (res.phonetic) {
      const ph = document.createElement('span');
      ph.className = 'cd-phonetic';
      ph.textContent = res.phonetic;
      phoneticRow.appendChild(ph);
    }

    const speakTarget = res.cowdi?.word || res.lemma || res.q;
    const normalSpeakBtn = document.createElement('button');
    normalSpeakBtn.type = 'button';
    normalSpeakBtn.className = 'cd-audio-btn';
    normalSpeakBtn.title = 'Nghe phát âm chuẩn';
    normalSpeakBtn.appendChild(createSvgElement('volume', { size: 13 }));
    const normalLbl = document.createElement('span');
    normalLbl.textContent = 'Nghe';
    normalSpeakBtn.appendChild(normalLbl);
    normalSpeakBtn.addEventListener('click', () =>
      this.speak(speakTarget, 0.95, res.audioUrl)
    );

    const slowSpeakBtn = document.createElement('button');
    slowSpeakBtn.type = 'button';
    slowSpeakBtn.className = 'cd-audio-btn';
    slowSpeakBtn.title = 'Nghe tốc độ chậm (0.55x)';
    slowSpeakBtn.appendChild(createSvgElement('slow', { size: 13 }));
    const slowLbl = document.createElement('span');
    slowLbl.textContent = 'Chậm';
    slowSpeakBtn.appendChild(slowLbl);
    slowSpeakBtn.addEventListener('click', () => this.speak(speakTarget, 0.55, ''));

    phoneticRow.append(normalSpeakBtn, slowSpeakBtn);

    // Thân nghĩa hiện đại + Định nghĩa từ điển chuẩn + Mẹo nhớ Cowdi
    const body = document.createElement('div');
    body.className = 'cd-body';

    const mainMeaning = document.createElement('div');
    mainMeaning.className = 'cd-main-meaning';
    mainMeaning.textContent = res.cowdi?.meaningVi || res.translatedText;
    body.appendChild(mainMeaning);

    if (Array.isArray(res.altMeanings) && res.altMeanings.length > 0) {
      const altEl = document.createElement('div');
      altEl.className = 'cd-alt-meanings';
      const strong = document.createElement('strong');
      strong.textContent = 'Nghĩa khác: ';
      const span = document.createElement('span');
      span.textContent = res.altMeanings.join(', ');
      altEl.append(strong, span);
      body.appendChild(altEl);
    }

    if (Array.isArray(res.definitions) && res.definitions.length > 0) {
      const defsList = document.createElement('div');
      defsList.className = 'cd-defs-list';

      for (const def of res.definitions) {
        const item = document.createElement('div');
        item.className = 'cd-def-item';

        const line = document.createElement('div');
        line.className = 'cd-def-line';
        const badge = document.createElement('span');
        badge.className = 'cd-pos-badge';
        badge.textContent = def.pos;
        const text = document.createElement('span');
        text.textContent = def.vi;
        line.append(badge, text);
        item.appendChild(line);

        if (def.example) {
          const ex = document.createElement('div');
          ex.className = 'cd-def-example';
          ex.textContent = `"${def.example}"`;
          item.appendChild(ex);
        }

        defsList.appendChild(item);
      }

      body.appendChild(defsList);
    }

    // Hộp Mẹo nhớ & Ví dụ từ bài học Cowdi
    if (res.cowdi?.matched && (res.cowdi.memoryTip || res.cowdi.example)) {
      const tipBox = document.createElement('div');
      tipBox.className = 'cd-cowdi-tip';

      const tipHead = document.createElement('div');
      tipHead.className = 'cd-cowdi-tip-header';

      const tipTitle = document.createElement('span');
      tipTitle.className = 'cd-cowdi-tip-title';
      tipTitle.appendChild(createSvgElement('bulb', { size: 13 }));
      const tipTitleTxt = document.createElement('span');
      tipTitleTxt.textContent = res.cowdi.memoryTip ? 'Mẹo nhớ Cowdi' : 'Từ vựng Cowdi';
      tipTitle.appendChild(tipTitleTxt);
      tipHead.appendChild(tipTitle);

      if (res.cowdi.topicVi) {
        const tp = document.createElement('span');
        tp.className = 'cd-cowdi-tip-topic';
        tp.textContent = res.cowdi.topicVi;
        tipHead.appendChild(tp);
      }
      tipBox.appendChild(tipHead);

      if (res.cowdi.memoryTip) {
        const tipText = document.createElement('div');
        tipText.className = 'cd-cowdi-tip-text';
        tipText.textContent = res.cowdi.memoryTip;
        tipBox.appendChild(tipText);
      }

      if (res.cowdi.example) {
        const exText = document.createElement('div');
        exText.className = 'cd-cowdi-example';
        exText.textContent = res.cowdi.exampleVi
          ? `"${res.cowdi.example}" — ${res.cowdi.exampleVi}`
          : `"${res.cowdi.example}"`;
        tipBox.appendChild(exText);
      }

      body.appendChild(tipBox);
    }

    if (res.offlineNotice) {
      const note = document.createElement('div');
      note.className = 'cd-offline-note';
      note.textContent = 'Đang ngoại tuyến — hiển thị từ điển Cowdi có sẵn';
      body.appendChild(note);
    }

    card.append(header, phoneticRow, body);
  }

  buildSentenceCard(card, res) {
    const header = document.createElement('div');
    header.className = 'cd-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'cd-title-group';
    titleGroup.appendChild(this.createBrandLogo());
    const title = document.createElement('span');
    title.className = 'cd-word-title';
    title.textContent = 'Bản dịch tiếng Việt';
    titleGroup.appendChild(title);

    const actions = document.createElement('div');
    actions.className = 'cd-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'cd-btn';
    const setCopyLabel = (copied) => {
      while (copyBtn.firstChild) copyBtn.removeChild(copyBtn.firstChild);
      copyBtn.appendChild(createSvgElement(copied ? 'check' : 'copy', { size: 13 }));
      const s = document.createElement('span');
      s.textContent = copied ? 'Đã chép' : 'Sao chép';
      copyBtn.appendChild(s);
    };
    setCopyLabel(false);

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(res.translatedText || '');
        setCopyLabel(true);
        setTimeout(() => setCopyLabel(false), 1500);
      } catch {
        // ignore clipboard denial
      }
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cd-btn-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.hideAll());

    actions.append(copyBtn, closeBtn);
    header.append(titleGroup, actions);

    const body = document.createElement('div');
    body.className = 'cd-body';

    const mainMeaning = document.createElement('div');
    mainMeaning.className = 'cd-main-meaning';
    mainMeaning.style.fontWeight = '500';
    mainMeaning.style.fontSize = '14.5px';
    mainMeaning.textContent = res.translatedText;
    body.appendChild(mainMeaning);

    const listenRow = document.createElement('div');
    const speakSentenceBtn = document.createElement('button');
    speakSentenceBtn.type = 'button';
    speakSentenceBtn.className = 'cd-audio-btn';
    speakSentenceBtn.appendChild(createSvgElement('volume', { size: 13 }));
    const listenTxt = document.createElement('span');
    listenTxt.textContent = 'Nghe câu gốc';
    speakSentenceBtn.appendChild(listenTxt);
    speakSentenceBtn.addEventListener('click', () => this.speak(res.q, 0.92, ''));
    listenRow.appendChild(speakSentenceBtn);
    body.appendChild(listenRow);

    if (Array.isArray(res.sentenceChips) && res.sentenceChips.length > 0) {
      const chipsSec = document.createElement('div');
      chipsSec.className = 'cd-chips-section';

      const lbl = document.createElement('div');
      lbl.className = 'cd-chips-label';
      lbl.textContent = 'Từ vựng Cowdi trong câu (bấm để lưu):';
      chipsSec.appendChild(lbl);

      const wrap = document.createElement('div');
      wrap.className = 'cd-chips-wrap';

      for (const chip of res.sentenceChips) {
        const chipBtn = document.createElement('button');
        chipBtn.type = 'button';
        chipBtn.className = 'cd-chip';
        chipBtn.textContent = `+ ${chip.word}: ${chip.meaningVi}`;
        chipBtn.addEventListener('click', async () => {
          const reply = await chrome.runtime.sendMessage({
            type: MSG_TYPES.TOGGLE_SAVE_WORD,
            payload: {
              wordId: chip.wordId,
              word: chip.word,
              phonetic: chip.phonetic,
              meaningVi: chip.meaningVi,
              contextSentence: res.q,
              sourceDomain: window.location.hostname,
              sourceTitle: document.title,
            },
          });
          if (reply?.ok) {
            chipBtn.classList.toggle('is-saved', Boolean(reply.saved));
            chipBtn.textContent = reply.saved
              ? `${chip.word}: đã lưu`
              : `+ ${chip.word}: ${chip.meaningVi}`;
          }
        });
        wrap.appendChild(chipBtn);
      }

      chipsSec.appendChild(wrap);
      body.appendChild(chipsSec);
    }

    card.append(header, body);
  }
}
