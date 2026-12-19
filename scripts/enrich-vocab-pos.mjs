#!/usr/bin/env node
// scripts/enrich-vocab-pos.mjs
// Phân loại chính xác loại từ (pos) theo ngữ cảnh (word + meaning + example/context) bằng Gemini 3 Flash
// và bổ sung trường `pos` cho:
//   1) Toàn bộ 25 chủ đề trong src/data/vocab/*.js (3.556 từ)
//   2) Toàn bộ bài học trong src/data/lessons/**/*.js còn thiếu `pos` (2.067 từ, đồng thời chuẩn hoá 'adj' -> 'adjective')

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOCAB_TOPICS } from '../src/data/vocab/index.js';
import { ALL_LESSONS } from '../src/data/lessons/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const PROJECT_ID = 'optimal-mender-517601-b8';
const FLASH_URL = `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/global/publishers/google/models/gemini-3-flash-preview:generateContent`;
const CACHE_FILE = path.join(ROOT, 'docs', 'art', 'POS-LEXICON-MAP.json');

const ALLOWED_POS = new Set([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'phrasal verb',
  'phrase',
  'preposition',
  'pronoun',
  'conjunction',
  'interjection',
  'determiner',
  'number',
]);

const POS_ALIASES = {
  n: 'noun',
  'n.': 'noun',
  nouns: 'noun',
  v: 'verb',
  'v.': 'verb',
  verbs: 'verb',
  adj: 'adjective',
  'adj.': 'adjective',
  adv: 'adverb',
  'adv.': 'adverb',
  prep: 'preposition',
  'prep.': 'preposition',
  pron: 'pronoun',
  conj: 'conjunction',
  interj: 'interjection',
  exclamation: 'interjection',
  det: 'determiner',
  num: 'number',
  numeral: 'number',
  'phrasal-verb': 'phrasal verb',
  pv: 'phrasal verb',
  idiom: 'phrase',
  expression: 'phrase',
  collocation: 'phrase',
};

function normalizePos(raw, word = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (ALLOWED_POS.has(s)) return s;
  if (POS_ALIASES[s]) return POS_ALIASES[s];
  if (s.includes('phrasal')) return 'phrasal verb';
  if (s.includes('phrase') || s.includes('idiom') || s.includes('clause')) return 'phrase';
  if (s.includes('noun')) return 'noun';
  if (s.includes('adverb')) return 'adverb';
  if (s.includes('adj')) return 'adjective';
  if (s.includes('verb')) return 'verb';
  if (s.includes('prep')) return 'preposition';
  if (s.includes('pron')) return 'pronoun';
  if (s.includes('conj')) return 'conjunction';
  if (s.includes('interj')) return 'interjection';
  if (s.includes('det')) return 'determiner';
  if (s.includes('num')) return 'number';
  return String(word).trim().includes(' ') ? 'phrase' : 'noun';
}

const makePairKey = (word, meaning) =>
  `${String(word || '').trim().toLowerCase()}|||${String(meaning || '').trim().toLowerCase()}`;

