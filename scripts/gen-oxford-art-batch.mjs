#!/usr/bin/env node
// scripts/gen-oxford-art-batch.mjs
// Pipeline Vertex AI Batch API (-50%) cho đợt mở rộng Oxford 5000+:
//  - submit-ui / collect-ui: 72 ảnh UI cho 12 chủ đề mới (12 bìa 3:4 + 48 chủ đề con 3:4 + 12 icon 1:1 trong suốt)
//  - submit-cards / collect-cards: lô ảnh flashcard mới B14–B19 (512×512 + @sm 256×256 WebP)

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const BUCKET = 'cowdi-card-517601';
const MODEL = 'gemini-2.5-flash-image';
const LOCATION = 'us-central1';

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_PORTRAIT =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm low-saturation matte pastel watercolor children\'s storybook coloring, gentle rosy cheeks. Calm visual hierarchy so it supports UI text underneath without overpowering it: NO glossy plastic shine, NO sparkles/confetti clutter. Clean airy vertical 3:4 portrait composition with ONE neat focal vignette centered with generous empty pastel paper margin around it, soft tiny oval ground shadow. Strictly NO text, NO letters, NO words, NO digits, NO numbers, NO frames, NO borders, NO watermark.';

const BASE_ICON =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines, calm low-saturation matte pastel watercolor children\'s storybook icon. Clean centered 1:1 square vignette with generous empty margin on a pure solid white background (#FFFFFF). NO glossy shine, NO sparkles, NO frame, NO circle border, NO text, NO letters, NO numbers, NO watermark.';

const BASE_CARD =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines, soft warm matte pastel watercolor children\'s storybook vocabulary flashcard illustration. Clean centered 1:1 square composition with generous breathing room on a pure clean warm cream-white paper background (#FFFDF9), soft subtle oval ground shadow. Clear, immediately recognizable visual meaning of the English vocabulary word. Strictly NO text, NO letters, NO words, NO digits, NO numbers, NO speech bubbles with text, NO frames, NO borders, NO watermark.';

