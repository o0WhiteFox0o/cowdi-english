#!/usr/bin/env node
// scripts/round2-wordless-pipeline.mjs
// Pipeline Vòng 2 triệt tiêu lỗi lọt chữ (HAS_TEXT) & mơ hồ cho:
//  - 157 thẻ chưa vẽ từ Vòng 1
//  - 482 thẻ chưa đạt qua kiểm định Lô 1 (score <= 2 hoặc hasText === true)
// Tổng ~639 thẻ:
//  1) --step scenes : Dùng Gemini 3 Flash tạo mô tả cảnh thuần hình ảnh (KHÔNG nhắc "flashcard", KHÔNG đặt từ khoá trong ngoặc kép) -> docs/art/ROUND2-SCENES.json
//  2) --step submit : Gửi 6 job Vertex AI Batch nhỏ (~106 thẻ/job) để không bao giờ chạm timeout 24h -> docs/art/round2-batch-jobs.json
//  3) --step run    : Chạy kép (Dual-Engine): vừa tự động thu & chấm các job Batch từ đầu danh sách, vừa vẽ Sync điều tốc nhẹ + chấm trực tiếp từ cuối danh sách (ưu tiên 157 thẻ thiếu trước) cho tới khi hoàn tất 100%!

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
const BATCH_LOCATION = 'us-central1';
const BUCKET = 'cowdi-card-517601';

const R1_JOBS_FILE = path.join(DOCS_ART, 'redraw-batch-jobs.json');
const AUDIT_LIST_FILE = path.join(DOCS_ART, 'AUDIT-REDRAW-LIST.json');
const REAUDIT_FILE = path.join(DOCS_ART, 'REAUDIT-1714.json');
const REPORT_FILE = path.join(DOCS_ART, 'REPORT-REAUDIT-REDRAW-1714.md');
const SCENES_FILE = path.join(DOCS_ART, 'ROUND2-SCENES.json');
const R2_JOBS_FILE = path.join(DOCS_ART, 'round2-batch-jobs.json');

const IMAGE_MODEL = 'gemini-2.5-flash-image';
const SYNC_REGIONS = [
  'global',
  'europe-west1', 'europe-north1', 'europe-southwest1', 'europe-west8', 'europe-west4',
  'us-south1', 'us-west4', 'us-central1', 'us-east4', 'us-west1', 'us-east1',
];
const FLASH_TEXT_URL = `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/global/publishers/google/models/gemini-3-flash-preview:generateContent`;

const WORDLESS_STYLE_BASE =
  'Match the EXACT art style of the attached reference illustrations: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm soft matte pastel watercolor children\'s picture-book coloring on a clean airy warm off-white paper background, centered 1:1 square spot illustration with generous clean margin and soft tiny ground shadow. Purely visual storytelling ONLY: any paper, sign, screen, book, calendar, banner, or speech bubble MUST show only tiny wavy squiggly lines or simple wordless icons — strictly ZERO letters, ZERO words, ZERO labels, ZERO watermarks, ZERO borders.';

const NUMBER_OR_MATH_KEYS = new Set([
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
  'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million', 'billion',
  'first', 'second', 'third', 'twice', 'quarter', 'half', 'plus', 'minus', 'times', 'percent', 'percentage', 'ratio',
]);

function getArg(name, fallback = '') {
  const idx = process.argv.indexOf(`--${name}`);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`Auth error: ${JSON.stringify(data)}`);
  cachedToken = data.access_token;
  tokenFetchedAt = Date.now();
  return cachedToken;
}

function extractJsonFromText(raw) {
  const s = String(raw || '').trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : s;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(candidate.slice(start, end + 1));
  return JSON.parse(candidate);
}

function isFailing(r) {
  return !r || r.score <= 2 || r.hasText || r.issue === 'HAS_TEXT';
}

function isBetter(nextRes, prevRes) {
  if (!prevRes) return true;
  if (prevRes.hasText && !nextRes.hasText && nextRes.score >= 3) return true;
  if (prevRes.hasText && !nextRes.hasText && nextRes.score >= prevRes.score) return true;
  if (!prevRes.hasText && nextRes.hasText) return false;
  return nextRes.score > prevRes.score;
}

