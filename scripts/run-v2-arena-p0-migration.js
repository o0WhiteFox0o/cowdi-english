// ============================================================
// Cowdi English — Runner Migration Đợt P0 (GĐ5b)
// Chạy an toàn nhiều lần (idempotent), tương thích MySQL 5.6+.
//   node scripts/run-v2-arena-p0-migration.js
// ============================================================

import pool from '../server/config/database.js';

export async function runArenaP0Migration(db = pool) {
  // 1. Bảo toàn số dư Sữa cũ ('migration_p0') & đồng bộ total_xp = SUM(milk dương)
  const [migRes] = await db.query(`
    INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
    SELECT
      user_id,
      'milk',
      CAST(total_xp AS SIGNED),
      'migration_p0',
      'p0_baseline'
    FROM user_progress
    WHERE CAST(total_xp AS SIGNED) > 0
  `);

  await db.query(`
    UPDATE user_progress up
    JOIN (
      SELECT user_id, SUM(amount) AS pos_milk
      FROM wallet_ledger
      WHERE currency = 'milk' AND amount > 0
      GROUP BY user_id
    ) pos ON pos.user_id = up.user_id
    SET up.total_xp = pos.pos_milk
  `);

  // 2. Mở rộng ENUM currency của wallet_ledger thêm 'arena_ticket' (nếu chưa có)
  const [[enumRow]] = await db.query(`
    SELECT COLUMN_TYPE FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'wallet_ledger'
      AND COLUMN_NAME = 'currency'
  `);
  if (enumRow && !String(enumRow.COLUMN_TYPE || '').includes('arena_ticket')) {
    await db.query(`
      ALTER TABLE wallet_ledger
      MODIFY COLUMN currency ENUM('milk','gem','stone','stone_shard','gacha_ticket','arena_ticket') NOT NULL
    `);
  }

  // 3. Mở rộng bảng arena_matches cho vòng đời trận server-side
  const colsToAdd = [
    ['mode', "VARCHAR(24) NOT NULL DEFAULT 'ranked'"],
    ['status', "VARCHAR(24) NOT NULL DEFAULT 'finished'"],
    ['deadline_at', 'DATETIME DEFAULT NULL'],
    ['challenger_pet_json', 'MEDIUMTEXT DEFAULT NULL'],
    ['opponent_pet_json', 'MEDIUMTEXT DEFAULT NULL'],
    ['bot_answers_json', 'MEDIUMTEXT DEFAULT NULL'],
    ['finished_at', 'DATETIME DEFAULT NULL'],
    ['friend_room_id', 'VARCHAR(64) DEFAULT NULL'],
    ['client_request_id', 'VARCHAR(64) DEFAULT NULL'],
  ];

  const [existingCols] = await db.query(`
    SELECT COLUMN_NAME FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'arena_matches'
  `);
  const colSet = new Set(existingCols.map((r) => r.COLUMN_NAME));

  for (const [col, def] of colsToAdd) {
    if (!colSet.has(col)) {
      await db.query(`ALTER TABLE arena_matches ADD COLUMN ${col} ${def}`);
    }
  }

  // 4. Tạo bảng arena_match_questions
  await db.query(`
    CREATE TABLE IF NOT EXISTS arena_match_questions (
      id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      match_id        BIGINT UNSIGNED NOT NULL,
      question_index  INT NOT NULL,
      question_json   MEDIUMTEXT NOT NULL COMMENT 'Nội dung câu hỏi (KHÔNG có correct)',
      correct_index   INT NOT NULL,
      category        VARCHAR(32) NOT NULL DEFAULT 'vocabulary',
      served_at_ms    BIGINT DEFAULT NULL,
      answered_at_ms  BIGINT DEFAULT NULL,
      user_choice     INT DEFAULT NULL,
      is_correct      TINYINT(1) DEFAULT NULL,
      time_ms         INT DEFAULT NULL,
      UNIQUE KEY uq_match_q (match_id, question_index),
      INDEX idx_match_id (match_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  return { migratedMilkRows: migRes?.affectedRows || 0 };
}

// Chạy trực tiếp từ CLI: node scripts/run-v2-arena-p0-migration.js
const isDirect = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('run-v2-arena-p0-migration.js');
if (isDirect) {
  runArenaP0Migration()
    .then((res) => {
      console.log('✓ Migration Đợt P0 hoàn tất:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('✗ Migration Đợt P0 thất bại:', err);
      process.exit(1);
    });
}
