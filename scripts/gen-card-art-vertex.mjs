#!/usr/bin/env node
// scripts/gen-card-art-vertex.mjs
// Pipeline tạo ảnh Flashcard Cowdi qua Google Cloud Vertex AI (dùng $300 Free Trial credit).
//
// Các chế độ:
//   1. Test / vẽ lẻ (Sync):
//      node scripts/gen-card-art-vertex.mjs --mode sync --batch B01 --limit 5
//
//   2. Chạy lô lớn giảm 50% chi phí (Vertex AI Batch API qua GCS):
//      node scripts/gen-card-art-vertex.mjs --mode batch-submit --batch B01
//      node scripts/gen-card-art-vertex.mjs --mode batch-status
//      node scripts/gen-card-art-vertex.mjs --mode batch-collect --batch B01
//
//   3. Xuất trang HTML duyệt nhanh ảnh (QA contact sheet):
//      node scripts/gen-card-art-vertex.mjs --mode review --batch B01
//
//   4. Vẽ lại các thẻ lỗi từ file RETRY.csv:
//      node scripts/gen-card-art-vertex.mjs --mode sync --retry-csv image/vocab-flashcards/B01/RETRY.csv --force

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { toCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'public', 'cards');
const VOCAB_DIR = path.join(ROOT, 'image', 'vocab-flashcards');
const CSV_DIR = path.join(VOCAB_DIR, 'csv-batches');
const RAW_BASE = path.join(VOCAB_DIR, 'raw');
const JOBS_FILE = path.join(VOCAB_DIR, 'vertex-jobs.json');

const DEFAULT_KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const DEFAULT_BUCKET = process.env.COWDI_GCS_BUCKET || 'cowdi-card-517601';
const DEFAULT_MODEL = process.env.COWDI_IMAGE_MODEL || 'gemini-2.5-flash-image';
const DEFAULT_LOCATION = process.env.COWDI_VERTEX_LOCATION || 'us-central1';
const DEFAULT_BATCH_LOCATION = process.env.COWDI_VERTEX_BATCH_LOCATION || 'us-central1';
const DEFAULT_STYLE_REFS = [
  path.join(CARDS_DIR, 'B01', '001_hello@sm.webp'),
  path.join(CARDS_DIR, 'B01', '002_please@sm.webp'),
];
const STORYBOOK_STYLE_PROMPT =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NOT thick cartoon outlines), soft warm matte pastel children\'s picture-book coloring, gentle airbrushed rosy blush cheeks, glossy cute dark eyes with tiny white highlights, subtle hand-drawn hair strands and clothing folds, soft tiny oval ground shadow on pure white background (#FFFFFF). Copy ONLY the art style, line weight, shading, and gentle East Asian picture-book charm — draw the requested subject naturally (do NOT copy the purple outfit or conical hat unless requested). Single centered subject with generous white margin. Strictly NO text, NO letters, NO words, NO numbers, NO watermark, NO frame, NO border.';

// ── CLI Parsing ──────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const opts = {
    mode: 'sync',
    batches: [],
    all: false,
    limit: 0,
    model: DEFAULT_MODEL,
    location: DEFAULT_LOCATION,
    locations: [],
    batchLocation: DEFAULT_BATCH_LOCATION,
    bucket: DEFAULT_BUCKET,
    keyPath: DEFAULT_KEY_PATH,
    concurrency: 3,
    force: false,
    dryRun: false,
    retryCsv: '',
    redrawCsv: '',
    jobId: '',
    onlyKeys: [],
    noStyleRef: false,
    delayMs: 0,
    maxConsecutive403: 3,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--mode') opts.mode = next();
    else if (a === '--batch') opts.batches.push(...next().split(',').map((s) => s.trim().toUpperCase()).filter(Boolean));
    else if (a === '--all') opts.all = true;
    else if (a === '--limit') opts.limit = Number.parseInt(next(), 10) || 0;
    else if (a === '--model') opts.model = next();
    else if (a === '--location') opts.location = next();
    else if (a === '--locations') opts.locations = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--batch-location') opts.batchLocation = next();
    else if (a === '--bucket') opts.bucket = next();
    else if (a === '--key') opts.keyPath = next();
    else if (a === '--concurrency') opts.concurrency = Math.max(1, Number.parseInt(next(), 10) || 3);
    else if (a === '--force') opts.force = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--retry-csv') opts.retryCsv = path.resolve(next());
    else if (a === '--redraw-csv') opts.redrawCsv = path.resolve(next());
    else if (a === '--job') opts.jobId = next();
    else if (a === '--keys') opts.onlyKeys.push(...next().split(',').map((s) => toCardKey(s.trim())).filter(Boolean));
    else if (a === '--no-style-ref') opts.noStyleRef = true;
    else if (a === '--delay') opts.delayMs = Math.max(0, Number.parseInt(next(), 10) || 0);
    else if (a === '--max-consecutive-403') opts.maxConsecutive403 = Math.max(1, Number.parseInt(next(), 10) || 3);
  }
  return opts;
}

