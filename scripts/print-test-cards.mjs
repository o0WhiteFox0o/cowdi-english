#!/usr/bin/env node
// scripts/print-test-cards.mjs — Xuất 1 trang PDF A4 gồm 4 mặt sau thẻ A6 (2x2) để in & quét thử QR
// Cách dùng: node scripts/print-test-cards.mjs --keys mango,watermelon,cow,buffalo [--out path.pdf]
// Dùng qrcode (mức lỗi M, margin 4, kích thước in >= 22mm) + sharp (300 DPI) -> PDF A4 chuẩn.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { toCardKey } from '../shared/card-key.js';
import { VOCAB_TOPICS } from '../src/data/vocab-topics.js';
import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { resolveCardTopicStyle } from '../src/data/config/cardTopics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'public', 'cards');
const DEFAULT_OUT = path.join(ROOT, 'image', 'vocab-flashcards', 'cowdi-test-cards-A4.pdf');

// A4 @ 300 DPI = 2480 x 3508 px; A4 in PDF points = 595.28 x 841.89 pt
const A4_W = 2480;
const A4_H = 3508;
const CARD_W = A4_W / 2; // 1240 px (105 mm)
const CARD_H = A4_H / 2; // 1754 px (148.5 mm)

function parseArgs(argv) {
  let keys = ['mango', 'watermelon', 'cow', 'buffalo'];
  let out = DEFAULT_OUT;
  let origin = 'https://cowdi.net';
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--keys' && argv[i + 1]) {
      keys = argv[++i].split(',').map((s) => toCardKey(s)).filter(Boolean);
    } else if (argv[i] === '--out' && argv[i + 1]) {
      out = path.resolve(argv[++i]);
    } else if (argv[i] === '--origin' && argv[i + 1]) {
      origin = argv[++i].replace(/\/+$/, '');
    }
  }
  return { keys: keys.slice(0, 4), out, origin };
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildLookup() {
  const map = new Map();
  for (const l of ALL_LESSONS) {
    for (const v of l.vocabulary || []) {
      const k = toCardKey(v.word);
      if (k && !map.has(k)) map.set(k, { ...v, topic: l.category });
    }
  }
  for (const t of VOCAB_TOPICS) {
    for (const s of t.subtopics || []) {
      for (const w of s.words || []) {
        const k = toCardKey(w.word);
        if (!k) continue;
        const prev = map.get(k);
        if (prev) {
          map.set(k, {
            ...w,
            ...prev,
            phonetic: prev.phonetic || w.phonetic,
            pos: prev.pos || w.pos,
            examples: prev.examples?.length ? prev.examples : w.examples,
            example: prev.example || w.example,
            exampleVi: prev.exampleVi || w.exampleVi,
            topic: prev.topic || t.id,
            subtopic: prev.subtopic || s.id,
          });
        } else {
          map.set(k, { ...w, topic: t.id, subtopic: s.id });
        }
      }
    }
  }
  return map;
}

async function readCardArtDataUri(key, artPath) {
  const rel = artPath || key;
  const smPath = path.join(CARDS_DIR, `${rel}@sm.webp`);
  const lgPath = path.join(CARDS_DIR, `${rel}.webp`);
  const src = fs.existsSync(smPath) ? smPath : fs.existsSync(lgPath) ? lgPath : null;
  if (!src) return null;
  const pngBuf = await sharp(src).resize(240, 240, { fit: 'contain', background: '#ffffff' }).png().toBuffer();
  return `data:image/png;base64,${pngBuf.toString('base64')}`;
}

