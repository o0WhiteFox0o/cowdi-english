# ERD-COWDI-v3.1 — Thiết kế cơ sở dữ liệu toàn hệ thống (12 chức năng × 4 bản)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | ERD — Thiết kế dữ liệu · IEEE 1016-2009 (Data Design View) |
| Chức năng | `FT-14 OPS` (chủ quản) · liên quan `LESSON`, `ECONOMY`, `PET`, `PATH`, `SCREEN`, `STORY`, `FRIENDS`, `GACHA`, `ARENA`, `PLATFORM` |
| Phiên bản · Trạng thái | 3.1 · **Review** (chờ họp nhóm chốt Q1–Q8; chỉ PO chuyển sang Approved) |
| Thay thế | [ERD-COWDI-v2.2.drawio](../_archive/superseded/ERD-COWDI-v2.2.drawio) |
| Chủ sở hữu · Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-30 · Sonny + Claude — đối chiếu commit `5664dfc`; thêm Ghi nhận học, Ví sổ cái + số dư, Pet thành bảng; phủ đủ 34 bảng |
| Bản vẽ | [ERD-COWDI-v3.1.drawio](ERD-COWDI-v3.1.drawio) (51 trang) |
| CSDL | MySQL 5.5+ / MariaDB 10.x · InnoDB · `utf8mb4_unicode_ci` (xem RK-005: không dùng kiểu `JSON`) |

> **Tài liệu này để làm gì:** bản chữ đi kèm file draw.io, để người và AI đọc được mà không cần mở bản vẽ. Mọi số liệu có nhãn **[F]** đã kiểm trong code; **[A]** là giả định; **[R]** là đề xuất. Phần DDL ở §6 là **thiết kế, chưa chạy** trên DB nào.

---

## 0. Cách đọc bản vẽ

- Trang `0` Tổng quan Pet & Ví · `0b` Danh mục chức năng & bảng · `1.x`–`12.x` từng chức năng · `13` Di trú & câu hỏi mở.
- Mỗi chức năng 4 trang: **.1 Khái niệm** (thực thể + quan hệ, không thuộc tính) · **.2 Chi tiết thực thể** (định nghĩa, ý nghĩa, quy tắc, ai được ghi) · **.3 Logic** (mô hình đích, kiểu trừu tượng) · **.4 Vật lý** (cột/khoá đọc từ migration hiện tại).
- Màu: xanh đậm = bảng mới ✦ · cam = bảng có sẵn cần sửa ✎ · xám = giữ nguyên · khung nét đứt = thuộc chức năng khác.
- `FK?` chữ đỏ / đường đỏ nét đứt = quan hệ chỉ có trong code, DB chưa có ràng buộc. `+mới` cột thêm · `✗ bỏ` cột sẽ bỏ · `→ ①` cột chuyển sang chức năng khác.

## 1. Thay đổi so với v2.2

| # | Thay đổi | Lý do |
|---|---|---|
| 1 | Thêm chức năng **① Ghi nhận học**: `lesson_attempts`, `attempt_screens`, `lesson_progress` ✦ | Nguồn sự thật cho Sữa, sao, điểm kỹ năng; thay `completed_lessons`, `lesson_scores`, `lesson_stars`, `lesson_star_paid`, `user_lesson_first_completions` |
| 2 | **② Ví** thêm `wallet_balances` ✦; `wallet_ledger` thêm `idempotency_key` (thay `uq_grant`), `balance_after`, `attempt_id`, `pet_instance_id`, `order_id`, `actor` | Khoá dòng khi chi tiêu (H5), Sữa thôi phụ thuộc `total_xp` client (H1) |
| 3 | **③ Pet** thành bảng: `pet_instances`, `pet_skill_events`, `pet_evolutions`, `pet_cosmetic_equips`, `pet_quest_progress`, `pet_memories` ✦ | Chặn client tự tạo pet (H2), tự cộng điểm (H3), ghi đè cả khối (H6) |
| 4 | Phủ đủ 34 bảng hiện có vào 12 chức năng; mỗi trang Vật lý có ô “Phát hiện trong code” | Họp nhóm rà theo chức năng |
| 5 | `npc_cast` đưa vào ⑥ Cốt truyện & NPC (đã vào main ở `1e7a407`) | Đồng bộ v2.2 |
| 6 | Lộ trình di trú D1–D5 của v2.0/v2.2 thay bằng **M0–M4 + D5** | Thứ tự mới: Ví → Ghi nhận học → Pet |

