import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../server/config/env.js';
import pool from '../server/config/database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const sql = await fs.readFile(path.resolve(__dirname, '../server/db/migrate-npc-cast.sql'), 'utf8');
  // Bỏ dòng chú thích trước khi tách câu lệnh (khối đầu file bắt đầu bằng "--").
  const statements = sql
    .split(/\r?\n/).filter((l) => !l.trim().startsWith('--')).join('\n')
    .split(/;\s*(?:\r?\n|$)/).map((s) => s.trim()).filter(Boolean);
  for (const stmt of statements) await pool.query(stmt);
  console.log('✅ Đã áp dụng migration bảng npc_cast (idempotent).');
  await pool.end();
}

main().catch((err) => {
  console.error('❌ Lỗi migration npc_cast:', err.message);
  process.exit(1);
});
