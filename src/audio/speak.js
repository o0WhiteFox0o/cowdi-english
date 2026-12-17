// src/audio/speak.js — Hàm đọc thống nhất (GEMINI-VOICE-HOWLER-KOKORO v1.0 §5 + Addendum v1.1 §3.2–3.4).
// PR-A2a: CHỈ có nhánh speechSynthesis, không đổi hành vi so với các helper cũ.
// PR-A2b sẽ thêm nhánh file Kokoro (Howl) khi cờ `voice_files` bật và `scope` có chỉ mục.
//
// Luật (N1): đây là nơi DUY NHẤT trong src/ được chạm vào speechSynthesis / SpeechSynthesisUtterance / getVoices.
// Luật gọi: truyền NGUYÊN giá trị trường dữ liệu (word, example, audioText…). Mọi làm sạch nằm trong shared/voice-text.js.

import { voiceText } from '../../shared/voice-text.js';
import { wordAudioKey, sentenceAudioKey } from '../../shared/audio-key.js';
import { AUDIO_MANIFEST as audioManifest } from '../../shared/audio-manifest.js';

const WORD_AUDIO_SET = new Set(audioManifest?.words || []);
const WORD_SLOW_AUDIO_SET = new Set(audioManifest?.wordsSlow || []);
const SENT_AUDIO_SET = new Set(audioManifest?.sentences || []);
const READING_AUDIO_SET = new Set(audioManifest?.readings || []);

const LANG_BCP = { en: 'en-US', vi: 'vi-VN' };
const VN_RE = /[ăâđêôơưĂÂĐÊÔƠƯáàảãạÁÀẢÃẠắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/;

// §2.2 (GEMINI-MULTI-DEVICE v1.1): Tắt đọc tiếng Việt bằng giọng máy (tránh giọng chị miền Bắc trên iPhone)
export const VI_TTS_ENABLED = false;

let token = 0;                 // tăng mỗi lần speak/stop → hàng đợi cũ tự dừng
let currentUtterance = null;   // giữ tham chiếu: Chrome có thể GC utterance và không bắn onend
let currentAudio = null;       // HTML5 Audio đang phát file giọng chuẩn Cowdi (Chirp 3 HD)
let sharedAudioEl = null;      // Phần tử Audio dùng chung (unlock 1 lần trên iOS Safari/PWA)
let iosAudioUnlocked = false;

function getSharedAudio() {
  if (typeof Audio === 'undefined') return null;
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = 'auto';
    sharedAudioEl.playsInline = true;
  }
  return sharedAudioEl;
}

// iOS Safari / PWA yêu cầu mở khóa HTMLAudioElement ngay trong cử chỉ chạm đầu tiên của người dùng
if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
  const unlockOnce = () => {
    if (iosAudioUnlocked) return;
    iosAudioUnlocked = true;
    try {
      const a = getSharedAudio();
      if (a && a.paused && !a.src) {
        // Silent 1-frame WAV (44 bytes) để mở khóa autoplay cho toàn phiên iOS PWA
        a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => { try { a.pause(); a.currentTime = 0; } catch {} }).catch(() => {});
        }
      }
    } catch { /* bỏ qua */ }
    window.removeEventListener('touchstart', unlockOnce, true);
    window.removeEventListener('pointerdown', unlockOnce, true);
    window.removeEventListener('click', unlockOnce, true);
  };
  window.addEventListener('touchstart', unlockOnce, { capture: true, passive: true });
  window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
  window.addEventListener('click', unlockOnce, { capture: true, passive: true });
}

export function resolveAudioFileUrl(cleanText, { slow = false } = {}) {
  if (!cleanText) return null;
  const wk = wordAudioKey(cleanText);
  if (wk) {
    if (slow && WORD_SLOW_AUDIO_SET.has(wk)) return { url: `/audio/words-slow/${wk}.mp3`, nativeSlow: true };
    if (WORD_AUDIO_SET.has(wk)) return { url: `/audio/words/${wk}.mp3`, nativeSlow: false };
  }
  const sk = sentenceAudioKey(cleanText);
  if (sk && SENT_AUDIO_SET.has(sk)) return { url: `/audio/sentences/${sk}.mp3`, nativeSlow: false };
  return null;
}

