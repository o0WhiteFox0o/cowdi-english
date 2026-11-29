// ============================================================
// Cowdi English — Milk Audit Logger
// Ghi log mỗi khi số Sữa (wallet.milk) hoặc total_xp tăng qua API,
// đặc biệt gắn cờ khi tăng mà không có bài học mới hoàn thành.
// ============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.resolve(__dirname, '../logs');
const LOG_FILE = path.join(LOG_DIR, 'milk-audit.log');

/**
 * Trích xuất thông tin request phục vụ truy vết nguồn gọi API.
 */
export function extractRequestMeta(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) || req.ip || 'unknown';
  return {
    ip,
    referer: req.headers.referer || req.headers.origin || '',
    userAgent: String(req.headers['user-agent'] || '').slice(0, 160),
  };
}

/**
 * Ghi một dòng JSONL vào server/logs/milk-audit.log và in ra console.
 * Không bao giờ ném lỗi ra ngoài để tránh ảnh hưởng luồng chính.
 */
export async function logMilkAudit(entry) {
  const record = {
    at: new Date().toISOString(),
    ...entry,
  };
  const line = JSON.stringify(record);

  if (record.suspicious) {
    console.warn(`[MILK-AUDIT][SUSPICIOUS] ${line}`);
  } else {
    console.info(`[MILK-AUDIT] ${line}`);
  }

  try {
    await fs.mkdir(LOG_DIR, { recursive: true });
    await fs.appendFile(LOG_FILE, `${line}\n`, 'utf8');
  } catch (err) {
    console.warn('[MILK-AUDIT] Không thể ghi file log:', err.message);
  }
}