// ─── 12 CHỦ ĐỀ MỚI + 48 CHỦ ĐỀ CON + 12 ICON = 72 ẢNH UI ───────────────────
const NEW_TOPICS = [
  {
    id: 'clothing',
    bg: 'very soft blush-rose cream tint (#FDF5F7)',
    cover: 'A cute chibi child holding a pastel knitted sweater on a wooden hanger beside a cozy wicker basket with a folded scarf and pastel sneakers.',
    icon: 'A charming pastel knitted sweater on a tiny wooden hanger beside a neat folded plaid scarf.',
    subs: [
      ['tops-bottoms', '#FFF6F4', 'A neat storybook wooden rack displaying a soft pastel cardigan, a denim jacket, and folded cream trousers.'],
      ['shoes-accessories', '#F5F7FC', 'A charming pair of pastel canvas sneakers beside a cozy knit beanie, round sunglasses, and a small woven handbag.'],
      ['fabrics-style', '#FAF6F1', 'A cozy tailor\'s still life with folded pastel linen and cotton fabric rolls, wooden thread spools, and a tiny sewing pincushion.'],
      ['shopping-fitting', '#FDF5F8', 'A cute chibi child smiling gently in front of a wooden full-length fitting mirror holding a pastel coat on a hanger.'],
    ],
  },
  {
    id: 'education',
    bg: 'very soft sky-blue cream tint (#F2F7FC)',
    cover: 'A cheerful cute chibi student with a pastel backpack holding a stack of colorful notebooks beside a miniature wooden globe and an apple.',
    icon: 'A neat stack of two pastel hardcover books topped with a classic mortarboard graduation cap and a wooden pencil.',
    subs: [
      ['classroom', '#F3F8FC', 'A tidy pastel classroom wooden desk with an open blank notebook, a ceramic pencil cup, a wooden ruler, and a small blank chalkboard behind.'],
      ['subjects', '#F6F4FC', 'A charming storybook bundle of school subjects: a tiny brass microscope, a pastel paint palette, a wooden triangle ruler, and an open atlas.'],
      ['exams-study', '#FFFBF0', 'A cute chibi child studying calmly at a wooden desk under a warm pastel desk lamp with blank flashcards and a small teacup.'],
      ['campus', '#F4FAF5', 'A charming miniature pastel brick schoolhouse with an arched doorway, a tiny clock tower (blank dial), and a leafy tree on green grass.'],
    ],
  },
  {
    id: 'jobs',
    bg: 'very soft warm linen cream tint (#FAF7F1)',
    cover: 'Three friendly cute chibi professionals standing together with warm smiles: a pastel-coated doctor, a baker with a chef hat, and an architect holding rolled blueprints.',
    icon: 'A charming vintage pastel leather briefcase resting neatly beside a miniature wooden desk lamp and a warm coffee mug.',
    subs: [
      ['professions', '#FFF8F1', 'A cozy storybook vignette of profession tools: a pastel stethoscope, a wooden chef whisk, a painter\'s brush, and a firefighter helmet.'],
      ['office', '#F3F7FA', 'A tidy pastel office desk with a slim laptop, a small potted succulent, a warm mug, and a neat wooden file organizer.'],
      ['career', '#F6F5FC', 'A cute chibi adult in a neat pastel blazer holding a cream portfolio folder and smiling warmly beside a little potted plant.'],
      ['work-skills', '#F3FAF6', 'Two cute chibi colleagues sitting together at a small wooden table collaborating happily over a blank sketchbook and a pastel lightbulb icon above.'],
    ],
  },
  {
    id: 'health',
    bg: 'very soft mint-cream tint (#F2FAF7)',
    cover: 'A gentle cute chibi nurse smiling warmly holding a pastel first-aid kit beside a soft pink heart and a leafy green sprout.',
    icon: 'A cute pastel cream first-aid medical kit with a soft coral cross emblem resting beside a tiny green leaf.',
    subs: [
      ['symptoms', '#FFF6F5', 'A cozy cute chibi child wrapped in a soft pastel blanket resting calmly with a warm ceramic mug of herbal tea and a thermometer nearby.'],
      ['clinic', '#F2F9FA', 'A tidy pastel storybook clinic still life: a soft blue stethoscope, a small glass medicine bottle, bandages, and a blank clipboard.'],
      ['fitness', '#F4FAF3', 'A cheerful cute chibi child stretching happily on a pastel yoga mat beside a water bottle and two tiny pastel dumbbells.'],
      ['mental-health', '#F7F4FC', 'A peaceful cute chibi child sitting cross-legged on a soft cushion meditating serenely with a tiny lotus flower and calm clouds nearby.'],
    ],
  },
  {
    id: 'technology',
    bg: 'very soft periwinkle cream tint (#F3F6FC)',
    cover: 'A friendly cute chibi child smiling beside a pastel laptop, a tiny cute pastel toy robot, and a soft floating cloud icon.',
    icon: 'A charming pastel sky-blue laptop computer open neatly beside a tiny smiling pastel robot head.',
    subs: [
      ['devices', '#F3F7FB', 'A neat pastel storybook flat-lay of modern gadgets: a slim tablet, wireless headphones, a smartwatch (blank screen), and a tiny camera.'],
      ['internet', '#F2F8FD', 'A soft fluffy pastel cloud connected by delicate curved dotted lines to a tiny pastel globe and a neat envelope icon.'],
      ['ai-digital', '#F6F4FC', 'A friendly little pastel storybook robot watering a tiny glowing digital sprout in a ceramic pot with a warm smile.'],
      ['security', '#F3FAF7', 'A sturdy cute pastel mint shield emblem with a small golden storybook padlock resting peacefully in front of a laptop.'],
    ],
  },
  {
    id: 'business',
    bg: 'very soft buttercream tint (#FCF9F1)',
    cover: 'A cute pastel ceramic piggy bank beside a neat rising stack of golden coins, a miniature briefcase, and a tiny green sprout.',
    icon: 'A charming pastel pink ceramic piggy bank with a small golden coin resting neatly beside it.',
    subs: [
      ['money-banking', '#FFFBF0', 'A cozy storybook vignette of a pastel wallet, a neat stack of blank cream banknotes, a few golden coins, and a tiny bank building.'],
      ['marketing', '#FFF6F3', 'A cute pastel coral megaphone emitting soft decorative stars beside a miniature shop awning and a gift box.'],
      ['management', '#F4F7FA', 'A tidy pastel wooden desk with a simple rising bar chart on a blank easel, a wooden pen, and a small potted plant.'],
      ['economy', '#F3FAF5', 'A balanced pastel wooden scale holding a tiny golden coin on one side and a miniature wooden crate of goods on the other.'],
    ],
  },
  {
    id: 'arts',
    bg: 'very soft apricot-rose cream tint (#FDF6F3)',
    cover: 'A cute chibi artist wearing a pastel beret holding a wooden paint palette and brush beside a tiny acoustic guitar and a sketchbook.',
    icon: 'A charming wooden painter\'s palette dotted with soft pastel watercolor paints and two slender wooden paintbrushes.',
    subs: [
      ['music', '#F7F4FC', 'A cozy storybook trio of instruments: a warm wooden acoustic guitar, a small pastel keyboard, and two floating musical notes.'],
      ['visual-art', '#FFF7F2', 'A miniature wooden easel holding a pastel landscape canvas beside a jar of paintbrushes and watercolor tubes.'],
      ['cinema-books', '#F4F6FA', 'A vintage pastel film clapperboard (blank, no text), a tiny reel of film, and a cozy open storybook with a ribbon bookmark.'],
      ['performing', '#FDF5F8', 'A charming miniature wooden theater stage with soft rose velvet curtains parted gently and a warm spotlight glow.'],
    ],
  },
  {
    id: 'science',
    bg: 'very soft seafoam-sky cream tint (#F2F9FA)',
    cover: 'A curious cute chibi scientist in a pastel lab coat peeking happily through a miniature brass microscope beside a pastel glass flask and a ringed planet.',
    icon: 'A charming vintage pastel brass microscope resting neatly beside a round glass flask with soft mint watercolor liquid.',
    subs: [
      ['physics-chem', '#F2F8FC', 'Two cute pastel glass laboratory flasks with soft mint and lavender liquids beside a classic horseshoe magnet and a tiny atom doodle.'],
      ['biology-lab', '#F4FAF4', 'A neat wooden magnifying glass hovering over a pressed botanical leaf, a butterfly specimen sketch, and a tiny potted seedling.'],
      ['space', '#F5F4FC', 'A dreamy pastel storybook ringed planet, a tiny cream crescent moon, and a cute miniature vintage rocket gliding softly.'],
      ['innovation', '#FFFBF0', 'A warm glowing pastel lightbulb resting on a wooden blueprint scroll beside two small brass gears and a compass.'],
    ],
  },
  {
    id: 'daily-life',
    bg: 'very soft warm cream tint (#FCF9F3)',
    cover: 'A cozy cute chibi child stretching happily in the morning beside a pastel alarm clock (blank dial), a warm mug, and a tiny potted plant.',
    icon: 'A cozy pastel ceramic morning mug with gentle steam beside a cute round pastel alarm clock (blank dial).',
    subs: [
      ['routine', '#FFF9F2', 'A tidy morning routine vignette: a pastel toothbrush in a ceramic cup, a folded soft towel, a comb, and a warm mug.'],
      ['hobbies', '#F6FAF3', 'A cozy basket of hobbies: pastel yarn balls with knitting needles, a miniature camera, a watering can, and a sketchbook.'],
      ['time-calendar', '#F3F7FC', 'A charming wooden desk calendar (blank pages, no digits), a pastel hourglass, and a small pocket watch arranged neatly.'],
      ['etiquette', '#FDF5F7', 'Two cute chibi friends bowing gently and smiling warmly as one hands the other a neatly wrapped pastel tea gift.'],
    ],
  },
  {
    id: 'society',
    bg: 'very soft mist-lavender cream tint (#F5F6FA)',
    cover: 'A peaceful storybook circle of four cute chibi people of diverse backgrounds holding hands around a small blooming earth globe.',
    icon: 'A charming balanced pastel brass scales of justice resting neatly beside a small olive branch.',
    subs: [
      ['community', '#F4FAF5', 'A warm neighborhood vignette showing two cozy pastel cottages linked by a little garden path, a wooden bench, and a shared tree.'],
      ['law-justice', '#F6F5F9', 'A neat wooden judge\'s gavel resting beside balanced brass scales and a thick clothbound pastel book.'],
      ['media-news', '#F3F8FC', 'A vintage pastel folded newspaper (blank lines, no text), a cute retro radio, and a small studio microphone arranged neatly.'],
      ['global-issues', '#F2FAF8', 'Two gentle hands cradling a miniature pastel watercolor Earth globe with a tiny green leaf sprout growing on top.'],
    ],
  },
  {
    id: 'environment',
    bg: 'very soft meadow-mint cream tint (#F2FAF4)',
    cover: 'A serene storybook pastel wind turbine turning gently on a mossy green hill beside a solar panel, a leafy tree, and a clear blue stream.',
    icon: 'A cute miniature pastel watercolor Earth globe wrapped gently by two fresh green leaves.',
    subs: [
      ['climate', '#F2F8FC', 'A gentle storybook split vignette showing a warm pastel sun with fluffy white clouds above a calm green valley and clear river.'],
      ['green-energy', '#F4FAF3', 'Two graceful white-and-mint storybook wind turbines on a soft sunlit hill with a small pastel solar panel and wildflowers.'],
      ['conservation', '#F3FAF6', 'A cute chibi child gently planting a young leafy tree sapling in soft soil with a tiny pastel watering can beside them.'],
      ['disasters', '#F4F6F9', 'A calm storybook weather observation scene with swirling soft pastel clouds, gentle rain ripples on water, and a sturdy little lighthouse.'],
    ],
  },
  {
    id: 'core-b1-c1',
    bg: 'very soft warm ivory-lavender tint (#F8F6FC)',
    cover: 'A cheerful cute chibi explorer standing on a neat stepping-stone path holding a glowing pastel compass and an open blank journal.',
    icon: 'A gleaming pastel golden storybook key tied with a soft sky-blue silk ribbon resting beside a tiny star.',
    subs: [
      ['action-verbs', '#FFF7F2', 'A cheerful cute chibi child happily leaping over a tiny puddle with arms outstretched in joyful motion.'],
      ['thinking-feeling', '#F7F4FC', 'A thoughtful cute chibi child resting chin on hand with a soft pastel cloud containing a tiny lightbulb and heart floating above.'],
      ['adjectives', '#F3FAF7', 'A charming storybook pair contrasting a tiny smooth pastel pebble beside a tall blooming sunflower and a soft fluffy feather.'],
      ['phrasal-verbs', '#F2F8FC', 'A cute pastel paper airplane soaring upward along a gentle dotted breeze curve over three neat pastel stepping blocks.'],
    ],
  },
];