## 2. Danh mục 12 chức năng

| # | Chức năng (mã FT gợi ý) | Bảng | Trạng thái |
|---|---|---|---|
| ① | Ghi nhận học (`LESSON`) | `lesson_attempts`, `attempt_screens`, `lesson_progress` | ✦ đề xuất |
| ② | Ví (`ECONOMY`) | `wallet_ledger` ✎, `wallet_balances` ✦, `gem_orders` (D5) | [F] + ✦ |
| ③ | Pet (`PET`) | `pet_instances`, `pet_skill_events`, `pet_evolutions`, `pet_cosmetic_equips`, `pet_quest_progress`, `pet_memories` | ✦ đề xuất |
| ④ | Tài khoản & hồ sơ học (`PLATFORM`, `PATH`, `FLASHCARD`) | `users`, `user_progress` | [F], tách dần |
| ⑤ | Màn chơi (`SCREEN`) | `screen_config`, `screen_weights`, `screen_testers`, `screen_config_log`, `screen_intro`, `screen_stat_daily` | [F] |
| ⑥ | Cốt truyện & NPC (`STORY`) | `npc_cast`; `region_clears`, `passport` (JSON, thiết kế) | [F] + [S] |
| ⑦ | Bạn bè & mời bạn (`FRIENDS`) | `friendships`, `friend_reports`, `invites`, `invite_claims`, `invite_ticket_queue`, `invite_notifications`, `user_lesson_first_completions`; `friend_gifts` (Phase 3) | [F] + [S] |
| ⑧ | Gacha (`GACHA`) | `gacha_history` | [F] |
| ⑨ | Đấu trường (`ARENA`) | `arena_profiles`, `arena_matches`, `arena_clovers`, `challenges` | [F] |
| ⑩ | Cửa hàng & giữ nhịp (`ECONOMY`) | `owned_cosmetics`, `user_streak_state`, `user_contracts` | [F] |
| ⑪ | Nhắc học & phân tích (`PLATFORM`, `OPS`) | `push_subscriptions`, `study_schedules`, `daily_traffic`, `app_events` | [F] |
| ⑫ | Pet CMS & chuyển động (`PET`) | `pet_catalog`, `pet_rigs`, `pet_motion_clips`, `pet_motion_approvals`, `pet_motion_history` | [F] |

## 3. Phát hiện trong code (đối chiếu `5664dfc`)

### 3.1. Lỗ hổng Pet & Ví (mức cao)
| Mã | Vấn đề [F] | Hệ quả |
|---|---|---|
| H1 | Sữa = `total_xp` do client gửi (`server/utils/wallet.js` `getWallet`; `PUT /api/progress` lưu `GREATEST`, không giới hạn mức tăng) | Bơm Sữa vô hạn |
| H2 | `PUT /api/pet-data` chỉ kẹp `evolution`/`skills` khi pet cũ tồn tại; `instanceId` mới vào thẳng DB | Tự tạo pet C5 bất kỳ |
| H3 | Điểm kỹ năng pet do client cộng (`usePet.addSkillPoints`), server chỉ chặn giảm | Đủ điều kiện C4/C5 không cần học |
| H4 | `lessonStars`, `lessonStarPaid` do client gửi, server gộp MAX | Nhận thưởng sao không cần học |
| H5 | `getWallet` = `SELECT SUM` không `FOR UPDATE` (`buyGachaTicket`, Shop) | Bấm đồng thời → âm ví |
| H6 | Ghi đè cả khối `pet_data`; chỉ pet `starter_pull` được giữ | Có thể mất pet gacha [A] |
| H7 | 7 lý do ledger thiếu trong `LEDGER_REASONS`: `arena_clover`, `arena_match`, `arena_weekly_chest`, `buy_cosmetic`, `gacha_pull`, `gacha_duplicate`, `gacha_ticket_purchase` | Không dùng làm whitelist được |

