// server/utils/notebook-schema.js
// Đảm bảo 2 cột user_progress.notebook và user_progress.last_forget_reminder_at tồn tại (idempotent).
import pool from '../config/database.js';

export async function ensureNotebookSchema(db = pool) {
  const [cols] = await db.query(
    `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'user_progress'
        AND COLUMN_NAME IN ('notebook', 'last_forget_reminder_at')`
  );
  const existing = new Set((cols || []).map((r) => r.COLUMN_NAME));

  if (!existing.has('notebook')) {
    await db.query(
      `ALTER TABLE user_progress
         ADD COLUMN notebook LONGTEXT DEFAULT NULL COMMENT 'Sổ tay từ v3.2 JSON'`
    );
  }
  if (!existing.has('last_forget_reminder_at')) {
    await db.query(
      `ALTER TABLE user_progress
         ADD COLUMN last_forget_reminder_at DATETIME DEFAULT NULL COMMENT 'Lần gửi push nhắc Có thể quên gần nhất'`
    );
  }
}
