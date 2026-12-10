#!/usr/bin/env node
// scripts/organize-card-batches.mjs
// Sắp xếp trực tiếp toàn bộ ảnh WebP (960px + @sm 480px) trong public/cards/
// vào các thư mục đánh số B01..B07 theo flashcard_B01.csv .. flashcard_B07.csv
// (ví dụ: public/cards/B01/001_bowl.webp và 001_bowl@sm.webp).
// Các ảnh không nằm trong B01..B07 được xếp vào public/cards/extra/{cardKey}.webp.
// Đồng thời xuất MISSING.csv cho từng batch và BATCH_STATUS.csv tại image/vocab-flashcards/.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'public', 'cards');
const CSV_DIR = path.join(ROOT, 'image', 'vocab-flashcards', 'csv-batches');
const OUT_BASE = path.join(ROOT, 'image', 'vocab-flashcards');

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

function parseArtKeyFromFile(fileName) {
  const stem = fileName.replace(/@sm\.webp$/i, '').replace(/\.webp$/i, '');
  const stripped = stem.replace(/^\d+[_\-\s]+/, '').replace(/_/g, ' ');
  return toCardKey(stripped);
}

/**
 * Quét toàn bộ ảnh hiện có trong public/cards/ (phẳng hoặc đã chia thư mục) -> Map<cardKey, { lg, sm }>
 */
function indexAllExistingCards() {
  const map = new Map();
  if (!fs.existsSync(CARDS_DIR)) return map;

  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile() && ent.name.endsWith('.webp')) {
        const isSm = ent.name.endsWith('@sm.webp');
        const key = parseArtKeyFromFile(ent.name);
        if (!key) continue;
        if (!map.has(key)) map.set(key, { lg: null, sm: null });
        const rec = map.get(key);
        if (isSm && !rec.sm) rec.sm = full;
        if (!isSm && !rec.lg) rec.lg = full;
      }
    }
  };
  walk(CARDS_DIR);
  return map;
}