export function resolveReadingAudioUrl(lessonId, { slow = false } = {}) {
  if (!lessonId || !READING_AUDIO_SET.has(lessonId)) return null;
  return slow ? `/audio/readings/${lessonId}@slow.mp3` : `/audio/readings/${lessonId}.mp3`;
}

export async function playReadingAudio(lessonId, { slow = false, onStart, onEnd } = {}) {
  const url = resolveReadingAudioUrl(lessonId, { slow });
  if (!url) return false;
  token += 1;
  const myToken = token;
  if (ttsSupported()) {
    try { synth().cancel(); } catch { /* bỏ qua */ }
  }
  const status = await playAudioFile(url, {
    rate: 1.0,
    slow: false,
    nativeSlow: true,
    onStart,
    onEnd,
    eagerStart: true,
    myToken,
  });
  if (status === 'played') {
    reportTtsVoiceOnce('en-US-Studio-O', 'en-US');
    return true;
  }
  return status === 'blocked';
}

function stopAudioFile() {
  if (!currentAudio) return;
  try {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio.onended = null;
    currentAudio.onerror = null;
  } catch { /* bỏ qua */ }
  currentAudio = null;
}

function playAudioFile(url, { rate = 0.85, slow = false, nativeSlow = false, onStart, onEnd, eagerStart = false, myToken }) {
  const a = getSharedAudio();
  if (!a) return Promise.resolve('error');
  return new Promise((resolve) => {
    let settled = false;
    const finish = (status) => {
      if (settled) return;
      settled = true;
      if (status === 'played' || status === 'blocked') onEnd?.();
      resolve(status);
    };
    try {
      stopAudioFile();
      a.src = url;
      a.load();
      // Khóa playbackRate = 1.0 trên file đã render sẵn để tránh rè/méo tiếng của time-stretcher trên iOS Safari!
      // Chỉ giảm nhẹ 0.84x cho câu chưa có bản slow gốc khi người dùng chủ động bấm nút chậm.
      const wantSlow = slow || Number(rate) < 0.72;
      a.playbackRate = (!nativeSlow && wantSlow) ? 0.84 : 1.0;
      currentAudio = a;
      a.onended = () => {
        if (currentAudio === a) currentAudio = null;
        finish('played');
      };
      a.onerror = () => {
        if (currentAudio === a) currentAudio = null;
        finish('error');
      };
      if (eagerStart) onStart?.();
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (myToken !== token) { stopAudioFile(); finish('played'); return; }
          if (!eagerStart) onStart?.();
        }).catch((err) => {
          if (currentAudio === a) currentAudio = null;
          // Nếu bị iOS chặn autoplay (NotAllowedError) → KHÔNG rơi về giọng máy speechSynthesis!
          const isBlocked = err?.name === 'NotAllowedError' || err?.name === 'AbortError';
          finish(isBlocked ? 'blocked' : 'error');
        });
      } else if (!eagerStart) {
        onStart?.();
      }
    } catch {
      finish('error');
    }
  });
}

/* ── Khả năng của thiết bị ─────────────────────────────────────────── */

export function ttsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function synth() {
  return window.speechSynthesis;
}

export function getVoices() {
  if (!ttsSupported()) return [];
  try { return synth().getVoices() || []; } catch { return []; }
}

const normLang = (l) => String(l || '').toLowerCase().replace('_', '-'); // Android có thể trả 'vi_VN'

/** Máy có giọng của ngôn ngữ `lang` ('en' | 'vi' | 'en-US'…) không. */
export function hasVoice(lang) {
  const prefix = normLang(lang).slice(0, 2);
  if (!prefix) return false;
  return getVoices().some((v) => v?.lang && normLang(v.lang).startsWith(prefix));
}

/**
 * Chọn giọng cho ngôn ngữ không phải tiếng Anh (V4/F2: tiếng Việt).
 * @returns {SpeechSynthesisVoice|null|undefined}
 *   giọng tìm được · null = danh sách giọng đã nạp mà KHÔNG có giọng này (không đọc, tránh giọng Tây đọc tiếng Việt)
 *   · undefined = danh sách giọng chưa nạp (Chrome nạp bất đồng bộ) → để trình duyệt tự chọn theo lang
 */