// ── CSV Helpers ──────────────────────────────────────────────────────────────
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

function scanExistingCardKeys() {
  const existing = new Set();
  if (!fs.existsSync(CARDS_DIR)) return existing;
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && ent.name.endsWith('.webp') && !ent.name.endsWith('@sm.webp')) {
        const stem = ent.name.replace(/\.webp$/i, '').replace(/^\d+[_\-\s]+/, '').replace(/_/g, ' ');
        const key = toCardKey(stem);
        if (key) existing.add(key);
      }
    }
  };
  walk(CARDS_DIR);
  return existing;
}

function loadBatchItems(batchNames, { includeExisting = false, retryCsv = '', redrawCsv = '' } = {}) {
  const existing = includeExisting ? new Set() : scanExistingCardKeys();
  const forceKeys = new Set();
  if (redrawCsv && fs.existsSync(redrawCsv)) {
    const raw = fs.readFileSync(redrawCsv, 'utf8').replace(/^\uFEFF/, '');
    const rows = parseCsv(raw);
    const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
    const idxBatch = header.indexOf('batch');
    const idxWord = header.indexOf('word');
    for (let i = 1; i < rows.length; i++) {
      const b = idxBatch >= 0 ? (rows[i][idxBatch] || '').trim().toUpperCase() : '';
      if (batchNames.length && b && !batchNames.includes(b)) continue;
      const k = toCardKey(rows[i][idxWord] || '');
      if (k) forceKeys.add(k);
    }
  }
  const items = [];

  if (retryCsv) {
    const raw = fs.readFileSync(retryCsv, 'utf8').replace(/^\uFEFF/, '');
    const rows = parseCsv(raw);
    const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
    const idxBatch = header.indexOf('batch');
    const idxStt = header.indexOf('stt');
    const idxWord = header.indexOf('word');
    const idxMeaning = header.indexOf('meaning');
    const idxPrompt = header.indexOf('prompt');
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const word = (r[idxWord] || '').trim();
      const key = toCardKey(word);
      if (!key) continue;
      const sttNum = Number.parseInt(r[idxStt] || String(i), 10);
      const sttPad = String(Number.isFinite(sttNum) ? sttNum : i).padStart(3, '0');
      const batch = (idxBatch >= 0 && r[idxBatch] ? r[idxBatch].trim().toUpperCase() : 'RETRY');
      items.push({
        batch,
        sttPad,
        key,
        word,
        meaning: idxMeaning >= 0 ? (r[idxMeaning] || '').trim() : '',
        prompt: idxPrompt >= 0 ? (r[idxPrompt] || '').trim() : '',
      });
    }
    return items;
  }

  const allCsvs = fs
    .readdirSync(CSV_DIR)
    .filter((f) => /^flashcard_B\d+\.csv$/i.test(f))
    .sort();

  const selected = batchNames.length
    ? allCsvs.filter((f) => batchNames.includes(f.match(/(B\d+)/i)[1].toUpperCase()))
    : allCsvs;

  for (const csvFile of selected) {
    const batch = csvFile.match(/(B\d+)/i)[1].toUpperCase();
    const raw = fs.readFileSync(path.join(CSV_DIR, csvFile), 'utf8').replace(/^\uFEFF/, '');
    const rows = parseCsv(raw);
    const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
    const idxStt = header.indexOf('stt');
    const idxWord = header.indexOf('word');
    const idxMeaning = header.indexOf('meaning');
    const idxPrompt = header.indexOf('prompt');
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const word = (r[idxWord] || '').trim();
      const key = toCardKey(word);
      if (!key) continue;
      if (!includeExisting && existing.has(key) && !forceKeys.has(key)) continue;
      const sttNum = Number.parseInt(idxStt >= 0 ? r[idxStt] : String(i), 10);
      const sttPad = String(Number.isFinite(sttNum) ? sttNum : i).padStart(3, '0');
      items.push({
        batch,
        sttPad,
        key,
        word,
        meaning: idxMeaning >= 0 ? (r[idxMeaning] || '').trim() : '',
        prompt: idxPrompt >= 0 ? (r[idxPrompt] || '').trim() : '',
      });
    }
  }
  return items;
}

