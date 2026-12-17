#!/usr/bin/env node
// scripts/redraw-starter-27.mjs
// Vẽ lại 27 thẻ Starter (<= 3/5 điểm trong AUDIT-STARTER-70.json) bằng prompt giáo dục cực rõ nghĩa.
// Tự động backup ảnh cũ vào image/backup-redraw-clarity-2026-12-17/ trước khi ghi đè.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BACKUP_DIR = path.join(ROOT, 'image', 'backup-redraw-clarity-2026-12-17');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const PROJECT_ID = 'optimal-mender-517601-b8';
const MODEL = 'gemini-2.5-flash-image';
const REGIONS = ['us-central1', 'us-east4', 'us-west1', 'us-east1'];

const STYLE_BASE =
  'Match the EXACT art style of the attached reference illustrations: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm soft matte pastel watercolor children\'s storybook coloring on a clean airy warm off-white paper background, centered 1:1 square composition with generous clean margin, soft tiny ground shadow. Strictly NO English/Vietnamese words, NO letters, NO watermark, NO frames.';

const SHAPE_PROMPTS = {
  square: 'A single clean, perfectly geometric SQUARE shape (four equal straight sides, four 90-degree corners) filled with soft warm sky-blue watercolor wash and neat thin charcoal ink outline, centered on clean cream paper. Pure geometric shape ONLY: NO face, NO eyes, NO character, NO building, NO city plaza, NO text.',
  rectangle: 'A single clean, unmistakable horizontal geometric RECTANGLE shape (clearly wider than it is tall, aspect ratio 2:1, four straight sides, four 90-degree corners) filled with soft mint-teal watercolor wash and neat thin charcoal ink outline, centered on clean cream paper. Pure geometric shape ONLY: NO face, NO eyes, NO hair, NO phone, NO mirror, NO text.',
  circle: 'A single clean, perfectly round geometric CIRCLE shape filled with soft sunny coral-peach watercolor wash and neat thin charcoal ink outline, centered on clean cream paper. Pure geometric shape ONLY: NO face, NO eyes, NO ball texture, NO character, NO text.',
  heart: 'A single large, bold, iconic geometric HEART shape filled with rich soft rose-red watercolor wash and neat thin charcoal ink outline, centered on clean cream paper. Pure iconic heart shape ONLY: NO person, NO girl, NO hands, NO face, NO text.',
};

const COLOR_PROMPTS = {
  red: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure vivid RED watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in RED paint resting beside it. Focus 100% on the color RED: NO apples, NO characters, NO animals, NO text.',
  blue: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure bright SKY-BLUE watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in BLUE paint resting beside it. Focus 100% on the color BLUE: NO ocean waves, NO characters, NO animals, NO text.',
  yellow: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure bright SUNNY YELLOW watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in YELLOW paint resting beside it. Focus 100% on the color YELLOW: NO sun face, NO characters, NO animals, NO text.',
  green: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure fresh LEAF-GREEN watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in GREEN paint resting beside it. Focus 100% on the color GREEN: NO brown soil, NO trees, NO characters, NO text.',
  orange: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure vibrant ORANGE watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in ORANGE paint resting beside it. Focus 100% on the color ORANGE: NO fruit, NO characters, NO animals, NO text.',
  pink: 'A bold, unmistakable artistic splash and thick curved brushstroke of pure soft ROSE-PINK watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in PINK paint resting beside it. Focus 100% on the color PINK: NO girls, NO bunnies, NO hearts, NO text.',
  black: 'A bold, unmistakable artistic splash and thick curved brushstroke of deep charcoal-BLACK ink/watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in BLACK paint resting beside it. Focus 100% on the color BLACK: NO characters, NO clothes, NO animals, NO text.',
  white: 'A bold, unmistakable snowy-WHITE watercolor paint blob and smooth brushstroke resting on a soft pale-blue pastel paper swatch so the pure WHITE paint stands out clearly, with a wooden paintbrush dipped in WHITE paint beside it. Focus 100% on the color WHITE: NO cloud faces, NO characters, NO text.',
  brown: 'A bold, unmistakable artistic splash and thick curved brushstroke of rich warm chocolate-BROWN watercolor paint on clean off-white paper, with a small wooden paintbrush tip dipped in BROWN paint resting beside it. Focus 100% on the color BROWN: NO characters, NO animals, NO text.',
};

const NUMBER_PROMPTS = {
  one: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "1" centered on warm off-white paper, with EXACTLY 1 tiny golden star neatly below it. Crystal-clear educational counting flashcard: NO people, NO extra objects, NO words, ONLY the numeral 1 and 1 small star.',
  two: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "2" centered on warm off-white paper, with EXACTLY 2 tiny golden stars arranged neatly in a row below it. Crystal-clear educational counting flashcard: NO people, NO cats, NO words, ONLY the numeral 2 and 2 small stars.',
  three: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "3" centered on warm off-white paper, with EXACTLY 3 tiny golden stars arranged neatly in a row below it. Crystal-clear educational counting flashcard: NO chairs, NO people, NO words, ONLY the numeral 3 and 3 small stars.',
  four: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "4" centered on warm off-white paper, with EXACTLY 4 tiny golden stars arranged neatly in a 2x2 grid below it. Crystal-clear educational counting flashcard: NO children, NO extra objects, NO words, ONLY the numeral 4 and 4 small stars.',
  five: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "5" centered on warm off-white paper, with EXACTLY 5 tiny golden stars arranged neatly below it. Crystal-clear educational counting flashcard: NO hands, NO fingers, NO words, ONLY the numeral 5 and 5 small stars.',
  six: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "6" centered on warm off-white paper, with EXACTLY 6 tiny golden stars arranged neatly in 2 rows of 3 below it. Crystal-clear educational counting flashcard: NO egg, NO cracks, NO face, NO words, ONLY the numeral 6 and 6 small stars.',
  eight: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "8" centered on warm off-white paper, with EXACTLY 8 tiny golden stars arranged neatly in 2 rows of 4 below it. Crystal-clear educational counting flashcard: NO spider, NO animals, NO words, ONLY the numeral 8 and 8 small stars.',
  nine: 'A large, clean, charming hand-painted pastel watercolor wooden numeral "9" centered on warm off-white paper, with EXACTLY 9 tiny golden stars arranged neatly in a 3x3 grid below it. Crystal-clear educational counting flashcard: NO cat, NO animals, NO words, ONLY the numeral 9 and 9 small stars.',
};

