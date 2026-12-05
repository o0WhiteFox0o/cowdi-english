-- Migration: Sổ tay từ v3.2 — Cột notebook và last_forget_reminder_at
-- Tương thích MySQL 5.5 / 5.6+ (dùng LONGTEXT, không dùng JSON, không dùng USE <db>;)
-- Idempotent tự động chạy qua ensureNotebookSchema() khi server khởi động.

ALTER TABLE user_progress
  ADD COLUMN notebook LONGTEXT DEFAULT NULL COMMENT 'Sổ tay từ v3.2 JSON';

ALTER TABLE user_progress
  ADD COLUMN last_forget_reminder_at DATETIME DEFAULT NULL COMMENT 'Lần gửi push nhắc Có thể quên gần nhất';