function buildUiItems() {
  const items = [];
  for (const t of NEW_TOPICS) {
    items.push({
      key: `ui_topic_${t.id}`,
      kind: 'portrait',
      out: `image/topics/${t.id}.webp`,
      prompt: `${t.cover} Background: ${t.bg}. ${BASE_PORTRAIT}`,
    });
    items.push({
      key: `ui_icon_${t.id}`,
      kind: 'icon',
      out: `image/icons/${t.id}-icon.webp`,
      prompt: `${t.icon} ${BASE_ICON}`,
    });
    for (const [subId, subBg, subScene] of t.subs) {
      items.push({
        key: `ui_sub_${t.id}_${subId}`,
        kind: 'portrait',
        out: `image/subtopics/${t.id}/${subId}.webp`,
        prompt: `${subScene} Background: very soft pastel tint (${subBg}). ${BASE_PORTRAIT}`,
      });
    }
  }
  return items;
}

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

function getRefParts() {
  return STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));
}

async function submitBatch(auth, requests, tag) {
  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const objName = `oxford-batch/${tag}_${ts}_input.jsonl`;
  const token = await auth.getAccessToken();

  const upRes = await fetch(
    `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(objName)}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
      body: requests.map((r) => JSON.stringify(r)).join('\n') + '\n',
    }
  );
  if (!upRes.ok) throw new Error(`GCS upload failed: ${upRes.status} ${await upRes.text()}`);

  const inputUri = `gs://${BUCKET}/${objName}`;
  const outputUri = `gs://${BUCKET}/oxford-batch/${tag}_${ts}_out/`;
  const jobRes = await fetch(
    `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${LOCATION}/batchPredictionJobs`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: `cowdi-oxford-${tag}-${ts}`,
        model: `publishers/google/models/${MODEL}`,
        inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
        outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputUri } },
      }),
    }
  );
  const job = await jobRes.json();
  if (!jobRes.ok) throw new Error(`Batch submit failed: ${jobRes.status} ${JSON.stringify(job)}`);
  return { jobName: job.name, state: job.state, outputUri, count: requests.length };
}

