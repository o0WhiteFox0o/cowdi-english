// extension/src/background/translator.js
// Pipeline dịch hiện đại v2:
// 1) Kho từ Cowdi chuẩn (Topics + IELTS/B1/B2/TOEIC/C1)
// 2) Google Neural (dt=t, dt=at, dt=md — BỎ HOÀN TOÀN dt=bd từ điển cổ 1950s)
// 3) Free Dictionary API (IPA chuẩn + audio phát âm người thật + định nghĩa hiện đại)

import { LIMITS } from '../shared/constants.js';
import {
  findInCowdiLexicon,
  getLemmaCandidates,
  isSingleWordOrShortTerm,
  normalizeWordId,
} from '../shared/lemmatizer.js';
import { getAuthState, isWordSaved, recordRecentLookup } from '../shared/storage.js';
import { getCachedLookup, setCachedLookup } from './cacheStore.js';

let lexiconCache = null;

const POS_VI_MAP = {
  noun: 'danh từ',
  verb: 'động từ',
  adjective: 'tính từ',
  adverb: 'trạng từ',
  pronoun: 'đại từ',
  preposition: 'giới từ',
  conjunction: 'liên từ',
  interjection: 'thán từ',
  exclamation: 'thán từ',
  determiner: 'hạn định từ',
  article: 'mạo từ',
  abbreviation: 'viết tắt',
  phrase: 'cụm từ',
};

function cleanViText(str) {
  return String(str || '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

function normalizePosLabel(rawPos) {
  const k = cleanViText(rawPos).toLowerCase();
  return POS_VI_MAP[k] || cleanViText(rawPos) || 'từ vựng';
}

export async function loadCowdiLexicon() {
  if (lexiconCache) return lexiconCache;
  try {
    const url =
      typeof chrome !== 'undefined' && chrome.runtime?.getURL
        ? chrome.runtime.getURL('cowdi-lexicon.json')
        : null;
    if (!url) return {};
    const res = await fetch(url);
    if (!res.ok) return {};
    const json = await res.json();
    lexiconCache = json?.entries && typeof json.entries === 'object' ? json.entries : {};
    return lexiconCache;
  } catch {
    return {};
  }
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Dịch nhanh một chuỗi/nhiều dòng bằng mô hình Neural hiện đại (dt=t) */
async function translateLinesNeural(linesArray, sl = 'en', tl = 'vi') {
  if (!linesArray.length) return [];
  const joined = linesArray.join('\n');
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}` +
    `&tl=${encodeURIComponent(tl)}&dj=1&dt=t&q=${encodeURIComponent(joined)}`;
  const res = await fetchWithTimeout(url, 3000);
  if (!res.ok) return [];
  const data = await res.json();
  const full = (data?.sentences || []).map((s) => s?.trans || '').join('');
  return full.split('\n').map((line) => cleanViText(line));
}

/** Tra cứu IPA, audio MP3 người thật & định nghĩa chuẩn từ Free Dictionary API */
async function fetchEnglishDictionaryMeta(rawWord) {
  const candidates = getLemmaCandidates(rawWord);
  for (const cand of candidates.slice(0, 2)) {
    if (!/^[a-z][a-z\-]{1,32}$/.test(cand)) continue;
    try {
      const res = await fetchWithTimeout(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`,
        2600
      );
      if (!res.ok) continue;
      const arr = await res.json();
      if (!Array.isArray(arr) || !arr[0]) continue;

      const entry = arr[0];
      const phonetics = Array.isArray(entry.phonetics) ? entry.phonetics : [];
      const usAudio =
        phonetics.find((p) => p?.audio && /-us\.mp3$/i.test(p.audio))?.audio ||
        phonetics.find((p) => p?.audio)?.audio ||
        '';
      const ipa =
        phonetics.find((p) => p?.text && /-us\.mp3$/i.test(p?.audio || ''))?.text ||
        phonetics.find((p) => p?.text)?.text ||
        entry.phonetic ||
        '';

      // Chọn tối đa 3 lời giải nghĩa hiện đại, ngắn gọn (< 140 ký tự), ưu tiên câu có ví dụ
      const defs = [];
      for (const m of (entry.meanings || []).slice(0, 2)) {
        const pos = normalizePosLabel(m.partOfSpeech);
        const cleanDefs = (m.definitions || [])
          .filter((d) => d?.definition && d.definition.length <= 150 && !/\(obsolete\)|\(archaic\)/i.test(d.definition))
          .slice(0, 2);
        for (const d of cleanDefs) {
          defs.push({
            pos,
            en: String(d.definition).trim(),
            example: d.example ? String(d.example).trim() : '',
          });
          if (defs.length >= 3) break;
        }
        if (defs.length >= 3) break;
      }

      return {
        matchedLemma: cand,
        phonetic: String(ipa || '').trim(),
        audioUrl: String(usAudio || '').trim(),
        defs,
      };
    } catch {
      // ignore timeout or 404
    }
  }
  return null;
}