### 3.2. Phát hiện theo chức năng
| Mã | Chức năng | Vấn đề [F] |
|---|---|---|
| A1 | ④ | `pet_data` khai báo kiểu `JSON` trong `schema.sql` — trái RK-005 (MySQL < 5.6.5) |
| A2 | ④⑧ | `user_progress.streak_shields` được gacha đọc/ghi nhưng **không migration nào tạo cột** |
| A3 | ④ | `lesson_stars`, `lesson_star_paid`, `recent_intros` chỉ tạo qua script, SQL để dạng chú thích |
| A4 | ④⑩ | Index trùng: `users` (UNIQUE + INDEX google_sub, email), `user_progress` (UNIQUE + idx user_id), `user_streak_state` (PK + idx user_id) |
| A5 | ④⑦ | `nickname` ở 2 nơi (`users`, `user_progress`) |
| A6 | ④ | `last_active_date`, `daily_date` là VARCHAR |
| S1–S4 | ⑤ | 6 bảng `screen_*` không FK; cột người dùng kiểu INT có dấu; `screen_config_log.target` chuỗi tự do; lịch sử trộn phình trong `user_progress` |
| T1 | ⑥ | `npc_cast.updated_by` chưa có FK; `region_clears`, `passport` chưa có trong code |
| F1–F4 | ⑦ | `invite_claims` không FK; thông tin nhận lời mời ở 2 nơi; chưa có UI xử lý `friend_reports`; `friend_gifts` chưa tạo |
| G1–G4 | ⑧ | `gacha_history` không FK; `HISTORY_LIMIT` 100 cắt lịch sử; `reward_id` chuỗi tự do |
| R1–R3 | ⑨ | `arena_matches`, `arena_clovers` không FK, `challenges` thiếu FK opponent/winner; vé đấu là cột còn vé gacha nằm trong ví; thống kê đấu ở 2 nơi |
| K1–K3 | ⑩ | 3 bảng kinh tế v2 không FK; không chặn 2 hợp đồng active; chuỗi ngày ở 2 nơi |
| O1–O2 | ⑪ | `app_events` không FK, không thời hạn lưu; cờ push ở `user_progress`, lịch ở `study_schedules` |
| C1–C2 | ⑫ | 5 bảng Pet CMS không FK, khoá chuỗi `pet_stage`; 2 nguồn loài (`pets.js`, `pet_catalog`) |

**Tổng:** 21/32 bảng có cột trỏ tới `users` nhưng thiếu FK ở ít nhất 1 cột.

## 4. Ma trận quyền ghi

| Dữ liệu | Hiện trạng | Đề xuất |
|---|---|---|
| Sữa (số dư) | Client (`total_xp`) | Server, chỉ qua `postLedger()` |
| Gem, đá, mảnh đá, vé gacha | Server | Server, chỉ qua `postLedger()` |
| Sao, bài đã qua, điểm cao nhất | Client | Server tính từ lượt học |
| Tạo pet mới | Client và server | Server (khởi đầu, gacha, sự kiện, admin) |
| Cấp tiến hoá | Server | Server |
| Điểm Nghe/Nói/Đọc/Viết | Client | Server từ lượt học |
| Tên pet, pet đang dẫn, đồ đang mặc | Client (ghi cả khối) | Client qua API riêng từng việc |
| SRS, nhật ký ngày, nhiệm vụ ngày | Client | Giữ JSON |

## 5. Quy tắc dữ liệu chính

- **BR-L1** Client chỉ gửi kết quả màn; sao, Sữa, đạt/không, lần đầu do server tính bằng `computeLessonResult()` / `lessonMilk()` (`shared/lesson-stars.js`).
- **BR-L3** Kiểm tra hợp lý: đúng ≤ tổng, đủ 6 màn + boss, thời lượng tối thiểu, tối đa N lượt có thưởng/bài/ngày (Q4).
- **BR-W1** Chỉ một hàm ghi ví `postLedger(conn, entries[])`. **BR-W2** Chi tiêu: `SELECT … FROM wallet_balances … FOR UPDATE` → kiểm → ghi bút toán → cập nhật số dư → commit; khoá theo thứ tự milk → gem → stone. **BR-W3** Bút toán không UPDATE/DELETE; sửa bằng `reversal`.
- **BR-P1** Chỉ server tạo pet. **BR-P2** Cấp chỉ đổi qua API tiến hoá trong 1 transaction. **BR-P3** Điểm kỹ năng chỉ tăng qua `pet_skill_events`. **BR-P4** Đúng 1 pet đang dẫn: `active_flag` 1/NULL + UNIQUE `(user_id, active_flag)`.
- **Chung:** bảng mới phải có FK `user_id INT UNSIGNED → users(id)`; cột mới phải có file migration trong `server/db/` (không để dạng chú thích, không ALTER rải rác trong code).

