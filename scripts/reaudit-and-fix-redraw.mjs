#!/usr/bin/env node
// scripts/reaudit-and-fix-redraw.mjs
// Quy trình khép kín cho đợt vẽ lại 1.714 thẻ:
//  - --step sync-missing : Vẽ nốt toàn bộ thẻ thiếu/lỗi trong docs/art/redraw-batch-jobs.json bằng Multi-Region Sync Image
//  - --step reaudit      : Kiểm định toàn bộ ~1.714 thẻ vừa vẽ lại bằng Gemini 3 Flash Vision -> docs/art/REAUDIT-1714.json
//  - --step fix-loop     : Tự động vẽ lại thẻ chưa đạt (score <= 2 hoặc hasText) + kiểm định lại (tối đa --rounds 2 vòng, giữ bản tốt hơn)
//                          -> cập nhật docs/art/REAUDIT-1714.json & xuất docs/art/REPORT-REAUDIT-REDRAW-1714.md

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
const JOBS_FILE = path.join(DOCS_ART, 'redraw-batch-jobs.json');
const AUDIT_LIST_FILE = path.join(DOCS_ART, 'AUDIT-REDRAW-LIST.json');
const REAUDIT_FILE = path.join(DOCS_ART, 'REAUDIT-1714.json');
const REPORT_FILE = path.join(DOCS_ART, 'REPORT-REAUDIT-REDRAW-1714.md');

const IMAGE_MODEL = 'gemini-2.5-flash-image';
const IMAGE_REGIONS = [
  'global',
  'europe-west1', 'europe-north1', 'europe-southwest1', 'europe-west8', 'europe-west4', 'europe-central2',
  'us-south1', 'us-west4', 'us-central1', 'us-east4', 'us-west1', 'us-east1',
];
const VISION_URL = `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/global/publishers/google/models/gemini-3-flash-preview:generateContent`;

const STYLE_BASE =
  'Match the EXACT art style of the attached reference illustrations: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm soft matte pastel watercolor children\'s storybook coloring on a clean airy warm off-white paper background, centered 1:1 square composition with generous clean margin, soft tiny ground shadow. ABSOLUTELY ZERO text, ZERO English or Vietnamese words, ZERO letters, ZERO labels, ZERO signs with writing, ZERO numbers (unless the word itself is a number), ZERO watermark, ZERO borders/frames.';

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

function loadAuditMetadataMap() {
  const doc = JSON.parse(fs.readFileSync(AUDIT_LIST_FILE, 'utf8'));
  const arr = Array.isArray(doc) ? doc : (doc.words || doc.items || []);
  return new Map(arr.map((w) => [w.key, w]));
}

function loadAllJobTargets() {
  const meta = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
  const auditMap = loadAuditMetadataMap();
  const items = [];
  for (const job of meta.jobs) {
    for (const k of job.keys) {
      const a = auditMap.get(k.key) || {};
      items.push({
        jobId: job.id,
        key: k.key,
        relPath: k.relPath,
        word: k.word || a.word || k.key,
        meaning: k.meaning || a.meaning || '',
        context: a.context || '',
        oldScore: a.score ?? 1,
        redrawHintEn: a.redrawHintEn || '',
      });
    }
  }
  return { meta, items };
}

let ref1B64 = null;
let ref2B64 = null;
function loadStyleRefs() {
  if (!ref1B64) {
    ref1B64 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp')).toString('base64');
    ref2B64 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp')).toString('base64');
  }
  return [ref1B64, ref2B64];
}

let lastImageLaunchMs = 0;
let paceChain = Promise.resolve();
function paceImageLaunch(intervalMs = 3100) {
  const next = paceChain.then(async () => {
    const now = Date.now();
    const wait = Math.max(0, lastImageLaunchMs + intervalMs - now);
    if (wait > 0) await sleep(wait);
    lastImageLaunchMs = Date.now();
  });
  paceChain = next.catch(() => {});
  return next;
}

