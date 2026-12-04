/**
 * scripts/run-screen-intros-v2-migration.js
 * Runner Node idempotent nâng cấp kho screen_intro sang chuẩn giọng SGK STD-STORY-VOICE v2.0:
 * - Seed đủ 284 câu dẫn (156 P3 + 36 P4a + 36 P4b + 56 S1 vùng RM/RT cho nhóm Mới học).
 * - Cập nhật text_vi các dòng draft chưa chỉnh tay (status = 'draft' AND updated_by IS NULL),
 *   giữ nguyên toàn bộ câu Admin đã duyệt hoặc chỉnh sửa.
 */
import pool from '../server/config/database.js';
import { ensureScreenSystemTables, migrateScreenIntrosToV2 } from '../server/utils/screen-config-manager.js';

async function run() {
  console.log('--- Bắt đầu Migration Kho câu dẫn screen_intro chuẩn STD-STORY-VOICE v2.0 ---');
  try {
    await ensureScreenSystemTables(pool, { force: true });
    const res = await migrateScreenIntrosToV2(pool);
    console.log(`✓ Đã đồng bộ ${res.totalSeeded} câu chuẩn v2.0 (cập nhật ${res.updatedDrafts} bản nháp cũ).`);
    console.log('--- Hoàn tất Migration screen_intro v2.0 ---');
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('❌ Migration screen_intro v2.0 thất bại:', err);
  process.exit(1);
});
