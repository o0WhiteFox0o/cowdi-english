#!/usr/bin/env node
// scripts/gen-studio-audio-upgrade.mjs
// Nâng cấp âm thanh phòng thu Google Cloud TTS Studio (en-US-Studio-O Nữ + en-US-Studio-Q Nam):
//  - --mode readings : render 209 đoạn văn (bản thường + @slow) có ngắt câu SSML & giọng hội thoại Nam/Nữ
//  - --mode words    : render lại toàn bộ 4,387 từ đơn (words/*.mp3 + words-slow/*.mp3) bằng en-US-Studio-O
//  - --mode manifest : cập nhật shared/audio-manifest.js

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { VOCAB_TOPICS } from '../src/data/vocab/index.js';
import { voiceText } from '../shared/voice-text.js';
import { wordAudioKey } from '../shared/audio-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const WORDS_DIR = path.join(AUDIO_DIR, 'words');
const WORDS_SLOW_DIR = path.join(AUDIO_DIR, 'words-slow');
const READINGS_DIR = path.join(AUDIO_DIR, 'readings');
const SENTENCES_DIR = path.join(AUDIO_DIR, 'sentences');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const PROJECT_ID = 'optimal-mender-517601-b8';

const FEMALE_VOICE = 'en-US-Studio-O';
const MALE_VOICE = 'en-US-Studio-Q';

const MALE_NAMES = /^(minh|nam|hung|tuan|long|duc|huy|khanh|khoa|binh|son|tom|john|jack|mike|david|alex|peter|paul|ben|mark|sam|james|dad|father|uncle|mr\.?|man|boy|doctor|waiter|driver|manager|boss|interviewer|host|narrator|speaker a|a)$/i;
const FEMALE_NAMES = /^(lan|mai|linh|hoa|ngoc|trang|huong|thao|nhi|chi|anna|emma|sarah|lisa|mary|jane|kate|amy|lucy|mom|mother|aunt|ms\.?|mrs\.?|woman|girl|waitress|nurse|teacher|receptionist|speaker b|b)$/i;

function getArg(name, fallback = '') {
  const idx = process.argv.indexOf(`--${name}`);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

let cachedToken = null;
let tokenExp = 0;
async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && now < tokenExp - 120) return cachedToken;
  const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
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
  tokenExp = now + 3600;
  return cachedToken;
}

function escapeXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Chèn khoảng nghỉ SSML giữa các câu kết thúc bằng . ? !
function textToSentenceSsml(text, pauseMs = 520) {
  const clean = voiceText(text);
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return '';
  return sentences.map((s) => `<s>${escapeXml(s)}</s>`).join(`<break time="${pauseMs}ms"/>`);
}

async function synthesizeSsml(ssml, { voiceName = FEMALE_VOICE, speakingRate = 0.94 } = {}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const token = await getAccessToken();
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'x-goog-user-project': PROJECT_ID,
      },
      body: JSON.stringify({
        input: { ssml },
        voice: { languageCode: 'en-US', name: voiceName },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate,
        },
      }),
    });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      continue;
    }
    const data = await res.json();
    if (data?.audioContent) {
      return Buffer.from(data.audioContent, 'base64');
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  return null;
}

function writeManifest() {
  const listMp3 = (dir) =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir).filter((f) => f.endsWith('.mp3') && !f.endsWith('@slow.mp3')).map((f) => f.replace(/\.mp3$/, '')).sort()
      : [];
  const words = listMp3(WORDS_DIR);
  const wordsSlow = listMp3(WORDS_SLOW_DIR);
  const sentences = listMp3(SENTENCES_DIR);
  const readings = listMp3(READINGS_DIR);

  fs.writeFileSync(
    path.join(ROOT, 'shared', 'audio-manifest.js'),
    `// Auto-generated audio manifest (Studio words & readings + Chirp3-HD sentences)\n` +
    `export const AUDIO_MANIFEST = ${JSON.stringify({
      voice: FEMALE_VOICE,
      words,
      wordsSlow,
      sentences,
      readings,
    })};\n`,
    'utf8',
  );
  console.log(`[MANIFEST] words=${words.length}, wordsSlow=${wordsSlow.length}, sentences=${sentences.length}, readings=${readings.length}`);
}

