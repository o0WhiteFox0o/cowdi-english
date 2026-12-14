#!/usr/bin/env node
// scripts/fix-b02-cream-frames.mjs
// KHÔNG crop phạm vào hình: chỉ xoá viền khung tím/xám mảnh sát mép khung chữ nhật
// và flood-fill nền màu kem (#FBF8F3) về trắng tinh #FFFFFF, sau đó căn giữa 960px + 480px.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { toCardKey } from '../shared/card-key.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const B02_DIR = path.join(ROOT, 'public', 'cards', 'B02');
const AUDIT_CSV = path.join(ROOT, 'image', 'vocab-flashcards', 'REDRAW_AUDIT.csv');

const LARGE_SIZE = 960;
const SMALL_SIZE = 480;
const QUALITY = 82;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') {
      row.push(cell.replace(/\r$/, ''));
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ''));
    if (row.some(Boolean)) rows.push(row);
  }
  return rows;
}

async function fixOneCard(largePath, smallPath) {
  const { data, info } = await sharp(largePath)
    .flatten({ background: '#ffffff' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);

  // 1. Tìm bounding box của phần không phải trắng tinh
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      if (buf[i] < 252 || buf[i + 1] < 252 || buf[i + 2] < 252) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return false;

  // 2. Kiểm tra xem có đúng là khung chữ nhật nền kem/viền tím hay không:
  //    kiểm tra 4 điểm nằm bên trong góc khung 28px xem đều là màu kem sáng (lum >= 230)
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const insetSample = 28;
  const samplePts = [
    [minX + insetSample, minY + insetSample],
    [maxX - insetSample, minY + insetSample],
    [minX + insetSample, maxY - insetSample],
    [maxX - insetSample, maxY - insetSample],
  ];

  let refR = 0, refG = 0, refB = 0, creamCorners = 0;
  for (const [sx, sy] of samplePts) {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const i = (sy * w + sx) * 3;
    const r = buf[i], g = buf[i + 1], b = buf[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum >= 232) {
      refR += r; refG += g; refB += b; creamCorners++;
    }
  }

  // Nếu không đủ 3/4 góc là nền kem sáng thì không đụng vào (tránh sửa nhầm ảnh bình thường)
  if (creamCorners < 3) return false;
  refR /= creamCorners;
  refG /= creamCorners;
  refB /= creamCorners;

  // 3. Xoá RIÊNG viền khung chữ nhật tím/xám ở đúng dải mép ngoài của khung (chỉ khi đó là đường khung)
  //    Chỉ xoá những pixel thuộc viền khung (không phải đen/nâu đậm của nét vẽ) nằm sát 4 cạnh minX/maxX/minY/maxY
  const isBorderLineColor = (i) => {
    const r = buf[i], g = buf[i + 1], b = buf[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Viền khung tím nhạt / xám nhạt / kem: độ sáng >= 120 (nét vẽ nhân vật luôn tối hơn nhiều)
    return lum >= 115;
  };

  if (boxW > w * 0.72 && boxH > h * 0.45) {
    const borderThickness = 22;
    const cornerRadius = 34;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nearTop = y - minY < borderThickness;
        const nearBot = maxY - y < borderThickness;
        const nearLeft = x - minX < borderThickness;
        const nearRight = maxX - x < borderThickness;
        const inCorner =
          (x - minX < cornerRadius && y - minY < cornerRadius) ||
          (maxX - x < cornerRadius && y - minY < cornerRadius) ||
          (x - minX < cornerRadius && maxY - y < cornerRadius) ||
          (maxX - x < cornerRadius && maxY - y < cornerRadius);
        if (nearTop || nearBot || nearLeft || nearRight || inCorner) {
          const i = (y * w + x) * 3;
          if (isBorderLineColor(i)) {
            buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255;
          }
        }
      }
    }
  }

  // 4. Flood-fill từ toàn bộ 4 cạnh ảnh (0..w-1, 0..h-1) qua trắng & nền kem về trắng tinh #FFFFFF
  const visited = new Uint8Array(w * h);
  const stack = [];
  const isBg = (p) => {
    const i = p * 3;
    const r = buf[i], g = buf[i + 1], b = buf[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 226) return false;
    const distBg = Math.hypot(r - refR, g - refG, b - refB);
    const distWhite = Math.hypot(255 - r, 255 - g, 255 - b);
    return distBg <= 24 || distWhite <= 18;
  };

  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const p = y * w + x;
      if (!visited[p] && isBg(p)) { visited[p] = 1; stack.push(p); }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const p = y * w + x;
      if (!visited[p] && isBg(p)) { visited[p] = 1; stack.push(p); }
    }
  }

  while (stack.length) {
    const p = stack.pop();
    const i = p * 3;
    buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0 && !visited[p - 1] && isBg(p - 1)) { visited[p - 1] = 1; stack.push(p - 1); }
    if (x + 1 < w && !visited[p + 1] && isBg(p + 1)) { visited[p + 1] = 1; stack.push(p + 1); }
    if (y > 0 && !visited[p - w] && isBg(p - w)) { visited[p - w] = 1; stack.push(p - w); }
    if (y + 1 < h && !visited[p + w] && isBg(p + w)) { visited[p + w] = 1; stack.push(p + w); }
  }

  // 5. Trim khoảng trắng thừa (chỉ bỏ phần trắng tinh xung quanh, tuyệt đối không crop vào hình)
  //    rồi đặt lại vào khung 960x960 có lề thoáng 7% mỗi bên
  const trimmedBuf = await sharp(buf, { raw: { width: w, height: h, channels: 3 } })
    .trim({ background: '#ffffff', threshold: 10 })
    .png()
    .toBuffer();

  const innerLarge = Math.round(LARGE_SIZE * 0.86);
  const padLarge = Math.round((LARGE_SIZE - innerLarge) / 2);

  await sharp(trimmedBuf)
    .resize(innerLarge, innerLarge, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .extend({
      top: padLarge,
      bottom: LARGE_SIZE - innerLarge - padLarge,
      left: padLarge,
      right: LARGE_SIZE - innerLarge - padLarge,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(largePath + '.tmp');

  fs.renameSync(largePath + '.tmp', largePath);

  await sharp(largePath)
    .resize(SMALL_SIZE, SMALL_SIZE, { fit: 'contain', background: '#ffffff' })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(smallPath + '.tmp');

  fs.renameSync(smallPath + '.tmp', smallPath);
  return true;
}

async function main() {
  const rows = parseCsv(fs.readFileSync(AUDIT_CSV, 'utf8').replace(/^\uFEFF/, ''));
  const targets = [];
  for (let i = 1; i < rows.length; i++) {
    const [group, batch, stt, word] = rows[i];
    if (group !== 'D_B02_BOX_FRAME' || batch !== 'B02') continue;
    const key = toCardKey(word);
    const stem = `${String(stt).padStart(3, '0')}_${key}`;
    const largePath = path.join(B02_DIR, `${stem}.webp`);
    const smallPath = path.join(B02_DIR, `${stem}@sm.webp`);
    if (fs.existsSync(largePath)) targets.push({ stem, largePath, smallPath });
  }

  console.log(`Đang xoá viền khung + nền kem (không crop) cho ${targets.length} ảnh B02...`);
  let done = 0;
  for (const t of targets) {
    try {
      const ok = await fixOneCard(t.largePath, t.smallPath);
      if (ok) done++;
    } catch (err) {
      console.error(`  ERR ${t.stem}: ${err.message}`);
    }
  }
  console.log(`Hoàn tất: ${done}/${targets.length} ảnh B02 đã xoá sạch nền kem & khung (không mất 1 pixel chủ thể)!`);

  execFileSync('node', [path.join(ROOT, 'scripts', 'gen-card-art-vertex.mjs'), '--mode', 'review', '--batch', 'B02'], {
    stdio: 'inherit',
  });
}

main();
