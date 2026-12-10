#!/usr/bin/env node
// scripts/build-card-art.mjs — Xử lý ảnh PNG/WebP gốc sang public/cards/{cardKey}.webp (960px) & @sm.webp (480px)
// Tự phát hiện & cắt nhẹ viền khung sát mép (như bộ B02), trim nền trắng và căn giữa vuông đẹp.
// Xuất kèm báo cáo file > 80KB và file CSV danh sách từ còn thiếu ảnh (MISSING_CARDS.csv).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { toCardKey, isValidCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'cards');
const CARD_KEYS_PATH = path.join(ROOT, 'shared', 'card-keys.json');
const MISSING_CSV_PATH = path.join(ROOT, 'image', 'vocab-flashcards', 'MISSING_CARDS.csv');
const CSV_BATCH_DIR = path.join(ROOT, 'image', 'vocab-flashcards', 'csv-batches');

function loadBatchLookup() {
  const lookup = new Map();
  if (!fs.existsSync(CSV_BATCH_DIR)) return lookup;
  const files = fs.readdirSync(CSV_BATCH_DIR).filter((f) => /^flashcard_B\d+\.csv$/i.test(f)).sort();
  for (const file of files) {
    const batch = file.match(/(B\d+)/i)[1].toUpperCase();
    const lines = fs.readFileSync(path.join(CSV_BATCH_DIR, file), 'utf8')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter(Boolean);
    if (lines.length < 2) continue;
    const header = lines[0].split(',').map((s) => s.replace(/^\uFEFF/, '').trim().replace(/^"|"$/g, '').toLowerCase());
    const idxStt = header.indexOf('stt');
    const idxWord = header.indexOf('word');
    if (idxWord < 0) continue;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      const rawWord = (cols[idxWord] || '').trim().replace(/^"|"$/g, '');
      const rawStt = idxStt >= 0 ? (cols[idxStt] || '').trim().replace(/^"|"$/g, '') : String(i);
      const sttNum = Number.parseInt(rawStt, 10);
      const sttPad = String(Number.isFinite(sttNum) ? sttNum : i).padStart(3, '0');
      const key = toCardKey(rawWord);
      if (key && !lookup.has(key)) lookup.set(key, { batch, sttPad });
    }
  }
  return lookup;
}

function scanExistingArtRecursive(dir, set = new Set()) {
  if (!fs.existsSync(dir)) return set;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) scanExistingArtRecursive(full, set);
    else if (ent.isFile() && ent.name.endsWith('.webp') && !ent.name.endsWith('@sm.webp')) {
      const k = filenameToCardKey(ent.name);
      if (k) set.add(k);
    }
  }
  return set;
}

const DEFAULT_INPUT_DIRS = [
  path.join(ROOT, 'image', 'vocab-flashcards', 'B01-drive'),
  path.join(ROOT, 'image', 'vocab-flashcards', 'B02-drive'),
];

const QUALITY = 82;
const LARGE_SIZE = 960;
const SMALL_SIZE = 480;
const MAX_WARN_BYTES = 80 * 1024;

function parseArgs(argv) {
  const dirs = [];
  let trimBorder = true;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--in' && argv[i + 1]) {
      dirs.push(...argv[++i].split(',').map((s) => path.resolve(s.trim())));
    } else if (argv[i] === '--no-border-trim') {
      trimBorder = false;
    }
  }
  return {
    dirs: dirs.length ? dirs : DEFAULT_INPUT_DIRS.filter((d) => fs.existsSync(d)),
    trimBorder,
  };
}

/**
 * Chuyển tên file ảnh gốc (`Apple.png`, `001_bowl.webp`, `Almond milk.png`) sang `cardKey`.
 */
export function filenameToCardKey(filename) {
  const base = path.basename(filename, path.extname(filename));
  const stripped = base.replace(/^\d+[_\-\s]+/, '').replace(/_/g, ' ');
  return toCardKey(stripped);
}

