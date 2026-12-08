#!/usr/bin/env node
// scripts/organize-card-batches.mjs
// Tách ảnh WebP đã xử lý từ public/cards/ sang các thư mục B01..B07 trong image/vocab-flashcards/
// đánh số đúng theo STT trong flashcard_B01.csv .. flashcard_B07.csv (ví dụ: 001_bowl.webp),
// và xuất MISSING.csv (kèm prompt gốc) trong từng thư mục để dễ vẽ bổ sung.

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

function main() {
  if (!fs.existsSync(CSV_DIR)) {
    console.error(`Không tìm thấy thư mục CSV batch: ${CSV_DIR}`);
    process.exit(1);
  }

  const csvFiles = fs
    .readdirSync(CSV_DIR)
    .filter((f) => /^flashcard_B\d+\.csv$/i.test(f))
    .sort();

  const summary = [];
  const coveredKeys = new Set();

  for (const csvFile of csvFiles) {
    const batchName = csvFile.match(/(B\d+)/i)[1].toUpperCase();
    const outDir = path.join(OUT_BASE, batchName);
    fs.mkdirSync(outDir, { recursive: true });

    // Xoá các file webp cũ trong thư mục batch để đồng bộ sạch với ảnh mới
    for (const old of fs.readdirSync(outDir)) {
      if (old.endsWith('.webp')) fs.unlinkSync(path.join(outDir, old));
    }

    const raw = fs.readFileSync(path.join(CSV_DIR, csvFile), 'utf8');
    const rows = parseCsv(raw);
    const header = rows[0] || [];
    const idxStt = header.findIndex((h) => h.trim().toLowerCase() === 'stt');
    const idxWord = header.findIndex((h) => h.trim().toLowerCase() === 'word');
    const idxMeaning = header.findIndex((h) => h.trim().toLowerCase() === 'meaning');
    const idxPhonetic = header.findIndex((h) => h.trim().toLowerCase() === 'phonetic');
    const idxFileName = header.findIndex((h) => h.trim().toLowerCase() === 'file_name');
    const idxPrompt = header.findIndex((h) => h.trim().toLowerCase() === 'prompt');

    const dataRows = rows.slice(1);
    let found = 0;
    const missingRows = [];

    for (const r of dataRows) {
      const sttRaw = String(r[idxStt] || '').trim();
      const sttNum = Number.parseInt(sttRaw, 10);
      const sttPad = Number.isFinite(sttNum) ? String(sttNum).padStart(3, '0') : sttRaw;
      const word = String(r[idxWord] || '').trim();
      const meaning = idxMeaning >= 0 ? String(r[idxMeaning] || '').trim() : '';
      const phonetic = idxPhonetic >= 0 ? String(r[idxPhonetic] || '').trim() : '';
      const baseFileName = (idxFileName >= 0 && r[idxFileName] ? String(r[idxFileName]).trim() : '')
        || `${toCardKey(word).replace(/-/g, '_')}.webp`;
      const prompt = idxPrompt >= 0 ? String(r[idxPrompt] || '').trim() : '';

      const expectedFile = `${sttPad}_${baseFileName}`;
      const key = toCardKey(word);
      const srcArt = key ? path.join(CARDS_DIR, `${key}.webp`) : '';

      if (key && fs.existsSync(srcArt)) {
        fs.copyFileSync(srcArt, path.join(outDir, expectedFile));
        coveredKeys.add(key);
        found++;
      } else {
        missingRows.push([sttRaw, word, meaning, phonetic, expectedFile, prompt]);
      }
    }

    const missingCsv = [
      'STT,word,meaning,phonetic,file_name_du_kien,prompt',
      ...missingRows.map((r) => r.map(csvEscape).join(',')),
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(outDir, 'MISSING.csv'), missingCsv, 'utf8');

    summary.push({
      batch: batchName,
      total: dataRows.length,
      done: found,
      missing: missingRows.length,
    });
  }

  // Ghi bảng tổng hợp trạng thái các batch
  const summaryCsv = [
    'Batch,Tong_tu,Da_co_anh,Con_thieu',
    ...summary.map((s) => `${s.batch},${s.total},${s.done},${s.missing}`),
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(OUT_BASE, 'BATCH_STATUS.csv'), summaryCsv, 'utf8');

  // Kiểm xem có ảnh nào trong public/cards chưa nằm trong B01..B07 không
  const allArtKeys = fs
    .readdirSync(CARDS_DIR)
    .filter((f) => f.endsWith('.webp') && !f.endsWith('@sm.webp'))
    .map((f) => f.slice(0, -5));
  const extraArt = allArtKeys.filter((k) => !coveredKeys.has(k));

  console.log('=== TỔNG HỢP ẢNH THEO BATCH (B01 → B07) ===');
  for (const s of summary) {
    console.log(`  ${s.batch}: ${s.done} / ${s.total} có ảnh  |  còn thiếu: ${s.missing}`);
  }
  if (extraArt.length) {
    console.log(`\nẢnh có trong public/cards/ nhưng chưa nằm trong CSV B01..B07 (${extraArt.length}): ${extraArt.join(', ')}`);
  }
}

main();