async function renderCardSvg(key, entry, origin, offsetX, offsetY) {
  const word = entry?.word || key;
  const meaning = entry?.meaning || '';
  const phonetic = entry?.phonetic || '';
  const pos = entry?.pos || 'danh từ';
  const metaLine = phonetic ? `${phonetic} · ${pos}` : pos;
  const ex = (Array.isArray(entry?.examples) && entry.examples[0])
    || (entry?.example ? { en: entry.example, vi: entry.exampleVi || '' } : null);
  const topicStyle = resolveCardTopicStyle({ topicId: entry?.topic, subtopicId: entry?.subtopic });
  const accent = topicStyle.color || '#F59E2E';

  // QR trỏ https://cowdi.net/w/{key}?v=q — mức lỗi M, margin 4, kích thước 340px (~28.8 mm @ 300 DPI >= 22mm)
  const url = `${origin}/w/${key}?v=q`;
  const qrDataUri = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 340,
    color: { dark: '#111111', light: '#FFFFFF' },
  });

  const thumbUri = await readCardArtDataUri(key, entry?.artPath);
  const pad = 44;
  const border = 44;
  const cardX = offsetX + pad;
  const cardY = offsetY + pad;
  const w = CARD_W - pad * 2;
  const h = CARD_H - pad * 2;
  const innerX = cardX + border;
  const innerY = cardY + border;
  const innerW = w - border * 2;
  const innerH = h - border * 2;

  const displayWord = word.toLowerCase();
  const wordSize = displayWord.length > 10 ? 64 : 76;

  return `
  <g>
    <!-- Viền màu chủ đề -->
    <rect x="${cardX}" y="${cardY}" width="${w}" height="${h}" rx="56" fill="${accent}" />
    <!-- Nền kem bên trong -->
    <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="34" fill="#FFFDF8" />

    <!-- Từ chính + hình nhỏ góc phải -->
    <text x="${innerX + 64}" y="${innerY + 142}" font-family="Arial Rounded MT Bold, Helvetica Neue, Arial, sans-serif" font-size="${wordSize}" font-weight="800" fill="#241D15">${escapeXml(displayWord)}</text>
    <text x="${innerX + 64}" y="${innerY + 206}" font-family="Helvetica Neue, Arial, sans-serif" font-size="36" fill="#7D7469">${escapeXml(metaLine)}</text>
    ${thumbUri ? `<image x="${innerX + innerW - 260}" y="${innerY + 56}" width="200" height="200" href="${thumbUri}" />` : ''}

    <!-- Nghĩa tiếng Việt -->
    <text x="${innerX + 64}" y="${innerY + 332}" font-family="Helvetica Neue, Arial, sans-serif" font-size="68" font-weight="800" fill="#B4600E">${escapeXml(meaning)}</text>

    <!-- Khung câu ví dụ -->
    ${ex?.en ? `
      <rect x="${innerX + 64}" y="${innerY + 404}" width="${innerW - 128}" height="186" rx="28" fill="#FEF3E2" />
      <text x="${innerX + 100}" y="${innerY + 474}" font-family="Helvetica Neue, Arial, sans-serif" font-size="40" font-weight="700" fill="#241D15">${escapeXml(ex.en)}</text>
      ${ex.vi ? `<text x="${innerX + 100}" y="${innerY + 540}" font-family="Helvetica Neue, Arial, sans-serif" font-size="35" fill="#7D6347">${escapeXml(ex.vi)}</text>` : ''}
    ` : ''}

    <!-- Mã QR + hướng dẫn quét (QR = 360px ~ 30.5mm @ 300 DPI) -->
    <rect x="${innerX + 64}" y="${innerY + 676}" width="380" height="380" rx="24" fill="#FFFFFF" stroke="#EEE5D6" stroke-width="4" />
    <image x="${innerX + 74}" y="${innerY + 686}" width="360" height="360" href="${qrDataUri}" />

    <text x="${innerX + 490}" y="${innerY + 802}" font-family="Helvetica Neue, Arial, sans-serif" font-size="44" font-weight="800" fill="#241D15">Quét để nghe</text>
    <text x="${innerX + 490}" y="${innerY + 862}" font-family="Helvetica Neue, Arial, sans-serif" font-size="44" font-weight="800" fill="#241D15">Cowdi đọc</text>
    <text x="${innerX + 490}" y="${innerY + 932}" font-family="Helvetica Neue, Arial, sans-serif" font-size="34" fill="#7D7469">cowdi.net/w/${escapeXml(key)}</text>

    <!-- Chân thẻ: Dò bài + THẺ THỬ -->
    <line x1="${innerX + 64}" y1="${innerY + innerH - 210}" x2="${innerX + innerW - 64}" y2="${innerY + innerH - 210}" stroke="#E3D7C5" stroke-width="3" stroke-dasharray="10 10" />
    <text x="${innerX + 64}" y="${innerY + innerH - 122}" font-family="Helvetica Neue, Arial, sans-serif" font-size="36" font-weight="700" fill="#241D15">Dò bài: bé nói đúng</text>
    <rect x="${innerX + 470}" y="${innerY + innerH - 160}" width="44" height="44" rx="10" fill="#FFFFFF" stroke="${accent}" stroke-width="5" />
    <text x="${innerX + 528}" y="${innerY + innerH - 124}" font-family="Helvetica Neue, Arial, sans-serif" font-size="34" fill="#6B6258">lần 1</text>
    <rect x="${innerX + 648}" y="${innerY + innerH - 160}" width="44" height="44" rx="10" fill="#FFFFFF" stroke="${accent}" stroke-width="5" />
    <text x="${innerX + 706}" y="${innerY + innerH - 124}" font-family="Helvetica Neue, Arial, sans-serif" font-size="34" fill="#6B6258">lần 2</text>

    <text x="${innerX + 64}" y="${innerY + innerH - 48}" font-family="Helvetica Neue, Arial, sans-serif" font-size="30" fill="#9A8F82">THẺ THỬ · Cowdi English</text>
  </g>`;
}

