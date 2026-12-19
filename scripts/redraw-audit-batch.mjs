#!/usr/bin/env node
// scripts/redraw-audit-batch.mjs
// Đọc docs/art/AUDIT-REDRAW-LIST.json và tự động vẽ lại toàn bộ ảnh thẻ score <= 3 qua Vertex AI Batch Image (-50%):
//  - --mode submit  : tạo JSONL (chia lô <= 300 thẻ/job nếu nhiều) -> gửi Batch Image -> lưu docs/art/redraw-batch-jobs.json
//  - --mode collect : kiểm tra & tải toàn bộ job xong, backup ảnh cũ vào image/backup-redraw-clarity-2026-12-17/,
//                     ghi đè .webp + @sm.webp (512 & 256). Trả exit code 0 nếu TẤT CẢ job đã xong (hoặc exit 2 nếu còn đang chạy).

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS_ART = path.join(ROOT, 'docs', 'art');
const BACKUP_DIR = path.join(ROOT, 'image', 'backup-redraw-clarity-2026-12-17');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const PROJECT_ID = 'optimal-mender-517601-b8';
const LOCATION = 'us-central1';
const BUCKET = 'cowdi-card-517601';
const MODEL = 'gemini-2.5-flash-image';
const JOBS_FILE = path.join(DOCS_ART, 'redraw-batch-jobs.json');

const STYLE_BASE =
  'Match the EXACT art style of the attached reference illustrations: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm soft matte pastel watercolor children\'s storybook coloring on a clean airy warm off-white paper background, centered 1:1 square composition with generous clean margin, soft tiny ground shadow. Strictly NO text, NO English/Vietnamese words, NO letters, NO numbers (unless the word itself is a number), NO watermark, NO frames.';

// 31 thẻ Starter đã được vẽ lại hoàn chỉnh ở Đợt 1 — bỏ qua không vẽ đè lại
const ALREADY_FIXED_STARTER = new Set([
  'yes', 'square', 'black', 'five', 'four', 'eight', 'friend', 'nine',
  'big', 'small', 'short', 'slow', 'red', 'green', 'yellow', 'blue',
  'orange', 'white', 'one', 'pink', 'brown', 'two', 'circle', 'six',
  'three', 'heart', 'rectangle', 'gray', 'long', 'bye', 'thank-you', 'uncle',
]);