export function pickVoice(bcp) {
  const voices = getVoices();
  if (!voices.length) return undefined;
  const want = normLang(bcp);
  const prefix = want.slice(0, 2);
  return voices.find((v) => normLang(v?.lang) === want)
    || voices.find((v) => normLang(v?.lang).startsWith(prefix))
    || null;
}

/* ── Chọn giọng tiếng Anh (GEMINI-VOICE-IPHONE-FIX v1.0) ─────────────
 * Trước đây tiếng Anh chỉ đặt u.lang, KHÔNG đặt u.voice. Trên iPhone để ngôn ngữ máy là
 * tiếng Việt, Safari có thể bỏ qua lang và đọc bằng giọng mặc định của máy (giọng Việt) →
 * "giọng nữ, khó nghe, đọc sai từ". Nếu chọn bừa giọng tiếng Anh đầu danh sách thì lại dính
 * giọng vui (Albert, Bubbles, Zarvox…) hoặc giọng Eloquence (Eddy, Flo, Grandma…) rất máy.
 * → Luôn chọn giọng cụ thể theo danh sách ưu tiên, chặn danh sách giọng xấu.
 */
export const EN_VOICE_BLOCK = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
export const EN_VOICE_PREFER = [
  'samantha', 'ava', 'allison', 'susan', 'zoe', 'nicky', 'evan', 'tom', 'alex',
  'google us english', 'microsoft aria', 'microsoft jenny', 'microsoft guy',
  'daniel', 'serena', 'kate', 'martha', 'google uk english female', 'karen', 'moira', 'tessa',
];
export const EN_VOICE_OVERRIDE_KEY = 'cowdi.voice.en';

function readOverride() {
  try { return window.localStorage?.getItem(EN_VOICE_OVERRIDE_KEY) || ''; } catch { return ''; }
}

/** Điểm của một giọng tiếng Anh. -1 = không dùng. */
export function scoreEnglishVoice(v) {
  const lang = normLang(v?.lang);
  const name = String(v?.name || '').toLowerCase();
  if (!lang.startsWith('en') || EN_VOICE_BLOCK.test(name)) return -1;
  let score = 10;
  const idx = EN_VOICE_PREFER.findIndex((p) => name.startsWith(p) || name.includes(p));
  if (idx >= 0) score += 100 - idx;                       // trong danh sách ưu tiên
  if (/premium|enhanced|natural|neural/.test(name)) score += 20; // bản chất lượng cao
  if (lang === 'en-us') score += 8;                         // học sinh VN học giọng Mỹ (SGK)
  else if (lang === 'en-gb') score += 4;
  if (v.localService) score += 2;                           // đọc được khi mạng yếu
  return score;
}

// ── P2 §5.2: Ghi nhận giọng thực tế + mã bản build 1 lần/phiên ────────────
let ttsVoiceLogged = false;
const TTS_VOICE_LOG_KEY = 'cowdi_tts_voice_logged';

function detectPlatformTag() {
  if (typeof navigator === 'undefined') return 'node';
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const base = isIos ? 'ios' : isAndroid ? 'android' : 'desktop';
  const isPwa = Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true,
  );
  return isPwa ? `${base}-pwa` : base;
}

function reportTtsVoiceOnce(voiceName, lang) {
  if (ttsVoiceLogged || typeof fetch !== 'function' || typeof window === 'undefined') return;
  try {
    if (window.sessionStorage?.getItem(TTS_VOICE_LOG_KEY) === '1') {
      ttsVoiceLogged = true;
      return;
    }
    window.sessionStorage?.setItem(TTS_VOICE_LOG_KEY, '1');
  } catch { /* bỏ qua */ }
  ttsVoiceLogged = true;
  const build = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';
  fetch('/api/telemetry/tts-voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      voiceName: String(voiceName || 'unknown'),
      lang: String(lang || ''),
      platform: detectPlatformTag(),
      build,
    }),
    keepalive: true,
  }).catch(() => {});
}

