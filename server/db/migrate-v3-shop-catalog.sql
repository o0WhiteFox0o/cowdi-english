-- ============================================================
--  Cowdi English – Cửa hàng v3 (Catalog DB & Aura Overrides)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
-- ============================================================

CREATE TABLE IF NOT EXISTS shop_cosmetics (
  id           VARCHAR(64) NOT NULL PRIMARY KEY,
  category     ENUM('room','effect') NOT NULL,
  name         VARCHAR(120) NOT NULL,
  rarity       VARCHAR(32) NOT NULL DEFAULT 'common',
  theme        VARCHAR(32) DEFAULT NULL,
  element      VARCHAR(32) DEFAULT NULL,
  currency     ENUM('milk','gem','free','season') NOT NULL DEFAULT 'milk',
  price        INT NOT NULL DEFAULT 0,
  unlock_rule  TEXT NULL,
  bg_style     TEXT NULL,
  image_url    VARCHAR(255) NULL,
  emoji        VARCHAR(16) NULL,
  description  TEXT NULL,
  note         VARCHAR(120) NULL,
  aura_json    TEXT NULL,
  sort_order   INT NOT NULL DEFAULT 0,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME DEFAULT NULL,
  updated_at   DATETIME DEFAULT NULL,
  INDEX idx_shop_cat_active (category, is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS aura_species_overrides (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  cosmetic_id  VARCHAR(64) NULL,
  species_id   VARCHAR(64) NOT NULL,
  stage        TINYINT NOT NULL DEFAULT 0,
  offset_x     DECIMAL(6,3) NOT NULL DEFAULT 0.000,
  offset_y     DECIMAL(6,3) NOT NULL DEFAULT 0.000,
  scale        DECIMAL(6,3) NOT NULL DEFAULT 1.000,
  updated_at   DATETIME DEFAULT NULL,
  UNIQUE KEY uq_aura_override (cosmetic_id, species_id, stage),
  INDEX idx_aura_species (species_id, stage)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
