-- Migration: Bảng lesson_attempts (U3 §3.3 — lượt học do server quản lý)
-- Tương thích MySQL 5.5+ (dùng DATETIME NULL + TEXT thay vì JSON/DEFAULT CURRENT_TIMESTAMP nhiều cột).

CREATE TABLE IF NOT EXISTS lesson_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  lesson_id VARCHAR(120) NOT NULL,
  attempt_no INT NOT NULL DEFAULT 1,
  seed BIGINT UNSIGNED NOT NULL,
  mix_json TEXT NOT NULL,
  current_index INT NOT NULL DEFAULT 0,
  results_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  created_at DATETIME NULL,
  updated_at DATETIME NULL,
  INDEX idx_la_user_lesson_status (user_id, lesson_id, status),
  INDEX idx_la_user_lesson_no (user_id, lesson_id, attempt_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
