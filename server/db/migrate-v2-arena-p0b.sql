-- ============================================================
--  Cowdi English – Hotfix Đấu trường P0b (Idempotency match/start)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_p0b;
DROP PROCEDURE IF EXISTS cowdi_add_idx_if_missing_p0b;

DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_p0b(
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

CREATE PROCEDURE cowdi_add_idx_if_missing_p0b(
  IN tbl VARCHAR(64),
  IN idx_name VARCHAR(64),
  IN idx_ddl TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = tbl
       AND INDEX_NAME = idx_name
  ) THEN
    SET @ddl = CONCAT('ALTER TABLE ', tbl, ' ADD ', idx_ddl);
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CALL cowdi_add_col_if_missing_p0b('arena_matches', 'client_request_id', 'VARCHAR(64) DEFAULT NULL');
CALL cowdi_add_idx_if_missing_p0b('arena_matches', 'uq_arena_match_client_req', 'UNIQUE KEY uq_arena_match_client_req (challenger_id, client_request_id)');

DROP PROCEDURE cowdi_add_col_if_missing_p0b;
DROP PROCEDURE cowdi_add_idx_if_missing_p0b;
