#!/usr/bin/env node
// scripts/audit-art-clarity.mjs
// Quét độ rõ nghĩa của ảnh thẻ từ vựng bằng Vertex AI Gemini 2.5 Flash Vision:
//  - --mode starter : quét đồng bộ 70 thẻ của 12 bài Starter (s1-*) -> docs/art/AUDIT-STARTER-70.json
//  - --mode submit-all : tạo JSONL và gửi Vertex AI Batch Vision cho toàn bộ 4,390 ảnh -> docs/art/audit-batch-job.json
//  - --mode collect-all : thu kết quả Batch Vision -> docs/art/AUDIT-ALL-4390.json & docs/art/AUDIT-REDRAW-LIST.json

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { VOCAB_TOPICS } from '../src/data/vocab/index.js';
import { toCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const CARDS_DIR = path.join(PUBLIC_DIR, 'cards');
const DOCS_ART = path.join(ROOT, 'docs', 'art');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const PROJECT_ID = 'optimal-mender-517601-b8';
const LOCATION = 'us-central1';
const BUCKET = 'cowdi-card-517601';
const SYNC_VISION_URL = `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/global/publishers/google/models/gemini-3-flash-preview:generateContent`;
const BATCH_MODEL = 'gemini-2.5-flash-image';

function extractJsonFromText(raw) {
  const s = String(raw || '').trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : s;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1));
  }
  return JSON.parse(candidate);
}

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

// Quét bản đồ cardKey -> { batch, file, smFile }
function buildArtIndex() {
  const idx = new Map();
  const batches = fs.readdirSync(CARDS_DIR).filter((d) => /^B\d+$/.test(d)).sort();
  for (const batch of batches) {
    const dir = path.join(CARDS_DIR, batch);
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.webp') || f.endsWith('@sm.webp')) continue;
      const m = f.match(/^(\d+)_(.+)\.webp$/);
      if (!m) continue;
      const key = m[2];
      const smName = `${m[1]}_${key}@sm.webp`;
      const smPath = path.join(dir, smName);
      idx.set(key, {
        batch,
        file: path.join(dir, f),
        smFile: fs.existsSync(smPath) ? smPath : path.join(dir, f),
        relPath: `public/cards/${batch}/${f}`,
      });
    }
  }
  return idx;
}

function buildAuditPrompt(word, meaning, context) {
  return `You are a strict QA visual reviewer for an English learning app for Vietnamese learners.
Look at this flashcard illustration for the English word "${word}" (intended Vietnamese meaning: "${meaning}", lesson/topic: "${context}").

Rate how IMMEDIATELY and UNMISTAKABLY a learner can recognize the exact meaning "${meaning}" from this image alone (without reading text):
- 5: Crystal clear, iconic, unmistakable in 1 second.
- 4: Clear and accurate, minor aesthetic imperfection only.
- 3: Somewhat ambiguous, too tiny/distant, overly anthropomorphized (e.g. a geometric shape turned into a character with hair/face that looks like a mirror/phone), or cluttered.
- 2: Confusing or misleading; hard to guess "${meaning}".
- 1: Wrong meaning (e.g. homonym confusion like "square" showing a city plaza instead of a geometric square), broken, or has unwanted text/letters inside the drawing.

Return ONLY valid JSON:
{"score": 1-5, "issue": "OK|WRONG_MEANING|ANTHRO_CONFUSING|TOO_SMALL|CLUTTERED|HAS_TEXT|VAGUE", "reasonVi": "nhận xét ngắn gọn tiếng Việt <= 18 từ", "redrawHintEn": "nếu score <= 3 thì gợi ý vẽ lại cụ thể bằng tiếng Anh <= 25 từ, ngược lại chuỗi rỗng"}`;
}

async function auditOneSync(token, item) {
  const b64 = fs.readFileSync(item.art.smFile).toString('base64');
  const res = await fetch(SYNC_VISION_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'image/webp', data: b64 } },
          { text: buildAuditPrompt(item.word, item.meaning, item.context) },
        ],
      }],
      generationConfig: {
        temperature: 0.1,
      },
    }),
  });
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const txt = parts.map((p) => p?.text || '').join('\n').trim();
  try {
    const parsed = extractJsonFromText(txt);
    return {
      key: item.key,
      word: item.word,
      meaning: item.meaning,
      context: item.context,
      relPath: item.art.relPath,
      score: Number(parsed.score) || 3,
      issue: parsed.issue || 'VAGUE',
      reasonVi: parsed.reasonVi || '',
      redrawHintEn: parsed.redrawHintEn || '',
    };
  } catch {
    return {
      key: item.key,
      word: item.word,
      meaning: item.meaning,
      context: item.context,
      relPath: item.art.relPath,
      score: 3,
      issue: 'PARSE_ERR',
      reasonVi: txt.slice(0, 120),
      redrawHintEn: '',
    };
  }
}

