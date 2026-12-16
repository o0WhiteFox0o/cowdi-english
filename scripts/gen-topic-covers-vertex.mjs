#!/usr/bin/env node
// scripts/gen-topic-covers-vertex.mjs
// Vẽ lại 13 ảnh bìa chủ đề Từ vựng (public/image/topics/*.webp) theo đúng phong cách
// sách tranh nét mực mảnh pastel của Cowdi (001_hello & 002_please), bố cục thoáng 3:4.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'image', 'topics');
const RAW_DIR = path.join(ROOT, 'image', 'vocab-topics-new');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const MODEL = 'gemini-2.5-flash-image';
const LOCATIONS = ['us-east4', 'us-west1', 'us-east1', 'us-south1', 'europe-west4', 'europe-west1'];

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_STYLE =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick black cartoon outlines), soft warm matte pastel watercolor children\'s storybook coloring, gentle rosy blush cheeks, glossy cute dark eyes with tiny white highlights, subtle hand-drawn hair strands and clothing folds. Clean airy vertical composition (3:4 portrait) with a single focal vignette centered with generous breathing room on a very soft, clean, solid warm pastel paper background (no busy patterns, no floating clutter, no sparkles/confetti spam). Soft tiny oval ground shadow. Strictly NO text, NO letters, NO words, NO numbers, NO frames, NO borders, NO watermark.';

const TOPICS = [
  {
    id: 'human',
    bg: 'very soft powder sky-blue cream tint (#F2F7FC)',
    scene: 'A cheerful cute chibi child waving warmly with a friendly smile, wearing a soft pastel sky-blue sweater and beige overalls, standing neatly centered with a tiny heart-leaf sprout beside their shoe.',
  },
  {
    id: 'eating',
    bg: 'very soft warm buttercream tint (#FFFBF0)',
    scene: 'A cute chibi child sitting happily at a tiny wooden table holding a small fork with a warm smile, with a neat pastel plate of a golden croissant, a crisp red apple, and a tiny bowl of rice in front of them.',
  },
  {
    id: 'drinking',
    bg: 'very soft warm milk-tea cream tint (#FAF5F0)',
    scene: 'A cute chibi child holding a warm pastel ceramic mug of milk with both hands and smiling cozily, next to a small glass of fresh orange juice with a cute paper straw on a tiny wooden coaster.',
  },
  {
    id: 'house',
    bg: 'very soft blush cream tint (#FDF5F5)',
    scene: 'A charming cozy pastel storybook cottage with a warm terracotta-rose roof, cream walls, round wooden door, flower box under the window, and a tiny curling puff of chimney smoke on a little patch of soft green grass.',
  },
  {
    id: 'transportation',
    bg: 'very soft cool mist cream tint (#F4F6F8)',
    scene: 'A cute pastel vintage mint-blue bicycle with a woven front basket parked neatly beside a charming little pastel yellow bus and a tiny paper-style airplane gliding gently in the airy upper space.',
  },
  {
    id: 'love',
    bg: 'very soft rose-petal cream tint (#FFF5F8)',
    scene: 'Two cute chibi friends (a little boy and a little girl) standing side by side holding a single soft pastel pink paper heart together with warm gentle smiles and rosy cheeks.',
  },
  {
    id: 'numbers',
    bg: 'very soft lavender cream tint (#F7F5FC)',
    scene: 'A cute chibi child happily stacking three neat pastel wooden toy blocks (blank smooth pastel blocks with NO digits or letters on them) beside a small vintage wooden abacus with colorful pastel beads.',
  },
  {
    id: 'sports',
    bg: 'very soft sage-mint cream tint (#F3FAF4)',
    scene: 'A cheerful cute chibi child in a soft pastel green tracksuit happily kicking a classic soccer ball on a tiny patch of grass, with a wooden badminton racket resting neatly nearby.',
  },
  {
    id: 'holidays',
    bg: 'very soft peach-apricot cream tint (#FFF8F0)',
    scene: 'A cute chibi child wearing a tiny pastel party hat holding a glowing warm paper lantern and a neatly wrapped pastel gift box with a soft ribbon bow.',
  },
  {
    id: 'animals',
    bg: 'very soft meadow-cream tint (#F6FAF2)',
    scene: 'A gentle little cream-and-brown baby cow (cute storybook calf) sitting peacefully on a small tuft of soft green grass alongside a tiny fluffy white bunny and a little yellow songbird perched nearby.',
  },
  {
    id: 'nature',
    bg: 'very soft seafoam-mint cream tint (#F2FAF9)',
    scene: 'A serene miniature storybook nature vignette: a round leafy pastel green tree on a soft mossy hill with a tiny winding blue stream, two small wildflowers, and a soft fluffy white cloud with a warm pastel sun.',
  },
  {
    id: 'public-places',
    bg: 'very soft slate-cream tint (#F4F7F8)',
    scene: 'A charming little pastel storybook town corner showing a cozy cream library building with an arched doorway, a classic warm streetlamp, a tiny park bench, and a leafy potted tree.',
  },
  {
    id: 'countries',
    bg: 'very soft sky-cream tint (#F2F9FD)',
    scene: 'A charming vintage pastel desk globe on a warm wooden stand beside a tiny leather travel suitcase and a miniature compass, clean airy storybook illustration.',
  },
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

const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
  inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
}));

