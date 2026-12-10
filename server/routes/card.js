// ============================================================
// Cowdi English — Server OG Landing cho thẻ từ QR/NFC: GET /w/:key
// + API ghi sự kiện đo lường không dữ liệu cá nhân: POST /api/card/event
// Theo GEMINI — Thẻ từ Cowdi trên web + Quét thẻ QR v1.0 (§3.2, §3.4)
// ============================================================

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { isValidCardKey, resolveCardKey } from '../../shared/card-key.js';
import { escapeHtml } from './inviteLanding.js';
import { VOCAB_TOPICS } from '../../src/data/vocab-topics.js';
import { ALL_LESSONS } from '../../src/data/lessons/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

const ALLOWED_EVENTS = new Set([
  'card_scan',
  'card_listen',
  'card_save_click',
  'card_scan_miss',
]);

let cachedCardKeys = null;
let cachedWordMeanings = null;
let cachedIndexHtml = null;

function loadCardKeys() {
  if (cachedCardKeys) return cachedCardKeys;
  const filePath = path.join(repoRoot, 'shared', 'card-keys.json');
  try {
    cachedCardKeys = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    cachedCardKeys = { _aliases: {} };
  }
  return cachedCardKeys;
}

function loadWordMeanings() {
  if (cachedWordMeanings) return cachedWordMeanings;
  const map = new Map();
  for (const l of ALL_LESSONS) {
    for (const v of l.vocabulary || []) {
      const w = String(v.word || '').trim().toLowerCase();
      if (w && v.meaning && !map.has(w)) map.set(w, v.meaning);
    }
  }
  for (const t of VOCAB_TOPICS) {
    for (const s of t.subtopics || []) {
      for (const w of s.words || []) {
        const key = String(w.word || '').trim().toLowerCase();
        if (key && w.meaning && !map.has(key)) map.set(key, w.meaning);
      }
    }
  }
  cachedWordMeanings = map;
  return cachedWordMeanings;
}

function loadIndexHtml(customPath) {
  if (customPath) {
    return fs.existsSync(customPath) ? fs.readFileSync(customPath, 'utf8') : null;
  }
  if (cachedIndexHtml !== null) return cachedIndexHtml;
  const candidates = [
    path.join(repoRoot, 'dist', 'index.html'),
    path.join(repoRoot, 'index.html'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedIndexHtml = fs.readFileSync(p, 'utf8');
      return cachedIndexHtml;
    }
  }
  cachedIndexHtml = '';
  return '';
}