async function runStarterAudit() {
  const artIndex = buildArtIndex();
  const starterLessons = ALL_LESSONS.filter((l) => l.id.startsWith('s1-'));
  const items = [];
  const seen = new Set();
  for (const l of starterLessons) {
    for (const w of (l.words || l.vocabulary || [])) {
      const key = toCardKey(w.word);
      if (!key || seen.has(key)) continue;
      const art = artIndex.get(key);
      if (!art) continue;
      seen.add(key);
      items.push({ key, word: w.word, meaning: w.meaning, context: `${l.id} (${l.title})`, art });
    }
  }
  console.log(`[STARTER AUDIT] Đang quét ${items.length} thẻ Starter bằng Gemini 2.5 Flash Vision...`);
  const token = await getAccessToken();
  const results = new Array(items.length);
  let cursor = 0;
  const CONCURRENCY = 8;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await auditOneSync(token, items[i]);
    }
  }));

  results.sort((a, b) => a.score - b.score || a.context.localeCompare(b.context));
  const outPath = path.join(DOCS_ART, 'AUDIT-STARTER-70.json');
  fs.writeFileSync(outPath, JSON.stringify({
    auditedAt: new Date().toISOString(),
    total: results.length,
    needsRedraw: results.filter((r) => r.score <= 3).length,
    results,
  }, null, 2), 'utf8');

  const low = results.filter((r) => r.score <= 3);
  console.log(`\n=== KẾT QUẢ QUÉT 70 THẺ STARTER ===`);
  console.log(`Đạt (4-5 điểm): ${results.length - low.length} | Cần vẽ lại (<= 3 điểm): ${low.length}`);
  for (const r of low) {
    console.log(`  [${r.score}/5 ${r.issue}] ${r.word} (${r.meaning}) [${r.context}] — ${r.reasonVi}`);
  }
}

// Gom danh sách tất cả 4,390 thẻ kèm ngữ cảnh/nghĩa ưu tiên nhất (Starter > Lesson > Vocab > B14-B19 JSON)
function buildAllCardsMetadata(artIndex) {
  const meta = new Map();
  const put = (word, meaning, context, priority) => {
    const k = toCardKey(word);
    if (!k || !artIndex.has(k)) return;
    const prev = meta.get(k);
    if (!prev || priority > prev.priority) {
      meta.set(k, { key: k, word, meaning: meaning || word, context, priority, art: artIndex.get(k) });
    }
  };
  for (const b of ['B14', 'B15', 'B16', 'B17', 'B18', 'B19']) {
    const p = path.join(DOCS_ART, `${b}-WORDS-LIST.json`);
    if (!fs.existsSync(p)) continue;
    const doc = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const w of doc.words) put(w.word, w.meaning, `vocab:${w.subtopic || w.topic}`, 1);
  }
  for (const t of VOCAB_TOPICS) {
    for (const s of t.subtopics) {
      for (const w of s.words) put(w.word, w.meaning, `vocab:${s.id}`, 2);
    }
  }
  for (const l of ALL_LESSONS) {
    const pri = l.id.startsWith('s1-') ? 5 : 3;
    for (const w of (l.words || l.vocabulary || [])) {
      put(w.word, w.meaning, `lesson:${l.id}`, pri);
    }
  }
  // Bổ sung những file ảnh có trên đĩa nhưng chưa xuất hiện trong bài/vocab
  for (const [k, art] of artIndex) {
    if (!meta.has(k)) {
      meta.set(k, { key: k, word: k.replace(/-/g, ' '), meaning: k.replace(/-/g, ' '), context: art.batch, priority: 0, art });
    }
  }
  return [...meta.values()];
}

