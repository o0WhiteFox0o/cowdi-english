-- ============================================================
--  Cowdi English – Đấu trường: Bản sao số bạn bè (Friend Digital Twin)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_ft;

DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_ft(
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

CALL cowdi_add_col_if_missing_ft('arena_matches', 'is_digital_twin', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL cowdi_add_col_if_missing_ft('arena_matches', 'opponent_display_name', 'VARCHAR(120) DEFAULT NULL');

DROP PROCEDURE cowdi_add_col_if_missing_ft;