let cachedToken = null;
let tokenFetchedAt = 0;
async function getAccessToken() {
  if (cachedToken && Date.now() - tokenFetchedAt < 40 * 60 * 1000) return cachedToken;
  const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b64u({ alg: 'RS256', typ: 'JWT' })}.${b64u({
    iss: key.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: key.token_uri,
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
  const res = await fetch(key.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${unsigned}.${sig}`,
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`Auth error: ${JSON.stringify(data)}`);
  cachedToken = data.access_token;
  tokenFetchedAt = Date.now();
  return cachedToken;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function classifyBatch(batch) {
  const payload = batch.map((it, idx) => ({
    i: idx,
    w: it.word,
    m: it.meaning,
    ex: it.example || '',
    ctx: it.ctx || '',
  }));

  const prompt = `Classify the exact English part of speech (pos) for each vocabulary item based on BOTH the English entry (w), its intended Vietnamese meaning (m), and example/topic context (ex, ctx).

You MUST choose pos strictly from this exact list of 12 lowercase values:
"noun", "verb", "adjective", "adverb", "phrasal verb", "phrase", "preposition", "pronoun", "conjunction", "interjection", "determiner", "number"

Guidelines:
- Pay close attention to the Vietnamese meaning "m" to disambiguate homographs (e.g. "Face" meaning "Khuôn mặt" -> "noun", meaning "Đối mặt" -> "verb"; "Clean" meaning "Sạch sẽ" -> "adjective", meaning "Dọn dẹp" -> "verb").
- Multi-word verb + particle/preposition acting idiomaticaly (e.g. "Account for", "Give up", "Carry out", "Look forward to") -> "phrasal verb".
- Compound nouns (e.g. "Polo shirt", "High school", "Unemployment rate", "Gerund phrase", "Bus stop") -> "noun".
- Multi-word fixed expressions, greetings, collocations starting with "Be ..." or full conversational clauses (e.g. "Good morning", "See you later", "On behalf of", "By next month") -> "phrase" (or "preposition" if a pure compound preposition like "prior to").
- Cardinal or ordinal numbers ("Fourteen", "Fifty", "Twentieth") -> "number".

Input JSON array:
${JSON.stringify(payload)}

Return ONLY a valid JSON object:
{"items": [{"i": 0, "pos": "noun"}, ...]}`;

  for (let attempt = 0; attempt < 4; attempt++) {
    const token = await getAccessToken();
    try {
      const res = await fetch(FLASH_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.05,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      const data = await res.json();
      const txt = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('\n').trim();
      const parsed = JSON.parse(txt);
      const arr = Array.isArray(parsed) ? parsed : (parsed.items || []);
      const out = new Map();
      for (const row of arr) {
        if (typeof row.i === 'number' && batch[row.i]) {
          out.set(row.i, normalizePos(row.pos, batch[row.i].word));
        }
      }
      if (out.size === batch.length) return out;
      // Điền nốt nếu sót 1-2 dòng
      for (let i = 0; i < batch.length; i++) {
        if (!out.has(i)) out.set(i, normalizePos('', batch[i].word));
      }
      return out;
    } catch {
      await sleep(1200 * (attempt + 1));
    }
  }
  const fallback = new Map();
  batch.forEach((it, i) => fallback.set(i, normalizePos('', it.word)));
  return fallback;
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function worker() {
    while (nextIdx < items.length) {
      const i = nextIdx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, worker));
  return results;
}

// 1) Thu thập toàn bộ cặp (word, meaning) cần phân loại
const posMap = new Map();
if (fs.existsSync(CACHE_FILE)) {
  const saved = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  for (const [k, v] of Object.entries(saved)) {
    if (ALLOWED_POS.has(v)) posMap.set(k, v);
  }
}

// Tận dụng các từ trong bài học ĐÃ có sẵn pos chuẩn
for (const l of ALL_LESSONS) {
  for (const v of l.vocabulary || []) {
    if (v.pos) {
      const norm = normalizePos(v.pos, v.word);
      const pk = makePairKey(v.word, v.meaning);
      if (!posMap.has(pk)) posMap.set(pk, norm);
    }
  }
}

const pendingMap = new Map();
for (const t of VOCAB_TOPICS) {
  for (const s of t.subtopics || []) {
    for (const w of s.words || []) {
      const pk = makePairKey(w.word, w.meaning);
      if (!posMap.has(pk) && !pendingMap.has(pk)) {
        pendingMap.set(pk, {
          pairKey: pk,
          word: w.word,
          meaning: w.meaning,
          example: w.example || w.examples?.[0]?.en || '',
          ctx: `${t.name} > ${s.name}`,
        });
      }
    }
  }
}
for (const l of ALL_LESSONS) {
  for (const v of l.vocabulary || []) {
    const pk = makePairKey(v.word, v.meaning);
    if (!posMap.has(pk) && !pendingMap.has(pk)) {
      pendingMap.set(pk, {
        pairKey: pk,
        word: v.word,
        meaning: v.meaning,
        example: v.example || '',
        ctx: l.title || '',
      });
    }
  }
}

const pendingList = [...pendingMap.values()];
const CHUNK = 50;
const chunks = [];
for (let i = 0; i < pendingList.length; i += CHUNK) {
  chunks.push(pendingList.slice(i, i + CHUNK));
}

console.log(`[POS] Đã có sẵn: ${posMap.size} cặp | Cần phân loại mới: ${pendingList.length} cặp (${chunks.length} lô)...`);

if (chunks.length > 0) {
  const t0 = Date.now();
  let doneChunks = 0;
  await runPool(chunks, 12, async (chunk) => {
    const resMap = await classifyBatch(chunk);
    chunk.forEach((it, idx) => {
      posMap.set(it.pairKey, resMap.get(idx));
    });
    doneChunks++;
    if (doneChunks % 15 === 0 || doneChunks === chunks.length) {
      console.log(`  [POS API] ${doneChunks}/${chunks.length} lô (${Math.round((Date.now() - t0) / 1000)}s)`);
    }
  });

  const serializable = Object.fromEntries([...posMap.entries()].sort((a, b) => a[0].localeCompare(b[0])));
  fs.writeFileSync(CACHE_FILE, JSON.stringify(serializable, null, 2), 'utf8');
  console.log(`[POS CACHE] Đã lưu ${posMap.size} mục vào ${CACHE_FILE}`);
}

// Tạo thêm bảng tra cứu nhanh theo word khi meaning biến thể nhẹ
const wordFallbackPos = new Map();
for (const [pk, p] of posMap.entries()) {
  const w = pk.split('|||')[0];
  if (!wordFallbackPos.has(w)) wordFallbackPos.set(w, p);
}

function lookupPos(word, meaning) {
  return posMap.get(makePairKey(word, meaning))
    || wordFallbackPos.get(String(word || '').trim().toLowerCase())
    || normalizePos('', word);
}

// 2) Ghi `pos` trực tiếp vào các file dữ liệu mà không làm xáo trộn format/comment
function unescapeJsString(rawLiteral) {
  try {
    if (rawLiteral.startsWith('"')) return JSON.parse(rawLiteral);
    // Single-quoted JS string
    const inner = rawLiteral.slice(1, -1)
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
    return inner;
  } catch {
    return rawLiteral.slice(1, -1);
  }
}

function injectPosIntoFile(filePath, { isLesson = false } = {}) {
  const orig = fs.readFileSync(filePath, 'utf8');
  let updated = orig;
  let injectedCount = 0;

  // Chuẩn hoá pos: 'adj' -> 'adjective' nếu có sẵn
  updated = updated.replace(/(\bpos\s*:\s*['"])adj(['"])/g, '$1adjective$2');

  // Case A: Single-line object `{ word: "...", phonetic: "...", meaning: "...", ... }` (phổ biến trong lessons)
  updated = updated.replace(/\{[^{}\n]*\bword\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')[^{}\n]*\bmeaning\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')[^{}\n]*\}/g, (block, wLit, mLit) => {
    if (/(\bpos|"pos")\s*:/.test(block)) return block;
    // Bỏ qua starter words[] (có trường emoji: hoặc /image/words/)
    if (isLesson && /\bemoji\s*:/.test(block)) return block;
    const word = unescapeJsString(wLit);
    const meaning = unescapeJsString(mLit);
    const pos = lookupPos(word, meaning);
    const quote = wLit.startsWith("'") ? "'" : '"';
    injectedCount++;
    if (/\bphonetic\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,/.test(block)) {
      return block.replace(/(\bphonetic\s*:\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,)/, `$1 pos: ${quote}${pos}${quote},`);
    }
    return block.replace(/(\bword\s*:\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,)/, `$1 pos: ${quote}${pos}${quote},`);
  });

  // Case B: Multi-line word objects trong src/data/vocab/*.js & lessons (cả key có ngoặc kép "word": và không ngoặc kép word:)
  const lines = updated.split('\n');
  const outLines = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mWord = line.match(/^(\s*)(?:("word")|(word))\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,\s*$/);
    if (!mWord) {
      outLines.push(line);
      continue;
    }
    // Quét tối đa 25 dòng kế tiếp trong cùng object để lấy meaning và kiểm tra đã có pos chưa
    let endObj = i + 1;
    let depth = 0;
    let hasPos = false;
    let isStarterWord = false;
    let meaningVal = '';
    let phoneticLineIdx = -1;
    for (let j = i; j < Math.min(lines.length, i + 30); j++) {
      const lj = lines[j];
      if (/^\s*(?:"pos"|pos)\s*:/.test(lj)) hasPos = true;
      if (isLesson && /^\s*(?:"emoji"|emoji)\s*:/.test(lj)) isStarterWord = true;
      const mMean = lj.match(/^\s*(?:"meaning"|meaning)\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/);
      if (mMean && !meaningVal) meaningVal = unescapeJsString(mMean[1]);
      if (/^\s*(?:"phonetic"|phonetic)\s*:/.test(lj) && phoneticLineIdx < 0) phoneticLineIdx = j;
      for (const ch of lj) {
        if (ch === '[' || ch === '{') depth++;
        else if (ch === ']' || ch === '}') depth--;
      }
      if (depth < 0) {
        endObj = j;
        break;
      }
    }

    if (hasPos || isStarterWord || !meaningVal) {
      outLines.push(line);
      continue;
    }

    const indent = mWord[1];
    const quotedKey = Boolean(mWord[2]);
    const wLit = mWord[4];
    const quote = quotedKey ? '"' : (wLit.startsWith("'") ? "'" : '"');
    const wordVal = unescapeJsString(wLit);
    const pos = lookupPos(wordVal, meaningVal);
    const posLine = `${indent}${quotedKey ? '"pos"' : 'pos'}: ${quote}${pos}${quote},`;

    if (phoneticLineIdx === i + 1) {
      outLines.push(line);
      outLines.push(lines[i + 1]);
      outLines.push(posLine);
      i += 1;
    } else {
      outLines.push(line);
      outLines.push(posLine);
    }
    injectedCount++;
  }

  const finalTxt = outLines.join('\n');
  if (finalTxt !== orig) {
    fs.writeFileSync(filePath, finalTxt, 'utf8');
  }
  return injectedCount;
}

function walkJs(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkJs(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

const vocabTopFiles = fs.readdirSync(path.join(ROOT, 'src', 'data', 'vocab'))
  .filter((f) => f.endsWith('.js') && f !== 'index.js')
  .map((f) => path.join(ROOT, 'src', 'data', 'vocab', f));

let vocabInjected = 0;
for (const f of vocabTopFiles) {
  vocabInjected += injectPosIntoFile(f, { isLesson: false });
}

const lessonFiles = walkJs(path.join(ROOT, 'src', 'data', 'lessons'));
let lessonInjected = 0;
for (const f of lessonFiles) {
  lessonInjected += injectPosIntoFile(f, { isLesson: true });
}

console.log(`[POS INJECT DONE] Đã chèn pos vào ${vocabInjected} từ của 25 chủ đề từ vựng và ${lessonInjected} từ của bài học!`);