async function submitAllBatchAudit() {
  const artIndex = buildArtIndex();
  const items = buildAllCardsMetadata(artIndex);
  console.log(`[BATCH AUDIT] Chuẩn bị JSONL cho ${items.length} ảnh thẻ...`);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const localJsonl = path.join(os.tmpdir(), `cowdi-audit-all-${stamp}.jsonl`);
  const ws = fs.createWriteStream(localJsonl, 'utf8');
  for (const item of items) {
    const b64 = fs.readFileSync(item.art.smFile).toString('base64');
    const row = {
      key: item.key,
      request: {
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: 'image/webp', data: b64 } },
            { text: buildAuditPrompt(item.word, item.meaning, item.context) },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          responseModalities: ['TEXT'],
        },
      },
    };
    ws.write(JSON.stringify(row) + '\n');
  }
  await new Promise((resolve, reject) => { ws.end(resolve); ws.on('error', reject); });
  const sizeMb = (fs.statSync(localJsonl).size / 1024 / 1024).toFixed(1);
  console.log(`[BATCH AUDIT] Đã tạo ${localJsonl} (${sizeMb} MB). Đang tải lên GCS...`);

  const token = await getAccessToken();
  const gcsObj = `audit-clarity/input-${stamp}.jsonl`;
  const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(gcsObj)}`;
  const upRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
    body: fs.readFileSync(localJsonl),
  });
  if (!upRes.ok) throw new Error(`GCS upload failed: ${upRes.status} ${await upRes.text()}`);
  fs.unlinkSync(localJsonl);

  const inputUri = `gs://${BUCKET}/${gcsObj}`;
  const outputPrefix = `gs://${BUCKET}/audit-clarity/output-${stamp}/`;
  const jobUrl = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/batchPredictionJobs`;
  const jobRes = await fetch(jobUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      displayName: `cowdi-audit-clarity-${stamp}`,
      model: `publishers/google/models/${BATCH_MODEL}`,
      inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
      outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputPrefix } },
    }),
  });
  const jobData = await jobRes.json();
  if (!jobRes.ok) throw new Error(`Submit batch failed: ${jobRes.status} ${JSON.stringify(jobData)}`);

  const metaOut = {
    submittedAt: new Date().toISOString(),
    count: items.length,
    jobName: jobData.name,
    inputUri,
    outputPrefix,
    collected: false,
  };
  fs.writeFileSync(path.join(DOCS_ART, 'audit-batch-job.json'), JSON.stringify(metaOut, null, 2), 'utf8');
  console.log(`[BATCH AUDIT SUBMITTED]`, JSON.stringify(metaOut, null, 2));
}

async function collectAllBatchAudit() {
  const jobFile = path.join(DOCS_ART, 'audit-batch-job.json');
  const jobMeta = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
  const token = await getAccessToken();
  const statusRes = await fetch(`https://${LOCATION}-aiplatform.googleapis.com/v1/${jobMeta.jobName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const st = await statusRes.json();
  console.log(`[BATCH AUDIT STATUS] ${st.state} (${st.displayName})`);
  if (st.state !== 'JOB_STATE_SUCCEEDED') return;

  const outDir = st.outputInfo?.gcsOutputDirectory || jobMeta.outputPrefix;
  const prefix = outDir.replace(`gs://${BUCKET}/`, '').replace(/^\/+/, '');
  const listRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(prefix)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listData = await listRes.json();
  const predFiles = (listData.items || []).filter((it) => it.name.endsWith('.jsonl'));

  const artIndex = buildArtIndex();
  const metaList = buildAllCardsMetadata(artIndex);
  const metaByKey = new Map(metaList.map((m) => [m.key, m]));

  const results = [];
  for (const pf of predFiles) {
    const dl = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(pf.name)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await dl.text();
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      const m = metaByKey.get(row.key);
      const rawTxt = (row?.response?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('\n').trim();
      let parsed = {};
      try { parsed = extractJsonFromText(rawTxt); } catch { parsed = { score: 3, issue: 'PARSE_ERR', reasonVi: rawTxt.slice(0, 120) }; }
      results.push({
        key: row.key,
        word: m?.word || row.key,
        meaning: m?.meaning || '',
        context: m?.context || '',
        relPath: m?.art?.relPath || '',
        score: Number(parsed.score) || 3,
        issue: parsed.issue || 'VAGUE',
        reasonVi: parsed.reasonVi || '',
        redrawHintEn: parsed.redrawHintEn || '',
      });
    }
  }

  results.sort((a, b) => a.score - b.score || a.key.localeCompare(b.key));
  const redraw = results.filter((r) => r.score <= 3);
  fs.writeFileSync(path.join(DOCS_ART, 'AUDIT-ALL-4390.json'), JSON.stringify({
    collectedAt: new Date().toISOString(),
    total: results.length,
    scoreDist: {
      1: results.filter((r) => r.score === 1).length,
      2: results.filter((r) => r.score === 2).length,
      3: results.filter((r) => r.score === 3).length,
      4: results.filter((r) => r.score === 4).length,
      5: results.filter((r) => r.score === 5).length,
    },
    needsRedraw: redraw.length,
    results,
  }, null, 2), 'utf8');

  fs.writeFileSync(path.join(DOCS_ART, 'AUDIT-REDRAW-LIST.json'), JSON.stringify({
    collectedAt: new Date().toISOString(),
    count: redraw.length,
    words: redraw,
  }, null, 2), 'utf8');

  jobMeta.collected = true;
  jobMeta.collectedAt = new Date().toISOString();
  fs.writeFileSync(jobFile, JSON.stringify(jobMeta, null, 2), 'utf8');
  console.log(`=== COLLECT BATCH AUDIT XONG: ${results.length} ảnh | Cần vẽ lại (<=3 điểm): ${redraw.length} ===`);
}

