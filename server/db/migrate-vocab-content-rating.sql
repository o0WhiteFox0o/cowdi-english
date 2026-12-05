-- Migration idempotent: thêm cột content_prefs vào user_progress (GEMINI-VOCAB-CONTENT-RATING v1.0)
-- Chạy an toàn nhiều lần, không xoá dữ liệu người dùng.
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_progress'
    AND COLUMN_NAME = 'content_prefs'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE user_progress ADD COLUMN content_prefs LONGTEXT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