function getArg(name, fallback = '') {
  const idx = process.argv.indexOf(`--${name}`);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

async function getAccessToken() {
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
  return data.access_token;
}

function buildRedrawPrompt(item) {
  const hint = item.redrawHintEn ? `Visual direction: ${item.redrawHintEn}. ` : '';
  return `A crystal-clear, iconic, unmistakable educational flashcard illustration for the English vocabulary word "${item.word}" (exact Vietnamese meaning: "${item.meaning}", context: ${item.context}). ${hint}Depict ONE clear focal object or unmistakable everyday scene so a learner recognizes "${item.meaning}" immediately in 1 second without any confusion or unnecessary anthropomorphism. ${STYLE_BASE}`;
}

async function submitRedrawJobs() {
  const maxScore = Number(getArg('max-score', '3'));
  const listPath = path.join(DOCS_ART, 'AUDIT-REDRAW-LIST.json');
  if (!fs.existsSync(listPath)) throw new Error('Chưa có docs/art/AUDIT-REDRAW-LIST.json');
  const doc = JSON.parse(fs.readFileSync(listPath, 'utf8'));
  const targets = (doc.words || []).filter(
    (w) => w.score <= maxScore && w.relPath && !ALREADY_FIXED_STARTER.has(w.key) && w.issue !== 'PARSE_ERR',
  );

  if (targets.length === 0) {
    fs.writeFileSync(JOBS_FILE, JSON.stringify({ submittedAt: new Date().toISOString(), total: 0, jobs: [] }, null, 2));
    console.log('[REDRAW BATCH] Không có thẻ nào cần vẽ lại!');
    return;
  }

  console.log(`[REDRAW BATCH] Chuẩn bị gửi vẽ lại ${targets.length} thẻ (score <= ${maxScore})...`);
  const token = await getAccessToken();
  const ref1 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp')).toString('base64');
  const ref2 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp')).toString('base64');

  const CHUNK_SIZE = 300;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const jobs = [];

  for (let start = 0, partNo = 1; start < targets.length; start += CHUNK_SIZE, partNo++) {
    const chunk = targets.slice(start, start + CHUNK_SIZE);
    const localJsonl = path.join(os.tmpdir(), `cowdi-redraw-${stamp}-p${partNo}.jsonl`);
    const ws = fs.createWriteStream(localJsonl, 'utf8');
    for (const item of chunk) {
      const row = {
        key: item.key,
        request: {
          contents: [{
            role: 'user',
            parts: [
              { inlineData: { mimeType: 'image/webp', data: ref1 } },
              { inlineData: { mimeType: 'image/webp', data: ref2 } },
              { text: buildRedrawPrompt(item) },
            ],
          }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
        },
      };
      ws.write(JSON.stringify(row) + '\n');
    }
    await new Promise((resolve, reject) => { ws.end(resolve); ws.on('error', reject); });

    const gcsObj = `redraw-clarity/input-${stamp}-p${partNo}.jsonl`;
    const upRes = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(gcsObj)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
      body: fs.readFileSync(localJsonl),
    });
    fs.unlinkSync(localJsonl);
    if (!upRes.ok) throw new Error(`GCS upload failed p${partNo}: ${upRes.status}`);

    const inputUri = `gs://${BUCKET}/${gcsObj}`;
    const outputPrefix = `gs://${BUCKET}/redraw-clarity/output-${stamp}-p${partNo}/`;
    const jobRes = await fetch(`https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/batchPredictionJobs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: `cowdi-redraw-clarity-${stamp}-p${partNo}`,
        model: `publishers/google/models/${MODEL}`,
        inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
        outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputPrefix } },
      }),
    });
    const jobData = await jobRes.json();
    if (!jobRes.ok) throw new Error(`Submit redraw p${partNo} failed: ${jobRes.status} ${JSON.stringify(jobData)}`);

    jobs.push({
      id: `REDRAW-P${partNo}`,
      count: chunk.length,
      jobName: jobData.name,
      outputPrefix,
      collected: false,
      keys: chunk.map((c) => ({ key: c.key, relPath: c.relPath, word: c.word, meaning: c.meaning })),
    });
    console.log(`  ✅ Submitted REDRAW-P${partNo} (${chunk.length} thẻ): ${jobData.name}`);
  }

  fs.writeFileSync(JOBS_FILE, JSON.stringify({
    submittedAt: new Date().toISOString(),
    total: targets.length,
    jobs,
  }, null, 2), 'utf8');
}

async function collectRedrawJobs() {
  if (!fs.existsSync(JOBS_FILE)) throw new Error('Chưa có docs/art/redraw-batch-jobs.json');
  const meta = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
  const token = await getAccessToken();
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  let allDone = true;
  let totalOk = 0;
  let totalFailed = [];

  for (const job of meta.jobs) {
    if (job.collected) {
      totalOk += job.savedCount || 0;
      continue;
    }
    const stRes = await fetch(`https://${LOCATION}-aiplatform.googleapis.com/v1/${job.jobName}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const st = await stRes.json();
    console.log(`[REDRAW ${job.id}] ${st.state}`);
    const isTerminal = ['JOB_STATE_SUCCEEDED', 'JOB_STATE_FAILED', 'JOB_STATE_PARTIALLY_SUCCEEDED', 'JOB_STATE_CANCELLED'].includes(st.state);
    if (!isTerminal) {
      allDone = false;
      continue;
    }

    const outDir = st.outputInfo?.gcsOutputDirectory || job.outputPrefix;
    const prefix = outDir.replace(`gs://${BUCKET}/`, '').replace(/^\/+/, '');
    const listRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(prefix)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const listData = await listRes.json();
    const predFiles = (listData.items || []).filter((it) => it.name.endsWith('.jsonl'));
    const byKey = new Map(job.keys.map((k) => [k.key, k]));

    let ok = 0;
    const savedSet = new Set();
    for (const pf of predFiles) {
      const dl = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(pf.name)}?alt=media`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const text = await dl.text();
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        const row = JSON.parse(line);
        const info = byKey.get(row.key);
        if (!info) continue;
        const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
        if (!part) continue;
        const buf = Buffer.from(part.inlineData.data, 'base64');
        const absFile = path.join(ROOT, info.relPath);
        const absSm = absFile.replace(/\.webp$/, '@sm.webp');
        const bkBase = path.basename(absFile);
        if (!fs.existsSync(path.join(BACKUP_DIR, bkBase)) && fs.existsSync(absFile)) {
          fs.copyFileSync(absFile, path.join(BACKUP_DIR, bkBase));
        }
        await sharp(buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86, effort: 5 }).toFile(absFile);
        await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 5 }).toFile(absSm);
        savedSet.add(row.key);
        ok++;
      }
    }
    const failed = job.keys.filter((k) => !savedSet.has(k.key)).map((k) => k.key);
    job.collected = true;
    job.finalState = st.state;
    job.collectedAt = new Date().toISOString();
    job.savedCount = ok;
    job.failedKeys = failed;
    totalOk += ok;
    totalFailed.push(...failed);
    fs.writeFileSync(JOBS_FILE, JSON.stringify(meta, null, 2), 'utf8');
    console.log(`  ✅ Thu xong ${job.id} (${st.state}): ${ok}/${job.count} thẻ, ${failed.length} thiếu/lỗi`);
  }

  fs.writeFileSync(JOBS_FILE, JSON.stringify(meta, null, 2), 'utf8');
  if (allDone) {
    console.log(`=== ALL REDRAW JOBS DONE: ${totalOk}/${meta.total} thẻ, ${totalFailed.length} lỗi ===`);
    process.exit(0);
  } else {
    console.log('=== STILL RUNNING — sẽ kiểm tra lại ở chu kỳ sau ===');
    process.exit(2);
  }
}

const mode = getArg('mode', 'submit');
if (mode === 'submit') await submitRedrawJobs();
else if (mode === 'collect') await collectRedrawJobs();
else throw new Error('Dùng --mode submit | collect');