// ── GCP Auth (Pure Node RS256 JWT) ───────────────────────────────────────────
function createGcpAuth(keyPath) {
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Không tìm thấy file key GCP: ${keyPath}`);
  }
  const key = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  let cachedToken = null;
  let expiresAt = 0;

  async function getAccessToken() {
    const now = Math.floor(Date.now() / 1000);
    if (cachedToken && now < expiresAt - 120) return cachedToken;
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(JSON.stringify({
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: key.token_uri,
      exp: now + 3600,
      iat: now,
    })).toString('base64url');
    const sig = crypto.createSign('RSA-SHA256').update(`${header}.${claim}`).sign(key.private_key, 'base64url');
    const res = await fetch(key.token_uri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claim}.${sig}`,
      }),
    });
    const data = await res.json();
    if (!data.access_token) {
      throw new Error(`Lấy access token thất bại: ${JSON.stringify(data)}`);
    }
    cachedToken = data.access_token;
    expiresAt = now + (data.expires_in || 3600);
    return cachedToken;
  }

  return { projectId: key.project_id, clientEmail: key.client_email, getAccessToken };
}

let cachedStyleRefParts = null;
function getStyleRefParts(useRef = true) {
  if (!useRef) return [];
  if (cachedStyleRefParts) return cachedStyleRefParts;
  cachedStyleRefParts = [];
  for (const p of DEFAULT_STYLE_REFS) {
    if (fs.existsSync(p)) {
      cachedStyleRefParts.push({
        inlineData: {
          mimeType: 'image/webp',
          data: fs.readFileSync(p).toString('base64'),
        },
      });
    }
  }
  return cachedStyleRefParts;
}

function adaptPromptToStorybookStyle(rawPrompt, item) {
  // Bỏ phần hậu tố style sticker viền dày cũ ("Flat 2D vector sticker...") để tránh xung đột với style 001_hello / 002_please
  let subject = String(rawPrompt || '')
    .replace(/Flat 2D vector sticker[\s\S]*$/i, '')
    .trim();
  // Tránh trường hợp "a cute chibi child showing 'woman'" vẽ ra 2 người (1 bé chỉ vào 1 người lớn)
  const personWords = new Set(['boy', 'girl', 'man', 'woman', 'baby', 'mom', 'dad', 'mother', 'father', 'teacher', 'doctor', 'nurse', 'chef', 'king', 'queen']);
  const faceCloseUpMap = {
    face: 'A large close-up portrait of a cute chibi child\'s smiling face filling most of the frame, clearly showing the whole face.',
    eye: 'A large close-up of a cute chibi child\'s face with one finger gently pointing right next to their big sparkling eye, clearly highlighting the eye.',
    ear: 'A large close-up of a cute chibi child\'s head turned slightly to the side, tucking hair behind their ear with one finger pointing to their ear, clearly highlighting the ear.',
    nose: 'A large close-up of a cute chibi child\'s face with one finger gently touching the tip of their cute little nose, clearly highlighting the nose.',
    mouth: 'A large close-up of a cute chibi child\'s happy face with one finger pointing to their open smiling mouth, clearly highlighting the mouth.',
    tongue: 'A large close-up of a cute chibi child\'s playful face sticking out their cute pink tongue happily, clearly highlighting the tongue.',
    lip: 'A large close-up of a cute chibi child\'s face with one finger gently pointing to their rosy lips, clearly highlighting the lips.',
    cheek: 'A large close-up of a cute chibi child\'s face happily poking one soft rosy pink cheek with a finger, clearly highlighting the cheek.',
    chin: 'A large close-up of a cute chibi child\'s face resting/pointing gently at their chin with one finger, clearly highlighting the chin.',
    forehead: 'A large close-up of a cute chibi child\'s face parting bangs slightly and pointing gently to their forehead, clearly highlighting the forehead.',
    eyebrow: 'A large close-up of a cute chibi child\'s face raising one expressive eyebrow and pointing gently to the eyebrow, clearly highlighting the eyebrow.',
    eyelash: 'A large close-up of a cute chibi child\'s face with eyes gently closed/blinking to show long delicate curved eyelashes clearly, finger pointing near the eyelashes.',
    drawing: 'A cute chibi child sitting happily at a small wooden table drawing a colorful flower on a sketchbook with colored pencils.',
    screenshot: 'A cute pastel tablet computer screen with a tiny dotted camera frame corner icon capturing a picture of a cute smiling cow wallpaper on the screen.',
    schedule: 'A charming pastel wall planner calendar with colorful little time blocks, tiny clock icon, and cute star stickers representing a daily timetable.',
    controversial: 'Two cute chibi children facing each other in a friendly debate with two contrasting speech bubbles (one showing a smiling sun icon, one showing a cute moon icon) and a question mark between them.',
    slot: 'A cute pastel wooden desk organizer calendar showing a highlighted empty time slot with a tiny clock and a little bookmark arrow pointing to it.',
    'predatory-journal': 'A sneaky cartoon wolf wearing glasses holding a fake shiny magazine booklet with a tiny red warning magnifying glass hovering over it, children storybook metaphor.',
    famine: 'An empty ceramic rice bowl resting on a dry cracked golden field with a single wilted wheat stalk and a warm dry sun above, gentle educational children picture-book illustration.',
  };
  if (item && faceCloseUpMap[item.key]) {
    subject = faceCloseUpMap[item.key];
  } else if (item && personWords.has(item.key)) {
    subject = `A single cute chibi ${item.word} (${item.meaning || item.word}), standing warmly and smiling directly at the viewer.`;
  } else if (!subject) {
    subject = `A clear, charming illustration of "${item?.word || ''}"${item?.meaning ? ` (meaning: ${item.meaning})` : ''}.`;
  }
  return `${subject} ${STORYBOOK_STYLE_PROMPT}`;
}