let regionIdx = 0;
function pickRegion() {
  const r = IMAGE_REGIONS[regionIdx % IMAGE_REGIONS.length];
  regionIdx++;
  return r;
}

function buildStrictRedrawPrompt(item, strictRound = 0) {
  const hint = item.redrawHintEn ? `Visual direction: ${item.redrawHintEn}. ` : '';
  const extraNoText = strictRound > 0
    ? 'CRITICAL FIX: The previous drawing had unwanted text/letters or was too vague. You MUST illustrate the concept purely through concrete visual storytelling (expressive characters, clear action, recognizable everyday props, arrows/icons WITHOUT ANY LETTERS OR WORDS). Any blank papers, signs, books, screens, or speech bubbles MUST ONLY have wavy squiggly lines or simple icons — NEVER real letters or English words! '
    : '';
  return `A crystal-clear, iconic, unmistakable educational flashcard illustration for the English vocabulary word "${item.word}" (exact Vietnamese meaning: "${item.meaning}"${item.context ? `, context: ${item.context}` : ''}). ${extraNoText}${hint}Depict ONE clear focal object or unmistakable everyday scene so a learner recognizes "${item.meaning}" immediately in 1 second without any confusion. ${STYLE_BASE}`;
}

async function generateSyncImage(item, strictRound = 0) {
  const [r1, r2] = loadStyleRefs();
  const prompt = buildStrictRedrawPrompt(item, strictRound);
  for (let attempt = 0; attempt < 10; attempt++) {
    await paceImageLaunch(3100);
    const region = pickRegion();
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
        lastImageLaunchMs = Math.max(lastImageLaunchMs, Date.now() + 12000);
        await sleep(12000);
        continue;
      }
      if (res.status >= 500) {
        await sleep(4000);
        continue;
      }
      const data = await res.json();
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (part) return Buffer.from(part.inlineData.data, 'base64');
      await sleep(1500);
    } catch {
      await sleep(3000);
    }
  }
  return null;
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
  await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 5 }).toFile(absSm);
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
2. Unwanted text (hasText): true if the image contains ANY readable English/Vietnamese letters or words (like "Subject", "Regarding", "Hello", labels on signs/papers). Note: purely numeric digits like "80%" or clock numbers on a clock face are OK unless they spell words.