function replaceMetaTag(html, attrName, attrVal, newContent) {
  const escapedContent = escapeHtml(newContent);
  const re = new RegExp(
    `<meta\\s+${attrName}=["']${attrVal.replace(/[:.]/g, '\\$&')}["']\\s+content=["'][^"']*["']\\s*\\/?>`,
    'i'
  );
  const tag = `<meta ${attrName}="${attrVal}" content="${escapedContent}" />`;
  if (re.test(html)) {
    return html.replace(re, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

export function injectCardOg(baseHtml, { key, word, meaning, hasArt, artPath, siteOrigin }) {
  const origin = String(siteOrigin || 'https://cowdi.net').replace(/\/+$/, '');
  const title = meaning
    ? `${word} · ${meaning} — Cowdi English`
    : `${word} — Cowdi English`;
  const description = 'Quét thẻ để nghe Cowdi đọc và lưu từ vào sổ tay.';
  const relArt = (artPath || key)
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const imageUrl = hasArt
    ? `${origin}/cards/${relArt}.webp`
    : `${origin}/pwa-512x512.webp`;
  const canonicalUrl = `${origin}/w/${encodeURIComponent(key)}`;

  let html = baseHtml;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = replaceMetaTag(html, 'property', 'og:title', title);
  html = replaceMetaTag(html, 'property', 'og:description', description);
  html = replaceMetaTag(html, 'property', 'og:image', imageUrl);
  html = replaceMetaTag(html, 'property', 'og:url', canonicalUrl);
  html = replaceMetaTag(html, 'property', 'og:type', 'website');
  html = replaceMetaTag(html, 'name', 'twitter:card', 'summary_large_image');
  html = replaceMetaTag(html, 'name', 'twitter:title', title);
  html = replaceMetaTag(html, 'name', 'twitter:description', description);
  html = replaceMetaTag(html, 'name', 'twitter:image', imageUrl);
  return html;
}

// Trang 404 thân thiện — tuyệt đối KHÔNG phản chiếu chuỗi đầu vào vào HTML (chống XSS, spec §6 #13)
export const SAFE_404_HTML = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Không tìm thấy thẻ từ — Cowdi English</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #FFFDF8; color: #241D15; display: grid; place-items: center; min-height: 100vh; padding: 24px; text-align: center; }
    .box { max-width: 360px; padding: 28px 24px; background: #FFFFFF; border: 2px solid #F59E2E; border-radius: 20px; box-shadow: 0 10px 24px rgba(34,24,12,0.08); }
    h1 { margin: 0 0 10px; font-size: 1.3rem; }
    p { margin: 0 0 18px; color: #6B6258; line-height: 1.5; }
    a { display: inline-block; padding: 12px 22px; border-radius: 999px; background: #3B6D11; color: #FFFFFF; text-decoration: none; font-weight: 700; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Cowdi chưa biết từ này</h1>
    <p>Bạn hãy thử quét thẻ khác.</p>
    <a href="/">Về trang chủ</a>
  </div>
</body>
</html>`;

/**
 * Bộ giới hạn tốc độ đơn giản 60 req/phút/IP cho /w/* (spec §3.2).
 */
function createSimpleRateLimiter(maxPerMinute = 60) {
  const hits = new Map();
  const WINDOW_MS = 60 * 1000;

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);
    if (!record || now - record.start >= WINDOW_MS) {
      hits.set(ip, { start: now, count: 1 });
      if (hits.size > 5000) {
        for (const [k, v] of hits.entries()) {
          if (now - v.start >= WINDOW_MS) hits.delete(k);
        }
      }
      return next();
    }
    record.count += 1;
    if (record.count > maxPerMinute) {
      return res.status(429).type('text/plain').send('Quá nhiều yêu cầu, vui lòng thử lại sau một phút.');
    }
    return next();
  };
}

/**
 * Router OG Landing cho GET /w/:key
 */
export function createCardLandingRouter({
  cardKeys = null,
  wordMeanings = null,
  indexHtmlPath = null,
  siteOrigin = process.env.SITE_ORIGIN || process.env.CLIENT_URL || 'https://cowdi.net',
  rateLimitMax = 60,
} = {}) {
  const router = express.Router();
  router.use(createSimpleRateLimiter(rateLimitMax));

  router.get('/:key', (req, res) => {
    const rawKey = String(req.params.key || '');
    if (!isValidCardKey(rawKey)) {
      return res.status(404).type('html').send(SAFE_404_HTML);
    }

    const keysMap = cardKeys || loadCardKeys();
    const meaningsMap = wordMeanings || loadWordMeanings();
    const resolved = resolveCardKey(rawKey, keysMap);

    const baseHtml = loadIndexHtml(indexHtmlPath);
    if (!baseHtml) {
      if (!resolved) return res.status(404).type('html').send(SAFE_404_HTML);
      const meaning = meaningsMap.get(resolved.entry.word.toLowerCase()) || '';
      const fallbackHtml = injectCardOg(
        '<!doctype html><html lang="vi"><head><meta charset="utf-8" /><title>Cowdi English</title></head><body><script>window.location.replace(window.location.pathname + window.location.search);</script></body></html>',
        {
          key: resolved.key,
          word: resolved.entry.word,
          meaning,
          hasArt: Boolean(resolved.entry.hasArt),
          siteOrigin,
        }
      );
      return res.status(200).type('html').send(fallbackHtml);
    }

    if (!resolved) {
      // Khoá đúng định dạng nhưng chưa có từ -> trả SPA để WordCardPage hiển thị "Cowdi chưa biết từ này" và ghi card_scan_miss
      return res.status(200).type('html').send(baseHtml);
    }

    const word = resolved.entry.word;
    const meaning = meaningsMap.get(word.toLowerCase()) || '';
    const artRel = resolved.entry.artPath || resolved.key;
    const artFileExists =
      Boolean(resolved.entry.hasArt) ||
      fs.existsSync(path.join(repoRoot, 'cards', `${artRel}.webp`)) ||
      fs.existsSync(path.join(repoRoot, 'public', 'cards', `${artRel}.webp`)) ||
      fs.existsSync(path.join(repoRoot, 'dist', 'cards', `${artRel}.webp`));

    const html = injectCardOg(baseHtml, {
      key: resolved.key,
      word,
      meaning,
      hasArt: artFileExists,
      artPath: resolved.entry.artPath || null,
      siteOrigin,
    });
    res.set('Cache-Control', 'public, max-age=300');
    return res.status(200).type('html').send(html);
  });

  // Bắt mọi đường dẫn lồng sâu hoặc ký tự lạ dưới /w/* -> 404 an toàn
  router.use((_req, res) => {
    res.status(404).type('html').send(SAFE_404_HTML);
  });

  return router;
}

function tryReadUserId(req) {
  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const id = Number(payload?.id ?? payload?.userId);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function sanitizeEventProps(name, rawProps) {
  const p = rawProps && typeof rawProps === 'object' ? rawProps : {};
  const key = String(p.key || '').trim().toLowerCase().slice(0, 40);
  if (name === 'card_scan') {
    return {
      key,
      loggedIn: Boolean(p.loggedIn),
      via: p.via === 'nfc' ? 'nfc' : 'qr',
    };
  }
  if (name === 'card_listen') {
    return {
      key,
      what: p.what === 'example' ? 'example' : 'word',
    };
  }
  return { key };
}

/**
 * Router API ghi sự kiện thẻ vào app_events (không dữ liệu cá nhân — spec §3.4).
 */
export function createCardEventRouter({ dbPool = pool } = {}) {
  const router = express.Router();
  router.use(createSimpleRateLimiter(120));

  router.post('/event', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!ALLOWED_EVENTS.has(name)) {
      return res.status(400).json({ error: 'Sự kiện không hợp lệ.' });
    }
    const props = sanitizeEventProps(name, req.body?.props);
    const userId = tryReadUserId(req);

    try {
      await dbPool.query(
        'INSERT INTO app_events (user_id, name, props) VALUES (?, ?, ?)',
        [userId, name, JSON.stringify(props)]
      );
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.warn('[card-event] không thể ghi app_events:', err.message);
      return res.status(200).json({ ok: false });
    }
  });

  return router;
}