function buildGenerateRequest(prompt, item, { useStyleRef = true, model = DEFAULT_MODEL } = {}) {
  const finalPrompt = adaptPromptToStorybookStyle(prompt, item);
  const parts = [...getStyleRefParts(useStyleRef), { text: finalPrompt }];
  const generationConfig = { responseModalities: ['IMAGE'] };
  if (/3\.1|nano-banana/i.test(model)) {
    generationConfig.imageConfig = { aspectRatio: '1:1', imageSize: '1K' };
  }
  return {
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    generationConfig,
  };
}

function extractImageFromResponse(json) {
  const candidates = json?.candidates || [];
  for (const cand of candidates) {
    const parts = cand?.content?.parts || [];
    for (const p of parts) {
      const inline = p.inlineData || p.inline_data;
      if (inline?.data) {
        return {
          mimeType: inline.mimeType || inline.mime_type || 'image/png',
          buffer: Buffer.from(inline.data, 'base64'),
        };
      }
    }
  }
  return null;
}

function extFromMime(mime) {
  if (/webp/i.test(mime)) return '.webp';
  if (/jpe?g/i.test(mime)) return '.jpg';
  return '.png';
}

// ── Mode 1: Sync Generation ──────────────────────────────────────────────────
async function generateOneSync(auth, opts, item, overrideLocation = '') {
  const loc = overrideLocation || opts.location;
  const host = loc === 'global' ? 'aiplatform.googleapis.com' : `${loc}-aiplatform.googleapis.com`;
  const url = `https://${host}/v1/projects/${auth.projectId}/locations/${loc}/publishers/google/models/${opts.model}:generateContent`;
  const body = JSON.stringify(buildGenerateRequest(item.prompt, item, { useStyleRef: !opts.noStyleRef, model: opts.model }));

  let lastStatus = 0;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const token = await auth.getAccessToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
    });
    lastStatus = res.status;
    if (res.status === 429 || res.status === 403 || res.status >= 500) {
      let errHint = '';
      if (attempt === 1) {
        try {
          const txt = await res.text();
          errHint = ` (${txt.replace(/\s+/g, ' ').slice(0, 140)})`;
        } catch {}
      }
      const waitMs = res.status === 429 ? Math.min(30000, attempt * 6000) : attempt * 3000;
      console.warn(`  [retry ${attempt}/6] ${item.key} @${loc}: HTTP ${res.status}${errHint}, đợi ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 200)}`);
    }
    const img = extractImageFromResponse(data);
    if (!img) {
      const reason = data?.candidates?.[0]?.finishReason || 'NO_IMAGE';
      throw new Error(`Không có ảnh trả về (finishReason=${reason})`);
    }
    const rawDir = path.join(RAW_BASE, item.batch);
    fs.mkdirSync(rawDir, { recursive: true });
    for (const oldExt of ['.png', '.jpg', '.webp']) {
      const oldPath = path.join(rawDir, `${item.sttPad}_${item.key}${oldExt}`);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    const outPath = path.join(rawDir, `${item.sttPad}_${item.key}${extFromMime(img.mimeType)}`);
    fs.writeFileSync(outPath, img.buffer);
    return { outPath, bytes: img.buffer.length, rawDir };
  }
  throw new Error(`Hết 4 lần thử lại (HTTP ${lastStatus})`);
}