## 6. DDL đề xuất (Draft — chưa chạy)

```sql
CREATE TABLE lesson_attempts (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED NOT NULL,
  client_attempt_id VARCHAR(40) NOT NULL,
  lesson_id         VARCHAR(64) NOT NULL,
  unit_id           VARCHAR(32) NOT NULL,
  learner_group     VARCHAR(16) NOT NULL,
  pet_instance_id   BIGINT UNSIGNED NULL,
  started_at        DATETIME NOT NULL,
  finished_at       DATETIME NOT NULL,
  duration_sec      SMALLINT UNSIGNED NOT NULL,
  boss_correct      TINYINT UNSIGNED NOT NULL,
  boss_total        TINYINT UNSIGNED NOT NULL,
  score_pct         TINYINT UNSIGNED NOT NULL,
  stars             TINYINT UNSIGNED NOT NULL DEFAULT 0,
  passed            TINYINT(1) NOT NULL DEFAULT 0,
  is_first_pass     TINYINT(1) NOT NULL DEFAULT 0,
  status            ENUM('rewarded','no_reward','rejected') NOT NULL,
  reject_reason     VARCHAR(40) NULL,
  client_version    VARCHAR(16) NULL,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attempt_client (user_id, client_attempt_id),
  KEY idx_attempt_user_time (user_id, created_at),
  KEY idx_attempt_lesson (lesson_id, created_at),
  CONSTRAINT fk_attempt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_attempt_pet  FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE attempt_screens (
  attempt_id        BIGINT UNSIGNED NOT NULL,
  slot              TINYINT UNSIGNED NOT NULL,
  screen_code       VARCHAR(16) NOT NULL,
  tier              ENUM('friendly','focus','boss') NOT NULL,
  skill             ENUM('listening','speaking','reading','writing','mixed') NOT NULL,
  first_try_correct TINYINT UNSIGNED NOT NULL DEFAULT 0,
  total             TINYINT UNSIGNED NOT NULL DEFAULT 0,
  duration_sec      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  skipped           TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (attempt_id, slot),
  KEY idx_screen_code (screen_code),
  CONSTRAINT fk_screen_attempt FOREIGN KEY (attempt_id) REFERENCES lesson_attempts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lesson_progress (
  user_id           INT UNSIGNED NOT NULL,
  lesson_id         VARCHAR(64) NOT NULL,
  unit_id           VARCHAR(32) NOT NULL,
  best_score_pct    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  best_stars        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  stars_paid        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  attempts_count    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  first_passed_at   DATETIME NULL,
  first_passed_date DATE NULL COMMENT 'giờ Asia/Ho_Chi_Minh',
  last_attempt_id   BIGINT UNSIGNED NULL,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, lesson_id),
  KEY idx_progress_first (user_id, first_passed_date),
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_last FOREIGN KEY (last_attempt_id) REFERENCES lesson_attempts(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE wallet_balances (
  user_id         INT UNSIGNED NOT NULL,
  currency        ENUM('milk','gem','stone','stone_shard','gacha_ticket') NOT NULL,
  balance         INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'UNSIGNED + strict mode: chi quá số dư sẽ lỗi',
  lifetime_earned INT UNSIGNED NOT NULL DEFAULT 0,
  version         INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, currency),
  CONSTRAINT fk_balance_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sửa wallet_ledger hiện có (chạy sau khi tạo lesson_attempts, pet_instances)
ALTER TABLE wallet_ledger
  ADD COLUMN idempotency_key VARCHAR(96) NULL AFTER reason,
  ADD COLUMN balance_after   INT UNSIGNED NULL AFTER amount,
  ADD COLUMN attempt_id      BIGINT UNSIGNED NULL,
  ADD COLUMN pet_instance_id BIGINT UNSIGNED NULL,
  ADD COLUMN order_id        BIGINT UNSIGNED NULL,
  ADD COLUMN actor ENUM('system','user','admin') NOT NULL DEFAULT 'system';

UPDATE wallet_ledger
   SET idempotency_key = CONCAT(reason, ':', currency, ':', COALESCE(ref_id, CONCAT('row', id)))
 WHERE idempotency_key IS NULL;

ALTER TABLE wallet_ledger
  MODIFY idempotency_key VARCHAR(96) NOT NULL,
  ADD UNIQUE KEY uq_ledger_idem (user_id, idempotency_key),
  DROP INDEX uq_grant,
  ADD KEY idx_ledger_attempt (attempt_id),
  ADD KEY idx_ledger_pet (pet_instance_id),
  ADD CONSTRAINT fk_ledger_attempt FOREIGN KEY (attempt_id) REFERENCES lesson_attempts(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_ledger_pet FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE SET NULL;

-- D5, chưa tạo: gem_orders (order_id FK thêm cùng lúc)

CREATE TABLE pet_instances (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  public_id       VARCHAR(48) NOT NULL COMMENT 'instanceId cũ',
  species_id      VARCHAR(40) NOT NULL,
  custom_name     VARCHAR(20) NULL,
  stage           TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0..4 = C1..C5',
  skill_listening INT UNSIGNED NOT NULL DEFAULT 0,
  skill_speaking  INT UNSIGNED NOT NULL DEFAULT 0,
  skill_reading   INT UNSIGNED NOT NULL DEFAULT 0,
  skill_writing   INT UNSIGNED NOT NULL DEFAULT 0,
  active_flag     TINYINT(1) NULL COMMENT '1 = đang dẫn, NULL = không',
  source          ENUM('starter','starter_pull','gacha','event','admin','legacy') NOT NULL,
  source_ref      VARCHAR(64) NULL,
  version         INT UNSIGNED NOT NULL DEFAULT 0,
  unlocked_at     DATETIME NOT NULL,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pet_public (user_id, public_id),
  UNIQUE KEY uq_pet_active (user_id, active_flag),
  KEY idx_pet_species_stage (species_id, stage),
  CONSTRAINT fk_pet_user    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_pet_species FOREIGN KEY (species_id) REFERENCES pet_catalog(pet_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pet_skill_events (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pet_instance_id BIGINT UNSIGNED NOT NULL,
  user_id         INT UNSIGNED NOT NULL,
  skill           ENUM('listening','speaking','reading','writing') NOT NULL,
  points          SMALLINT NOT NULL,
  source          ENUM('lesson','arena','minigame','practice','admin','migration') NOT NULL,
  attempt_id      BIGINT UNSIGNED NULL,
  idempotency_key VARCHAR(96) NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_skill_idem (pet_instance_id, idempotency_key),
  KEY idx_skill_user_time (user_id, created_at),
  CONSTRAINT fk_skill_pet     FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE CASCADE,
  CONSTRAINT fk_skill_attempt FOREIGN KEY (attempt_id) REFERENCES lesson_attempts(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pet_evolutions (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pet_instance_id BIGINT UNSIGNED NOT NULL,
  from_stage      TINYINT UNSIGNED NOT NULL,
  to_stage        TINYINT UNSIGNED NOT NULL,
  cost_milk       INT UNSIGNED NOT NULL DEFAULT 0,
  cost_gem        SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  cost_stone      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  snap_listening  INT UNSIGNED NOT NULL,
  snap_speaking   INT UNSIGNED NOT NULL,
  snap_reading    INT UNSIGNED NOT NULL,
  snap_writing    INT UNSIGNED NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_evo_stage (pet_instance_id, to_stage),
  CONSTRAINT fk_evo_pet FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pet_cosmetic_equips (
  pet_instance_id   BIGINT UNSIGNED NOT NULL,
  slot              ENUM('hat','outfit','room','effect') NOT NULL,
  owned_cosmetic_id BIGINT UNSIGNED NOT NULL,
  equipped_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (pet_instance_id, slot),
  CONSTRAINT fk_equip_pet   FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE CASCADE,
  CONSTRAINT fk_equip_owned FOREIGN KEY (owned_cosmetic_id) REFERENCES owned_cosmetics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pet_quest_progress (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pet_instance_id BIGINT UNSIGNED NOT NULL,
  quest_id        VARCHAR(40) NOT NULL,
  region_id       VARCHAR(40) NULL,
  step            TINYINT UNSIGNED NOT NULL DEFAULT 0,
  status          ENUM('active','done','abandoned') NOT NULL DEFAULT 'active',
  started_at      DATETIME NOT NULL,
  completed_at    DATETIME NULL,
  UNIQUE KEY uq_quest (pet_instance_id, quest_id),
  CONSTRAINT fk_quest_pet FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pet_memories (
  pet_instance_id   BIGINT UNSIGNED NOT NULL,
  memory_id         VARCHAR(40) NOT NULL,
  source_attempt_id BIGINT UNSIGNED NULL,
  unlocked_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (pet_instance_id, memory_id),
  CONSTRAINT fk_memory_pet FOREIGN KEY (pet_instance_id) REFERENCES pet_instances(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Liên kết trận đấu (giữ snapshot JSON cũ)
ALTER TABLE arena_matches
  ADD COLUMN challenger_pet_id BIGINT UNSIGNED NULL,
  ADD COLUMN opponent_pet_id   BIGINT UNSIGNED NULL,
  ADD CONSTRAINT fk_am_cpet FOREIGN KEY (challenger_pet_id) REFERENCES pet_instances(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_am_opet FOREIGN KEY (opponent_pet_id)   REFERENCES pet_instances(id) ON DELETE SET NULL;
```