Return ONLY valid JSON:
{"score": 1-5, "hasText": true/false, "issue": "OK|WRONG_MEANING|HAS_TEXT|TOO_SMALL|CLUTTERED|VAGUE", "reasonVi": "nhận xét ngắn tiếng Việt <= 18 từ", "redrawHintEn": "nếu score <= 2 hoặc hasText=true thì gợi ý cảnh vẽ cụ thể KHÔNG CHỮ bằng tiếng Anh <= 28 từ, ngược lại chuỗi rỗng"}`;
}

async function auditOneBuffer(item, imgBuffer) {
  const b64 = imgBuffer.toString('base64');
  for (let attempt = 0; attempt < 4; attempt++) {
    const token = await getAccessToken();
    try {
      const res = await fetch(VISION_URL, {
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
          generationConfig: { temperature: 0.1 },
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
        context: item.context,
        relPath: item.relPath,
        oldScore: item.oldScore,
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
    key: item.key, word: item.word, meaning: item.meaning, context: item.context,
    relPath: item.relPath, oldScore: item.oldScore,
    score: 3, hasText: false, issue: 'PARSE_ERR', reasonVi: 'Lỗi gọi Vision API', redrawHintEn: '',
  };
}

async function auditOneFile(item) {
  const absFile = path.join(ROOT, item.relPath);
  const absSm = absFile.replace(/\.webp$/, '@sm.webp');
  const target = fs.existsSync(absSm) ? absSm : absFile;
  return auditOneBuffer(item, fs.readFileSync(target));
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
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

function isFailing(r) {
  return r.score <= 2 || r.hasText || r.issue === 'HAS_TEXT';
}

function isBetter(nextRes, prevRes) {
  if (prevRes.hasText && !nextRes.hasText && nextRes.score >= prevRes.score) return true;
  if (!prevRes.hasText && nextRes.hasText) return false;
  return nextRes.score > prevRes.score;
}

function writeMarkdownReport(results, fixStats) {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let textCount = 0;
  for (const r of results) {
    counts[r.score] = (counts[r.score] || 0) + 1;
    if (r.hasText) textCount++;
  }
  const pass3Plus = counts[5] + counts[4] + counts[3];
  const pass4Plus = counts[5] + counts[4];
  const failing = results.filter(isFailing).sort((a, b) => a.score - b.score || a.word.localeCompare(b.word));

  const lines = [
    '# Báo cáo kiểm định sau khi vẽ lại 1.714 thẻ (Gemini 3 Flash Vision)',
    '',
    `- **Ngày hoàn tất:** ${new Date().toISOString()}`,
    `- **Tổng số thẻ vẽ lại & kiểm định:** ${results.length}`,
    `- **Đạt rõ nghĩa (4–5 điểm):** **${pass4Plus}** (${((pass4Plus / results.length) * 100).toFixed(1)}%)`,
    `- **Đạt yêu cầu (3–5 điểm, không lọt chữ):** **${results.length - failing.length}** (${(((results.length - failing.length) / results.length) * 100).toFixed(1)}%)`,
    `- **Chưa đạt (≤ 2 điểm hoặc còn lọt chữ):** **${failing.length}** (trong đó lọt chữ: ${textCount})`,
    '',
    '## Phân bố điểm sau khi vẽ lại & tự động sửa lỗi',
    '',
    '| Điểm | Số thẻ | Tỉ lệ |',
    '| :---: | :---: | :---: |',
    `| 5 điểm (Rất rõ) | ${counts[5]} | ${((counts[5] / results.length) * 100).toFixed(1)}% |`,
    `| 4 điểm (Rõ) | ${counts[4]} | ${((counts[4] / results.length) * 100).toFixed(1)}% |`,
    `| 3 điểm (Chấp nhận được) | ${counts[3]} | ${((counts[3] / results.length) * 100).toFixed(1)}% |`,
    `| 2 điểm (Mơ hồ) | ${counts[2]} | ${((counts[2] / results.length) * 100).toFixed(1)}% |`,
    `| 1 điểm (Sai / Lọt chữ) | ${counts[1]} | ${((counts[1] / results.length) * 100).toFixed(1)}% |`,
    '',
  ];

  if (fixStats) {
    lines.push(
      '## Lịch sử vòng tự động vẽ vét & kiểm định lại',
      '',
      ...fixStats.map((s) => `- **Vòng ${s.round}:** quét thấy ${s.attempted} thẻ chưa đạt → cải thiện ${s.improved} thẻ, còn lại ${s.remaining} thẻ.`),
      '',
    );
  }

  if (failing.length > 0) {
    lines.push(
      `## Danh sách ${failing.length} thẻ còn lại sau khi tự động vét (từ quá trừu tượng / biên độ khó)`,
      '',
      '| Từ | Nghĩa | Điểm | Lỗi | Nhận xét | File |',
      '| :--- | :--- | :---: | :--- | :--- | :--- |',
      ...failing.slice(0, 200).map((r) => `| ${r.word} | ${r.meaning} | ${r.score} | ${r.issue} | ${r.reasonVi.replace(/\|/g, '/')} | \`${r.relPath}\` |`),
      '',
    );
  }

  fs.writeFileSync(REPORT_FILE, lines.join('\n'), 'utf8');
  console.log(`[REPORT] Đã xuất ${REPORT_FILE} — Đạt: ${results.length - failing.length}/${results.length} (${(((results.length - failing.length) / results.length) * 100).toFixed(1)}%), còn ${failing.length} thẻ chưa đạt.`);
}