async function runSyncAllAudit() {
  const artIndex = buildArtIndex();
  const items = buildAllCardsMetadata(artIndex);
  const progressFile = path.join(DOCS_ART, 'AUDIT-ALL-4390.json');
  const existingMap = new Map();
  if (fs.existsSync(progressFile)) {
    try {
      const prev = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
      for (const r of (prev.results || [])) {
        if (r?.key && r.issue !== 'PARSE_ERR') existingMap.set(r.key, r);
      }
    } catch { /* ignore */ }
  }

  const todo = items.filter((it) => !existingMap.has(it.key));
  console.log(`[SYNC VISION ALL] Tổng ${items.length} ảnh | Đã có: ${existingMap.size} | Cần quét: ${todo.length} (gemini-3-flash-preview, concurrency=12)...`);

  let token = await getAccessToken();
  let tokenAt = Date.now();
  const refreshTokenIfNeeded = async () => {
    if (Date.now() - tokenAt > 45 * 60 * 1000) {
      token = await getAccessToken();
      tokenAt = Date.now();
    }
    return token;
  };

  let cursor = 0;
  let doneNow = 0;
  const t0 = Date.now();
  const saveProgress = () => {
    const all = [...existingMap.values()].sort((a, b) => a.score - b.score || a.key.localeCompare(b.key));
    const redraw = all.filter((r) => r.score <= 3 && r.issue !== 'PARSE_ERR');
    fs.writeFileSync(progressFile, JSON.stringify({
      collectedAt: new Date().toISOString(),
      total: all.length,
      scoreDist: {
        1: all.filter((r) => r.score === 1).length,
        2: all.filter((r) => r.score === 2).length,
        3: all.filter((r) => r.score === 3).length,
        4: all.filter((r) => r.score === 4).length,
        5: all.filter((r) => r.score === 5).length,
      },
      needsRedraw: redraw.length,
      results: all,
    }, null, 2), 'utf8');
    fs.writeFileSync(path.join(DOCS_ART, 'AUDIT-REDRAW-LIST.json'), JSON.stringify({
      collectedAt: new Date().toISOString(),
      count: redraw.length,
      words: redraw,
    }, null, 2), 'utf8');
  };

  const CONCURRENCY = 12;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < todo.length) {
      const item = todo[cursor++];
      const tok = await refreshTokenIfNeeded();
      const res = await auditOneSync(tok, item);
      existingMap.set(item.key, res);
      doneNow++;
      if (doneNow % 200 === 0) {
        saveProgress();
        const mins = ((Date.now() - t0) / 60000).toFixed(1);
        const rate = (doneNow / Math.max(0.1, (Date.now() - t0) / 60000)).toFixed(0);
        console.log(`  ... ${existingMap.size}/${items.length} ảnh (${rate} ảnh/phút, ${mins}p)`);
      }
    }
  }));

  saveProgress();
  const finalAll = [...existingMap.values()];
  const redraw = finalAll.filter((r) => r.score <= 3 && r.issue !== 'PARSE_ERR');
  console.log(`=== SYNC VISION ALL XONG: ${finalAll.length}/${items.length} ảnh | Cần vẽ lại (<=3 điểm): ${redraw.length} ===`);
}

const mode = getArg('mode', 'starter');
if (mode === 'starter') await runStarterAudit();
else if (mode === 'sync-all') await runSyncAllAudit();
else if (mode === 'submit-all') await submitAllBatchAudit();
else if (mode === 'collect-all') await collectAllBatchAudit();
else throw new Error('Dùng --mode starter | sync-all | submit-all | collect-all');
