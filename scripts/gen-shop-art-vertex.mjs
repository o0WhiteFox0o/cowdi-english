#!/usr/bin/env node
// scripts/gen-shop-art-vertex.mjs
// Vẽ mới trọn bộ 41 ảnh Cửa hàng:
//  - Wave A (26 Nền phòng, 4:3, 1024×768 WebP): phong cách sách tranh màu nước pastel dịu mắt (đồng bộ Cowdi)
//  - Wave B (15 Icon Hào quang, 1:1, 512×512 WebP nền trong suốt): thay thế hoàn toàn emoji hệ thống

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const RAW_DIR = path.join(ROOT, 'image', 'shop-art-new');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const BUCKET = 'cowdi-card-517601';
const MODEL = 'gemini-2.5-flash-image';
const SYNC_LOCATIONS = ['us-east4', 'us-west1', 'us-east1', 'us-south1', 'europe-west4', 'europe-west1'];
const BATCH_LOCATION = 'us-central1';

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_STYLE_BG =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines, calm low-saturation matte pastel watercolor children\'s storybook illustration, gentle warm atmospheric lighting, soft paper texture. Horizontal 4:3 scenic pet room background with an open, calm, uncluttered lower-center floor/ground stage so a cute pet character can stand clearly in front of it. NO dark 3D realistic rendering, NO glossy plastic look, NO harsh neon, NO characters or animals in the center, NO text, NO letters, NO numbers, NO frames, NO borders, NO watermark.';

const BASE_STYLE_AURA =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick black cartoon borders, NEVER white sticker die-cut borders), calm low-saturation matte pastel watercolor children\'s storybook icon. Clean centered 1:1 square emblem vignette with generous empty margin on a pure clean solid white background (#FFFFFF). NO glossy plastic shine, NO busy background, NO frame, NO circle border, NO text, NO letters, NO numbers, NO watermark.';