/** Tầng chính: Google Neural Translation (dt=t + dt=at + dt=md, KHÔNG dùng dt=bd cổ) */
async function translateViaGoogleNeural(text, sl = 'auto', tl = 'vi', isWordMode = false) {
  const params = new URLSearchParams({
    client: 'gtx',
    sl,
    tl,
    hl: 'vi',
    dj: '1',
  });
  const dtFlags = isWordMode ? '&dt=t&dt=at&dt=md&dt=rm' : '&dt=t';
  const url =
    `https://translate.googleapis.com/translate_a/single?${params.toString()}` +
    `${dtFlags}&q=${encodeURIComponent(text)}`;

  const res = await fetchWithTimeout(url, LIMITS.GTX_TIMEOUT_MS);
  if (!res.ok) {
    throw new Error(`GTX HTTP ${res.status}`);
  }
  const data = await res.json();

  const sentences = Array.isArray(data?.sentences) ? data.sentences : [];
  const translatedText = cleanViText(sentences.map((s) => s?.trans || '').join(''));

  if (!translatedText) {
    throw new Error('Empty Neural response');
  }

  // Lấy các cách dịch hiện đại thay thế từ Neural model (dt=at)
  const altSet = new Set();
  const mainLower = translatedText.toLowerCase();
  const altList = data?.alternative_translations?.[0]?.alternative || [];
  for (const alt of altList) {
    const w = cleanViText(alt?.word_postproc || '');
    const lower = w.toLowerCase();
    if (w && lower !== mainLower && lower !== text.toLowerCase()) {
      altSet.add(w);
    }
    if (altSet.size >= 3) break;
  }

  // Dự phòng định nghĩa tiếng Anh từ Oxford tích hợp sẵn của GTX (dt=md) nếu Free Dictionary không có
  const gtxDefs = [];
  if (isWordMode && Array.isArray(data?.definitions)) {
    for (const group of data.definitions.slice(0, 2)) {
      const pos = normalizePosLabel(group?.pos);
      for (const item of (group?.entry || []).slice(0, 2)) {
        if (item?.gloss && item.gloss.length <= 150) {
          gtxDefs.push({
            pos,
            en: String(item.gloss).trim(),
            example: item.example ? String(item.example).trim() : '',
          });
        }
        if (gtxDefs.length >= 3) break;
      }
      if (gtxDefs.length >= 3) break;
    }
  }

  return {
    detectedLang: data?.src || sl,
    translatedText,
    altMeanings: Array.from(altSet),
    gtxDefs,
    provider: 'gtx-neural',
  };
}

async function translateViaChromeBuiltIn(text, sl = 'en', tl = 'vi') {
  const TranslatorApi = globalThis.Translator || globalThis.ai?.translator;
  if (!TranslatorApi || typeof TranslatorApi.create !== 'function') {
    throw new Error('Chrome Translator API unavailable');
  }
  const sourceLanguage = sl === 'auto' ? 'en' : sl;
  const translator = await TranslatorApi.create({ sourceLanguage, targetLanguage: tl });
  const translatedText = cleanViText(await translator.translate(text));
  if (!translatedText) throw new Error('Empty Chrome Translator output');
  return {
    detectedLang: sourceLanguage,
    translatedText,
    altMeanings: [],
    gtxDefs: [],
    provider: 'chrome-ai',
  };
}