/**
 * Đóng gói 1 ảnh JPEG 300 DPI thành file PDF 1.4 chuẩn khổ A4 (595.28 x 841.89 pt).
 */
function buildSinglePageA4Pdf(jpegBuf, imgWidth, imgHeight) {
  const pageW = 595.28;
  const pageH = 841.89;
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const parts = [];
  const offsets = [];
  let len = 0;

  const push = (chunk) => {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'binary');
    parts.push(buf);
    len += buf.length;
  };

  push('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const addObj = (id, bodyParts) => {
    offsets[id] = len;
    push(`${id} 0 obj\n`);
    for (const p of bodyParts) push(p);
    push('\nendobj\n');
  };

  addObj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  addObj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  addObj(3, [
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  ]);
  addObj(4, [
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBuf.length} >>\nstream\n`,
    jpegBuf,
    '\nendstream',
  ]);
  addObj(5, [
    `<< /Length ${Buffer.byteLength(contentStream, 'binary')} >>\nstream\n${contentStream}endstream`,
  ]);

  const xrefOffset = len;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return Buffer.concat(parts);
}

async function main() {
  const { keys, out, origin } = parseArgs(process.argv);
  if (!keys.length) {
    console.error('Cần ít nhất 1 khoá qua --keys mango,watermelon,cow,buffalo');
    process.exit(1);
  }
  const lookup = buildLookup();
  const positions = [
    [0, 0],
    [CARD_W, 0],
    [0, CARD_H],
    [CARD_W, CARD_H],
  ];

  const cardSvgs = [];
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const [ox, oy] = positions[i];
    cardSvgs.push(await renderCardSvg(key, lookup.get(key), origin, ox, oy));
  }

  const pageSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${A4_W}" height="${A4_H}" viewBox="0 0 ${A4_W} ${A4_H}">
    <rect width="100%" height="100%" fill="#FFFFFF" />
    ${cardSvgs.join('\n')}
    <!-- Vạch cắt A6 (2x2) -->
    <line x1="${CARD_W}" y1="0" x2="${CARD_W}" y2="${A4_H}" stroke="#B8B0A4" stroke-width="3" stroke-dasharray="18 14" />
    <line x1="0" y1="${CARD_H}" x2="${A4_W}" y2="${CARD_H}" stroke="#B8B0A4" stroke-width="3" stroke-dasharray="18 14" />
  </svg>`;

  const jpegBuf = await sharp(Buffer.from(pageSvg))
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer();

  fs.mkdirSync(path.dirname(out), { recursive: true });
  const pdfBuf = buildSinglePageA4Pdf(jpegBuf, A4_W, A4_H);
  fs.writeFileSync(out, pdfBuf);
  console.log(`[print-test-cards] Đã xuất PDF A4 (${(pdfBuf.length / 1024).toFixed(1)} KB) cho ${keys.length} thẻ [${keys.join(', ')}] -> ${out}`);
}

main();