async function runSync(auth, opts) {
  let items = loadBatchItems(opts.batches, { includeExisting: opts.force || opts.onlyKeys.length > 0, retryCsv: opts.retryCsv });
  if (opts.onlyKeys.length > 0) {
    const set = new Set(opts.onlyKeys);
    items = items.filter((it) => set.has(it.key));
  }
  if (opts.limit > 0) items = items.slice(0, opts.limit);
  if (!items.length) {
    console.log('Không có thẻ nào cần vẽ (tất cả đã có ảnh).');
    return;
  }
  const locs = opts.locations.length ? opts.locations : [opts.location];
  const workerCount = opts.locations.length ? Math.min(locs.length, items.length) : Math.min(opts.concurrency, items.length);
  console.log(`[SYNC] Model: ${opts.model} (${locs.join(',')}) | Số thẻ: ${items.length} | Workers: ${workerCount}${opts.delayMs ? ` | Delay: ${opts.delayMs}ms` : ''}`);
  if (opts.dryRun) {
    for (const it of items.slice(0, 10)) console.log(`  - [${it.batch}/${it.sttPad}] ${it.key} (${it.word})`);
    if (items.length > 10) console.log(`  ... và ${items.length - 10} thẻ nữa`);
    return;
  }

  let okCount = 0;
  let consecutive403 = 0;
  let abortedForQuota = false;
  const failed = [];
  const touchedRawDirs = new Set();
  const touchedBatches = new Set();

  let cursor = 0;
  async function worker(workerIdx) {
    const workerLoc = locs[workerIdx % locs.length];
    while (cursor < items.length && !abortedForQuota) {
      const idx = cursor++;
      const item = items[idx];
      const t0 = Date.now();
      try {
        const res = await generateOneSync(auth, opts, item, workerLoc);
        okCount++;
        consecutive403 = 0;
        touchedRawDirs.add(res.rawDir);
        touchedBatches.add(item.batch);
        console.log(`  [${idx + 1}/${items.length}] OK  ${item.batch}/${item.sttPad}_${item.key} @${workerLoc} (${(res.bytes / 1024).toFixed(1)} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      } catch (err) {
        failed.push({ item, error: err.message });
        console.error(`  [${idx + 1}/${items.length}] ERR ${item.batch}/${item.sttPad}_${item.key} @${workerLoc}: ${err.message}`);
        if (/HTTP 403/.test(err.message)) {
          consecutive403++;
          if (consecutive403 >= opts.maxConsecutive403) {
            abortedForQuota = true;
            console.warn(`  [STOP] Dừng sớm sau ${consecutive403} lỗi HTTP 403 liên tiếp để chờ hạ nhiệt quota.`);
            break;
          }
        } else {
          consecutive403 = 0;
        }
      }
      if (opts.delayMs > 0 && cursor < items.length && !abortedForQuota) {
        await new Promise((r) => setTimeout(r, opts.delayMs));
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, (_, wi) => worker(wi)));

  console.log(`\n=== KẾT QUẢ SYNC: ${okCount}/${items.length} thành công, ${failed.length} lỗi ===`);
  if (touchedRawDirs.size > 0) {
    postProcessRawDirs([...touchedRawDirs]);
    for (const b of touchedBatches) {
      if (/^B\d+$/.test(b)) generateReviewHtml(b);
    }
  }
}

// ── GCS Helpers (for Vertex AI Batch API) ────────────────────────────────────
async function gcsUpload(auth, bucket, objectName, contentBuffer, contentType = 'application/jsonl') {
  const token = await auth.getAccessToken();
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType },
    body: contentBuffer,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`GCS upload failed (${res.status}): ${JSON.stringify(data)}`);
  return `gs://${bucket}/${objectName}`;
}

async function gcsListObjects(auth, bucket, prefix) {
  const token = await auth.getAccessToken();
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o?prefix=${encodeURIComponent(prefix)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json();
  if (!res.ok) throw new Error(`GCS list failed (${res.status}): ${JSON.stringify(data)}`);
  return data.items || [];
}

async function gcsDownloadText(auth, bucket, objectName) {
  const token = await auth.getAccessToken();
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}?alt=media`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`GCS download failed (${res.status}): ${await res.text()}`);
  return res.text();
}

function loadJobs() {
  if (!fs.existsSync(JOBS_FILE)) return [];
  return JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
}

function saveJobs(jobs) {
  fs.mkdirSync(path.dirname(JOBS_FILE), { recursive: true });
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2) + '\n', 'utf8');
}

// ── Mode 2: Vertex AI Batch Submit / Status / Collect (-50% cost) ───────────
async function runBatchSubmit(auth, opts) {
  let items = loadBatchItems(opts.batches, { includeExisting: opts.force, retryCsv: opts.retryCsv, redrawCsv: opts.redrawCsv });
  if (opts.limit > 0) items = items.slice(0, opts.limit);
  if (!items.length) {
    console.log('Không có thẻ nào thiếu ảnh để gửi Batch.');
    return;
  }

  const tag = opts.batches.length ? opts.batches.join('-') : 'ALL';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const jobDisplayName = `cowdi-cards-${tag}-${stamp}`;
  const inputObject = `cowdi-cards/input/${jobDisplayName}.jsonl`;
  const outputPrefix = `cowdi-cards/output/${jobDisplayName}/`;

  // Mỗi dòng JSONL mang `custom_id` để khớp ngược về batch/stt/key khi tải kết quả
  const jsonlLines = items.map((it) =>
    JSON.stringify({
      custom_id: `${it.batch}|${it.sttPad}|${it.key}`,
      request: buildGenerateRequest(it.prompt, it, { useStyleRef: !opts.noStyleRef, model: opts.model }),
    })
  );

  console.log(`[BATCH-SUBMIT] Model: ${opts.model} | Location: ${opts.batchLocation} | Thẻ: ${items.length}`);
  if (opts.dryRun) {
    console.log(`  Input GCS:  gs://${opts.bucket}/${inputObject}`);
    console.log(`  Output GCS: gs://${opts.bucket}/${outputPrefix}`);
    return;
  }

  const inputUri = await gcsUpload(auth, opts.bucket, inputObject, Buffer.from(jsonlLines.join('\n') + '\n', 'utf8'));
  console.log(`  Đã upload JSONL -> ${inputUri}`);

  const token = await auth.getAccessToken();
  const loc = opts.batchLocation;
  const host = loc === 'global' ? 'aiplatform.googleapis.com' : `${loc}-aiplatform.googleapis.com`;
  const url = `https://${host}/v1/projects/${auth.projectId}/locations/${loc}/batchPredictionJobs`;
  const payload = {
    displayName: jobDisplayName,
    model: `publishers/google/models/${opts.model}`,
    inputConfig: {
      instancesFormat: 'jsonl',
      gcsSource: { uris: [inputUri] },
    },
    outputConfig: {
      predictionsFormat: 'jsonl',
      gcsDestination: { outputUriPrefix: `gs://${opts.bucket}/${outputPrefix}` },
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const job = await res.json();
  if (!res.ok) {
    throw new Error(`Tạo Batch Job thất bại (${res.status}): ${JSON.stringify(job)}`);
  }

  const jobs = loadJobs();
  jobs.unshift({
    name: job.name,
    displayName: jobDisplayName,
    batches: opts.batches.length ? opts.batches : ['ALL'],
    model: opts.model,
    location: loc,
    count: items.length,
    inputUri,
    outputPrefix,
    bucket: opts.bucket,
    state: job.state,
    createdAt: new Date().toISOString(),
    collected: false,
  });
  saveJobs(jobs);

  console.log(`  Đã gửi Batch Job thành công!`);
  console.log(`  Job Name: ${job.name}`);
  console.log(`  State:    ${job.state}`);
  console.log(`  Kiểm tra tiến độ bằng: node scripts/gen-card-art-vertex.mjs --mode batch-status`);
}

async function runBatchStatus(auth) {
  const jobs = loadJobs();
  if (!jobs.length) {
    console.log('Chưa có Batch Job nào trong vertex-jobs.json.');
    return;
  }
  const token = await auth.getAccessToken();
  for (const j of jobs) {
    const loc = j.location || DEFAULT_BATCH_LOCATION;
    const host = loc === 'global' ? 'aiplatform.googleapis.com' : `${loc}-aiplatform.googleapis.com`;
    const res = await fetch(`https://${host}/v1/${j.name}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      j.state = data.state;
      j.completionStats = data.completionStats || null;
      j.error = data.error || null;
    }
    const stats = j.completionStats
      ? `ok=${j.completionStats.successfulCount || 0} fail=${j.completionStats.failedCount || 0}`
      : '';
    console.log(`- [${j.displayName}] ${j.state} (${j.count} thẻ ${stats}) collected=${j.collected}`);
    if (j.error) console.log(`  ERROR: ${j.error.message}`);
  }
  saveJobs(jobs);
}

async function runBatchCollect(auth, opts) {
  const jobs = loadJobs();
  const targetJobs = jobs.filter((j) => {
    if (opts.jobId) return j.name.includes(opts.jobId) || j.displayName.includes(opts.jobId);
    if (opts.batches.length) return !j.collected && j.batches.some((b) => opts.batches.includes(b));
    return !j.collected;
  });

  if (!targetJobs.length) {
    console.log('Không có Batch Job nào chưa collect.');
    return;
  }

  const touchedRawDirs = new Set();
  const touchedBatches = new Set();

  for (const j of targetJobs) {
    const objs = await gcsListObjects(auth, j.bucket, j.outputPrefix);
    const jsonlObjs = objs.filter((o) => o.name.endsWith('.jsonl'));
    if (!jsonlObjs.length) {
      console.log(`[${j.displayName}] Chưa thấy file .jsonl kết quả trong gs://${j.bucket}/${j.outputPrefix}`);
      continue;
    }
    let extracted = 0;
    let failed = 0;
    for (const o of jsonlObjs) {
      const text = await gcsDownloadText(auth, j.bucket, o.name);
      for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        const rec = JSON.parse(line);
        const cid = rec.custom_id || rec.request?.custom_id || '';
        const [batch, sttPad, key] = cid.split('|');
        const img = extractImageFromResponse(rec.response || rec);
        if (!batch || !key || !img) {
          failed++;
          continue;
        }
        const rawDir = path.join(RAW_BASE, batch);
        fs.mkdirSync(rawDir, { recursive: true });
        const outPath = path.join(rawDir, `${sttPad}_${key}${extFromMime(img.mimeType)}`);
        fs.writeFileSync(outPath, img.buffer);
        touchedRawDirs.add(rawDir);
        touchedBatches.add(batch);
        extracted++;
      }
    }
    j.collected = true;
    console.log(`[${j.displayName}] Đã tải ${extracted} ảnh (lỗi/thiếu: ${failed}).`);
  }

  saveJobs(jobs);
  if (touchedRawDirs.size > 0) {
    postProcessRawDirs([...touchedRawDirs]);
    for (const b of touchedBatches) {
      if (/^B\d+$/.test(b)) generateReviewHtml(b);
    }
  }
}

// ── Post-processing & QA HTML Contact Sheet ──────────────────────────────────
function postProcessRawDirs(rawDirs) {
  console.log(`\n[POST-PROCESS] Chạy build-card-art.mjs + build-card-keys.mjs...`);
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-card-art.mjs'), '--in', rawDirs.join(',')], {
    stdio: 'inherit',
  });
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-card-keys.mjs')], {
    stdio: 'inherit',
  });
  execFileSync('node', [path.join(ROOT, 'scripts', 'organize-card-batches.mjs')], {
    stdio: 'inherit',
  });
}

