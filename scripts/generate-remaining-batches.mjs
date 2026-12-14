#!/usr/bin/env node
// scripts/generate-remaining-batches.mjs
// Tạo tiếp các file CSV batch (flashcard_B08.csv .. flashcard_B13.csv) cho toàn bộ từ
// trong shared/card-keys.json chưa nằm trong B01..B07, giữ nguyên schema & style prompt Cowdi.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CSV_DIR = path.join(ROOT, 'image', 'vocab-flashcards', 'csv-batches');
const CARD_KEYS_PATH = path.join(ROOT, 'shared', 'card-keys.json');
const EXPORT_JSON_PATH = path.join(ROOT, 'docs', '05-implementation', 'flashcards-export', 'flashcards-all.json');

const BATCH_SIZE = 300;
const STYLE_SUFFIX =
  'Flat 2D vector sticker for a kids\' English app, centered on plain white background, thick uniform black outline, flat muted pastel colors, one hard cel-shade on left and bottom, light from top right, lavender shadows, small grey ellipse ground shadow. No text, no letters, no numbers, no frame, no gradient, no 3D.';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.replace(/\r$/, ''));
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.replace(/\r$/, ''));
    if (row.some((x) => x !== '')) rows.push(row);
  }
  return rows;
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildPrompt(word, meaning, example) {
  const cleanWord = String(word || '').trim();
  const cleanMeaning = String(meaning || '').trim();
  const cleanExample = String(example || '').trim();
  const meaningPart = cleanMeaning ? ` (nghĩa: ${cleanMeaning})` : '';
  const contextPart = cleanExample ? `, visual metaphor illustrating "${cleanExample}"` : '';
  return `A clear, expressive visual sticker representing "${cleanWord}"${meaningPart}${contextPart}. ${STYLE_SUFFIX}`;
}

function main() {
  fs.mkdirSync(CSV_DIR, { recursive: true });

  // 1. Đọc toàn bộ từ đã có trong B01..B07
  const existingKeys = new Set();
  const existingCsvs = fs
    .readdirSync(CSV_DIR)
    .filter((f) => /^flashcard_B0[1-7]\.csv$/i.test(f))
    .sort();

  for (const file of existingCsvs) {
    const raw = fs.readFileSync(path.join(CSV_DIR, file), 'utf8').replace(/^\uFEFF/, '');
    const rows = parseCsv(raw);
    const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
    const idxWord = header.indexOf('word');
    if (idxWord < 0) continue;
    for (let i = 1; i < rows.length; i++) {
      const k = toCardKey(rows[i][idxWord] || '');
      if (k) existingKeys.add(k);
    }
  }

  // 2. Đọc metadata nghĩa/phiên âm/ưu tiên từ flashcards-all.json
  const exportByKey = new Map();
  if (fs.existsSync(EXPORT_JSON_PATH)) {
    const allExport = JSON.parse(fs.readFileSync(EXPORT_JSON_PATH, 'utf8'));
    const list = Array.isArray(allExport) ? allExport : allExport.cards || allExport.words || [];
    for (const item of list) {
      const k = toCardKey(item.word || item.slug || '');
      if (k && !exportByKey.has(k)) exportByKey.set(k, item);
    }
  }

  // 3. Tìm tất cả cardKey trong shared/card-keys.json chưa nằm trong B01..B07
  const cardKeys = JSON.parse(fs.readFileSync(CARD_KEYS_PATH, 'utf8'));
  const remaining = [];
  for (const [key, info] of Object.entries(cardKeys)) {
    if (key === '_aliases') continue;
    if (existingKeys.has(key)) continue;
    const exp = exportByKey.get(key) || {};
    const priority = exp.priority || 'P3';
    remaining.push({
      key,
      word: info.word || exp.word || key,
      meaning: exp.meaning || info.meaning || '',
      phonetic: exp.phonetic || info.phonetic || '',
      example: exp.example || '',
      priority,
      topic: info.topic || exp.topic || 'other',
    });
  }

  const priRank = { P1: 1, P2: 2, P3: 3 };
  remaining.sort((a, b) => {
    const pa = priRank[a.priority] || 9;
    const pb = priRank[b.priority] || 9;
    if (pa !== pb) return pa - pb;
    if (a.topic !== b.topic) return a.topic.localeCompare(b.topic);
    return a.key.localeCompare(b.key);
  });

  // Xoá các file B08+ cũ nếu có để tránh dư batch khi chạy lại
  for (const f of fs.readdirSync(CSV_DIR)) {
    const m = f.match(/^flashcard_B(\d+)\.csv$/i);
    if (m && Number(m[1]) >= 8) {
      fs.unlinkSync(path.join(CSV_DIR, f));
    }
  }

  // 4. Chia thành từng batch 300 từ từ B08 trở đi
  let batchNum = 8;
  const created = [];
  for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
    const slice = remaining.slice(i, i + BATCH_SIZE);
    const batchName = `B${String(batchNum).padStart(2, '0')}`;
    const outPath = path.join(CSV_DIR, `flashcard_${batchName}.csv`);
    const lines = ['STT,word,meaning,phonetic,file_name,prompt'];
    slice.forEach((item, idx) => {
      const stt = idx + 1;
      const fileName = `${item.key.replace(/-/g, '_')}.webp`;
      const prompt = buildPrompt(item.word, item.meaning, item.example);
      lines.push([stt, item.word, item.meaning, item.phonetic, fileName, prompt].map(csvEscape).join(','));
    });
    fs.writeFileSync(outPath, '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
    created.push({ batchName, count: slice.length });
    batchNum++;
  }

  console.log(`Đã giữ nguyên ${existingCsvs.length} batch B01..B07 (${existingKeys.size} khoá).`);
  console.log(`Đã tạo ${created.length} batch mới cho ${remaining.length} từ còn lại:`);
  for (const c of created) {
    console.log(`  flashcard_${c.batchName}.csv : ${c.count} từ`);
  }
}

main();
