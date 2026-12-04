-- Migration: Cowdi Dict v1.0 — Bảng sổ từ cá nhân lưu từ Extension / Web
-- Tương thích MySQL 5.5 / 5.6+ (InnoDB, utf8mb4, không dùng kiểu JSON, khóa chỉ mục <= 191 ký tự)

CREATE TABLE IF NOT EXISTS user_saved_words (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED    NOT NULL,
  word_id           VARCHAR(128)    NOT NULL COMMENT 'Chuẩn hoá trim().toLowerCase() khớp wordProgress.js',
  word              VARCHAR(128)    NOT NULL COMMENT 'Từ/cụm từ hiển thị gốc',
  phonetic          VARCHAR(128)    NOT NULL DEFAULT '',
  pos               VARCHAR(64)     NOT NULL DEFAULT '' COMMENT 'Từ loại chính: danh từ, động từ...',
  meaning_vi        VARCHAR(500)    NOT NULL COMMENT 'Nghĩa tiếng Việt ngắn gọn',
  context_sentence  TEXT            DEFAULT NULL COMMENT 'Câu ngữ cảnh nơi người học bắt gặp từ',
  source_domain     VARCHAR(191)    NOT NULL DEFAULT '' COMMENT 'Tên miền nguồn (vd: bbc.com), không lưu query nhạy cảm',
  source_title      VARCHAR(255)    NOT NULL DEFAULT '',
  source_type       ENUM('extension', 'web') NOT NULL DEFAULT 'extension',
  lookup_count      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  client_saved_at   DATETIME        NOT NULL COMMENT 'Thời điểm người dùng lưu trên client (UTC)',
  created_at        TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL COMMENT 'Cập nhật tường minh bằng UTC_TIMESTAMP() tương thích MySQL 5.5',
  UNIQUE KEY uq_saved_user_word (user_id, word_id),
  KEY idx_saved_user_updated (user_id, updated_at),
  CONSTRAINT fk_saved_words_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