function generateReviewHtml(batchName) {
  const csvPath = path.join(CSV_DIR, `flashcard_${batchName}.csv`);
  if (!fs.existsSync(csvPath)) return;
  const rows = parseCsv(fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, ''));
  const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
  const idxStt = header.indexOf('stt');
  const idxWord = header.indexOf('word');
  const idxMeaning = header.indexOf('meaning');
  const idxPrompt = header.indexOf('prompt');

  const cards = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const word = (r[idxWord] || '').trim();
    const key = toCardKey(word);
    if (!key) continue;
    const sttNum = Number.parseInt(idxStt >= 0 ? r[idxStt] : String(i), 10);
    const sttPad = String(Number.isFinite(sttNum) ? sttNum : i).padStart(3, '0');
    const relImg = `../../public/cards/${batchName}/${sttPad}_${key}@sm.webp`;
    const absImg = path.join(CARDS_DIR, batchName, `${sttPad}_${key}@sm.webp`);
    if (!fs.existsSync(absImg)) continue;
    cards.push({
      batch: batchName,
      stt: sttPad,
      key,
      word,
      meaning: idxMeaning >= 0 ? (r[idxMeaning] || '').trim() : '',
      prompt: idxPrompt >= 0 ? (r[idxPrompt] || '').trim() : '',
      img: relImg,
    });
  }

  const outHtml = path.join(VOCAB_DIR, `review-${batchName}.html`);
  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>QA Flashcard ${batchName} (${cards.length} ảnh)</title>