## 7. Lộ trình di trú

| Bước | Việc | Đóng | Điều kiện vào |
|---|---|---|---|
| M0 | Seed đủ loài `pets.js` → `pet_catalog`; bổ sung 7 lý do `LEDGER_REASONS`; dọn orphan + thêm FK cho các bảng ở §3.2; migration cho `streak_shields`; bỏ index trùng; `pet_data` → LONGTEXT | H7, A1–A4 | — |
| M1 | Ví: `wallet_balances`, dòng `migration:opening:milk` = `total_xp`, `postLedger()`, `PUT /api/progress` bỏ `totalXP` | H1, H5 | M0 |
| M2 | Ghi nhận học: 3 bảng, backfill `lesson_progress`, `POST /api/lessons/:id/attempts` | H4 | M1 |
| M3 | Pet: script di trú `pet_data.collection` → `pet_instances`; viết lại evolve/gacha/starter/cosmetics; `PUT /api/pet-data` bỏ `collection` | H2, H3, H6 | M2 · chốt Q1 |
| M4 | Dọn trùng nguồn và cột cũ sau 1 bản phát hành ổn định + đối soát 7 ngày | A5, K3, R3… | M3 |
| D5 | `gem_orders` + cổng thanh toán | — | M1–M3 |

GET API giữ nguyên hình dạng JSON cũ (dựng lại từ bảng mới); mỗi bước ghi song song JSON cũ trong 1 bản phát hành để rollback.