async function generateOne(auth, topic, loc) {
  const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${loc}/publishers/google/models/${MODEL}:generateContent`;
  const prompt = `${topic.scene} Background: ${topic.bg}. ${BASE_STYLE}`;
  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [...refParts, { text: prompt }] }],
    generationConfig: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: '3:4' },
    },
  });

  for (let attempt = 1; attempt <= 5; attempt++) {
    const token = await auth.getAccessToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
    });
    if (res.status === 429 || res.status >= 500) {
      const waitMs = attempt * 6000;
      console.warn(`  [retry ${attempt}/5] ${topic.id} @${loc}: HTTP ${res.status}, đợi ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 160)}`);
    const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
    if (!part) throw new Error(`NO_IMAGE (${data?.candidates?.[0]?.finishReason || 'empty'})`);
    const buf = Buffer.from(part.inlineData.data, 'base64');
    fs.mkdirSync(RAW_DIR, { recursive: true });
    fs.writeFileSync(path.join(RAW_DIR, `${topic.id}.png`), buf);

    const outPath = path.join(OUT_DIR, `${topic.id}.webp`);
    await sharp(buf)
      .resize(768, 1024, { fit: 'cover', position: 'centre' })
      .webp({ quality: 86, effort: 5 })
      .toFile(outPath);

    if (topic.id === 'public-places') {
      fs.copyFileSync(outPath, path.join(OUT_DIR, 'public_places.webp'));
    }
    const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
    return { kb };
  }
  throw new Error('Hết lượt retry');
}

async function main() {
  const auth = createAuth(KEY_PATH);
  let cursor = 0;
  let ok = 0;
  const failed = [];

  async function worker(wi) {
    const loc = LOCATIONS[wi % LOCATIONS.length];
    while (cursor < TOPICS.length) {
      const idx = cursor++;
      const t = TOPICS[idx];
      const t0 = Date.now();
      try {
        const res = await generateOne(auth, t, loc);
        ok++;
        console.log(`  [${idx + 1}/${TOPICS.length}] OK  ${t.id}.webp @${loc} (${res.kb} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      } catch (err) {
        failed.push({ id: t.id, error: err.message });
        console.error(`  [${idx + 1}/${TOPICS.length}] ERR ${t.id} @${loc}: ${err.message}`);
      }
      if (cursor < TOPICS.length) await new Promise((r) => setTimeout(r, 3000));
    }
  }

  console.log(`[TOPIC-COVERS] Vẽ lại ${TOPICS.length} bìa chủ đề Từ vựng (3:4, phong cách 001_hello & 002_please)...`);
  await auth.getAccessToken();
  fs.mkdirSync(RAW_DIR, { recursive: true });
  await Promise.all(Array.from({ length: LOCATIONS.length }, (_, wi) => worker(wi)));
  console.log(`\n=== XONG: ${ok}/${TOPICS.length} thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);

  // Xuất trang HTML duyệt nhanh
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>QA 13 Bìa Chủ Đề Từ Vựng Cowdi</title>
<style>body{font-family:system-ui,sans-serif;background:#f8f5ef;padding:24px;margin:0}h1{margin:0 0 16px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:18px}.card{background:#fff;border-radius:16px;padding:12px;box-shadow:0 2px 10px rgba(0,0,0,.07);text-align:center}.card img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;display:block}.card b{display:block;margin-top:8px;font-size:15px}</style>
</head><body><h1>13 Bìa Chủ Đề Từ Vựng Mới (Phong cách Cowdi Storybook)</h1><div class="grid">
${TOPICS.map((t) => `<div class="card"><img src="../../public/image/topics/${t.id}.webp?t=${Date.now()}"><b>${t.id}</b></div>`).join('\n')}
</div></body></html>`;
  fs.writeFileSync(path.join(RAW_DIR, 'preview.html'), html, 'utf8');
  console.log('Trang xem nhanh: image/vocab-topics-new/preview.html');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