const OTHER_PROMPTS = {
  yes: 'A cheerful smiling child nodding happily while giving a clear big thumbs-up gesture, with a clean soft green checkmark symbol floating neatly beside them. Instantly conveys "yes / agree". NO text, NO letters.',
  friend: 'Two happy smiling children (a boy and a girl) standing side by side with arms affectionately around each other\'s shoulders, waving warmly together as best friends. Clearly shows TWO friends together. NO text, NO letters.',
  big: 'Clear size comparison illustration for "big": a HUGE friendly pastel elephant standing next to a tiny little mouse, with a soft warm golden highlight circle behind the HUGE elephant so the learner immediately sees "big". NO text, NO letters.',
  small: 'Clear size comparison illustration for "small": a TINY little red ladybug sitting beside a huge gentle elephant, with a gentle magnifying glass / soft warm highlight circle focusing on the TINY ladybug so the learner immediately sees "small". NO text, NO letters.',
  short: 'Clear length comparison illustration for "short": two pastel wooden pencils lying horizontally one above the other — the top pencil is very long, and the bottom pencil is very SHORT with a warm highlight circle around the SHORT pencil. NO text, NO letters.',
  slow: 'Clear speed illustration for "slow": a cute sleepy pastel turtle taking tiny slow steps along a garden path with tiny gentle snail beside it, while a blurred fast rabbit is already far ahead at the finish line in the soft background. NO text, NO letters.',
};

const ALL_PROMPTS = { ...SHAPE_PROMPTS, ...COLOR_PROMPTS, ...NUMBER_PROMPTS, ...OTHER_PROMPTS };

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
  return data.access_token;
}

async function generateOne(token, ref1, ref2, item, regionIdx) {
  const customPrompt = ALL_PROMPTS[item.key];
  const prompt = `${customPrompt} ${STYLE_BASE}`;
  for (let attempt = 0; attempt < REGIONS.length; attempt++) {
    const loc = REGIONS[(regionIdx + attempt) % REGIONS.length];
    const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${loc}/publishers/google/models/${MODEL}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: 'image/webp', data: ref1 } },
            { inlineData: { mimeType: 'image/webp', data: ref2 } },
            { text: prompt },
          ],
        }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
      }),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    const data = await res.json();
    const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
    if (!part) continue;
    return Buffer.from(part.inlineData.data, 'base64');
  }
  return null;
}

const auditDoc = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'art', 'AUDIT-STARTER-70.json'), 'utf8'));
const targets = auditDoc.results.filter((r) => r.score <= 3 && ALL_PROMPTS[r.key]);
fs.mkdirSync(BACKUP_DIR, { recursive: true });

const token = await getAccessToken();
const ref1 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp')).toString('base64');
const ref2 = fs.readFileSync(path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp')).toString('base64');

console.log(`[REDRAW STARTER] Bắt đầu vẽ lại ${targets.length} thẻ Starter...`);
let ok = 0;
const failed = [];
let cursor = 0;
const CONCURRENCY = 4;

await Promise.all(Array.from({ length: CONCURRENCY }, async (_, wIdx) => {
  while (cursor < targets.length) {
    const i = cursor++;
    const item = targets[i];
    const absFile = path.join(ROOT, item.relPath);
    const absSm = absFile.replace(/\.webp$/, '@sm.webp');
    try {
      const buf = await generateOne(token, ref1, ref2, item, i + wIdx);
      if (!buf) {
        failed.push(item.key);
        console.log(`  ❌ ${item.key} (NO_IMAGE)`);
        continue;
      }
      // Backup ảnh cũ trước khi ghi đè
      const bkBase = path.basename(absFile);
      if (fs.existsSync(absFile)) fs.copyFileSync(absFile, path.join(BACKUP_DIR, bkBase));
      if (fs.existsSync(absSm)) fs.copyFileSync(absSm, path.join(BACKUP_DIR, bkBase.replace(/\.webp$/, '@sm.webp')));

      await sharp(buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86, effort: 5 }).toFile(absFile);
      await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 5 }).toFile(absSm);
      ok++;
      console.log(`  ✅ [${ok}/${targets.length}] ${item.key} (${item.meaning}) → ${item.relPath}`);
    } catch (err) {
      failed.push(item.key);
      console.log(`  ❌ ${item.key}: ${err.message}`);
    }
  }
}));

console.log(`\n=== REDRAW STARTER XONG: ${ok}/${targets.length} thành công, ${failed.length} lỗi ===`);
if (failed.length) console.log('Failed:', failed);