function moveFileSafe(src, dst) {
  if (!src || !fs.existsSync(src)) return;
  if (path.resolve(src) === path.resolve(dst)) return;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function main() {
  if (!fs.existsSync(CSV_DIR)) {
    console.error(`Không tìm thấy thư mục CSV batch: ${CSV_DIR}`);
    process.exit(1);
  }

  const existingMap = indexAllExistingCards();
  const csvFiles = fs
    .readdirSync(CSV_DIR)
    .filter((f) => /^flashcard_B\d+\.csv$/i.test(f))
    .sort();

  const summary = [];
  const placedKeys = new Set();
  const plannedMoves = []; // { srcLg, srcSm, dstLg, dstSm }

  for (const csvFile of csvFiles) {
    const batchName = csvFile.match(/(B\d+)/i)[1].toUpperCase();
    const publicBatchDir = path.join(CARDS_DIR, batchName);
    const reportBatchDir = path.join(OUT_BASE, batchName);
    fs.mkdirSync(publicBatchDir, { recursive: true });
    fs.mkdirSync(reportBatchDir, { recursive: true });

    const raw = fs.readFileSync(path.join(CSV_DIR, csvFile), 'utf8').replace(/^\uFEFF/, '');
    const rows = parseCsv(raw);
    const header = (rows[0] || []).map((h) => h.replace(/^\uFEFF/, '').trim().toLowerCase());
    const idxStt = header.indexOf('stt');
    const idxWord = header.indexOf('word');
    const idxMeaning = header.indexOf('meaning');
    const idxPhonetic = header.indexOf('phonetic');
    const idxPrompt = header.indexOf('prompt');

    const dataRows = rows.slice(1);
    let found = 0;
    const missingRows = [];

    for (let rowIdx = 0; rowIdx < dataRows.length; rowIdx++) {
      const r = dataRows[rowIdx];
      const sttRaw = idxStt >= 0 && String(r[idxStt] || '').trim()
        ? String(r[idxStt]).trim()
        : String(rowIdx + 1);
      const sttNum = Number.parseInt(sttRaw, 10);
      const sttPad = Number.isFinite(sttNum) ? String(sttNum).padStart(3, '0') : String(rowIdx + 1).padStart(3, '0');
      const word = String(r[idxWord] || '').trim();
      const meaning = idxMeaning >= 0 ? String(r[idxMeaning] || '').trim() : '';
      const phonetic = idxPhonetic >= 0 ? String(r[idxPhonetic] || '').trim() : '';
      const prompt = idxPrompt >= 0 ? String(r[idxPrompt] || '').trim() : '';

      const key = toCardKey(word);
      const stem = `${sttPad}_${key}`;
      const expectedFile = `${stem}.webp`;
      const existing = key ? existingMap.get(key) : null;

      if (key && existing?.lg) {
        plannedMoves.push({
          srcLg: existing.lg,
          srcSm: existing.sm,
          dstLg: path.join(publicBatchDir, `${stem}.webp`),
          dstSm: path.join(publicBatchDir, `${stem}@sm.webp`),
        });
        placedKeys.add(key);
        found++;
      } else {
        missingRows.push([sttRaw, word, meaning, phonetic, expectedFile, prompt]);
      }
    }

    const missingCsv = [
      'STT,word,meaning,phonetic,file_name_du_kien,prompt',
      ...missingRows.map((r) => r.map(csvEscape).join(',')),
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(reportBatchDir, 'MISSING.csv'), missingCsv, 'utf8');

    summary.push({
      batch: batchName,
      total: dataRows.length,
      done: found,
      missing: missingRows.length,
    });
  }

  // Các ảnh chưa nằm trong B01..B07 -> đưa vào public/cards/extra/
  const extraKeys = [...existingMap.keys()].filter((k) => !placedKeys.has(k)).sort();
  if (extraKeys.length > 0) {
    const extraDir = path.join(CARDS_DIR, 'extra');
    fs.mkdirSync(extraDir, { recursive: true });
    for (const key of extraKeys) {
      const existing = existingMap.get(key);
      if (existing?.lg) {
        plannedMoves.push({
          srcLg: existing.lg,
          srcSm: existing.sm,
          dstLg: path.join(extraDir, `${key}.webp`),
          dstSm: path.join(extraDir, `${key}@sm.webp`),
        });
      }
    }
  }

  // Bước 1: Copy toàn bộ sang đích trước (an toàn, không mất file)
  const validDstSet = new Set();
  for (const m of plannedMoves) {
    moveFileSafe(m.srcLg, m.dstLg);
    validDstSet.add(path.resolve(m.dstLg));
    if (m.srcSm) {
      moveFileSafe(m.srcSm, m.dstSm);
      validDstSet.add(path.resolve(m.dstSm));
    }
  }

  // Bước 2: Dọn các file .webp cũ ở gốc public/cards/ hoặc đường dẫn cũ không còn dùng
  const cleanupOld = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        cleanupOld(full);
      } else if (ent.isFile() && ent.name.endsWith('.webp')) {
        if (!validDstSet.has(path.resolve(full))) {
          fs.unlinkSync(full);
        }
      }
    }
  };
  cleanupOld(CARDS_DIR);

  // Ghi bảng tổng hợp trạng thái các batch
  const summaryCsv = [
    'Batch,Tong_tu,Da_co_anh,Con_thieu',
    ...summary.map((s) => `${s.batch},${s.total},${s.done},${s.missing}`),
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(OUT_BASE, 'BATCH_STATUS.csv'), summaryCsv, 'utf8');

  console.log('=== ĐÃ SẮP XẾP public/cards/ THEO BATCH (B01 → B07) ===');
  for (const s of summary) {
    console.log(`  public/cards/${s.batch}/ : ${s.done} / ${s.total} có ảnh  |  còn thiếu: ${s.missing}`);
  }
  if (extraKeys.length) {
    console.log(`  public/cards/extra/ : ${extraKeys.length} ảnh ngoài CSV B01..B07 (${extraKeys.join(', ')})`);
  }
}

main();
