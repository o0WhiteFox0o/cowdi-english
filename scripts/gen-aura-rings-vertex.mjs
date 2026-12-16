#!/usr/bin/env node
// scripts/gen-aura-rings-vertex.mjs
// Vẽ 15 Vòng Hào Quang (Aura Halo Rings, 512×512 WebP nền trong suốt, rỗng ở giữa để đặt Pet)
// đồng bộ phong cách sách tranh màu nước pastel của Cowdi.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'image', 'shop', 'auras');
const RAW_DIR = path.join(ROOT, 'image', 'aura-rings-new');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const MODEL = 'gemini-2.5-flash-image';
const LOCATIONS = ['us-east4', 'us-west1', 'us-east1', 'us-south1', 'europe-west4', 'europe-west1'];

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_STYLE =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines, calm pastel watercolor children\'s storybook illustration. Circular decorative wreath-like magical aura ring with a LARGE, COMPLETELY EMPTY PURE WHITE CENTER (at least 45% open empty white circle in the middle so a cute pet character can stand inside it). Centered 1:1 square composition on a pure solid white background (#FFFFFF) with clean outer margin. NO character or animal in the center, NO outer square frame, NO text, NO letters, NO numbers, NO watermark.';

const AURA_RINGS = [
  { id: 'effect_leaves', scene: 'A graceful circular swirling wind ring of soft mint-green watercolor breeze lines carrying delicate sage-green and warm autumn pastel leaves drifting around a large empty white center.' },
  { id: 'effect_bubbles', scene: 'A dreamy circular ring of translucent pastel iridescent soap bubbles (soft pink, mint, sky-blue, butter-yellow) floating in varied sizes around a large empty white center.' },
  { id: 'effect_snow', scene: 'A delicate circular winter frost halo of hand-drawn pastel ice-blue snowflakes and tiny frosty stars arranged gracefully around a large empty white center.' },
  { id: 'effect_stars', scene: 'A radiant circular pastel celestial halo of warm butter-yellow five-pointed stars, tiny golden crescent moons, and delicate stardust dots orbiting a large empty white center.' },
  { id: 'effect_fire', scene: 'A cozy stylized circular ring of warm peach-coral and golden-yellow pastel watercolor flames curving smoothly clockwise around a large empty white center.' },
  { id: 'effect_streak_fire', scene: 'A triumphant circular ring of bright golden-apricot storybook flames interwoven with a fluttering pastel sky-blue and gold victory ribbon around a large empty white center.' },
  { id: 'effect_soundwave', scene: 'Concentric delicate pastel watercolor soundwave ripple rings in soft sky-blue, periwinkle, and lavender radiating gently around a large empty white center.' },
  { id: 'effect_music_notes', scene: 'A whimsical circular flowing ribbon of delicate musical staff lines adorned with pastel coral, mint, and lavender watercolor musical notes dancing around a large empty white center.' },
  { id: 'effect_flying_words', scene: 'A charming circular swirl of tiny blank cream paper cards and delicate pastel origami paper birds fluttering in a ring around a large empty white center (strictly NO letters or writing).' },
  { id: 'effect_ink_brush', scene: 'An artistic circular Enso brushstroke halo painted in flowing pastel watercolor washes of sky-blue, peach-pink, and soft butter-yellow with tiny paint droplets around a large empty white center.' },
  { id: 'effect_almighty', scene: 'A serene circular pastel seven-color watercolor rainbow ring intertwined with tiny golden laurel leaves and small stars around a large empty white center.' },
  { id: 'effect_cherry_petals', scene: 'A dreamy circular spring breeze ring filled with dozens of soft pastel pink sakura blossoms and drifting cherry petals swirling gently around a large empty white center.' },
  { id: 'effect_fireflies', scene: 'A magical circular halo of warm glowing butter-yellow storybook fireflies with soft golden light trails and tiny twilight mint sparkles drifting around a large empty white center.' },
  { id: 'effect_golden_dragon', scene: 'A friendly cute storybook pastel golden watercolor dragon gracefully curving in a circular ring among soft cream clouds around a large empty white center.' },
  { id: 'effect_galaxy_spin', scene: 'A dreamy circular spiral galaxy ring in soft pastel lavender, periwinkle-indigo, and rose-gold watercolor wisps dotted with tiny hand-drawn stars around a large empty white center.' },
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

// Flood-fill remove white background from BOTH outer corners AND center point (since it's a ring!)
async function toTransparentRing(pngBuf) {
  const { data, info } = await sharp(pngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const isWhite = (idx) => {
    const o = idx * 4;
    return data[o] > 236 && data[o + 1] > 236 && data[o + 2] > 236;
  };
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const seed = (x, y) => {
    const idx = y * w + x;
    if (!visited[idx] && isWhite(idx)) { visited[idx] = 1; bgMask[idx] = 1; queue[tail++] = idx; }
  };

  // Seed outer edges
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  // Seed inner empty center region (so enclosed hollow ring center also becomes transparent!)
  const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
  for (let dy = -12; dy <= 12; dy += 4) {
    for (let dx = -12; dx <= 12; dx += 4) seed(cx + dx, cy + dy);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w, y = (idx - x) / w;
    if (x > 0 && !visited[idx - 1] && isWhite(idx - 1)) { visited[idx - 1] = 1; bgMask[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (x < w - 1 && !visited[idx + 1] && isWhite(idx + 1)) { visited[idx + 1] = 1; bgMask[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (y > 0 && !visited[idx - w] && isWhite(idx - w)) { visited[idx - w] = 1; bgMask[idx - w] = 1; queue[tail++] = idx - w; }
    if (y < h - 1 && !visited[idx + w] && isWhite(idx + w)) { visited[idx + w] = 1; bgMask[idx + w] = 1; queue[tail++] = idx + w; }
  }

  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    } else {
      // Soft feather for near-white pixels touching transparent area
      const x = i % w, y = (i - x) / w;
      const touchesBg =
        (x > 0 && bgMask[i - 1]) || (x < w - 1 && bgMask[i + 1]) ||
        (y > 0 && bgMask[i - w]) || (y < h - 1 && bgMask[i + w]);
      if (touchesBg) {
        const o = i * 4;
        const minC = Math.min(data[o], data[o + 1], data[o + 2]);
        if (minC > 215) data[i * 4 + 3] = Math.round(((240 - minC) / 25) * 255);
      }
    }
  }

  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 10 })
    .resize(480, 480, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background: { r: 0, g: 0, b: 0, alpha: 0 } })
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

  const onlyArg = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  const list = onlyArg ? AURA_RINGS.filter((i) => onlyArg.split(',').includes(i.id)) : AURA_RINGS;

  let cursor = 0;
  let ok = 0;
  const failed = [];

  async function worker(wi) {
    const loc = LOCATIONS[wi % LOCATIONS.length];
    while (cursor < list.length) {
      const idx = cursor++;
      const item = list[idx];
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
          fs.writeFileSync(path.join(RAW_DIR, `${item.id}_ring.png`), buf);
          const webp = await toTransparentRing(buf);
          const outPath = path.join(OUT_DIR, `${item.id}_ring.webp`);
          fs.writeFileSync(outPath, webp);
          ok++;
          console.log(`  [${idx + 1}/${AURA_RINGS.length}] OK  ${item.id}_ring.webp @${loc} (${(webp.length / 1024).toFixed(1)} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
          saved = true;
          break;
        }
        if (!saved) throw new Error('Hết lượt retry');
      } catch (err) {
        failed.push({ id: item.id, error: err.message });
        console.error(`  [${idx + 1}/${AURA_RINGS.length}] ERR ${item.id} @${loc}: ${err.message}`);
      }
      if (cursor < AURA_RINGS.length) await new Promise((r) => setTimeout(r, 3000));
    }
  }

  console.log(`[AURA-RINGS SYNC] Vẽ ${AURA_RINGS.length} Vòng Hào Quang nền trong suốt qua ${LOCATIONS.length} regions...`);
  await auth.getAccessToken();
  await Promise.all(Array.from({ length: LOCATIONS.length }, (_, wi) => worker(wi)));
  console.log(`\n=== XONG: ${ok}/${AURA_RINGS.length} thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