/**
 * Kiểm tra mép ngoài của ảnh có viền khung màu không (như bộ B02).
 * Nếu trung bình độ sáng dải viền 1.5% ngoài cùng < 245 -> có viền khung, cần crop vào trong 3.5%.
 */
async function hasColoredOuterFrame(inputPath) {
  const meta = await sharp(inputPath).metadata();
  const w = meta.width || 0;
  const h = meta.height || 0;
  if (w < 100 || h < 100) return false;

  // Lấy 1 dải mảnh sát mép trên (top strip) và mép trái (left strip)
  const stripH = Math.max(4, Math.round(h * 0.012));
  const { data } = await sharp(inputPath)
    .extract({ left: Math.round(w * 0.1), top: 0, width: Math.round(w * 0.8), height: stripH })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let sum = 0;
  for (let i = 0; i < data.length; i++) sum += data[i];
  const avg = sum / data.length;
  return avg < 246;
}

async function processImage(inputPath, outLarge, outSmall, { trimBorder }) {
  const meta = await sharp(inputPath).metadata();
  let pipeline = sharp(inputPath).flatten({ background: '#ffffff' });

  let borderTrimmed = false;
  if (trimBorder && meta.width && meta.height && (await hasColoredOuterFrame(inputPath))) {
    const padX = Math.round(meta.width * 0.038);
    const padY = Math.round(meta.height * 0.038);
    pipeline = pipeline.extract({
      left: padX,
      top: padY,
      width: Math.max(1, meta.width - padX * 2),
      height: Math.max(1, meta.height - padY * 2),
    });
    borderTrimmed = true;
  }

  // Trim khoảng trắng thừa quanh chủ thể, rồi đặt gọn vào khung vuông nền trắng có lề 6%
  const trimmedBuf = await pipeline
    .trim({ background: '#ffffff', threshold: 14 })
    .png()
    .toBuffer();

  const innerLarge = Math.round(LARGE_SIZE * 0.88);
  const padLarge = Math.round((LARGE_SIZE - innerLarge) / 2);

  await sharp(trimmedBuf)
    .resize(innerLarge, innerLarge, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .extend({
      top: padLarge,
      bottom: LARGE_SIZE - innerLarge - padLarge,
      left: padLarge,
      right: LARGE_SIZE - innerLarge - padLarge,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(outLarge);

  await sharp(outLarge)
    .resize(SMALL_SIZE, SMALL_SIZE, { fit: 'contain', background: '#ffffff' })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(outSmall);

  const largeBytes = fs.statSync(outLarge).size;
  const smallBytes = fs.statSync(outSmall).size;
  return { borderTrimmed, largeBytes, smallBytes };
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function main() {
  const { dirs, trimBorder } = parseArgs(process.argv);
  if (!dirs.length) {
    console.error('Không tìm thấy thư mục ảnh đầu vào. Truyền --in dir1,dir2');
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const cardKeys = fs.existsSync(CARD_KEYS_PATH)
    ? JSON.parse(fs.readFileSync(CARD_KEYS_PATH, 'utf8'))
    : {};

  const files = [];
  for (const dir of dirs) {
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(png|webp|jpe?g)$/i.test(f)) continue;
      files.push({ dir: path.basename(dir), fullPath: path.join(dir, f), name: f });
    }
  }

  console.log(`[build-card-art] Đang xử lý ${files.length} ảnh từ ${dirs.length} thư mục...`);

  const stats = {
    processed: 0,
    borderTrimmed: 0,
    matchedKeys: new Set(),
    unmatchedFiles: [],
    oversized: [],
    duplicates: [],
    errors: [],
  };

  const batchLookup = loadBatchLookup();
  for (const item of files) {
    const key = filenameToCardKey(item.name);
    if (!key || !isValidCardKey(key)) {
      stats.unmatchedFiles.push(`${item.dir}/${item.name} (khoá không hợp lệ)`);
      continue;
    }
    if (stats.matchedKeys.has(key)) {
      stats.duplicates.push(`${key} (${item.dir}/${item.name})`);
    }

    const loc = batchLookup.get(key);
    const targetDir = loc ? path.join(OUT_DIR, loc.batch) : path.join(OUT_DIR, 'extra');
    fs.mkdirSync(targetDir, { recursive: true });
    const stem = loc ? `${loc.sttPad}_${key}` : key;
    const outLarge = path.join(targetDir, `${stem}.webp`);
    const outSmall = path.join(targetDir, `${stem}@sm.webp`);
    try {
      const res = await processImage(item.fullPath, outLarge, outSmall, { trimBorder });
      stats.processed++;
      if (res.borderTrimmed) stats.borderTrimmed++;
      stats.matchedKeys.add(key);
      if (res.largeBytes > MAX_WARN_BYTES) {
        stats.oversized.push({ key, kb: (res.largeBytes / 1024).toFixed(1) });
      }
      if (!cardKeys[key]) {
        stats.unmatchedFiles.push(`${item.dir}/${item.name} -> "${key}" (chưa có trong card-keys.json)`);
      }
    } catch (err) {
      stats.errors.push(`${item.dir}/${item.name}: ${err.message}`);
    }
  }

  // So khớp với toàn bộ card-keys.json để xuất danh sách ảnh còn thiếu
  const allKeys = Object.keys(cardKeys).filter((k) => k !== '_aliases');
  const existingArt = scanExistingArtRecursive(OUT_DIR);

  const missingRows = [];
  const missingByTopic = new Map();
  for (const k of allKeys) {
    if (existingArt.has(k)) continue;
    const info = cardKeys[k];
    const topic = info.topic || 'other';
    missingByTopic.set(topic, (missingByTopic.get(topic) || 0) + 1);
    missingRows.push([k, info.word, topic, info.subtopic || '', info.lessonId || '']);
  }

  fs.mkdirSync(path.dirname(MISSING_CSV_PATH), { recursive: true });
  const csvLines = [
    'cardKey,word,topic,subtopic,lessonId',
    ...missingRows.map((r) => r.map(csvEscape).join(',')),
  ];
  fs.writeFileSync(MISSING_CSV_PATH, csvLines.join('\n') + '\n', 'utf8');

  console.log('\n=== BÁO CÁO BUILD-CARD-ART ===');
  console.log(`Đã xuất WebP (960px + 480px): ${stats.processed} ảnh (${stats.borderTrimmed} ảnh tự cắt viền khung ngoài)`);
  console.log(`Khớp với từ vựng hiện có:     ${allKeys.filter((k) => existingArt.has(k)).length} / ${allKeys.length} từ`);
  console.log(`Còn thiếu ảnh (cần vẽ thêm):  ${missingRows.length} từ -> đã lưu tại image/vocab-flashcards/MISSING_CARDS.csv`);
  console.log(`File > 80 KB:                 ${stats.oversized.length}`);
  if (stats.oversized.length) {
    console.log('  Top > 80KB:', stats.oversized.slice(0, 10).map((x) => `${x.key} (${x.kb}KB)`).join(', '));
  }
  if (stats.unmatchedFiles.length) {
    console.log(`Ảnh chưa khớp card-keys.json (${stats.unmatchedFiles.length}):`);
    for (const u of stats.unmatchedFiles.slice(0, 15)) console.log(`  - ${u}`);
  }
  if (stats.duplicates.length) {
    console.log(`Trùng tên giữa các batch (${stats.duplicates.length}): ${stats.duplicates.join(', ')}`);
  }
  if (stats.errors.length) {
    console.log(`Lỗi (${stats.errors.length}):`, stats.errors.slice(0, 10));
  }
  console.log('\nThiếu ảnh theo chủ đề:');
  for (const [t, c] of [...missingByTopic.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${t}: ${c}`);
  }
}

main();
