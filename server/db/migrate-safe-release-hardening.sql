-- ============================================================
--  Cowdi English – Safe Release Hardening (STD-OPS-SAFE-RELEASE-SECURITY-v1.2)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_sr;

DELIMITER $$
CREATE PROCEDURE cowdi_add_col_if_missing_sr(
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

-- Rule 2: Session revocation via token_version
CALL cowdi_add_col_if_missing_sr('users', 'token_version', 'INT NOT NULL DEFAULT 1');

DROP PROCEDURE IF EXISTS cowdi_add_col_if_missing_sr;

-- Rule 3: Scrub Google display_name copied into invites.sender_name (giữ nickname nếu đã đặt)
UPDATE invites i
  JOIN users u ON u.id = i.sender_id
   SET i.sender_name = NULLIF(TRIM(u.nickname), '')
 WHERE i.sender_name IS NOT NULL
   AND u.display_name IS NOT NULL
   AND TRIM(i.sender_name) = TRIM(u.display_name)
   AND (u.nickname IS NULL OR TRIM(i.sender_name) <> TRIM(u.nickname));