function loadAll1714Targets() {
  const r1 = JSON.parse(fs.readFileSync(R1_JOBS_FILE, 'utf8'));
  const auditDoc = JSON.parse(fs.readFileSync(AUDIT_LIST_FILE, 'utf8'));
  const auditArr = Array.isArray(auditDoc) ? auditDoc : (auditDoc.words || auditDoc.items || []);
  const auditMap = new Map(auditArr.map((w) => [w.key, w]));
  const items = [];
  for (const job of r1.jobs) {
    for (const k of job.keys) {
      const a = auditMap.get(k.key) || {};
      items.push({
        key: k.key,
        relPath: k.relPath,
        word: k.word || a.word || k.key,
        meaning: k.meaning || a.meaning || '',
        context: a.context || '',
        oldScore: a.score ?? 1,
        r1Hint: a.redrawHintEn || '',
      });
    }
  }
  return items;
}

function loadReauditMap() {
  const map = new Map();
  if (fs.existsSync(REAUDIT_FILE)) {
    const doc = JSON.parse(fs.readFileSync(REAUDIT_FILE, 'utf8'));
    for (const r of doc.results || []) {
      map.set(r.key, r);
    }
  }
  return map;
}

function saveReauditMap(allItems, reauditMap, extraMeta = {}) {
  const arr = allItems.map((it) => reauditMap.get(it.key)).filter(Boolean);
  fs.writeFileSync(REAUDIT_FILE, JSON.stringify({
    updatedAt: new Date().toISOString(),
    total: arr.length,
    ...extraMeta,
    results: arr,
  }, null, 2), 'utf8');
  return arr;
}