export const SHOP_ITEMS = [
  // ═══ WAVE A: 26 NỀN PHÒNG (4:3, 1024×768) ═════════════════════════════════
  {
    id: 'room_forest',
    wave: 'bg',
    label: 'Rừng xanh',
    out: 'image/shop/backgrounds/room_forest.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_forest.webp'],
    ratio: '4:3',
    scene: 'A serene pastel storybook forest clearing with soft rounded pine and oak trees framing both sides, a gentle sunlit mossy meadow path in the open center, tiny white daisies, and dappled warm morning light.',
  },
  {
    id: 'room_beach',
    wave: 'bg',
    label: 'Bãi biển',
    out: 'image/shop/backgrounds/room_beach.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_beach.webp'],
    ratio: '4:3',
    scene: 'A peaceful pastel storybook sunny beach with soft cream sand in the open foreground, gentle turquoise watercolor waves, a pastel striped beach umbrella and swaying palm tree on the side, fluffy clouds in a soft sky.',
  },
  {
    id: 'room_space',
    wave: 'bg',
    label: 'Vũ trụ',
    out: 'image/shop/backgrounds/room_space.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_space.webp'],
    ratio: '4:3',
    scene: 'A dreamy soft pastel storybook outer space backdrop: muted twilight lavender-indigo watercolor sky with a gentle ringed pastel peach planet, crescent moon, tiny hand-drawn stars, and a soft curved pale moon surface in the open foreground.',
  },
  {
    id: 'room_castle',
    wave: 'bg',
    label: 'Lâu đài',
    out: 'image/shop/backgrounds/room_castle.webp',
    ratio: '4:3',
    scene: 'A whimsical pastel storybook fairytale castle courtyard with cream stone archways, pastel rose-and-periwinkle turrets rising gently in the background, flowering vines, and an open sunlit cobblestone terrace in the foreground.',
  },
  {
    id: 'room_library',
    wave: 'bg',
    label: 'Thư viện cổ',
    out: 'image/shop/backgrounds/room_library.webp',
    mirrors: ['image/background_character/bg_library.webp'],
    ratio: '4:3',
    scene: 'A cozy sunlit antique storybook library interior with warm honey-oak bookshelves filled with pastel clothbound books along the sides, an arched window with soft sunbeams, a warm woven rug in the open center floor.',
  },
  {
    id: 'room_collection',
    wave: 'bg',
    label: 'Bộ sưu tập',
    out: 'image/shop/backgrounds/room_collection.webp',
    mirrors: ['image/background_character/bg_collection.webp'],
    ratio: '4:3',
    scene: 'A charming pastel storybook collector\'s gallery room with wooden display shelves holding miniature globes, glass jars, and trinkets along the sides, soft cream walls, and a warm wooden floor open in the center.',
  },
  {
    id: 'room_game_category',
    wave: 'bg',
    label: 'Danh mục game',
    out: 'image/shop/backgrounds/room_game_category.webp',
    mirrors: ['image/background_character/bg_game_category.webp'],
    ratio: '4:3',
    scene: 'A cheerful cozy pastel playroom nook with soft paper bunting garlands, wooden toy shelves and pastel cushions along the edges, a sunlit window, and a tidy open pastel play mat in the center.',
  },
  {
    id: 'room_discovery',
    wave: 'bg',
    label: 'Khám phá',
    out: 'image/shop/backgrounds/room_discovery.webp',
    mirrors: ['image/background_character/bg_discovery.webp'],
    ratio: '4:3',
    scene: 'A bright pastel storybook explorer\'s hilltop overlook with rolling soft green hills, a distant cozy floating island in fluffy clouds, a wooden signpost and wildflowers at the side, open grassy foreground.',
  },
  {
    id: 'room_latest_updates',
    wave: 'bg',
    label: 'Mới cập nhật',
    out: 'image/shop/backgrounds/room_latest_updates.webp',
    mirrors: ['image/background_character/bg_latest_updates.webp'],
    ratio: '4:3',
    scene: 'A charming sunlit pastel town square corner with a cozy cream cottage bakery awning, flower boxes, warm cobblestone ground open in the center, and soft morning sky.',
  },
  {
    id: 'room_featured_events',
    wave: 'bg',
    label: 'Sự kiện nổi bật',
    out: 'image/shop/backgrounds/room_featured_events.webp',
    mirrors: ['image/background_character/bg_featured_events.webp'],
    ratio: '4:3',
    scene: 'A joyful pastel storybook festival garden at golden hour with warm glowing paper lanterns strung overhead, soft pastel flags on wooden poles along the sides, and an open grassy lawn stage in the center.',
  },
  {
    id: 'room_library_modern',
    wave: 'bg',
    label: 'Thư viện',
    out: 'image/shop/backgrounds/room_library_modern.webp',
    ratio: '4:3',
    scene: 'A bright airy modern pastel reading room with light birchwood bookshelves, potted leafy houseplants, large sunny glass windows overlooking soft trees, and an open cozy wooden floor in the center.',
  },
  {
    id: 'room_study_level',
    wave: 'bg',
    label: 'Phòng học theo trình độ',
    out: 'image/shop/backgrounds/room_study_level.webp',
    ratio: '4:3',
    scene: 'A warm sunlit pastel classroom study room with a tidy wooden desk, a green chalkboard (completely blank, NO writing), a sunny window with soft curtains, and an open warm wooden floor foreground.',
  },
  {
    id: 'room_volcano',
    wave: 'bg',
    label: 'Núi lửa',
    out: 'image/shop/backgrounds/room_volcano.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_volcano.webp'],
    ratio: '4:3',
    scene: 'A gentle storybook pastel volcanic valley with a rounded warm terracotta mountain peak emitting a soft puffy cloud of peach smoke in the distance, warm sunset apricot sky, and smooth warm stepping stones in the open foreground.',
  },
  {
    id: 'room_deep_sea',
    wave: 'bg',
    label: 'Đáy biển',
    out: 'image/shop/backgrounds/room_deep_sea.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_ocean.webp'],
    ratio: '4:3',
    scene: 'A serene pastel watercolor underwater ocean floor with gentle turquoise sunbeams filtering down, soft pastel coral reefs and swaying seaweed framing both sides, tiny bubbles, and an open pale sandy seabed in the center.',
  },
  {
    id: 'room_bamboo',
    wave: 'bg',
    label: 'Rừng trúc',
    out: 'image/shop/backgrounds/room_bamboo.webp',
    mirrors: ['image/icons-ui/cosmetics/bg_bamboo.webp'],
    ratio: '4:3',
    scene: 'A peaceful pastel watercolor bamboo grove with slender sage-green bamboo stalks framing both sides, soft sunlit mist in the background, fallen bamboo leaves, and an open stone garden path in the center.',
  },
  {
    id: 'room_gold_mine',
    wave: 'bg',
    label: 'Mỏ vàng',
    out: 'image/shop/backgrounds/room_gold_mine.webp',
    ratio: '4:3',
    scene: 'A cozy storybook pastel crystal-and-gold mine cavern with warm wooden support beams, glowing warm lanterns, gentle honey-gold nuggets sparkling softly in the side rocks, and an open smooth earthen path in the center.',
  },
  {
    id: 'room_cave',
    wave: 'bg',
    label: 'Hang đá',
    out: 'image/shop/backgrounds/room_cave.webp',
    ratio: '4:3',
    scene: 'A calm pastel storybook crystal cave with soft lavender and sky-blue translucent crystals tucked along warm beige rocky walls, gentle soft light from a cave opening, and an open smooth stone floor in the center.',
  },
  {
    id: 'room_light_temple',
    wave: 'bg',
    label: 'Đền ánh sáng',
    out: 'image/shop/backgrounds/room_light_temple.webp',
    ratio: '4:3',
    scene: 'A serene pastel storybook sunlit sanctuary with graceful cream marble columns entwined with soft ivy framing both sides, warm golden morning rays from above, and an open smooth cream stone floor in the center.',
  },
  {
    id: 'room_night_forest',
    wave: 'bg',
    label: 'Rừng đêm',
    out: 'image/shop/backgrounds/room_night_forest.webp',
    ratio: '4:3',
    scene: 'A magical calm pastel twilight woodland with soft indigo-blue watercolor trees framing both sides, a pale glowing crescent moon above, a few tiny warm glowing fireflies, and an open soft moonlit mossy clearing in the center.',
  },
  {
    id: 'room_cloud_peak',
    wave: 'bg',
    label: 'Đỉnh mây',
    out: 'image/shop/backgrounds/room_cloud_peak.webp',
    ratio: '4:3',
    scene: 'A dreamy pastel mountaintop above a sea of fluffy cream-white clouds, gentle pastel peach-and-sky horizon, soft grassy hilltop ledge open in the center foreground.',
  },
  {
    id: 'room_thunder_sky',
    wave: 'bg',
    label: 'Mây giông',
    out: 'image/shop/backgrounds/room_thunder_sky.webp',
    ratio: '4:3',
    scene: 'A dramatic yet soft pastel storybook sky terrace with fluffy periwinkle-lavender clouds, two gentle pastel yellow stylized lightning flickers in the distant sky, and a calm pale cloud-stone terrace open in the foreground.',
  },
  {
    id: 'room_arena_ring',
    wave: 'bg',
    label: 'Võ đài',
    out: 'image/shop/backgrounds/room_arena_ring.webp',
    ratio: '4:3',
    scene: 'A friendly sunlit pastel storybook tournament arena with a clean circular cream stone ring in the open foreground, gentle pastel pennants fluttering around low wooden railings in the background, bright airy sky.',
  },
  {
    id: 'room_cherry',
    wave: 'bg',
    label: 'Vườn anh đào',
    out: 'image/shop/backgrounds/room_cherry.webp',
    ratio: '4:3',
    scene: 'A dreamy pastel Japanese-style sakura garden with blooming pale pink cherry blossom trees arching softly over both sides, a few falling petals, a tiny wooden bridge in the distance, and an open sunlit grassy path in the center.',
  },
  {
    id: 'room_aurora',
    wave: 'bg',
    label: 'Cực quang',
    out: 'image/shop/backgrounds/room_aurora.webp',
    ratio: '4:3',
    scene: 'A serene pastel watercolor northern lights sky with soft flowing ribbons of mint-green and lavender aurora over gentle snowy pine hills, and an open soft snow-blanketed meadow in the foreground.',
  },
  {
    id: 'room_heaven',
    wave: 'bg',
    label: 'Thiên đình',
    out: 'image/shop/backgrounds/room_heaven.webp',
    ratio: '4:3',
    scene: 'A tranquil pastel storybook celestial garden in the clouds with an ornate soft cream-and-gold curved pavilion gate in the distance, fluffy golden-tinted clouds framing both sides, and an open luminous cloud pathway in the center.',
  },
  {
    id: 'room_floating_market',
    wave: 'bg',
    label: 'Chợ nổi',
    out: 'image/shop/backgrounds/room_floating_market.webp',
    ratio: '4:3',
    scene: 'A charming pastel watercolor Mekong river floating market at sunny morning: gentle calm sky-blue water, cute wooden sampan boats laden with pastel fruits along the sides, lush green palm trees on the far bank, and an open wooden riverside pier deck in the foreground.',
  },

  // ═══ WAVE B: 15 ICON HÀO QUANG (1:1, 512×512 TRANSPARENT) ═════════════════
  {
    id: 'effect_leaves',
    wave: 'effect',
    label: 'Lá rơi',
    out: 'image/shop/effects/effect_leaves.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A delicate swirling cluster of four pastel watercolor autumn and sage-green leaves drifting gently in a soft breeze arc.',
  },
  {
    id: 'effect_bubbles',
    wave: 'effect',
    label: 'Bong bóng',
    out: 'image/shop/effects/effect_bubbles.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A charming floating cluster of five translucent pastel iridescent soap bubbles (soft pink, mint, and sky-blue tints) with delicate thin ink rims.',
  },
  {
    id: 'effect_snow',
    wave: 'effect',
    label: 'Tuyết rơi',
    out: 'image/shop/effects/effect_snow.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A graceful storybook trio of hand-drawn pastel ice-blue snowflakes (one large intricate snowflake with two smaller snowflakes beside it).',
  },
  {
    id: 'effect_stars',
    wave: 'effect',
    label: 'Sao sáng',
    out: 'image/shop/effects/effect_stars.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A gentle constellation of three warm butter-yellow pastel five-pointed storybook stars with soft tiny twinkling dots around them.',
  },
  {
    id: 'effect_fire',
    wave: 'effect',
    label: 'Ngọn lửa',
    out: 'image/shop/effects/effect_fire.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A cozy stylized pastel watercolor campfire flame in warm peach-coral and soft golden-yellow layers with two tiny floating embers.',
  },
  {
    id: 'effect_streak_fire',
    wave: 'effect',
    label: 'Lửa streak',
    out: 'image/shop/effects/effect_streak_fire.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A cute joyful storybook twin-flame emblem in warm golden-apricot and rose-orange wrapped with a tiny pastel ribbon ring at its base (distinct from a plain flame).',
  },
  {
    id: 'effect_soundwave',
    wave: 'effect',
    label: 'Sóng âm',
    out: 'image/shop/effects/effect_soundwave.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A cute pair of pastel sky-blue and cream headphones with gentle curved pastel soundwave arcs rippling softly outward.',
  },
  {
    id: 'effect_music_notes',
    wave: 'effect',
    label: 'Nốt nhạc',
    out: 'image/shop/effects/effect_music_notes.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A harmonious swirling bouquet of three pastel watercolor musical notes (soft coral, lavender, and mint) dancing along a delicate curved ribbon line.',
  },
  {
    id: 'effect_flying_words',
    wave: 'effect',
    label: 'Chữ bay',
    out: 'image/shop/effects/effect_flying_words.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A charming open miniature storybook with three tiny blank pastel paper origami birds and blank mini cards fluttering gently upward from its pages (strictly NO letters or text).',
  },
  {
    id: 'effect_ink_brush',
    wave: 'effect',
    label: 'Mực vẽ',
    out: 'image/shop/effects/effect_ink_brush.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A graceful wooden calligraphy paintbrush with a soft pastel watercolor swirl stroke curving smoothly around its tip.',
  },
  {
    id: 'effect_almighty',
    wave: 'effect',
    label: 'Toàn năng',
    out: 'image/shop/effects/effect_almighty.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A radiant pastel storybook rainbow arch resting between two fluffy cream clouds with a small golden laurel star floating gently at its peak.',
  },
  {
    id: 'effect_cherry_petals',
    wave: 'effect',
    label: 'Cánh hoa anh đào',
    out: 'image/shop/effects/effect_cherry_petals.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A delicate blooming pastel pink sakura blossom with four soft loose cherry petals drifting gently in a graceful swirl.',
  },
  {
    id: 'effect_fireflies',
    wave: 'effect',
    label: 'Đom đóm',
    out: 'image/shop/effects/effect_fireflies.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A cozy miniature glass lantern jar with three tiny glowing warm butter-yellow storybook fireflies floating gently around it.',
  },
  {
    id: 'effect_golden_dragon',
    wave: 'effect',
    label: 'Rồng vàng',
    out: 'image/shop/effects/effect_golden_dragon.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A friendly cute storybook pastel golden baby dragon curled gracefully around a soft cream cloud with warm golden watercolor scales.',
  },
  {
    id: 'effect_galaxy_spin',
    wave: 'effect',
    label: 'Thiên hà xoay',
    out: 'image/shop/effects/effect_galaxy_spin.webp',
    ratio: '1:1',
    transparent: true,
    scene: 'A dreamy swirling pastel watercolor spiral galaxy in soft lavender, sky-blue, and rose-gold tints dotted with tiny hand-drawn stars.',
  },
];