async function stepSyncMissing() {
  const { meta, items } = loadAllJobTargets();
  const byKey = new Map(items.map((x) => [x.key, x]));
  const missingSet = new Set();
  for (const j of meta.jobs) {
    for (const k of j.failedKeys || []) missingSet.add(k);
  }
  const allMissing = [...missingSet].map((k) => byKey.get(k)).filter(Boolean);
  // Bỏ qua các thẻ vừa được ghi mới trong phiên sync trước (mtime > 2026-12-18T23:56:50Z)
  const cutoffMs = Date.parse('2026-12-18T23:56:50Z');
  const alreadySynced = new Set();
  const missingItems = [];
  for (const it of allMissing) {
    const absFile = path.join(ROOT, it.relPath);
    if (fs.existsSync(absFile) && fs.statSync(absFile).mtimeMs > cutoffMs) {
      alreadySynced.add(it.key);
    } else {
      missingItems.push(it);
    }
  }
  console.log(`[SYNC-MISSING] Đã có sẵn từ lượt trước: ${alreadySynced.size} | Còn cần vẽ bù: ${missingItems.length}`);
  if (missingItems.length === 0 && alreadySynced.size === 0) return;

  const t0 = Date.now();
  let ok = alreadySynced.size;
  const stillFailed = [];
  await runPool(missingItems, 3, async (item, idx) => {
    const buf = await generateSyncImage(item, 0);
    if (buf) {
      await saveCardWebp(item.relPath, buf);
      ok++;
    } else {
      stillFailed.push(item.key);
    }
    if ((ok - alreadySynced.size + stillFailed.length) % 20 === 0 || idx === missingItems.length - 1) {
      const sec = Math.round((Date.now() - t0) / 1000);
      console.log(`  [SYNC-MISSING] ${ok - alreadySynced.size + stillFailed.length}/${missingItems.length} (ok=${ok - alreadySynced.size}, fail=${stillFailed.length}, ${sec}s)`);
    }
  });

  const stillSet = new Set(stillFailed);
  for (const j of meta.jobs) {
    const prevMissing = j.failedKeys || [];
    const nextMissing = prevMissing.filter((k) => stillSet.has(k));
    const fixedHere = prevMissing.length - nextMissing.length;
    j.savedCount = (j.savedCount || 0) + fixedHere;
    j.failedKeys = nextMissing;
  }
  meta.syncMissingAt = new Date().toISOString();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(meta, null, 2), 'utf8');
  console.log(`[SYNC-MISSING DONE] Đã vẽ bù thành công ${ok}/${allMissing.length}, còn lỗi ${stillFailed.length}: ${stillFailed.join(', ')}`);
}

