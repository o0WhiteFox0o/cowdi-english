-- ============================================================
--  Cowdi English – Kinh tế v2: Gacha đầy đủ (GĐ7 · D5, D6, D26, D27)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.5/5.6+.
-- ============================================================

-- ── 1. Bảng pet_gift_cards (Thẻ tặng pet khi quay trùng pet giới hạn) ──
CREATE TABLE IF NOT EXISTS pet_gift_cards (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id      INT UNSIGNED NOT NULL,
  species_id    VARCHAR(32) NOT NULL,
  status        VARCHAR(16) NOT NULL DEFAULT 'held' COMMENT 'held | sent | claimed | expired',
  invite_code   VARCHAR(24) DEFAULT NULL,
  recipient_id  INT UNSIGNED DEFAULT NULL,
  source_ref_id VARCHAR(64) DEFAULT NULL,
  created_at    DATETIME NOT NULL,
  expires_at    DATETIME NOT NULL,
  sent_at       DATETIME DEFAULT NULL,
  claimed_at    DATETIME DEFAULT NULL,
  expired_at    DATETIME DEFAULT NULL,
  INDEX idx_gift_owner_status (owner_id, status),
  INDEX idx_gift_invite_code (invite_code),
  INDEX idx_gift_expires (status, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. Bảng user_banner_progress (Nhiệm vụ sự kiện 15 bài + lấy lại Cowdi) ──
CREATE TABLE IF NOT EXISTS user_banner_progress (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  banner_id       VARCHAR(48) NOT NULL,
  new_lessons     INT NOT NULL DEFAULT 0,
  claimed_banner  TINYINT(1) NOT NULL DEFAULT 0,
  claimed_cowdi   TINYINT(1) NOT NULL DEFAULT 0,
  updated_at      DATETIME DEFAULT NULL,
  UNIQUE KEY uq_user_banner (user_id, banner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. Mở rộng bảng invites thêm gift_card_id (nếu chưa có) ──────────────
SET @col_gift = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invites' AND COLUMN_NAME = 'gift_card_id'
);
SET @sql_gift = IF(@col_gift = 0,
  'ALTER TABLE invites ADD COLUMN gift_card_id BIGINT UNSIGNED DEFAULT NULL',
  'SELECT 1'
);
PREPARE stmt_gift FROM @sql_gift;
EXECUTE stmt_gift;
DEALLOCATE PREPARE stmt_gift;

-- ── 4. Bảng gacha_pity (Bộ đếm bảo hiểm Gacha theo user, giữ khi đổi banner) ──
CREATE TABLE IF NOT EXISTS gacha_pity (
  user_id             INT UNSIGNED NOT NULL PRIMARY KEY,
  pulls_since_limited INT NOT NULL DEFAULT 0,
  pulls_since_epic    INT NOT NULL DEFAULT 0,
  total_pulls         INT NOT NULL DEFAULT 0,
  updated_at          DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 5. Mở rộng gacha_history thêm pity_forced & batch_ref (nếu chưa có) ──
SET @col_pity = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gacha_history' AND COLUMN_NAME = 'pity_forced'
);
SET @sql_pity = IF(@col_pity = 0,
  'ALTER TABLE gacha_history ADD COLUMN pity_forced VARCHAR(16) DEFAULT NULL',
  'SELECT 1'
);
PREPARE stmt_pity FROM @sql_pity;
EXECUTE stmt_pity;
DEALLOCATE PREPARE stmt_pity;

SET @col_batch = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gacha_history' AND COLUMN_NAME = 'batch_ref'
);
SET @sql_batch = IF(@col_batch = 0,
  'ALTER TABLE gacha_history ADD COLUMN batch_ref VARCHAR(64) DEFAULT NULL',
  'SELECT 1'
);
PREPARE stmt_batch FROM @sql_batch;
EXECUTE stmt_batch;
DEALLOCATE PREPARE stmt_batch;