async function translateViaMyMemory(text, sl = 'en', tl = 'vi') {
  const src = sl === 'auto' ? 'en' : sl;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${src}|${tl}`;
  const res = await fetchWithTimeout(url, LIMITS.FALLBACK_TIMEOUT_MS);
  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = await res.json();
  const translatedText = cleanViText(data?.responseData?.translatedText || '');
  if (!translatedText) throw new Error('Empty MyMemory output');
  return {
    detectedLang: src,
    translatedText,
    altMeanings: [],
    gtxDefs: [],
    provider: 'mymemory',
  };
}

function extractSentenceCowdiChips(sentenceText, lexiconEntries, wordStatusMap = {}) {
  const tokens = String(sentenceText || '').match(/[a-zA-Z]{4,24}/g) || [];
  const seen = new Set();
  const matches = [];

  const stopWords = new Set([
    'this', 'that', 'with', 'from', 'have', 'they', 'what', 'when', 'where',
    'which', 'their', 'there', 'would', 'could', 'should', 'about', 'after',
    'before', 'into', 'over', 'under', 'your', 'were', 'been', 'will', 'more',
    'some', 'than', 'then', 'them', 'these', 'those', 'very', 'just', 'only',
  ]);

  for (const tok of tokens) {
    const lower = tok.toLowerCase();
    if (stopWords.has(lower)) continue;
    const found = findInCowdiLexicon(lower, lexiconEntries);
    if (!found || seen.has(found.wordId)) continue;
    seen.add(found.wordId);

    const status = wordStatusMap[found.wordId] || 'new';
    matches.push({
      wordId: found.wordId,
      word: found.entry.w || found.wordId,
      phonetic: found.entry.p || '',
      meaningVi: found.entry.m || '',
      status,
      priority: status === 'known' ? 1 : 0,
    });
  }

  return matches
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 3)
    .map(({ priority: _p, ...chip }) => chip);
}

export async function lookupText({ text, sl = 'auto', tl = 'vi' }) {
  const cleaned = String(text || '').trim().replace(/\s+/g, ' ').slice(0, LIMITS.MAX_QUERY_CHARS);
  if (!cleaned) {
    return { ok: false, error: 'Vui lòng chọn hoặc nhập văn bản cần dịch.' };
  }

  const isWordMode = isSingleWordOrShortTerm(cleaned);
  const [lexicon, auth] = await Promise.all([loadCowdiLexicon(), getAuthState()]);
  const wordStatusMap = auth.wordStatusMap || {};

  // 1. Kiểm tra LRU Cache v2
  const cached = await getCachedLookup(sl, tl, cleaned);
  if (cached) {
    const targetWordId = cached.cowdi?.wordId || cached.lemma || normalizeWordId(cleaned);
    const saved = isWordMode ? await isWordSaved(targetWordId) : false;
    await recordRecentLookup(cached);
    return {
      ok: true,
      result: {
        ...cached,
        isWordMode,
        saved,
        wordStatus: auth.token ? (wordStatusMap[targetWordId] || 'new') : null,
        sentenceChips: !isWordMode
          ? extractSentenceCowdiChips(cleaned, lexicon, wordStatusMap)
          : [],
      },
    };
  }

  // 2. Khớp kho từ vựng chuẩn của Cowdi (Topics + Lessons)
  const cowdiMatch = tl === 'vi' ? findInCowdiLexicon(cleaned, lexicon) : null;
  const cowdiInfo = cowdiMatch
    ? {
        matched: true,
        wordId: cowdiMatch.wordId,
        word: cowdiMatch.entry.w,
        phonetic: cowdiMatch.entry.p || '',
        meaningVi: cowdiMatch.entry.m || '',
        memoryTip: cowdiMatch.entry.t || '',
        example: cowdiMatch.entry.e || '',
        exampleVi: cowdiMatch.entry.ev || '',
        topicVi: cowdiMatch.entry.tp || '',
      }
    : null;

  // 3. Tra song song Google Neural + Free Dictionary API (nếu là từ đơn tiếng Anh)
  const dictMetaPromise =
    isWordMode && tl === 'vi' && /^[a-zA-Z][a-zA-Z'\-\s]*$/.test(cleaned)
      ? fetchEnglishDictionaryMeta(cleaned)
      : Promise.resolve(null);

  let remote = null;
  let offlineNotice = false;
  try {
    remote = await translateViaGoogleNeural(cleaned, sl, tl, isWordMode);
  } catch {
    try {
      remote = await translateViaChromeBuiltIn(cleaned, sl, tl);
    } catch {
      try {
        remote = await translateViaMyMemory(cleaned, sl, tl);
      } catch {
        if (cowdiInfo) {
          offlineNotice = true;
          remote = {
            detectedLang: 'en',
            translatedText: cowdiInfo.meaningVi,
            altMeanings: [],
            gtxDefs: [],
            provider: 'cowdi-offline',
          };
        } else {
          return {
            ok: false,
            error: 'Không thể kết nối dịch vụ dịch thuật. Vui lòng kiểm tra kết nối mạng.',
          };
        }
      }
    }
  }

  const dictMeta = await dictMetaPromise;

  // 4. Ưu tiên định nghĩa chuẩn Oxford (gtxDefs từ dt=md), dự phòng sang Free Dictionary API
  const rawEnDefs =
    remote.gtxDefs?.length > 0 ? remote.gtxDefs : dictMeta?.defs || [];

  let definitions = [];
  if (isWordMode && tl === 'vi' && rawEnDefs.length > 0 && !offlineNotice) {
    const viDefs = await translateLinesNeural(
      rawEnDefs.map((d) => d.en),
      'en',
      'vi'
    ).catch(() => []);

    definitions = rawEnDefs.map((d, idx) => {
      const rawVi = viDefs[idx] || d.en;
      const prettyVi = rawVi ? rawVi.charAt(0).toUpperCase() + rawVi.slice(1) : '';
      return {
        pos: d.pos,
        vi: prettyVi,
        en: d.en,
        example: d.example || '',
      };
    });
  }

  const lemma =
    cowdiInfo?.wordId || dictMeta?.matchedLemma || normalizeWordId(cleaned);
  const phonetic = cowdiInfo?.phonetic || dictMeta?.phonetic || '';
  const audioUrl = dictMeta?.audioUrl || '';
  const translatedText = cowdiInfo?.meaningVi || remote.translatedText || '';

  // Gộp các cách dịch gần nghĩa (loại bỏ trùng với nghĩa chính)
  const altMeanings = (remote.altMeanings || []).filter(
    (m) => m.toLowerCase() !== translatedText.toLowerCase()
  );

  const normalizedData = {
    q: cleaned,
    lemma,
    sl: remote.detectedLang || sl,
    tl,
    phonetic,
    audioUrl,
    translatedText,
    altMeanings,
    definitions,
    cowdi: cowdiInfo,
    provider: cowdiInfo && remote.provider !== 'cowdi-offline'
      ? `${remote.provider}+cowdi`
      : remote.provider,
    offlineNotice,
  };

  if (!offlineNotice) {
    await setCachedLookup(sl, tl, cleaned, normalizedData);
  }
  await recordRecentLookup(normalizedData);

  const saved = isWordMode ? await isWordSaved(lemma) : false;

  return {
    ok: true,
    result: {
      ...normalizedData,
      isWordMode,
      saved,
      wordStatus: auth.token ? (wordStatusMap[lemma] || 'new') : null,
      sentenceChips: !isWordMode
        ? extractSentenceCowdiChips(cleaned, lexicon, wordStatusMap)
        : [],
    },
  };
}
