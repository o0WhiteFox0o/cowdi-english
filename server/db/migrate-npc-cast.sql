-- ============================================================
--  Cowdi English – Dàn nhân vật NPC quản lý động (STD-STORY-VOICE v1.1 §4)
--  Chạy: mysql -u <user> -p <db_name> < server/db/migrate-npc-cast.sql
--  Tương thích MySQL 5.5+ / MariaDB 10.x. Idempotent, không xoá dữ liệu.
--  Mỗi dòng ghi đè giá trị mặc định trong shared/human-cast.js theo mã vai (npc_id).
--  Vai gốc (mai, minh, lan, tom, khoa, ong_tu): xoá dòng = trả về mặc định.
-- ============================================================

CREATE TABLE IF NOT EXISTS npc_cast (
  npc_id      VARCHAR(32)  NOT NULL PRIMARY KEY COMMENT 'Ma vai co dinh, vd tom, ong_tu',
  title_vi    VARCHAR(20)  NOT NULL DEFAULT '' COMMENT 'Xung ho: thay, co, anh, chi, ong, ba',
  name_vi     VARCHAR(40)  NOT NULL,
  title_en    VARCHAR(10)  NOT NULL DEFAULT '' COMMENT 'Mr., Ms.',
  name_en     VARCHAR(40)  NOT NULL,
  role_vi     VARCHAR(200) NOT NULL DEFAULT '',
  member_vi   VARCHAR(80)  NOT NULL DEFAULT '' COMMENT 'Thanh vien nhom dong vai (noi bo)',
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  updated_by  INT UNSIGNED NULL,
  created_at  DATETIME     DEFAULT NULL,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Thầy giáo lớp Minh: thầy Sơn (29/11/2026). Không ghi đè nếu admin đã sửa.
INSERT IGNORE INTO npc_cast (npc_id, title_vi, name_vi, title_en, name_en, role_vi, member_vi, created_at)
VALUES ('tom', 'thầy', 'Sơn', 'Mr.', 'Son', 'giáo viên tiếng Anh ở trường Minh và Lan', 'Sonny', NOW());
