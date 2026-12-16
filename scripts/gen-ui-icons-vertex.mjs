#!/usr/bin/env node
// scripts/gen-ui-icons-vertex.mjs
// Vẽ thêm 20 Icon UI phổ biến còn thiếu (256×256 WebP nền trong suốt) đồng bộ phong cách Cowdi.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'image', 'icons-ui');
const RAW_DIR = path.join(ROOT, 'image', 'ui-icons-new');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const MODEL = 'gemini-2.5-flash-image';
const LOCATIONS = ['us-east4', 'us-west1', 'us-east1', 'us-south1', 'europe-west4', 'europe-west1'];

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_STYLE =
  'Match the EXACT art style of the attached reference images: delicate clean hand-drawn dark charcoal ink outlines (NOT thick black sticker borders), calm warm pastel watercolor storybook UI icon, crisp readable silhouette even at small 24px icon size. Single centered object with generous empty margin on a pure solid white background (#FFFFFF). NO frame, NO square border, NO circle border, NO glossy plastic glare, NO text, NO letters, NO numbers, NO watermark.';

const ICONS = [
  // Pet & Trạng thái (6)
  { id: 'ui_paw', scene: 'A cute soft pastel pink animal paw print icon with rounded toe pads and gentle warm shading.' },
  { id: 'ui_heart', scene: 'A gentle cute pastel coral-pink storybook heart icon with soft warm watercolor shading.' },
  { id: 'ui_energy', scene: 'A crisp cute pastel red storybook apple with a tiny green leaf on top representing pet energy.' },
  { id: 'ui_happy', scene: 'A cheerful cute warm butter-yellow smiling sun-face icon with gentle rosy cheeks representing happiness.' },
  { id: 'ui_sleep', scene: 'A cozy pastel lavender crescent moon resting on a tiny fluffy white pillow representing rest and health.' },
  { id: 'ui_egg', scene: 'A cute cream storybook pet egg with soft pastel sky-blue and peach polka dots sitting neatly upright.' },
  // Shop, Gacha & Tiện ích (8)
  { id: 'ui_gift', scene: 'A charming pastel pink wrapped gift box tied with a soft butter-yellow satin ribbon bow.' },
  { id: 'ui_party', scene: 'A joyful pastel party popper cone with a tiny burst of soft pastel confetti ribbons and stars.' },
  { id: 'ui_gacha', scene: 'A cute pastel pink-and-cream capsule gacha machine filled with tiny pastel colored capsules.' },
  { id: 'ui_wardrobe', scene: 'A charming pastel sky-blue storybook dress hanging neatly on a tiny wooden clothes hanger.' },
  { id: 'ui_ticket', scene: 'A cute pastel golden-apricot admission ticket stub with a small star emblem in the center (strictly NO text or digits).' },
  { id: 'ui_lock', scene: 'A cute rounded pastel silver-and-gold storybook padlock closed neatly with a tiny keyhole.' },
  { id: 'ui_search', scene: 'A charming miniature wooden magnifying glass with a soft sky-blue tinted glass lens.' },
  { id: 'ui_sound', scene: 'A cute pastel sky-blue speaker horn icon emitting two gentle curved soundwave arcs.' },
  // Xếp hạng & Đấu trường (6)
  { id: 'ui_crown', scene: 'A cute pastel golden storybook royal crown with three tiny rounded pearl tips.' },
  { id: 'ui_medal_gold', scene: 'A warm golden first-place ribbon medal with a soft coral ribbon and a small star in the center (NO numbers).' },
  { id: 'ui_medal_silver', scene: 'A soft silver-blue second-place ribbon medal with a pastel sky ribbon and a small star in the center (NO numbers).' },
  { id: 'ui_medal_bronze', scene: 'A warm pastel bronze-peach third-place ribbon medal with a sage-green ribbon and a small star in the center (NO numbers).' },
  { id: 'ui_hourglass', scene: 'A cute miniature wooden pastel hourglass with soft golden sand trickling inside.' },
  { id: 'ui_bot', scene: 'A friendly cute chibi pastel sky-blue toy robot head with rosy cheeks, round eyes, and a tiny antenna.' },
];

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
  return { projectId: key.project_id, getAccessToken };
}