async function removeWhiteBg(pngBuf) {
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
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w, y = (idx - x) / w;
    if (x > 0 && !visited[idx - 1] && isWhite(idx - 1)) { visited[idx - 1] = 1; bgMask[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (x < w - 1 && !visited[idx + 1] && isWhite(idx + 1)) { visited[idx + 1] = 1; bgMask[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (y > 0 && !visited[idx - w] && isWhite(idx - w)) { visited[idx - w] = 1; bgMask[idx - w] = 1; queue[tail++] = idx - w; }
    if (y < h - 1 && !visited[idx + w] && isWhite(idx + w)) { visited[idx + w] = 1; bgMask[idx + w] = 1; queue[tail++] = idx + w; }
  }
  for (let i = 0; i < w * h; i++) if (bgMask[i]) data[i * 4 + 3] = 0;
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 10 })
    .resize(480, 480, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 95, effort: 5 })
    .toBuffer();
}

async function fetchBatchRows(auth, jobName) {
  const token = await auth.getAccessToken();
  const res = await fetch(`https://${LOCATION}-aiplatform.googleapis.com/v1/${jobName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const job = await res.json();
  if (!res.ok) throw new Error(`Get job failed: ${res.status} ${JSON.stringify(job)}`);
  console.log(`[BATCH STATUS] ${job.state} (${job.displayName})`);
  if (job.state !== 'JOB_STATE_SUCCEEDED') return null;

  const outPrefix = job.outputInfo?.gcsOutputDirectory?.replace(`gs://${BUCKET}/`, '');
  const listRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(outPrefix)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listData = await listRes.json();
  const jsonlObjs = (listData.items || []).filter((o) => o.name.endsWith('.jsonl'));
  const rows = [];
  for (const obj of jsonlObjs) {
    const dlRes = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(obj.name)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await dlRes.text();
    for (const line of text.split('\n')) {
      if (line.trim()) rows.push(JSON.parse(line));
    }
  }
  return rows;
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag, def = '') => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const mode = getArg('--mode');
  const jobName = getArg('--job');
  const listFile = getArg('--list');
  const auth = createAuth(KEY_PATH);
  const refParts = getRefParts();

  if (mode === 'submit-ui') {
    const items = buildUiItems();
    const reqs = items.map((it) => ({
      key: it.key,
      request: {
        contents: [{ role: 'user', parts: [...refParts, { text: it.prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: it.kind === 'icon' ? '1:1' : '3:4' },
        },
      },
    }));
    const info = await submitBatch(auth, reqs, 'ui-72');
    console.log('[SUBMIT-UI OK]', JSON.stringify(info, null, 2));
  } else if (mode === 'collect-ui') {
    const rows = await fetchBatchRows(auth, jobName);
    if (!rows) return;
    const byKey = new Map(buildUiItems().map((i) => [i.key, i]));
    let ok = 0;
    const failed = [];
    for (const row of rows) {
      const it = byKey.get(row.key);
      if (!it) continue;
      const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) { failed.push(it.key); continue; }
      const buf = Buffer.from(part.inlineData.data, 'base64');
      const outPath = path.join(PUBLIC_DIR, it.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      if (it.kind === 'icon') {
        fs.writeFileSync(outPath, await removeWhiteBg(buf));
      } else {
        await sharp(buf).resize(768, 1024, { fit: 'cover', position: 'centre' }).webp({ quality: 86, effort: 5 }).toFile(outPath);
      }
      ok++;
    }
    console.log(`=== COLLECT-UI XONG: ${ok}/${byKey.size} ảnh, ${failed.length} lỗi ===`);
    if (failed.length) console.log('Failed:', failed);
  } else if (mode === 'submit-cards') {
    const doc = JSON.parse(fs.readFileSync(listFile, 'utf8'));
    const batch = doc.batch;
    const reqs = doc.words.map((w) => ({
      key: `${String(w.stt).padStart(3, '0')}_${w.key}`,
      request: {
        contents: [{
          role: 'user',
          parts: [
            ...refParts,
            { text: `A clear, charming, kid-friendly storybook illustration representing the English vocabulary word "${w.word}" (meaning in Vietnamese: ${w.meaning}, topic: ${w.topic}). Depict a concrete, unmistakable object or cozy everyday scene so a learner immediately recognizes the word. ${BASE_CARD}` },
          ],
        }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
      },
    }));
    const info = await submitBatch(auth, reqs, `cards-${batch.toLowerCase()}`);
    console.log(`[SUBMIT-CARDS ${batch} OK]`, JSON.stringify(info, null, 2));
  } else if (mode === 'collect-cards') {
    const doc = JSON.parse(fs.readFileSync(listFile, 'utf8'));
    const batch = doc.batch;
    const rows = await fetchBatchRows(auth, jobName);
    if (!rows) return;
    const outDir = path.join(PUBLIC_DIR, 'cards', batch);
    fs.mkdirSync(outDir, { recursive: true });
    let ok = 0;
    const failed = [];
    for (const row of rows) {
      const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) { failed.push(row.key); continue; }
      const buf = Buffer.from(part.inlineData.data, 'base64');
      await sharp(buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86, effort: 5 }).toFile(path.join(outDir, `${row.key}.webp`));
      await sharp(buf).resize(256, 256, { fit: 'cover' }).webp({ quality: 84, effort: 5 }).toFile(path.join(outDir, `${row.key}@sm.webp`));
      ok++;
    }
    console.log(`=== COLLECT-CARDS ${batch} XONG: ${ok}/${doc.words.length} từ (${ok * 2} file WebP), ${failed.length} lỗi ===`);
    if (failed.length) console.log('Failed:', failed);
  } else {
    throw new Error('Dùng --mode submit-ui | collect-ui | submit-cards | collect-cards');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