// ─── AUTH ────────────────────────────────────────────────────────────────────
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

function buildPrompt(item) {
  return `${item.scene} ${item.wave === 'effect' ? BASE_STYLE_AURA : BASE_STYLE_BG}`;
}

async function removeWhiteBg(pngBuf) {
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
    .resize(480, 480, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 95, effort: 5 })
    .toBuffer();
}

async function saveOutput(item, pngBuf) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_DIR, `${item.id}.png`), pngBuf);

  const outPath = path.join(PUBLIC_DIR, item.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  if (item.transparent) {
    const webpBuf = await removeWhiteBg(pngBuf);
    fs.writeFileSync(outPath, webpBuf);
  } else {
    await sharp(pngBuf)
      .resize(1024, 768, { fit: 'cover', position: 'centre' })
      .webp({ quality: 85, effort: 5 })
      .toFile(outPath);
  }

  if (item.mirrors) {
    for (const m of item.mirrors) {
      const mPath = path.join(PUBLIC_DIR, m);
      fs.mkdirSync(path.dirname(mPath), { recursive: true });
      fs.copyFileSync(outPath, mPath);
    }
  }
  return (fs.statSync(outPath).size / 1024).toFixed(1);
}

// ─── SYNC MODE ───────────────────────────────────────────────────────────────
async function runSync(auth, list, delayMs) {
  const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));

  let cursor = 0;
  let ok = 0;
  const failed = [];

  async function generateOne(item, loc) {
    const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${loc}/publishers/google/models/${MODEL}:generateContent`;
    const body = JSON.stringify({
      contents: [{ role: 'user', parts: [...refParts, { text: buildPrompt(item) }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: item.ratio },
      },
    });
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
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 160)}`);
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) throw new Error(`NO_IMAGE (${data?.candidates?.[0]?.finishReason || 'empty'})`);
      const kb = await saveOutput(item, Buffer.from(part.inlineData.data, 'base64'));
      return { kb };
    }
    throw new Error('Hết lượt retry');
  }

  async function worker(wi) {
    const loc = SYNC_LOCATIONS[wi % SYNC_LOCATIONS.length];
    while (cursor < list.length) {
      const idx = cursor++;
      const item = list[idx];
      const t0 = Date.now();
      try {
        const res = await generateOne(item, loc);
        ok++;
        console.log(`  [${idx + 1}/${list.length}] OK  ${item.id} -> ${item.out} @${loc} (${res.kb} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      } catch (err) {
        failed.push({ id: item.id, error: err.message });
        console.error(`  [${idx + 1}/${list.length}] ERR ${item.id} @${loc}: ${err.message}`);
      }
      if (cursor < list.length) await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  console.log(`[SHOP-ART SYNC] Vẽ ${list.length} ảnh qua ${SYNC_LOCATIONS.length} regions...`);
  await auth.getAccessToken();
  await Promise.all(Array.from({ length: Math.min(SYNC_LOCATIONS.length, list.length) }, (_, wi) => worker(wi)));
  console.log(`\n=== SYNC XONG: ${ok}/${list.length} thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
}

// ─── BATCH MODE (-50%) ───────────────────────────────────────────────────────
async function runBatchSubmit(auth, list, tag) {
  const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));

  const lines = list.map((item) => JSON.stringify({
    key: item.id,
    request: {
      contents: [{ role: 'user', parts: [...refParts, { text: buildPrompt(item) }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: item.ratio },
      },
    },
  }));

  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const objName = `shop-art-batch/${tag}_${ts}_input.jsonl`;
  const token = await auth.getAccessToken();

  const upUrl = `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(objName)}`;
  const upRes = await fetch(upUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
    body: lines.join('\n') + '\n',
  });
  if (!upRes.ok) throw new Error(`GCS upload failed: ${upRes.status} ${await upRes.text()}`);

  const inputUri = `gs://${BUCKET}/${objName}`;
  const outputUri = `gs://${BUCKET}/shop-art-batch/${tag}_${ts}_out/`;
  const jobUrl = `https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${BATCH_LOCATION}/batchPredictionJobs`;
  const jobRes = await fetch(jobUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      displayName: `cowdi-shop-art-${tag}-${ts}`,
      model: `publishers/google/models/${MODEL}`,
      inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
      outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputUri } },
    }),
  });
  const job = await jobRes.json();
  if (!jobRes.ok) throw new Error(`Batch submit failed: ${jobRes.status} ${JSON.stringify(job)}`);
  console.log(`[BATCH SUBMITTED] ${list.length} ảnh`);
  console.log(`  Job:    ${job.name}`);
  console.log(`  State:  ${job.state}`);
  console.log(`  Output: ${outputUri}`);
}