let enVoiceCache;
/**
 * @returns {SpeechSynthesisVoice|null|undefined}
 *   giọng tốt nhất · null = danh sách đã nạp nhưng KHÔNG có giọng tiếng Anh dùng được
 *   · undefined = danh sách chưa nạp
 */
export function pickEnglishVoice() {
  const voices = getVoices();
  if (!voices.length) return undefined;
  const override = readOverride();
  if (override) {
    const o = voices.find((v) => v?.name === override && normLang(v?.lang).startsWith('en'));
    if (o) return o;
  }
  if (enVoiceCache && voices.includes(enVoiceCache)) return enVoiceCache;
  let best = null; let bestScore = -1;
  for (const v of voices) {
    const sc = scoreEnglishVoice(v);
    if (sc > bestScore) { best = v; bestScore = sc; }
  }
  enVoiceCache = best;
  return best;
}
if (ttsSupported()) onVoicesChanged(() => { enVoiceCache = undefined; });

/** Đặt giọng cụ thể cho cả tiếng Anh lẫn tiếng Việt. false = máy không có giọng phù hợp → không đọc. */
function applyVoice(u, bcp) {
  if (normLang(bcp).startsWith('en')) {
    const v = pickEnglishVoice();
    if (v === null) return false;   // tránh giọng Việt đọc tiếng Anh
    if (v) { u.voice = v; u.lang = v.lang; }
    return true;
  }
  const v = pickVoice(bcp);
  if (v === null) return false;
  if (v) u.voice = v;
  return true;
}

/** Đăng ký nghe trình duyệt nạp xong danh sách giọng (bất đồng bộ). Trả hàm huỷ. */
export function onVoicesChanged(cb) {
  if (!ttsSupported()) return () => {};
  const s = synth();
  try {
    if (typeof s.addEventListener === 'function') {
      s.addEventListener('voiceschanged', cb);
      return () => { try { s.removeEventListener('voiceschanged', cb); } catch { /* bỏ qua */ } };
    }
    const prev = s.onvoiceschanged;
    s.onvoiceschanged = cb;
    return () => { try { if (s.onvoiceschanged === cb) s.onvoiceschanged = prev || null; } catch { /* bỏ qua */ } };
  } catch {
    return () => {};
  }
}

/**
 * Chờ danh sách giọng của trình duyệt nạp xong (đặc biệt trên iOS Safari, §2.2).
 * Trả mảng voices hiện có (hoặc [] nếu hết timeoutMs).
 */
export function waitForVoices(timeoutMs = 1500) {
  if (!ttsSupported()) return Promise.resolve([]);
  const existing = getVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  return new Promise((resolve) => {
    let settled = false;
    let unsub = () => {};
    let timer = null;
    const done = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      unsub();
      resolve(getVoices());
    };
    unsub = onVoicesChanged(() => {
      if (getVoices().length > 0) done();
    });
    timer = setTimeout(done, Math.max(50, Number(timeoutMs) || 1500));
  });
}

// §5.5: Xả hàng đợi speechSynthesis hay bị treo sau khi app ra nền trên iPhone
if (typeof document !== 'undefined' && ttsSupported()) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopSpeaking();
    } else if (document.visibilityState === 'visible') {
      try { synth().cancel(); } catch { /* bỏ qua */ }
    }
  });
}

/**
 * Máy có đọc được không (Addendum §3.4).
 * - 'vi': false khi VI_TTS_ENABLED === false (§2.2).
 * - 'en': có speechSynthesis (hoặc file audio khi Lớp 2 bật).
 */
// eslint-disable-next-line no-unused-vars
export function canSpeak(lang = 'en', scope) {
  if (String(lang).toLowerCase().startsWith('vi')) {
    return VI_TTS_ENABLED && hasVoice('vi');
  }
  if (!ttsSupported()) return false;
  return pickEnglishVoice() !== null;   // chưa nạp danh sách → coi là đọc được
}

/* ── Tách đoạn Anh ↔ Việt (lang: 'auto') ───────────────────────────── */

