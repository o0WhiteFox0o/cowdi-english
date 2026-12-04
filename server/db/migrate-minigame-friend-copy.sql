-- ============================================================
--  Cowdi English – Mini Games: So tài với Bản sao bạn bè (Friend Copy)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

CREATE TABLE IF NOT EXISTS minigame_runs (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  game_id       VARCHAR(40) NOT NULL,
  mode          VARCHAR(24) NOT NULL,
  events_count  INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  duration_ms   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_game_date (user_id, game_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_mg;

DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_mg(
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

CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_of_user_id', 'INT UNSIGNED NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_p_target', 'DOUBLE NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_accuracy', 'DOUBLE NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_interval_ms', 'INT NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_ratio', 'DOUBLE NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'copy_calibration_miss', 'DOUBLE NULL');
CALL cowdi_add_col_if_missing_mg('arena_matches', 'game_id', 'VARCHAR(40) NULL');

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_mg;