async function toTransparentIcon(pngBuf) {
  const { data, info } = await sharp(pngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
  let br = 0, bg = 0, bb = 0;
  for (const c of corners) { br += data[c]; bg += data[c + 1]; bb += data[c + 2]; }
  br /= 4; bg /= 4; bb /= 4;

  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;
  const dist = (idx) => {
    const o = idx * 4;
    return Math.max(Math.abs(data[o] - br), Math.abs(data[o + 1] - bg), Math.abs(data[o + 2] - bb));
  };

  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const idx = y * w + x;
      if (!visited[idx] && dist(idx) <= 28) { visited[idx] = 1; bgMask[idx] = 1; queue[tail++] = idx; }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const idx = y * w + x;
      if (!visited[idx] && dist(idx) <= 28) { visited[idx] = 1; bgMask[idx] = 1; queue[tail++] = idx; }
    }
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w, y = (idx - x) / w;
    if (x > 0 && !visited[idx - 1] && dist(idx - 1) <= 28) { visited[idx - 1] = 1; bgMask[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (x < w - 1 && !visited[idx + 1] && dist(idx + 1) <= 28) { visited[idx + 1] = 1; bgMask[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (y > 0 && !visited[idx - w] && dist(idx - w) <= 28) { visited[idx - w] = 1; bgMask[idx - w] = 1; queue[tail++] = idx - w; }
    if (y < h - 1 && !visited[idx + w] && dist(idx + w) <= 28) { visited[idx + w] = 1; bgMask[idx + w] = 1; queue[tail++] = idx + w; }
  }
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    } else {
      const x = i % w, y = (i - x) / w;
      const touchesBg =
        (x > 0 && bgMask[i - 1]) || (x < w - 1 && bgMask[i + 1]) ||
        (y > 0 && bgMask[i - w]) || (y < h - 1 && bgMask[i + w]);
      if (touchesBg) {
        const d = dist(i);
        if (d < 55) data[i * 4 + 3] = Math.round(((d - 28) / 27) * 255);
      }
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 10 })
    .resize(240, 240, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 95, effort: 5 })
    .toBuffer();
}

async function main() {
  const auth = createAuth(KEY_PATH);
  const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(RAW_DIR, { recursive: true });

  let cursor = 0;
  let ok = 0;
  const failed = [];

  async function worker(wi) {
    const loc = LOCATIONS[wi % LOCATIONS.length];
    while (cursor < ICONS.length) {
      const idx = cursor++;
      const item = ICONS[idx];
      const t0 = Date.now();
      try {
        const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${loc}/publishers/google/models/${MODEL}:generateContent`;
        const body = JSON.stringify({
          contents: [{ role: 'user', parts: [...refParts, { text: `${item.scene} ${BASE_STYLE}` }] }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
        });
        let saved = false;
        for (let attempt = 1; attempt <= 6; attempt++) {
          const token = await auth.getAccessToken();
          const res = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body,
          });
          if (res.status === 429 || res.status >= 500) {
            const waitMs = attempt * 8000;
            console.warn(`  [retry ${attempt}/6] ${item.id} @${loc}: HTTP ${res.status}, đợi ${waitMs / 1000}s...`);
            await new Promise((r) => setTimeout(r, waitMs));
            continue;
          }
          const data = await res.json();
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${data?.error?.message || ''}`);
          const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
          if (!part) throw new Error(`NO_IMAGE (${data?.candidates?.[0]?.finishReason || 'empty'})`);
          const buf = Buffer.from(part.inlineData.data, 'base64');
          fs.writeFileSync(path.join(RAW_DIR, `${item.id}.png`), buf);
          const webp = await toTransparentIcon(buf);
          const outPath = path.join(OUT_DIR, `${item.id}.webp`);
          fs.writeFileSync(outPath, webp);
          ok++;
          console.log(`  [${idx + 1}/${ICONS.length}] OK  ${item.id}.webp @${loc} (${(webp.length / 1024).toFixed(1)} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
          saved = true;
          break;
        }
        if (!saved) throw new Error('Hết lượt retry');
      } catch (err) {
        failed.push({ id: item.id, error: err.message });
        console.error(`  [${idx + 1}/${ICONS.length}] ERR ${item.id} @${loc}: ${err.message}`);
      }
      if (cursor < ICONS.length) await new Promise((r) => setTimeout(r, 3000));
    }
  }

  console.log(`[UI-ICONS SYNC] Vẽ ${ICONS.length} Icon UI nền trong suốt qua ${LOCATIONS.length} regions...`);
  await auth.getAccessToken();
  await Promise.all(Array.from({ length: LOCATIONS.length }, (_, wi) => worker(wi)));
  console.log(`\n=== XONG: ${ok}/${ICONS.length} thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