function parsePassageTurns(passage) {
  const lines = String(passage || '').split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const speakerVoiceMap = new Map();
  let nextToggle = 0;

  const turns = [];
  for (const line of lines) {
    const m = line.match(/^([A-Z][a-zA-Z0-9 .]{0,20}):\s+(.+)$/);
    if (m) {
      const spk = m[1].trim();
      const body = m[2].trim();
      if (!speakerVoiceMap.has(spk.toLowerCase())) {
        let v;
        if (MALE_NAMES.test(spk)) v = MALE_VOICE;
        else if (FEMALE_NAMES.test(spk)) v = FEMALE_VOICE;
        else {
          v = nextToggle % 2 === 0 ? MALE_VOICE : FEMALE_VOICE;
          nextToggle++;
        }
        speakerVoiceMap.set(spk.toLowerCase(), v);
      }
      turns.push({ voice: speakerVoiceMap.get(spk.toLowerCase()), text: body, isDialogue: true });
    } else {
      turns.push({ voice: FEMALE_VOICE, text: line, isDialogue: false });
    }
  }
  return turns;
}

async function renderReadings() {
  fs.mkdirSync(READINGS_DIR, { recursive: true });
  const lessons = ALL_LESSONS.filter((l) => l.reading?.passage);
  console.log(`[READINGS STUDIO] Rendering ${lessons.length} lessons (normal + @slow = ${lessons.length * 2} MP3s)...`);

  let ok = 0;
  let fail = 0;
  let cursor = 0;
  const CONCURRENCY = 4;

  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < lessons.length) {
      const l = lessons[cursor++];
      const turns = parsePassageTurns(l.reading.passage);
      if (turns.length === 0) continue;

      for (const isSlow of [false, true]) {
        const outFile = path.join(READINGS_DIR, isSlow ? `${l.id}@slow.mp3` : `${l.id}.mp3`);
        if (fs.existsSync(outFile) && fs.statSync(outFile).size > 500) {
          ok++;
          continue;
        }
        const rate = isSlow ? 0.74 : 0.94;
        const sentPause = isSlow ? 650 : 500;
        const turnPause = isSlow ? 800 : 650;

        // Gom các đoạn liên tiếp cùng 1 giọng (tránh vượt 4500 ký tự SSML)
        const groups = [];
        for (const t of turns) {
          const prev = groups[groups.length - 1];
          if (prev && prev.voice === t.voice && (prev.ssml.length + t.text.length < 3200)) {
            prev.ssml += `<break time="${turnPause}ms"/>${textToSentenceSsml(t.text, sentPause)}`;
          } else {
            groups.push({ voice: t.voice, ssml: textToSentenceSsml(t.text, sentPause) });
          }
        }

        const buffers = [];
        let failedTurn = false;
        for (let gi = 0; gi < groups.length; gi++) {
          const g = groups[gi];
          const trailing = gi < groups.length - 1 ? `<break time="${turnPause}ms"/>` : '';
          const buf = await synthesizeSsml(`<speak>${g.ssml}${trailing}</speak>`, {
            voiceName: g.voice,
            speakingRate: rate,
          });
          if (!buf) { failedTurn = true; break; }
          buffers.push(buf);
          await new Promise((r) => setTimeout(r, 220));
        }

        if (failedTurn || buffers.length === 0) {
          fail++;
        } else {
          fs.writeFileSync(outFile, Buffer.concat(buffers));
          ok++;
        }
      }
      if (ok % 40 === 0) console.log(`  ... ${ok}/${lessons.length * 2} reading MP3s xong (${fail} lỗi)`);
    }
  }));

  writeManifest();
  console.log(`=== READINGS STUDIO XONG: ${ok}/${lessons.length * 2} MP3, ${fail} lỗi ===`);
}