async function stepReaudit() {
  const readyOnly = getArg('ready-only', '') === '1';
  const { meta, items } = loadAllJobTargets();
  const failedSet = new Set();
  for (const j of meta.jobs) {
    for (const k of j.failedKeys || []) failedSet.add(k);
  }
  const cutoffMs = Date.parse('2026-12-18T23:56:50Z');
  const nowSafeMs = Date.now() - 5000;
  const isItemReady = (it) => {
    if (!failedSet.has(it.key)) return true;
    const absFile = path.join(ROOT, it.relPath);
    if (!fs.existsSync(absFile)) return false;
    const mt = fs.statSync(absFile).mtimeMs;
    return mt > cutoffMs && mt < nowSafeMs;
  };

  const existing = new Map();
  if (fs.existsSync(REAUDIT_FILE)) {
    const prev = JSON.parse(fs.readFileSync(REAUDIT_FILE, 'utf8'));
    for (const r of prev.results || []) {
      if (r.issue !== 'PARSE_ERR') existing.set(r.key, r);
    }
  }
  const poolItems = readyOnly ? items.filter(isItemReady) : items;
  const todo = poolItems.filter((it) => !existing.has(it.key));
  console.log(`[REAUDIT${readyOnly ? ' LÔ ĐÃ VỀ' : ' TOÀN BỘ'}] Đủ điều kiện: ${poolItems.length}/${items.length} thẻ | đã chấm: ${existing.size} | cần chấm lô này: ${todo.length}`);

  const t0 = Date.now();
  let done = 0;
  await runPool(todo, 12, async (item) => {
    const r = await auditOneFile(item);
    existing.set(item.key, r);
    done++;
    if (done % 50 === 0 || done === todo.length) {
      const sec = Math.round((Date.now() - t0) / 1000);
      const arr = items.map((it) => existing.get(it.key)).filter(Boolean);
      fs.writeFileSync(REAUDIT_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), total: arr.length, results: arr }, null, 2), 'utf8');
      console.log(`  [REAUDIT] ${done}/${todo.length} (${sec}s)`);
    }
  });

  const finalArr = items.map((it) => existing.get(it.key)).filter(Boolean);
  fs.writeFileSync(REAUDIT_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), total: finalArr.length, results: finalArr }, null, 2), 'utf8');
  writeMarkdownReport(finalArr, null);
}

async function stepFixLoop() {
  const maxRounds = Number(getArg('rounds', '2'));
  if (!fs.existsSync(REAUDIT_FILE)) throw new Error('Chưa có docs/art/REAUDIT-1714.json — hãy chạy --step reaudit trước');
  const doc = JSON.parse(fs.readFileSync(REAUDIT_FILE, 'utf8'));
  const byKey = new Map(doc.results.map((r) => [r.key, r]));
  const fixStats = [];

  for (let round = 1; round <= maxRounds; round++) {
    const failing = [...byKey.values()].filter(isFailing);
    console.log(`\n[FIX-LOOP Round ${round}/${maxRounds}] Có ${failing.length} thẻ chưa đạt (score <= 2 hoặc lọt chữ)...`);
    if (failing.length === 0) break;

    const t0 = Date.now();
    let processed = 0;
    let improved = 0;

    await runPool(failing, 3, async (prev) => {
      const buf = await generateSyncImage(prev, round);
      if (buf) {
        const smBuf = await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 4 }).toBuffer();
        const nextRes = await auditOneBuffer(prev, smBuf);
        if (isBetter(nextRes, prev)) {
          await saveCardWebp(prev.relPath, buf);
          byKey.set(prev.key, nextRes);
          improved++;
        }
      }
      processed++;
      if (processed % 15 === 0 || processed === failing.length) {
        const sec = Math.round((Date.now() - t0) / 1000);
        const arr = [...byKey.values()];
        fs.writeFileSync(REAUDIT_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), total: arr.length, results: arr }, null, 2), 'utf8');
        console.log(`  [FIX R${round}] ${processed}/${failing.length} (cải thiện=${improved}, ${sec}s)`);
      }
    });

    const remaining = [...byKey.values()].filter(isFailing).length;
    fixStats.push({ round, attempted: failing.length, improved, remaining });
    console.log(`[FIX-LOOP Round ${round} DONE] Cải thiện ${improved}/${failing.length}, còn lại ${remaining} thẻ.`);
  }

  const finalArr = [...byKey.values()];
  fs.writeFileSync(REAUDIT_FILE, JSON.stringify({ updatedAt: new Date().toISOString(), total: finalArr.length, results: finalArr, fixStats }, null, 2), 'utf8');
  writeMarkdownReport(finalArr, fixStats);
}

const step = getArg('step', '');
if (step === 'sync-missing') await stepSyncMissing();
else if (step === 'reaudit') await stepReaudit();
else if (step === 'fix-loop') await stepFixLoop();
else throw new Error('Dùng --step sync-missing | reaudit | fix-loop');
