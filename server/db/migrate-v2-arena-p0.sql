-- ============================================================
--  Cowdi English – Kinh tế & Đấu trường P0 (GĐ5b)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

-- ── 1. Bảo toàn số dư Sữa người dùng cũ ('migration_p0') ──────
INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
SELECT
  user_id,
  'milk',
  CAST(total_xp AS SIGNED),
  'migration_p0',
  'p0_baseline'
FROM user_progress
WHERE CAST(total_xp AS SIGNED) > 0;

UPDATE user_progress up
JOIN (
  SELECT user_id, SUM(amount) AS pos_milk
  FROM wallet_ledger
  WHERE currency = 'milk' AND amount > 0
  GROUP BY user_id
) pos ON pos.user_id = up.user_id
SET up.total_xp = pos.pos_milk;

-- ── 2. Mở rộng ENUM currency của wallet_ledger thêm 'arena_ticket' ──
ALTER TABLE wallet_ledger
  MODIFY COLUMN currency ENUM('milk','gem','stone','stone_shard','gacha_ticket','arena_ticket') NOT NULL;

-- ── 3. Mở rộng arena_matches cho vòng đời trận server-side (P0-2) ──
DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_p0;
DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_p0(
  IN tbl VARCHAR(64),
  IN col VARCHAR(64),
  IN col_def TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = tbl
       AND COLUMN_NAME = col
  ) THEN
    SET @ddl = CONCAT('ALTER TABLE ', tbl, ' ADD COLUMN ', col, ' ', col_def);
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CALL cowdi_add_col_if_missing_p0('arena_matches', 'mode', "VARCHAR(24) NOT NULL DEFAULT 'ranked'");
CALL cowdi_add_col_if_missing_p0('arena_matches', 'status', "VARCHAR(24) NOT NULL DEFAULT 'finished'");
CALL cowdi_add_col_if_missing_p0('arena_matches', 'deadline_at', 'DATETIME DEFAULT NULL');
CALL cowdi_add_col_if_missing_p0('arena_matches', 'challenger_pet_json', 'MEDIUMTEXT DEFAULT NULL');
CALL cowdi_add_col_if_missing_p0('arena_matches', 'opponent_pet_json', 'MEDIUMTEXT DEFAULT NULL');
CALL cowdi_add_col_if_missing_p0('arena_matches', 'bot_answers_json', 'MEDIUMTEXT DEFAULT NULL');
CALL cowdi_add_col_if_missing_p0('arena_matches', 'finished_at', 'DATETIME DEFAULT NULL');
CALL cowdi_add_col_if_missing_p0('arena_matches', 'friend_room_id', 'VARCHAR(64) DEFAULT NULL');

DROP PROCEDURE cowdi_add_col_if_missing_p0;

-- ── 4. Bảng arena_match_questions (đáp án & mốc thời gian trên server) ──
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
