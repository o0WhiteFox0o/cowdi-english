// src/features/notebook/scan/extractWords.js — Lọc từ tiếng Anh từ văn bản OCR (§4.2)
// Hàm thuần JS, dùng chung shared/lemmatizer.js.

import { getLemmaCandidates } from '../../../../shared/lemmatizer.js';
import { normalizeWordKey } from '../../../../shared/notebook-core.js';

export const SCAN_MAX_WORDS = 40;

export const SCAN_STOPWORDS = new Set([
  // Từ chức năng tiếng Anh cơ bản
  'a', 'an', 'the', 'and', 'or', 'but', 'nor', 'so', 'yet',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'have', 'has', 'had', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'it', 'its', 'this', 'that', 'these', 'those', 'he', 'him', 'his', 'she', 'her', 'hers',
  'we', 'us', 'our', 'ours', 'they', 'them', 'their', 'theirs', 'you', 'your', 'yours', 'me', 'my', 'mine',
  'in', 'on', 'at', 'to', 'of', 'for', 'by', 'with', 'from', 'as', 'into', 'onto', 'out', 'up', 'off', 'about', 'over', 'under',
  'not', 'no', 'yes', 'if', 'then', 'than', 'when', 'where', 'who', 'what', 'which', 'how', 'why',
  'all', 'any', 'some', 'each', 'every', 'more', 'most', 'very', 'too', 'also', 'just', 'only', 'here', 'there', 'now', 'then',
  // Chữ hướng dẫn phổ biến trong sách giáo khoa tiếng Anh
  'look', 'listen', 'repeat', 'point', 'say', 'read', 'write', 'match', 'circle', 'tick',
  'unit', 'lesson', 'page', 'activity', 'part', 'task', 'exercise', 'practice', 'review',
  'ask', 'answer', 'complete', 'choose', 'fill', 'blank', 'blanks', 'number', 'letter',
  'sing', 'chant', 'talk', 'work', 'pair', 'pairs', 'group', 'groups', 'role', 'play',
  'draw', 'color', 'colour', 'trace', 'copy', 'check', 'put', 'cross', 'line', 'lines',
  'word', 'words', 'sentence', 'sentences', 'picture', 'pictures', 'story', 'song', 'game',
  'english', 'book', 'student', 'teacher', 'class', 'name', 'date', 'example', 'track', 'audio',
  'true', 'false', 'correct', 'wrong', 'box', 'table', 'chart', 'list', 'below', 'above',
  'let', 'lets', 'fun', 'time', 'project', 'self', 'progress', 'vocabulary', 'grammar', 'phonics',
]);

/**
 * Gợi ý tên trang trong sổ từ văn bản OCR (§4.1):
 * - Tìm dòng chứa `Unit <số>` hoặc `Lesson <số>`.
 * - Không có thì dùng "Trang sách dd/mm".
 */
export function suggestPageTitle(rawText, today = new Date()) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  for (const line of lines) {
    const m = line.match(/\b(Unit|Lesson)\s*(\d{1,2})\b(?:\s*[:·\-–—]?\s*([A-Za-z][A-Za-z\s'&-]{1,28}))?/i);
    if (m) {
      const kind = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
      const num = m[2];
      const rest = (m[3] || '').replace(/\s+/g, ' ').trim();
      return rest ? `${kind} ${num} · ${rest}` : `${kind} ${num}`;
    }
  }

  const d = today instanceof Date ? today : new Date(today);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `Trang sách ${dd}/${mm}`;
}

/**
 * §4.2: Tách danh sách từ tiếng Anh sạch từ văn bản OCR.
 * 1. Tách token chữ cái ASCII >= 2 ký tự, bỏ số, chữ thường.
 * 2. Ghép cụm 2–3 từ nếu cụm có trong kho Cowdi (wordMap).
 * 3. Đưa về dạng gốc bằng shared/lemmatizer.js (getLemmaCandidates).
 * 4. Bỏ SCAN_STOPWORDS.
 * 5. Khử trùng giữ thứ tự xuất hiện, tối đa 40 từ.
 * 6. Gắn cờ known = Boolean(wordMap[key]).
 *
 * @param {string} rawText
 * @param {Record<string, any>} [wordMap]
 * @returns {Array<{ key: string, word: string, meaning: string, known: boolean }>}
 */
export function extractWords(rawText, wordMap = {}) {
  const map = wordMap && typeof wordMap === 'object' ? wordMap : {};
  const rawTokens = String(rawText || '')
    .replace(/['’]/g, '')
    .match(/[A-Za-z]+/g) || [];

  const tokens = rawTokens
    .map((t) => t.toLowerCase())
    .filter((t) => t.length >= 2);

  const seen = new Set();
  const out = [];

  const pushCandidate = (key, dictInfo, known) => {
    if (!key || seen.has(key) || out.length >= SCAN_MAX_WORDS) return;
    seen.add(key);
    out.push({
      key,
      word: dictInfo?.word || key,
      meaning: dictInfo?.meaning || '',
      known: Boolean(known),
    });
  };

  for (let i = 0; i < tokens.length && out.length < SCAN_MAX_WORDS; i++) {
    // 2. Ưu tiên ghép cụm 3 từ, rồi 2 từ nếu có trong kho Cowdi
    let matchedPhrase = false;
    for (const span of [3, 2]) {
      if (i + span > tokens.length) continue;
      const phrase = tokens.slice(i, i + span).join(' ');
      const phraseKey = normalizeWordKey(phrase);
      if (map[phraseKey]) {
        pushCandidate(phraseKey, map[phraseKey], true);
        i += span - 1;
        matchedPhrase = true;
        break;
      }
    }
    if (matchedPhrase) continue;

    const tok = tokens[i];
    if (SCAN_STOPWORDS.has(tok)) continue;

    // 3. Đưa về dạng gốc qua lemmatizer; ưu tiên dạng gốc có trong kho Cowdi
    const candidates = getLemmaCandidates(tok);
    let chosenKey = null;
    let chosenInfo = null;
    for (const c of candidates) {
      if (SCAN_STOPWORDS.has(c)) continue;
      if (map[c]) {
        chosenKey = c;
        chosenInfo = map[c];
        break;
      }
    }

    if (chosenKey && chosenInfo) {
      pushCandidate(chosenKey, chosenInfo, true);
    } else {
      // Lấy dạng gốc tốt nhất không thuộc stopword
      const base = candidates.find((c) => c.length >= 2 && !SCAN_STOPWORDS.has(c)) || tok;
      if (!SCAN_STOPWORDS.has(base) && base.length >= 2) {
        pushCandidate(base, null, false);
      }
    }
  }

  return out;
}