<style>
  body { font-family: system-ui, sans-serif; background: #f8fafc; margin: 0; padding: 16px; }
  header { position: sticky; top: 0; background: #fff; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; display: flex; gap: 12px; align-items: center; z-index: 10; }
  button { background: #dc2626; color: #fff; border: 0; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; margin-top: 16px; }
  .card { background: #fff; border: 2px solid #e2e8f0; border-radius: 12px; padding: 8px; cursor: pointer; text-align: center; transition: 0.15s; }
  .card.bad { border-color: #dc2626; background: #fef2f2; }
  .card img { width: 100%; aspect-ratio: 1; object-fit: contain; background: #fff; border-radius: 8px; }
  .w { font-weight: 700; font-size: 14px; margin-top: 6px; }
  .m { font-size: 12px; color: #475569; }
  .s { font-size: 11px; color: #94a3b8; }
</style></head><body>
<header>
  <strong>QA ${batchName}: ${cards.length} ảnh</strong>
  <span>Bấm vào ảnh lỗi (có chữ / sai nghĩa) để đánh dấu đỏ (<b id="cnt">0</b>)</span>
  <button onclick="exportRetry()">Tải RETRY.csv</button>
</header>
<div class="grid" id="grid"></div>
<script>
const cards = ${JSON.stringify(cards)};
const bad = new Set();
const grid = document.getElementById('grid');
cards.forEach((c, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = '<img loading="lazy" src="'+c.img+'"><div class="s">#'+c.stt+'</div><div class="w">'+c.word+'</div><div class="m">'+c.meaning+'</div>';
  el.onclick = () => {
    if (bad.has(i)) { bad.delete(i); el.classList.remove('bad'); }
    else { bad.add(i); el.classList.add('bad'); }
    document.getElementById('cnt').textContent = bad.size;
  };
  grid.appendChild(el);
});
function esc(v){ const s = String(v||''); return /[",\\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; }
function exportRetry(){
  const rows = ['batch,STT,word,meaning,prompt'];
  [...bad].forEach(i => { const c = cards[i]; rows.push([c.batch,c.stt,c.word,c.meaning,c.prompt].map(esc).join(',')); });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.join('\\n')+'\\n'], {type:'text/csv'}));
  a.download = 'RETRY-${batchName}.csv';
  a.click();
}
</script></body></html>`;
  fs.writeFileSync(outHtml, html, 'utf8');
  console.log(`Đã xuất trang QA duyệt ảnh: image/vocab-flashcards/review-${batchName}.html (${cards.length} ảnh)`);
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const opts = parseArgs(process.argv);
  if (opts.mode === 'review') {
    const targets = opts.batches.length ? opts.batches : ['B01'];
    for (const b of targets) generateReviewHtml(b);
    return;
  }

  const auth = createGcpAuth(opts.keyPath);
  if (opts.mode === 'sync') await runSync(auth, opts);
  else if (opts.mode === 'batch-submit') await runBatchSubmit(auth, opts);
  else if (opts.mode === 'batch-status') await runBatchStatus(auth);
  else if (opts.mode === 'batch-collect') await runBatchCollect(auth, opts);
  else {
    console.error(`Mode không hợp lệ: ${opts.mode}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('LỖI:', err.message);
  process.exit(1);
});
