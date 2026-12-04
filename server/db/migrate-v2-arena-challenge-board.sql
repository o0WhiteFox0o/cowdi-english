-- ============================================================
--  Cowdi English – Sảnh Đấu trường: Bảng 3 Đối thủ (OMG3Q) & Đánh Boss
--  Tài liệu: docs/02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

CREATE TABLE IF NOT EXISTS arena_challenge_boards (
  user_id       INT UNSIGNED NOT NULL PRIMARY KEY,
  refresh_date  DATE NOT NULL,
  refresh_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  slots_json    MEDIUMTEXT NOT NULL,
  needs_refresh TINYINT(1) NOT NULL DEFAULT 0,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_arena_board_date (refresh_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS arena_boss_daily (
  user_id         INT UNSIGNED NOT NULL,
  boss_date       DATE NOT NULL,
  boss_id         VARCHAR(40) NOT NULL,
  claimed_milk    INT UNSIGNED NOT NULL DEFAULT 0,
  claimed_shards  INT UNSIGNED NOT NULL DEFAULT 0,
  best_tier       VARCHAR(16) DEFAULT NULL,
  best_damage_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
  best_damage_raw INT UNSIGNED NOT NULL DEFAULT 0,
  attempts        INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, boss_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_cb;

DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_cb(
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

CALL cowdi_add_col_if_missing_cb('arena_matches', 'boss_tier', 'VARCHAR(16) DEFAULT NULL');
CALL cowdi_add_col_if_missing_cb('arena_matches', 'boss_damage_pct', 'TINYINT UNSIGNED DEFAULT NULL');
CALL cowdi_add_col_if_missing_cb('arena_challenge_boards', 'refresh_refill_at', 'BIGINT UNSIGNED DEFAULT NULL');

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_cb;