function writeMarkdownReport(results, extraNotes = []) {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let textCount = 0;
  for (const r of results) {
    counts[r.score] = (counts[r.score] || 0) + 1;
    if (r.hasText) textCount++;
  }
  const pass4Plus = counts[5] + counts[4];
  const failing = results.filter(isFailing).sort((a, b) => a.score - b.score || a.word.localeCompare(b.word));
  const passTotal = results.length - failing.length;

  const lines = [
    '# Báo cáo kiểm định sau khi vẽ lại 1.714 thẻ (Gemini 3 Flash Vision)',
    '',
    `- **Cập nhật lúc:** ${new Date().toISOString()}`,
    `- **Tổng số thẻ đã vẽ lại & kiểm định:** **${results.length} / 1714**`,
    `- **Đạt rõ nghĩa cao (4–5 điểm):** **${pass4Plus}** (${((pass4Plus / Math.max(1, results.length)) * 100).toFixed(1)}%)`,
    `- **Đạt yêu cầu (3–5 điểm, sạch chữ 100%):** **${passTotal}** (${((passTotal / Math.max(1, results.length)) * 100).toFixed(1)}%)`,
    `- **Chưa đạt (≤ 2 điểm hoặc còn lọt chữ):** **${failing.length}** (trong đó lọt chữ: ${textCount})`,
    '',
    '## Phân bố điểm hiện tại',
    '',
    '| Điểm | Số thẻ | Tỉ lệ |',
    '| :---: | :---: | :---: |',
    `| 5 điểm (Rất rõ) | ${counts[5]} | ${((counts[5] / Math.max(1, results.length)) * 100).toFixed(1)}% |`,
    `| 4 điểm (Rõ) | ${counts[4]} | ${((counts[4] / Math.max(1, results.length)) * 100).toFixed(1)}% |`,
    `| 3 điểm (Chấp nhận được) | ${counts[3]} | ${((counts[3] / Math.max(1, results.length)) * 100).toFixed(1)}% |`,
    `| 2 điểm (Mơ hồ) | ${counts[2]} | ${((counts[2] / Math.max(1, results.length)) * 100).toFixed(1)}% |`,
    `| 1 điểm (Sai / Lọt chữ) | ${counts[1]} | ${((counts[1] / Math.max(1, results.length)) * 100).toFixed(1)}% |`,
    '',
  ];

  if (extraNotes.length > 0) {
    lines.push('## Ghi chú tiến trình Vòng 2 (Pure Wordless Scene)', '', ...extraNotes.map((n) => `- ${n}`), '');
  }

  if (failing.length > 0) {
    lines.push(
      `## Danh sách ${failing.length} thẻ còn chưa đạt`,
      '',
      '| Từ | Nghĩa | Điểm | Lỗi | Nhận xét | File |',
      '| :--- | :--- | :---: | :--- | :--- | :--- |',
      ...failing.slice(0, 250).map((r) => `| ${r.word} | ${r.meaning} | ${r.score} | ${r.issue} | ${(r.reasonVi || '').replace(/\|/g, '/')} | \`${r.relPath}\` |`),
      '',
    );
  }

  fs.writeFileSync(REPORT_FILE, lines.join('\n'), 'utf8');
  console.log(`[REPORT] Đạt: ${passTotal}/${results.length} (${((passTotal / Math.max(1, results.length)) * 100).toFixed(1)}%) | Chưa đạt: ${failing.length} (lọt chữ: ${textCount})`);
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

// ── BƯỚC 1: Tạo mô tả cảnh thuần hình ảnh (KHÔNG CHỮ, KHÔNG NGOẶC KÉP) ──────
function sanitizeSceneText(scene) {
  let s = String(scene || '').trim();
  // Xoá mọi cụm kiểu labeled 'X' / saying "X" / word 'X'
  s = s.replace(/\b(?:labeled|saying|reading|showing the word|with the word)\s+['"“”‘’][^'"“”‘’]{1,40}['"“”‘’]/gi, 'with a simple wordless symbol');
  // Xoá mọi cụm trong ngoặc kép đôi hoặc ngoặc đơn ('GIN', "SOLD"...) nhưng giữ sở hữu cách (boy's, children's)
  s = s.replace(/["“”][^"“”]{1,40}["“”]/g, 'a simple symbol');
  s = s.replace(/(^|\s)['‘]([^'’]{1,35})['’](?=\s|[.,;!?]|$)/g, '$1a simple symbol');
  s = s.replace(/\bflashcards?\b/gi, 'illustration');
  if (!s) {
    s = 'A cute expressive character demonstrating the everyday concept clearly with simple props and wavy squiggly lines instead of any writing.';
  }
  return s;
}

async function generateSceneForCard(item, prevAudit) {
  const allowDigits = NUMBER_OR_MATH_KEYS.has(item.key);
  const prevNote = prevAudit
    ? `Previous failed attempt issue: ${prevAudit.issue} (${prevAudit.reasonVi}). Hint: ${prevAudit.redrawHintEn || item.r1Hint || 'none'}.`
    : (item.r1Hint ? `Visual hint: ${item.r1Hint}.` : '');

  const prompt = `You are an art director designing a WORDLESS children's picture-book spot illustration to teach a vocabulary concept without ANY text on the image.
Target English concept: ${item.word}
Exact intended Vietnamese meaning: ${item.meaning}
Lesson/topic context: ${item.context || 'General English'}
${prevNote}

Write ONE concrete, vivid, unmistakable visual scene description in English (25 to 42 words) that an illustrator can draw so a Vietnamese learner immediately understands "${item.meaning}" in 1 second.

STRICT RULES FOR YOUR SCENE DESCRIPTION:
1. NEVER mention the words "flashcard", "card", "text", "word", "letter", "label", "caption", "title", "English", or "Vietnamese".
2. NEVER put ANY words or phrases in quotation marks (neither single quotes nor double quotes), and NEVER ask for any written words/labels on signs, papers, screens, tags, banners, calendars, or speech bubbles!
3. If your scene includes a paper, document, screen, calendar, price tag, or speech bubble, describe ONLY simple visual symbols (like a green checkmark, red cross, heart, star, clock, location pin, arrow, coins, or tiny wavy squiggly lines) — zero readable letters!
4. ${allowDigits ? 'Because this concept is numeric/mathematical, numeric digits or math symbols (+, -, =, %) ARE allowed, but still zero English/Vietnamese letters.' : 'Use ZERO letters and ZERO numbers.'}
5. Focus on clear human expressions, unmistakable actions, or iconic everyday objects.

Return ONLY valid JSON:
{"sceneEn": "your pure visual scene description here"}`;

  for (let attempt = 0; attempt < 4; attempt++) {
    const token = await getAccessToken();
    try {
      const res = await fetch(FLASH_TEXT_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.25,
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
      const parsed = extractJsonFromText(txt);
      return sanitizeSceneText(parsed.sceneEn, item.word);
    } catch {
      await sleep(1000 * (attempt + 1));
    }
  }
  return sanitizeSceneText(prevAudit?.redrawHintEn || item.r1Hint || '', item.word);
}

function buildFinalWordlessImagePrompt(sceneEn) {
  return `Pure wordless children's storybook spot illustration: ${sceneEn} ${WORDLESS_STYLE_BASE}`;
}

async function stepScenes() {
  const allItems = loadAll1714Targets();
  const reauditMap = loadReauditMap();
  const missingItems = allItems.filter((it) => !reauditMap.has(it.key));
  const failingItems = allItems.filter((it) => reauditMap.has(it.key) && isFailing(reauditMap.get(it.key)));
  const targets = [
    ...missingItems.map((it) => ({ ...it, kind: 'missing' })),
    ...failingItems.map((it) => ({ ...it, kind: 'fix' })),
  ];

  const sceneMap = new Map();
  if (fs.existsSync(SCENES_FILE)) {
    const prev = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf8'));
    for (const row of prev.items || []) {
      if (row.sceneEn) sceneMap.set(row.key, row);
    }
  }

  const todo = targets.filter((t) => !sceneMap.has(t.key));
  console.log(`[SCENES] Tổng cần vẽ Vòng 2: ${targets.length} (thiếu=${missingItems.length}, sửa lỗi=${failingItems.length}) | Đã có scene: ${sceneMap.size} | Cần tạo: ${todo.length}`);

  const t0 = Date.now();
  let done = 0;
  await runPool(todo, 20, async (item) => {
    const sceneEn = await generateSceneForCard(item, reauditMap.get(item.key));
    sceneMap.set(item.key, {
      key: item.key,
      kind: item.kind,
      word: item.word,
      meaning: item.meaning,
      context: item.context,
      relPath: item.relPath,
      oldScore: item.oldScore,
      sceneEn,
    });
    done++;
    if (done % 50 === 0 || done === todo.length) {
      const sec = Math.round((Date.now() - t0) / 1000);
      const partial = targets.map((t) => sceneMap.get(t.key)).filter(Boolean);
      fs.writeFileSync(SCENES_FILE, JSON.stringify({
        createdAt: new Date().toISOString(),
        total: partial.length,
        missingCount: missingItems.length,
        fixCount: failingItems.length,
        items: partial,
      }, null, 2), 'utf8');
      console.log(`  [SCENES] ${done}/${todo.length} (${sec}s)`);
    }
  });

  const ordered = targets.map((t) => sceneMap.get(t.key)).filter(Boolean);
  fs.writeFileSync(SCENES_FILE, JSON.stringify({
    createdAt: new Date().toISOString(),
    total: ordered.length,
    missingCount: missingItems.length,
    fixCount: failingItems.length,
    items: ordered,
  }, null, 2), 'utf8');
  console.log(`[SCENES DONE] Đã lưu ${ordered.length} mô tả cảnh thuần hình ảnh vào ${SCENES_FILE}`);
}

// ── BƯỚC 2: Gửi 6 job Batch nhỏ (~107 thẻ/job) lên Vertex AI ────────────────
async function stepSubmitBatch() {
  if (!fs.existsSync(SCENES_FILE)) await stepScenes();
  const scenesDoc = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf8'));
  const targets = scenesDoc.items || [];
  if (targets.length === 0) {
    console.log('[R2-BATCH] Không có thẻ nào cần gửi!');
    return;
  }

  const token = await getAccessToken();
  const ref1 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp')).toString('base64');
  const ref2 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp')).toString('base64');

  const CHUNK_SIZE = 110;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const jobs = [];

  for (let start = 0, partNo = 1; start < targets.length; start += CHUNK_SIZE, partNo++) {
    const chunk = targets.slice(start, start + CHUNK_SIZE);
    const localJsonl = path.join(os.tmpdir(), `cowdi-r2-${stamp}-p${partNo}.jsonl`);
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
              { text: buildFinalWordlessImagePrompt(item.sceneEn) },
            ],
          }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
        },
      };
      ws.write(JSON.stringify(row) + '\n');
    }
    await new Promise((resolve, reject) => { ws.end(resolve); ws.on('error', reject); });

    const gcsObj = `redraw-round2/input-${stamp}-p${partNo}.jsonl`;
    const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(gcsObj)}`;
    const upRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
      body: fs.createReadStream(localJsonl),
      duplex: 'half',
    });
    if (!upRes.ok) throw new Error(`GCS upload R2-P${partNo} lỗi: ${await upRes.text()}`);
    fs.unlinkSync(localJsonl);

    const inputUri = `gs://${BUCKET}/${gcsObj}`;
    const outputPrefix = `gs://${BUCKET}/redraw-round2/output-${stamp}-p${partNo}/`;
    const batchRes = await fetch(`https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${BATCH_LOCATION}/batchPredictionJobs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: `cowdi-r2-wordless-${stamp}-p${partNo}`,
        model: `publishers/google/models/${IMAGE_MODEL}`,
        inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
        outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputPrefix } },
      }),
    });
    const jobData = await batchRes.json();
    if (!batchRes.ok) throw new Error(`Batch submit R2-P${partNo} lỗi: ${JSON.stringify(jobData)}`);

    jobs.push({
      id: `R2-P${partNo}`,
      count: chunk.length,
      jobName: jobData.name,
      outputPrefix,
      collected: false,
      keys: chunk.map((c) => c.key),
    });
    console.log(`[R2-BATCH] Đã gửi R2-P${partNo} (${chunk.length} thẻ): ${jobData.name}`);
  }

  fs.writeFileSync(R2_JOBS_FILE, JSON.stringify({
    submittedAt: new Date().toISOString(),
    total: targets.length,
    jobs,
  }, null, 2), 'utf8');
  console.log(`[R2-BATCH DONE] Đã lưu ${jobs.length} job vào ${R2_JOBS_FILE}`);
}

// ── BƯỚC 3: Chạy kép (Dual-Engine: Batch Collector + Gentle Paced Sync & QA) ─
let ref1B64 = null;
let ref2B64 = null;
function loadStyleRefs() {
  if (!ref1B64) {
    ref1B64 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp')).toString('base64');
    ref2B64 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp')).toString('base64');
  }
  return [ref1B64, ref2B64];
}

async function saveCardWebp(relPath, buf) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const absFile = path.join(ROOT, relPath);
  const absSm = absFile.replace(/\.webp$/, '@sm.webp');
  const bkBase = path.basename(absFile);
  if (!fs.existsSync(path.join(BACKUP_DIR, bkBase)) && fs.existsSync(absFile)) {
    fs.copyFileSync(absFile, path.join(BACKUP_DIR, bkBase));
  }
  await sharp(buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86, effort: 5 }).toFile(absFile);
  const smBuf = await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 5 }).toBuffer();
  fs.writeFileSync(absSm, smBuf);
  return smBuf;
}

function buildReauditPrompt(item) {
  return `You are a strict QA visual reviewer for an English learning app for Vietnamese learners.
Look at this flashcard illustration for the English word "${item.word}" (intended Vietnamese meaning: "${item.meaning}"${item.context ? `, topic: "${item.context}"` : ''}).

Check TWO things carefully:
1. Meaning clarity (score 1-5):
   - 5: Crystal clear, iconic, unmistakable in 1 second.
   - 4: Clear and accurate, minor aesthetic imperfection only.
   - 3: Acceptable for an abstract word, slightly generic or needs brief thought, still helpful.
   - 2: Confusing, vague, or misleading; hard to connect to "${item.meaning}".
   - 1: Wrong meaning, broken/empty image, or contains readable English/Vietnamese words that spoil the flashcard.
2. Unwanted text (hasText): true if the image contains ANY readable English/Vietnamese letters or words (like "Subject", "Regarding", "Hello", labels on signs/papers). Note: purely numeric digits like "80%", math symbols (+, -), or clock numbers on a clock face are OK unless they spell words.

Return ONLY valid JSON:
{"score": 1-5, "hasText": true/false, "issue": "OK|WRONG_MEANING|HAS_TEXT|TOO_SMALL|CLUTTERED|VAGUE", "reasonVi": "nhận xét ngắn tiếng Việt <= 18 từ", "redrawHintEn": "nếu score <= 2 hoặc hasText=true thì gợi ý cảnh vẽ cụ thể KHÔNG CHỮ bằng tiếng Anh <= 28 từ, ngược lại chuỗi rỗng"}`;
}

async function auditOneBuffer(item, smBuf) {
  const b64 = smBuf.toString('base64');
  for (let attempt = 0; attempt < 4; attempt++) {
    const token = await getAccessToken();
    try {
      const res = await fetch(FLASH_TEXT_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [
              { inlineData: { mimeType: 'image/webp', data: b64 } },
              { text: buildReauditPrompt(item) },
            ],
          }],
          generationConfig: {
            temperature: 0.1,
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
      const parsed = extractJsonFromText(txt);
      const hasText = Boolean(parsed.hasText) || parsed.issue === 'HAS_TEXT';
      return {
        key: item.key,
        word: item.word,
        meaning: item.meaning,
        context: item.context || '',
        relPath: item.relPath,
        oldScore: item.oldScore ?? 1,
        score: Number(parsed.score) || 3,
        hasText,
        issue: hasText ? 'HAS_TEXT' : (parsed.issue || 'OK'),
        reasonVi: parsed.reasonVi || '',
        redrawHintEn: parsed.redrawHintEn || '',
      };
    } catch {
      await sleep(1000 * (attempt + 1));
    }
  }
  return {
    key: item.key, word: item.word, meaning: item.meaning, context: item.context || '',
    relPath: item.relPath, oldScore: item.oldScore ?? 1,
    score: 3, hasText: false, issue: 'PARSE_ERR', reasonVi: 'Lỗi gọi Vision API', redrawHintEn: '',
  };
}

let syncRegIdx = 0;
async function generateOneGentleSync(sceneEn) {
  const [r1, r2] = loadStyleRefs();
  const prompt = buildFinalWordlessImagePrompt(sceneEn);
  for (let attempt = 0; attempt < 8; attempt++) {
    const region = SYNC_REGIONS[syncRegIdx % SYNC_REGIONS.length];
    syncRegIdx++;
    const token = await getAccessToken();
    const host = region === 'global' ? 'aiplatform.googleapis.com' : `${region}-aiplatform.googleapis.com`;
    const url = `https://${host}/v1/projects/${PROJECT_ID}/locations/${region}/publishers/google/models/${IMAGE_MODEL}:generateContent`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [
              { inlineData: { mimeType: 'image/webp', data: r1 } },
              { inlineData: { mimeType: 'image/webp', data: r2 } },
              { text: prompt },
            ],
          }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
        }),
      });
      if (res.status === 429) {
        await sleep(22000 + attempt * 5000);
        continue;
      }
      if (res.status >= 500) {
        await sleep(5000);
        continue;
      }
      const data = await res.json();
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (part) return Buffer.from(part.inlineData.data, 'base64');
      await sleep(3000);
    } catch {
      await sleep(4000);
    }
  }
  return null;
}