async function runBatchCollect(auth, jobName) {
  const token = await auth.getAccessToken();
  const res = await fetch(`https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/${jobName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const job = await res.json();
  if (!res.ok) throw new Error(`Get job failed: ${res.status} ${JSON.stringify(job)}`);
  console.log(`[BATCH STATUS] ${job.state} (${job.displayName})`);
  if (job.state !== 'JOB_STATE_SUCCEEDED') return;

  const outPrefix = job.outputInfo?.gcsOutputDirectory?.replace(`gs://${BUCKET}/`, '');
  const listRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(outPrefix)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listData = await listRes.json();
  const jsonlObjs = (listData.items || []).filter((o) => o.name.endsWith('.jsonl'));

  const byId = new Map(SHOP_ITEMS.map((i) => [i.id, i]));
  let ok = 0;
  const failed = [];
  for (const obj of jsonlObjs) {
    const dlRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(obj.name)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await dlRes.text();
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      const item = byId.get(row.key);
      if (!item) continue;
      const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) {
        failed.push({ id: item.id, error: row.status || row?.response?.candidates?.[0]?.finishReason || 'NO_IMAGE' });
        continue;
      }
      const kb = await saveOutput(item, Buffer.from(part.inlineData.data, 'base64'));
      ok++;
      console.log(`  OK ${item.id} -> ${item.out} (${kb} KB)`);
    }
  }
  console.log(`\n=== BATCH COLLECT XONG: ${ok} ảnh lưu thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag, def) => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const mode = getArg('--mode', 'sync');
  const waveArg = getArg('--wave', 'effect');
  const onlyArg = getArg('--only', '');
  const delayMs = Number(getArg('--delay', '3000'));
  const jobName = getArg('--job', '');

  let list = SHOP_ITEMS;
  if (onlyArg) {
    const set = new Set(onlyArg.split(',').map((s) => s.trim()));
    list = SHOP_ITEMS.filter((i) => set.has(i.id));
  } else if (waveArg !== 'all') {
    const waves = new Set(waveArg.split(',').map((s) => s.trim()));
    list = SHOP_ITEMS.filter((i) => waves.has(i.wave));
  }

  const auth = createAuth(KEY_PATH);
  if (mode === 'sync') await runSync(auth, list, delayMs);
  else if (mode === 'batch-submit') await runBatchSubmit(auth, list, waveArg.replace(/,/g, '-'));
  else if (mode === 'batch-collect') {
    if (!jobName) throw new Error('Cần truyền --job <jobName>');
    await runBatchCollect(auth, jobName);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
