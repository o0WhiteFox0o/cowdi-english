// ============================================================
// Cowdi English — Kiểm tra file bắt buộc trước khi Restart server
// Chạy trên VPS sau khi giải nén deploy.zip: node scripts/verify-deploy.mjs
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const REQUIRED_MODULES = [
  'src/data/quiz/duel-quiz-pool.js',
  'src/data/lessons/index.js',
  'shared/battle-engine.js',
  'shared/game-config.js',
  'shared/card-key.js',
  'shared/notebook-core.js',
  'shared/word-tier.js',
  'shared/lemmatizer.js',
];
const REQUIRED_FILES = [
  'shared/card-keys.json',
  'cards/B01/189_mango.webp',
  'ocr/worker.min.js',
  'ocr/eng.traineddata.gz',
];

let failed = false;

for (const relPath of REQUIRED_MODULES) {
  const fullPath = path.resolve(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`[verify-deploy] THIẾU FILE: ${fullPath}`);
    failed = true;
    continue;
  }
  try {
    await import(pathToFileURL(fullPath).href);
    console.log(`[verify-deploy] OK: ${relPath}`);
  } catch (err) {
    console.error(`[verify-deploy] LỖI IMPORT ${fullPath}:`, err?.message || err);
    failed = true;
  }
}

for (const relPath of REQUIRED_FILES) {
  const fullPath = path.resolve(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`[verify-deploy] THIẾU FILE: ${fullPath}`);
    failed = true;
  } else {
    console.log(`[verify-deploy] OK: ${relPath}`);
  }
}

try {
  const serverPkgPath = path.resolve(ROOT, 'server/package.json');
  const serverRequire = createRequire(pathToFileURL(serverPkgPath).href);
  const socketIoEntry = serverRequire.resolve('socket.io');
  await import(pathToFileURL(socketIoEntry).href);
  console.log('[verify-deploy] OK: server/node_modules/socket.io');
} catch (err) {
  console.error('[verify-deploy] THIẾU HOẶC LỖI IMPORT socket.io trong server/node_modules (chạy `cd server && npm install --omit=dev`):', err?.message || err);
  failed = true;
}

if (failed) {
  console.error('[verify-deploy] THẤT BẠI — Không restart server cho tới khi bổ sung đủ file!');
  process.exit(1);
}

console.log('[verify-deploy] Tất cả module bắt buộc đều hợp lệ. Có thể Restart server.');