function collectAllUniqueWords() {
  const byKey = new Map();
  const add = (raw) => {
    const clean = voiceText(raw);
    const k = wordAudioKey(clean);
    if (!k || !clean) return;
    if (!byKey.has(k)) byKey.set(k, clean);
  };
  for (const t of VOCAB_TOPICS) {
    for (const s of t.subtopics) {
      for (const w of s.words) add(w.word);
    }
  }
  for (const l of ALL_LESSONS) {
    for (const w of (l.words || l.vocabulary || [])) add(w.word);
  }
  for (const b of ['B14', 'B15', 'B16', 'B17', 'B18', 'B19']) {
    const p = path.join(ROOT, 'docs', 'art', `${b}-WORDS-LIST.json`);
    if (!fs.existsSync(p)) continue;
    const doc = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const w of doc.words) add(w.word);
  }
  // Đảm bảo không bỏ sót key nào đã tồn tại trong public/audio/words
  if (fs.existsSync(WORDS_DIR)) {
    for (const f of fs.readdirSync(WORDS_DIR)) {
      if (!f.endsWith('.mp3')) continue;
      const k = f.replace(/\.mp3$/, '');
      if (!byKey.has(k)) byKey.set(k, k.replace(/-/g, ' '));
    }
  }
  return [...byKey.entries()];
}

async function renderWordsStudio() {
  fs.mkdirSync(WORDS_DIR, { recursive: true });
  fs.mkdirSync(WORDS_SLOW_DIR, { recursive: true });
  const forceNormal = process.argv.includes('--force-normal');
  const list = collectAllUniqueWords();
  console.log(`[WORDS STUDIO] ${list.length} từ × 2 bản (Studio-O thường 0.92x + chậm 0.70x), forceNormal=${forceNormal}...`);

  let cursor = 0;
  let ok = 0;
  let fail = 0;
  const CONCURRENCY = 6;
  const t0 = Date.now();

  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < list.length) {
      const [wk, text] = list[cursor++];
      const normalFile = path.join(WORDS_DIR, `${wk}.mp3`);
      const slowFile = path.join(WORDS_SLOW_DIR, `${wk}.mp3`);
      const ssml = `<speak>${escapeXml(text)}.</speak>`;

      if (forceNormal || !fs.existsSync(normalFile)) {
        const buf = await synthesizeSsml(ssml, { voiceName: FEMALE_VOICE, speakingRate: 0.92 });
        if (buf) { fs.writeFileSync(normalFile, buf); ok++; }
        else fail++;
        await new Promise((r) => setTimeout(r, 180));
      } else {
        ok++;
      }

      if (!fs.existsSync(slowFile)) {
        const buf = await synthesizeSsml(ssml, { voiceName: FEMALE_VOICE, speakingRate: 0.70 });
        if (buf) { fs.writeFileSync(slowFile, buf); ok++; }
        else fail++;
        await new Promise((r) => setTimeout(r, 180));
      } else {
        ok++;
      }

      if (ok % 400 === 0) {
        const mins = ((Date.now() - t0) / 60000).toFixed(1);
        console.log(`  ... ${ok}/${list.length * 2} file (${fail} lỗi, ${mins}p)`);
      }
    }
  }));

  writeManifest();
  console.log(`=== WORDS STUDIO XONG: ${ok}/${list.length * 2} file, ${fail} lỗi ===`);
}

const mode = getArg('mode', 'readings');
if (mode === 'readings') await renderReadings();
else if (mode === 'words') await renderWordsStudio();
else if (mode === 'manifest') writeManifest();
else throw new Error('Dùng --mode readings | words | manifest');
