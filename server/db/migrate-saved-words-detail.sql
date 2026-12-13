-- Migration: Sổ tay từ v5.0 (§5 — Cowdi Dict lưu đủ nội dung popup)
-- Thêm cột detail_json vào bảng user_saved_words (chạy lại an toàn).

SET @has_col := (
  SELECT COUNT(*)
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME = 'user_saved_words'
     AND COLUMN_NAME = 'detail_json'
);

SET @sql := IF(
  @has_col = 0,
  'ALTER TABLE user_saved_words ADD COLUMN detail_json JSON NULL AFTER context_sentence',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
