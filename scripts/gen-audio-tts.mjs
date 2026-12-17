#!/usr/bin/env node
// scripts/gen-audio-tts.mjs
// Render toàn bộ kho âm thanh giọng chuẩn Cowdi (Google Cloud TTS — en-US-Chirp3-HD-Leda)
// vào public/audio/words/<key>.mp3 và public/audio/sentences/<hash>.mp3,
// đồng thời xuất shared/audio-manifest.json để speak.js phát mặc định trên mọi thiết bị.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCardKey } from '../shared/card-key.js';
import { voiceText } from '../shared/voice-text.js';
import { sentenceAudioKey } from '../shared/audio-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WORDS_DIR = path.join(ROOT, 'public', 'audio', 'words');
const SENTS_DIR = path.join(ROOT, 'public', 'audio', 'sentences');
const MANIFEST_PATH = path.join(ROOT, 'shared', 'audio-manifest.js');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');

const VOICE_NAME = 'en-US-Chirp3-HD-Leda';
const SPEAKING_RATE = 0.94;
const CONCURRENCY = 5;
const WORKER_DELAY_MS = 320;

function createAuth(keyPath) {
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
    if (!data.access_token) throw new Error(`OAuth token error: ${JSON.stringify(data)}`);
    cachedToken = data.access_token;
    expiresAt = now + (data.expires_in || 3600);
    return cachedToken;
  }
  return { getAccessToken };
}

async function synthesizeMp3(auth, text) {
  const body = JSON.stringify({
    input: { text },
    voice: { languageCode: 'en-US', name: VOICE_NAME },
    audioConfig: { audioEncoding: 'MP3', speakingRate: SPEAKING_RATE },
  });
  for (let attempt = 1; attempt <= 6; attempt++) {
    const token = await auth.getAccessToken();
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
    });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, attempt * 2500));
      continue;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 140)}`);
    if (!data.audioContent) throw new Error('Empty audioContent');
    return Buffer.from(data.audioContent, 'base64');
  }
  throw new Error('Hết lượt retry');
}

function collectAllWords() {
  const map = new Map(); // key -> displayWord
  // 1. Existing 3,622 words in shared/card-keys.json
  const ck = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'card-keys.json'), 'utf8'));
  for (const [k, v] of Object.entries(ck)) {
    const w = voiceText(v.word || k.replace(/-/g, ' '));
    const key = toCardKey(w) || k;
    if (w && !map.has(key)) map.set(key, w);
  }
  // 2. New Oxford 5000 words in docs/art/B14..B19-WORDS-LIST.json
  const artDir = path.join(ROOT, 'docs', 'art');
  if (fs.existsSync(artDir)) {
    for (const f of fs.readdirSync(artDir).filter((n) => /^B\d+-WORDS-LIST\.json$/.test(n)).sort()) {
      const doc = JSON.parse(fs.readFileSync(path.join(artDir, f), 'utf8'));
      for (const item of doc.words || []) {
        const w = voiceText(item.word);
        const key = toCardKey(w) || item.key;
        if (w && !map.has(key)) map.set(key, w);
      }
    }
  }
  return [...map.entries()].map(([key, text]) => ({ key, text }));
}

function collectAllSentences() {
  const VN_RE = /[ăâđêôơưĂÂĐÊÔƠƯáàảãạÁÀẢÃẠắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/;
  const map = new Map(); // hash -> text
  const add = (raw) => {
    const clean = voiceText(raw);
    if (!clean || clean.length < 4 || clean.length > 260 || VN_RE.test(clean)) return;
    const key = sentenceAudioKey(clean);
    if (key && !map.has(key)) map.set(key, clean);
  };

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && !e.name.startsWith('_')) walk(p);
      else if (e.name.endsWith('.js') && !['index.js', 'schema.js'].includes(e.name)) {
        const txt = fs.readFileSync(p, 'utf8');
        // Extract example: "...", en: "...", audioText: "...", text_en: "..."
        const re = /(?:"(?:example|en|audioText|text_en)"|\b(?:example|en|audioText|text_en))\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
        let m;
        while ((m = re.exec(txt)) !== null) {
          try {
            const val = m[1].startsWith('"') ? JSON.parse(m[1]) : m[1].slice(1, -1).replace(/\\'/g, "'");
            add(val);
          } catch { /* ignore */ }
        }
      }
    }
  }
  walk(path.join(ROOT, 'src', 'data', 'vocab'));
  walk(path.join(ROOT, 'src', 'data', 'lessons'));
  return [...map.entries()].map(([key, text]) => ({ key, text }));
}

function rebuildManifest() {
  const words = fs.existsSync(WORDS_DIR)
    ? fs.readdirSync(WORDS_DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()
    : [];
  const sentences = fs.existsSync(SENTS_DIR)
    ? fs.readdirSync(SENTS_DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()
    : [];
  const payload = {
    voice: VOICE_NAME,
    speakingRate: SPEAKING_RATE,
    generatedAt: new Date().toISOString(),
    wordCount: words.length,
    sentenceCount: sentences.length,
    words,
    sentences,
  };
  fs.writeFileSync(
    MANIFEST_PATH,
    `// Auto-generated by scripts/gen-audio-tts.mjs — kho âm thanh giọng chuẩn Cowdi (${VOICE_NAME})\nexport const AUDIO_MANIFEST = ${JSON.stringify(payload)};\n`,
    'utf8'
  );
  console.log(`[MANIFEST] shared/audio-manifest.js: ${words.length} words + ${sentences.length} sentences`);
}