## 8. Câu hỏi cần PO chốt

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | 1 tài khoản Google dùng cho nhiều con? | Tạm giữ `user_id`; chốt trước M3 |
| Q2 | Bỏ hẳn chỉ số nhu cầu pet? | Bỏ |
| Q3 | `pet_catalog` là nguồn duy nhất cho loài? | Có, `pets.js` chỉ là seed |
| Q4 | Làm lại 1 bài được thưởng Sữa tối đa mấy lượt/ngày? | 3 |
| Q5 | Đấu trường cộng điểm kỹ năng? | Không (đã chốt D15) |
| Q6 | Gộp Duel cũ (`challenges`) vào Đấu trường? | Chờ họp |
| Q7 | Vé Đấu trường thành tiền tệ trong ví? | Chờ họp |
| Q8 | Thời hạn lưu `app_events`? | 180 ngày |

## 9. Lịch sử phiên bản

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 1.0 | — | 7 bảng + kế hoạch Gem |
| 2.0 | 24/11/2026 | 16 bảng thật, Economy v2, Pet CMS, lộ trình D1–D5 |
| 2.2 | 29/11/2026 | Thêm `npc_cast`, đá dùng chung, Đấu trường lấy câu từ kho chung |
| 3.0 | 29/11/2026 | Thiết kế nền Pet & Ví (① ② ③ × 4 bản) |
| 3.1 | 30/11/2026 | Phủ đủ 12 chức năng × 4 bản (51 trang), phát hiện theo chức năng, lộ trình M0–M4 |