/** Chuyển nguyên văn từ LessonDetailPage.speakWord (khi không chỉ định lang). */
export function splitByLanguage(clean) {
  const parts = String(clean || '')
    .split(/(["“”][^"“”]*["“”]|['‘’][^'‘’]*['‘’]|[.!?,;:—–]+\s*)/g)
    .filter((p) => p && p.length > 0);
  const segs = [];
  for (const p of parts) {
    const lang = VN_RE.test(p) ? 'vi-VN' : 'en-US';
    if (segs.length && segs[segs.length - 1].lang === lang) {
      segs[segs.length - 1].text += p;
    } else {
      segs.push({ lang, text: p });
    }
  }
  return segs
    .map((s) => ({ ...s, text: s.text.trim() }))
    .filter((s) => s.text && /[\p{L}\p{N}]/u.test(s.text));
}

/* ── Dừng / đọc ────────────────────────────────────────────────────── */

export function stopSpeaking() {
  token += 1;
  stopAudioFile();
  if (!ttsSupported()) return;
  try { synth().cancel(); } catch { /* bỏ qua */ }
}

/**
 * Đọc văn bản. Chỉ một giọng tại một thời điểm: gọi mới → dừng bản cũ.
 * @param {string} text  nguyên giá trị trường dữ liệu
 * @param {object} [opts]
 * @param {'en'|'vi'|'auto'|string} [opts.lang='en']  'auto' = tự tách đoạn Anh/Việt
 * @param {number}   [opts.rate=0.85]
 * @param {boolean}  [opts.slow=false]   A2b: chọn biến thể file `slow`; nhánh TTS dùng `rate` do nơi gọi truyền
 * @param {string}   [opts.scope]        lessonId | 'shared-*' (A2b)
 * @param {function} [opts.onStart]
 * @param {function} [opts.onEnd]       luôn gọi đúng 1 lần khi kết thúc / bị huỷ / lỗi
 * @param {boolean}  [opts.eagerStart=false]  gọi onStart ngay trước khi phát (iOS có thể không bắn onstart)
 * @param {boolean}  [opts.watchdog=false]    timeout canh chừng của speakWord (SDD-FLASHCARD F1)
 * @param {number}   [opts.timeoutMs]
 * @returns {Promise<'file'|'tts'|'none'>}  reject khi trình duyệt chặn / lỗi phát (trừ canceled/interrupted)
 */
export async function speak(text, opts = {}) {
  const {
    lang = 'en', rate = 0.85, onStart, onEnd,
    eagerStart = false, watchdog = false, timeoutMs,
  } = opts;

  if (!ttsSupported()) throw new Error('speechSynthesis-unavailable');
  const clean = voiceText(text);
  if (!clean) {
    onEnd?.();
    return 'none';
  }
  if (lang === 'auto') return speakAuto(clean, { rate, onStart, onEnd, eagerStart });

  const bcp = LANG_BCP[lang] || lang;
  const isVi = normLang(bcp).startsWith('vi');
  if (isVi && !VI_TTS_ENABLED) {
    onEnd?.();
    return 'none';
  }

  const isEn = normLang(bcp).startsWith('en');
  if (isEn) {
    // Ưu tiên phát file MP3 giọng chuẩn Cowdi (Studio / Chirp 3 HD) — 100% giống nhau trên mọi máy!
    const wantSlow = Boolean(opts.slow) || Number(rate) < 0.72;
    const resolvedAudio = resolveAudioFileUrl(clean, { slow: wantSlow });
    if (resolvedAudio) {
      token += 1;
      const myToken = token;
      if (ttsSupported()) {
        try { synth().cancel(); } catch { /* bỏ qua */ }
      }
      const status = await playAudioFile(resolvedAudio.url, {
        rate,
        slow: wantSlow,
        nativeSlow: resolvedAudio.nativeSlow,
        onStart,
        onEnd,
        eagerStart,
        myToken,
      });
      if (status === 'played') {
        reportTtsVoiceOnce(audioManifest?.voice || 'en-US-Studio-O', 'en-US');
        return 'file';
      }
      if (status === 'blocked' || myToken !== token) return 'none';
    }

    let enVoice = pickEnglishVoice();
    if (enVoice === undefined) {
      await waitForVoices(1500);
      enVoice = pickEnglishVoice();
    }
    // Hết 1.5s vẫn chưa có giọng tiếng Anh hợp lệ → KHÔNG đọc để tránh rơi về giọng Việt mặc định của iOS (§2.2)
    if (!enVoice) {
      onEnd?.();
      return 'none';
    }
  } else if (pickVoice(bcp) === null) {
    onEnd?.();
    return 'none';
  }
  token += 1;

  return new Promise((resolve, reject) => {
    let settled = false;
    let started = false;
    let maxTimer = null;
    let startWatchdog = null;

    const clearTimers = () => {
      if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
      if (startWatchdog) { clearTimeout(startWatchdog); startWatchdog = null; }
    };
    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimers();
      onEnd?.();
      if (err) reject(err);
      else resolve('tts');
    };

    try {
      synth().cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = bcp;
      u.rate = rate;
      applyVoice(u, bcp);
      reportTtsVoiceOnce(u.voice?.name || 'system-default', u.lang || bcp);
      u.onstart = () => {
        started = true;
        if (startWatchdog) { clearTimeout(startWatchdog); startWatchdog = null; }
        onStart?.();
      };
      u.onend = () => finish(null);
      u.onerror = (e) => {
        const code = e?.error || 'speech-error';
        // 'canceled' / 'interrupted' = người dùng chuyển thẻ / bấm đọc lại → không coi là lỗi chặn
        if (code === 'canceled' || code === 'interrupted') finish(null);
        else finish(new Error(code));
      };

      if (watchdog) {
        // Điện thoại có thể chặn ngầm, không bắn onend/onerror → tự thoát thay vì treo.
        const safeRate = Math.max(0.4, Number(rate) || 0.85);
        const hardTimeout = Number.isFinite(timeoutMs)
          ? Math.max(500, timeoutMs)
          : Math.min(18000, Math.max(4500, Math.round((clean.length * 160) / safeRate) + 2500));
        maxTimer = setTimeout(() => finish(null), hardTimeout);
        startWatchdog = setTimeout(() => {
          if (!started && !synth().speaking && !synth().pending) finish(null);
        }, 2400);
      }

      currentUtterance = u;
      if (eagerStart) onStart?.();
      synth().speak(u);
    } catch (err) {
      finish(err);
    }
  });
}

async function speakAuto(clean, { rate, onStart, onEnd, eagerStart }) {
  token += 1;
  const my = token;
  const rawQueue = splitByLanguage(clean);
  const queue = VI_TTS_ENABLED ? rawQueue : rawQueue.filter((s) => !normLang(s.lang).startsWith('vi'));
  if (!queue.length) {
    onEnd?.();
    return 'none';
  }
  if (pickEnglishVoice() === undefined) {
    await waitForVoices(1500);
    if (my !== token || !pickEnglishVoice()) {
      onEnd?.();
      return 'none';
    }
  }
  return new Promise((resolve) => {
    let ended = false;
    let startedOnce = false;
    const end = () => {
      if (ended) return;
      ended = true;
      onEnd?.();
      resolve(queue.length ? 'tts' : 'none');
    };
    try { synth().cancel(); } catch { /* bỏ qua */ }
    if (eagerStart) onStart?.();
    const next = (i) => {
      // my !== token: đã có speak/stop mới → dừng hàng đợi (trước đây cancel() vẫn đọc tiếp đoạn sau)
      if (my !== token || i >= queue.length) { end(); return; }
      try {
        const { lang, text } = queue[i];
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        u.rate = rate;
        // Đoạn tiếng Việt mà máy không có giọng Việt → bỏ qua đoạn đó, đọc tiếp đoạn sau
        if (!applyVoice(u, lang)) { next(i + 1); return; }
        if (!startedOnce && !eagerStart) u.onstart = () => onStart?.();
        startedOnce = true;
        u.onend = () => next(i + 1);
        u.onerror = () => next(i + 1);
        currentUtterance = u;
        synth().speak(u);
      } catch {
        end();
      }
    };
    next(0);
  });
}

/** Như speak() nhưng không bao giờ reject — cho các nút loa "bấm là đọc", không cần biết lỗi. */
export function speakQuiet(text, opts) {
  return speak(text, opts).catch(() => 'none');
}