async function runPool(auth, items, outDir, label) {
  fs.mkdirSync(outDir, { recursive: true });
  const todo = items.filter((it) => !fs.existsSync(path.join(outDir, `${it.key}.mp3`)));
  console.log(`[TTS ${label}] Tổng: ${items.length} | Đã có: ${items.length - todo.length} | Cần vẽ: ${todo.length} (${VOICE_NAME})`);
  if (!todo.length) return { ok: 0, failed: [] };

  let cursor = 0;
  let ok = 0;
  const failed = [];
  const t0 = Date.now();

  async function worker() {
    while (cursor < todo.length) {
      const idx = cursor++;
      const it = todo[idx];
      try {
        const mp3 = await synthesizeMp3(auth, it.text);
        fs.writeFileSync(path.join(outDir, `${it.key}.mp3`), mp3);
        ok++;
        if (ok % 200 === 0 || ok === todo.length) {
          const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
          const rate = (ok / Math.max(1, (Date.now() - t0) / 1000)).toFixed(1);
          console.log(`  [${label}] ${ok}/${todo.length} (${rate} file/s, ${elapsed}s, err=${failed.length})`);
        }
      } catch (err) {
        failed.push({ key: it.key, text: it.text, error: err.message });
      }
      if (WORKER_DELAY_MS > 0 && cursor < todo.length) {
        await new Promise((r) => setTimeout(r, WORKER_DELAY_MS));
      }
    }
  }

  await auth.getAccessToken();
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, todo.length) }, () => worker()));
  console.log(`=== [TTS ${label}] XONG: ${ok}/${todo.length} mới, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Sample errors:', failed.slice(0, 5));
  return { ok, failed };
}

async function main() {
  const args = process.argv.slice(2);
  const scopeIdx = args.indexOf('--scope');
  const scope = scopeIdx >= 0 && args[scopeIdx + 1] ? args[scopeIdx + 1] : 'words';
  const auth = createAuth(KEY_PATH);

  if (scope === 'words' || scope === 'all') {
    await runPool(auth, collectAllWords(), WORDS_DIR, 'WORDS');
  }
  if (scope === 'sentences' || scope === 'all') {
    await runPool(auth, collectAllSentences(), SENTS_DIR, 'SENTENCES');
  }
  rebuildManifest();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