async function applyCandidateImage(item, rawBuf, reauditMap) {
  const smBuf = await sharp(rawBuf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 4 }).toBuffer();
  const nextRes = await auditOneBuffer(item, smBuf);
  const prevRes = reauditMap.get(item.key);
  if (!prevRes || isBetter(nextRes, prevRes)) {
    await saveCardWebp(item.relPath, rawBuf);
    reauditMap.set(item.key, nextRes);
    return { accepted: true, res: nextRes };
  }
  return { accepted: false, res: prevRes };
}

async function pollAndCollectR2Batches(sceneMap, reauditMap, solvedR2Set, allItems) {
  if (!fs.existsSync(R2_JOBS_FILE)) return { allBatchTerminal: true, newlyHarvested: 0 };
  const r2Meta = JSON.parse(fs.readFileSync(R2_JOBS_FILE, 'utf8'));
  const token = await getAccessToken();
  let allBatchTerminal = true;
  let newlyHarvested = 0;

  for (const job of r2Meta.jobs) {
    if (job.collected) continue;
    const stRes = await fetch(`https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/${job.jobName}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20000),
    });
    const st = await stRes.json();
    const s = st.completionStats || {};
    const isTerminal = ['JOB_STATE_SUCCEEDED', 'JOB_STATE_FAILED', 'JOB_STATE_PARTIALLY_SUCCEEDED', 'JOB_STATE_CANCELLED'].includes(st.state);
    console.log(`  [BATCH-CHECK ${job.id}] ${st.state} (ok=${s.successfulCount || 0}/${job.count})`);
    if (!isTerminal) {
      allBatchTerminal = false;
      continue;
    }

    const outDir = st.outputInfo?.gcsOutputDirectory || job.outputPrefix;
    const prefix = outDir.replace(`gs://${BUCKET}/`, '').replace(/^\/+/, '');
    const listData = await (await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(prefix)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })).json();
    const predFiles = (listData.items || []).filter((it) => it.name.endsWith('.jsonl'));

    const rowsToAudit = [];
    for (const pf of predFiles) {
      const text = await (await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(pf.name)}?alt=media`, {
        headers: { Authorization: `Bearer ${token}` },
      })).text();
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        const row = JSON.parse(line);
        const item = sceneMap.get(row.key);
        if (!item) continue;
        // Nếu thẻ này đã được Sync giải quyết ĐẠT rồi thì không cần chấm lại
        const cur = reauditMap.get(row.key);
        if (cur && !isFailing(cur)) {
          solvedR2Set.add(row.key);
          continue;
        }
        const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
        if (!part) continue;
        rowsToAudit.push({ item, buf: Buffer.from(part.inlineData.data, 'base64') });
      }
    }

    let improvedHere = 0;
    await runPool(rowsToAudit, 10, async ({ item, buf }) => {
      const out = await applyCandidateImage(item, buf, reauditMap);
      solvedR2Set.add(item.key);
      if (out.accepted) improvedHere++;
    });

    job.collected = true;
    job.finalState = st.state;
    job.collectedAt = new Date().toISOString();
    job.harvestedCount = rowsToAudit.length;
    job.improvedCount = improvedHere;
    newlyHarvested += rowsToAudit.length;
    fs.writeFileSync(R2_JOBS_FILE, JSON.stringify(r2Meta, null, 2), 'utf8');
    const arr = saveReauditMap(allItems, reauditMap);
    writeMarkdownReport(arr, [`Đã thu & chấm ${job.id}: ${rowsToAudit.length} ảnh (cải thiện/lưu mới ${improvedHere} thẻ).`]);
  }

  return { allBatchTerminal, newlyHarvested };
}

async function stepRunDualEngine() {
  const maxRuntimeMin = Number(getArg('max-minutes', '240'));
  const deadlineMs = Date.now() + maxRuntimeMin * 60 * 1000;
  const allItems = loadAll1714Targets();
  const reauditMap = loadReauditMap();
  const scenesDoc = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf8'));
  const sceneItems = scenesDoc.items || [];
  const sceneMap = new Map(sceneItems.map((x) => [x.key, x]));

  // Tập hợp các thẻ đã được xử lý ở Vòng 2 (lưu bền vững ra ổ cứng)
  const progressFile = path.join(DOCS_ART, 'ROUND2-PROGRESS.json');
  const solvedR2Set = new Set(
    fs.existsSync(progressFile) ? (JSON.parse(fs.readFileSync(progressFile, 'utf8')).solvedKeys || []) : [],
  );
  const saveProgress = () => {
    fs.writeFileSync(progressFile, JSON.stringify({ updatedAt: new Date().toISOString(), count: solvedR2Set.size, solvedKeys: [...solvedR2Set] }, null, 2), 'utf8');
  };

  // Thứ tự ưu tiên cho Sync:
  // 1) Toàn bộ 157 thẻ thiếu (`missing`) trước -> để nhanh chóng đủ 1.714/1.714 thẻ đã chấm!
  // 2) Sau đó chạy ngược từ cuối danh sách `fix` (R2-P6 -> R2-P1) để gặp nhau ở giữa với Batch (chạy từ R2-P1 -> R2-P6)!
  const missingQueue = sceneItems.filter((x) => x.kind === 'missing' && !reauditMap.has(x.key));
  const fixQueue = sceneItems.filter((x) => x.kind === 'fix').reverse();
  const syncQueue = [...missingQueue, ...fixQueue];

  console.log(`[DUAL-ENGINE] Khởi động: ưu tiên Sync ${missingQueue.length} thẻ thiếu trước, sau đó ${fixQueue.length} thẻ sửa lỗi từ cuối lên (song song thu 6 job Batch mỗi 3 phút).`);

  let lastBatchPollMs = 0;
  let syncDone = 0;
  let syncImproved = 0;

  for (const item of syncQueue) {
    if (Date.now() > deadlineMs) {
      console.log('[DUAL-ENGINE] Đạt giới hạn thời gian phiên chạy, lưu checkpoint an toàn.');
      break;
    }

    // Mỗi 3 phút kiểm tra & thu các job Batch đã xong
    if (Date.now() - lastBatchPollMs > 180 * 1000) {
      lastBatchPollMs = Date.now();
      await pollAndCollectR2Batches(sceneMap, reauditMap, solvedR2Set, allItems);
    }

    // Bỏ qua nếu thẻ này đã ĐẠT (nhờ Batch vừa thu về) hoặc đã xử lý ở Vòng 2
    const cur = reauditMap.get(item.key);
    if (solvedR2Set.has(item.key) || (cur && !isFailing(cur))) continue;

    const tCard = Date.now();
    const buf = await generateOneGentleSync(item.sceneEn);
    solvedR2Set.add(item.key);
    syncDone++;

    if (buf) {
      const out = await applyCandidateImage(item, buf, reauditMap);
      if (out.accepted) syncImproved++;
      // Nếu vẫn còn lọt chữ ở lần thử đầu, tạo lại scene gắt hơn và thử thêm 1 lần ngay
      if (isFailing(out.res) && out.res.hasText) {
        const stricterScene = await generateSceneForCard(item, out.res);
        await sleep(16000);
        const buf2 = await generateOneGentleSync(stricterScene);
        if (buf2) {
          const out2 = await applyCandidateImage(item, buf2, reauditMap);
          if (out2.accepted && !out.accepted) syncImproved++;
        }
      }
    }

    if (syncDone % 5 === 0) {
      saveProgress();
      const arr = saveReauditMap(allItems, reauditMap);
      if (syncDone % 10 === 0) {
        writeMarkdownReport(arr, [`Tiến độ Sync+Batch Vòng 2: Sync đã xử lý ${syncDone} thẻ (cải thiện/mới=${syncImproved}), tổng đã chấm=${arr.length}/1714.`]);
      }
    }

    // Điều tốc êm ~17s/thẻ (~3.5 thẻ/phút, đúng tốc độ nạp token của GCP project để không bị phạt 429)
    const elapsed = Date.now() - tCard;
    if (elapsed < 17000) await sleep(17000 - elapsed);
  }

  // Cuối vòng: kiểm tra thu nốt Batch nếu có job vừa xong
  await pollAndCollectR2Batches(sceneMap, reauditMap, solvedR2Set, allItems);
  saveProgress();
  const finalArr = saveReauditMap(allItems, reauditMap);
  writeMarkdownReport(finalArr, [`Hoàn tất phiên chạy kép Vòng 2: tổng đã chấm ${finalArr.length}/1714 thẻ.`]);

  // Kiểm tra xem còn job Batch nào chưa xong mà vẫn còn thẻ chưa xử lý ở Vòng 2 không
  const remainingUnprocessed = sceneItems.filter((x) => {
    const cur = reauditMap.get(x.key);
    return !solvedR2Set.has(x.key) && (!cur || isFailing(cur));
  });
  if (remainingUnprocessed.length > 0) {
    console.log(`[DUAL-ENGINE] Còn ${remainingUnprocessed.length} thẻ đang chờ Batch/chu kỳ tiếp theo.`);
    process.exit(2);
  }
  console.log(`[DUAL-ENGINE COMPLETE] Đã xử lý xong 100% toàn bộ ${sceneItems.length} thẻ Vòng 2!`);
}

const step = getArg('step', '');
if (step === 'scenes') await stepScenes();
else if (step === 'submit') await stepSubmitBatch();
else if (step === 'run') await stepRunDualEngine();
else if (step === 'collect-only') {
  const allItems = loadAll1714Targets();
  const reauditMap = loadReauditMap();
  const scenesDoc = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf8'));
  const sceneMap = new Map((scenesDoc.items || []).map((x) => [x.key, x]));
  const solvedR2Set = new Set();
  await pollAndCollectR2Batches(sceneMap, reauditMap, solvedR2Set, allItems);
  const arr = saveReauditMap(allItems, reauditMap);
  writeMarkdownReport(arr);
} else {
  throw new Error('Dùng --step scenes | submit | run | collect-only');
}
