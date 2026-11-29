/**
 * scripts/run-invite-claims-migration.js
 * Migration idempotent cho GEMINI-INVITE-STARTER-FIX v1.0 (29/11/2026):
 * - invites.is_personal, invites.creator_seen_at, invites.expires_at cho phép NULL
 * - user_progress.starter_locked
 * - bảng invite_claims + chép dữ liệu nhận thiệp cũ sang
 * Server cũng tự chạy bước này khi khởi động; script dùng khi muốn chạy tay.
 * Chạy: node scripts/run-invite-claims-migration.js
 */
import pool from '../server/config/database.js';
import { ensureInviteClaimsSchema, migrateLegacyClaims } from '../server/utils/invite-claims.js';

async function run() {
  try {
    await ensureInviteClaimsSchema(pool);
    const copied = await migrateLegacyClaims(pool);
    const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM invite_claims');
    console.log(`✓ invite_claims sẵn sàng (${n} dòng, vừa chép thêm ${copied})`);
  } catch (err) {
    console.error('Migration invite_claims thất bại:', err);
    process.exitCode = 1;
  } finally {
    try { await pool.end(); } catch {}
  }
}

run();
