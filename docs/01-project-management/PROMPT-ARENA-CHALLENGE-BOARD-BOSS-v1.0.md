# PROMPT-ARENA-CHALLENGE-BOARD-BOSS — Lệnh giao Antigravity triển khai Sảnh Đấu trường 3 Đối thủ (OMG3Q) & Đánh Boss

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROMPT — Lệnh giao việc cho Antigravity · ISO/IEC/IEEE 12207 |
| Chức năng | `FT-10 ARENA` — Đấu trường & Duel |
| Phiên bản · Trạng thái | `1.0` · Approved |
| Chủ sở hữu | Trần Trọng Phúc · Sonny (PO) |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-12-04 · Antigravity — tạo prompt thực thi trọn gói theo `PROC-ARENA-CHALLENGE-BOARD-v1.0.md` |
| Tài liệu nguồn | [PROC-ARENA-CHALLENGE-BOARD-v1.0.md](../02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md) · [SRS-ARENA-PVP-RULES-v1.0.md](../02-requirements/SRS-ARENA-PVP-RULES-v1.0.md) · [SDD-ECONOMY-BATTLE-v2.1.md](../04-design/SDD-ECONOMY-BATTLE-v2.1.md) · [TASK.md](../../TASK.md) |

> **Cách dùng:** Dán toàn bộ nội dung từ đường kẻ `---` trở xuống vào phiên Antigravity mới (hoặc gõ: *"Đọc và thực hiện đúng theo `docs/01-project-management/PROMPT-ARENA-CHALLENGE-BOARD-BOSS-v1.0.md`"*).
> Trước khi dán, bạn có thể sửa nhanh 4 dòng cấu hình mặc định ở mục **Cấu hình đã chốt (Q1–Q4)** nếu muốn đổi phương án.

---

Đọc trước theo thứ tự:
1. `.agents/rules/kinh-te-v2.md`
2. `TASK.md`
3. `docs/02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md`
4. `docs/02-requirements/SRS-ARENA-PVP-RULES-v1.0.md`
5. `docs/04-design/SDD-ECONOMY-BATTLE-v2.1.md`
6. `docs/05-implementation/safe-release/STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md` (lưu ý quy tắc không lộ `users.display_name`, chỉ dùng `nickname`, server là nguồn sự thật).

## Mục tiêu

Nâng cấp Sảnh Đấu trường (`/duel`) theo đúng quy trình tại `docs/02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md`:
1. **Ẩn hoàn toàn phần `⚔️ Ghép cặp`** (và khối chờ ghép 15s / bộ đếm hàng đợi) khỏi giao diện `/duel`. **Không xoá** code, route hay socket matchmaking cũ — chỉ ẩn sau cờ cấu hình để có thể bật lại khi cần.
2. **Thay khu vực `👥 Mời bạn đấu trực tiếp` bằng Bảng Thách đấu 3 Đối thủ ngẫu nhiên từ CSDL (kiểu OMG3Q):**
   - Vừa vào `/duel` là hiển thị ngay **3 đối thủ ngẫu nhiên từ CSDL** (`users` + `arena_profiles` + `user_progress.pet_data`).
   - Người chơi chọn **1 trong 3** để vào chiến đấu ngay lập tức (bất đồng bộ, server điều khiển AI theo bậc LP và dùng đúng chỉ số pet thật của đối thủ).
   - Có nút **🔄 Làm mới đối thủ**, giới hạn **tối đa 5 lần/ngày** (reset `00:00` giờ Việt Nam `Asia/Ho_Chi_Minh`, lưu & kiểm soát trên server trong DB; F5 tải lại trang không tự đổi đối thủ).
3. **Đổi nút `🤖 Luyện tập AI` thành chế độ `👹 Đánh Boss Nguyên tố` theo Cách B (Mốc sát thương 30% · 60% · 100%):**
   - `0 vé · 0 LP`, xoay vòng **7 Boss nguyên tố theo 7 ngày trong tuần** (tái sử dụng hình dạng C5 + Hào quang của 7 pet sẵn có: `draco`, `flippy`, `leafy`, `leo`, `storm`, `shadow`, `prisma`).
   - Chọn tự do 1 trong 3 cấp độ: **🟢 Thường (`normal`)**, **🟠 Tinh Anh (`elite`)**, **🔴 Huyền Thoại (`legendary`)**.
   - Thanh máu Boss có **3 mốc sát thương `30% / 60% / 100%`**; nhận thưởng **phần bù theo ngày** qua `wallet_ledger` (`reason = 'arena_boss'`), trần cứng tối đa **`40 Sữa + 2 Mảnh đá / ngày`** (tự gộp `10 Mảnh đá = 1 Đá nguyên tố`); sau khi đạt trần vẫn đánh tập luyện thoải mái `0 thưởng`.

## Cấu hình đã chốt (Q1–Q4)

> Nếu người dùng không đổi lại các mục sau, làm theo đúng giá trị này:
- **Q1 (Mức thưởng Bảng 3 đối thủ):** `bot` (50% — `+2 Sữa/câu đúng`, thắng `+4 Sữa`, LP `+10 / +3 / −6`). *(Đặt trong `ARENA_CONFIG.CHALLENGE_BOARD.REWARD_MODE` để đổi sang `'ranked'` 100% chỉ bằng 1 dòng nếu cần).*
- **Q2 (Sau khi đánh xong 1 trong 3 đối thủ):** `AUTO_REFRESH_AFTER_MATCH = true` — tự động làm mới miễn phí ra 3 đối thủ mới, **không trừ** vào 5 lượt làm mới/ngày.
- **Q3 (Phạm vi người dùng):** Mở Bảng 3 đối thủ & Đánh Boss cho **mọi người chơi đã đăng nhập** (vì đây là đấu bất đồng bộ với AI/bản sao, không vi phạm Safe Release khóa real-time PvP).
- **Q4 (Trang Bạn bè `FriendsPage` / `FriendPetPage`):** **Giữ nguyên** nút *Đấu Bản sao số bạn bè*.

## Quy tắc kiến trúc & An toàn (Bắt buộc)

1. **Khảo sát & Gửi kế hoạch trước khi sửa code:** Đọc các file liên quan, trình bày kế hoạch ngắn (danh sách file sửa/thêm, migration DB, rủi ro) và chờ người dùng xác nhận **"ok"** rồi mới viết code (theo `.agents/rules/kinh-te-v2.md`).
2. **Server-Authoritative:** Mọi giao dịch Sữa, Mảnh đá (`stone_shard`), Đá (`stone`), Vé đấu và LP đi qua `wallet_ledger` / transaction DB trên server. Không tin chỉ số pet, thời gian hay lượt làm mới từ client.
3. **Chống rò rỉ PII (`AT-11` / Safe Release):** Mọi API trả danh sách 3 đối thủ tuyệt đối **không** trả `users.display_name` (tên thật Google), `email`, `google_sub`, IP hay số dư ví. Chỉ dùng `nickname` (fallback `"Người chơi Cowdi"`).
4. **Hằng số tập trung:** Không hard-code số cân bằng trong logic; đặt toàn bộ cấu hình trong `shared/game-config.js`.
5. **MySQL 5.6+ & Idempotent:** Migration chạy lại nhiều lần không lỗi, không dùng cú pháp chỉ có ở MySQL 8+ (như `ADD COLUMN IF NOT EXISTS` hay kiểu `JSON` nếu schema dự án dùng `TEXT`/`MEDIUMTEXT`), không xoá dữ liệu người dùng.
6. **Không push, không deploy, không chạy `deploy.ps1`, không xoá DB.**

---

## Kế hoạch thực hiện chi tiết (6 Bước)

### Bước 1 — Cấu hình dùng chung & Cờ tính năng
1. `shared/game-config.js`:
   - Bổ sung `'arena_boss'` vào `LEDGER_REASONS`.
   - Bổ sung `ARENA_CONFIG.CHALLENGE_BOARD`:
     - `SLOTS: 3`, `DAILY_REFRESH_LIMIT: 5`, `LP_WINDOW: 150`, `LP_WINDOW_FALLBACK: 300`, `MAX_STAGE_DIFF: 1`, `CANDIDATE_POOL_LIMIT: 60`, `AUTO_REFRESH_AFTER_MATCH: true`, `REWARD_MODE: 'bot'`.
   - Bổ sung `ARENA_CONFIG.BOSS`:
     - `DAILY_SCHEDULE`: 7 mục tương ứng Chủ nhật (`0`) → Thứ 7 (`6`):
       - `0`: `boss_sun_light` (`prisma`, `light`, *"Prisma Tinh Tú"*)
       - `1`: `boss_mon_fire` (`draco`, `fire`, *"Draco Bạo Lửa"*)
       - `2`: `boss_tue_water` (`flippy`, `water`, *"Flippy Đại Dương"*)
       - `3`: `boss_wed_wood` (`leafy`, `wood`, *"Leafy Cổ Thụ"*)
       - `4`: `boss_thu_metal` (`leo`, `metal`, *"Leo Hoàng Kim"*)
       - `5`: `boss_fri_thunder` (`storm`, `thunder`, *"Storm Lôi Thần"*)
       - `6`: `boss_sat_dark` (`shadow`, `dark`, *"Shadow Hắc Ám"*)
     - `TIERS`:
       - `normal`: `labelVi: 'Thường'`, `evolution: 1`, `maxHp: 160`, `accuracy: 0.55`, mốc `30%: 5 Sữa`, `60%: 10 Sữa`, `100%: 15 Sữa`.
       - `elite`: `labelVi: 'Tinh Anh'`, `evolution: 3`, `maxHp: 300`, `accuracy: 0.70`, mốc `30%: 10 Sữa`, `60%: 18 Sữa`, `100%: 25 Sữa + 1 Mảnh đá`.
       - `legendary`: `labelVi: 'Huyền Thoại'`, `evolution: 4`, `maxHp: 460`, `accuracy: 0.82`, mốc `30%: 15 Sữa`, `60%: 25 Sữa + 1 Mảnh đá`, `100%: 40 Sữa + 2 Mảnh đá`.
     - `EXHAUSTED_DAMAGE_MULT: 0.70`, `STOP_ON_BOSS_DEFEAT: true`, `MAX_DAILY_MILK: 40`, `MAX_DAILY_SHARDS: 2`.
2. `shared/feature-flags.js`:
   - Giữ nguyên `pvp: true` (fail-closed).
   - Bổ sung cờ rõ ràng `ARENA_SHOW_MATCHMAKING_UI = false` (hoặc đặt trong `ARENA_CONFIG.SHOW_MATCHMAKING_UI = false`) để ẩn hoàn toàn nút Ghép cặp trên UI `DuelPage.jsx` mà không xoá code matchmaking cũ.

### Bước 2 — Migration cơ sở dữ liệu (MySQL 5.6+)
1. Tạo `server/migrations/migrate-v2-arena-challenge-board.sql`:
   - `CREATE TABLE IF NOT EXISTS arena_challenge_boards` (`user_id INT NOT NULL PRIMARY KEY`, `refresh_date DATE NOT NULL`, `refresh_count TINYINT UNSIGNED NOT NULL DEFAULT 0`, `slots_json MEDIUMTEXT NOT NULL`, `needs_refresh TINYINT(1) NOT NULL DEFAULT 0`, `updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`, `KEY idx_arena_board_date (refresh_date)`).
   - `CREATE TABLE IF NOT EXISTS arena_boss_daily` (`user_id INT NOT NULL`, `boss_date DATE NOT NULL`, `boss_id VARCHAR(40) NOT NULL`, `claimed_milk INT UNSIGNED NOT NULL DEFAULT 0`, `claimed_shards INT UNSIGNED NOT NULL DEFAULT 0`, `best_tier VARCHAR(16) DEFAULT NULL`, `best_damage_pct TINYINT UNSIGNED NOT NULL DEFAULT 0`, `best_damage_raw INT UNSIGNED NOT NULL DEFAULT 0`, `attempts INT UNSIGNED NOT NULL DEFAULT 0`, `updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`, `PRIMARY KEY (user_id, boss_date)`).
2. Bổ sung helper đảm bảo schema idempotent (kiểm tra `information_schema.COLUMNS` giống `ensureArenaMatchSchema`) để thêm cột `boss_tier VARCHAR(16) DEFAULT NULL`, `boss_damage_pct TINYINT UNSIGNED DEFAULT NULL` (và bảo đảm cột `mode` của `arena_matches` nhận được `'challenge_board'` và `'boss'`).

### Bước 3 — Backend Services
1. Tạo `server/utils/arena-challenge-board.js`:
   - `getOrInitChallengeBoard(userId, { petInstanceId }, db)`:
     - Kiểm tra dòng của `userId` trong `arena_challenge_boards` theo ngày VN (`Asia/Ho_Chi_Minh`).
     - Nếu chưa có, sang ngày mới (reset `refresh_count = 0`), hoặc `needs_refresh = 1` → sinh mới 3 đối thủ và lưu DB.
     - Nếu đã có bảng hợp lệ hôm nay → trả đúng 3 đối thủ đã lưu (kèm làm giàu `dailyMatchesPlayed` thực tế) để F5 không đổi đối thủ.
   - Thuật toán chọn 3 đối thủ ngẫu nhiên từ CSDL (không dùng `ORDER BY RAND()` toàn bảng):
     - Loại trừ: chính mình, người bị `blocked` hai chiều trong `friendships`, tài khoản chưa có pet hợp lệ, đối thủ đã đủ `>= 2` trận có thưởng hôm nay (2 chiều).
     - Tầng 1: Lấy tối đa `60` ứng viên gần LP (`±150`) và `|evo_A - evo_B| <= 1`, ưu tiên loại 3 `user_id` bảng trước, trộn Fisher-Yates chọn 3 người phân biệt.
     - Tầng 2: Nếu thiếu, nới `±300 LP` rồi bỏ lọc LP/evo để bù từ người thật trong CSDL.
     - Tầng 3: Nếu CSDL vẫn `< 3` người hợp lệ, bù bằng `generateAiBotOpponent` (`isAiFiller: true`) để luôn đủ 3 thẻ.
     - Sắp 3 thẻ tăng dần theo `powerScore` / `lp`, gắn `isFriend: true` nếu đang là bạn bè `accepted`, **chỉ dùng `nickname`** (tuyệt đối không rò `users.display_name`).
   - `refreshChallengeBoard(userId, { petInstanceId }, db)`:
     - Transaction + `SELECT ... FOR UPDATE` trên `arena_challenge_boards`.
     - Kiểm tra `refresh_count < 5` (nếu sang ngày VN mới thì reset về 0 trước). Hết lượt → rollback và ném lỗi `400` (`code: 'daily_refresh_limit'`).
     - Sinh 3 đối thủ mới (tránh trùng 3 `user_id` cũ nếu còn đủ ứng viên), tăng `refresh_count += 1`, trả kết quả.
   - `validateBoardSelection(userId, { slotIndex, opponentId }, db)` & `markBoardNeedsAutoRefresh(userId, db)`.
2. Tạo `server/utils/arena-boss.js`:
   - `getDailyBossConfig(nowMs)`: trả Boss hệ của ngày hôm nay theo thứ giờ VN + danh sách hệ khắc chế (`×1.2`).
   - `buildBossSnapshot(bossConfig, bossTier)`: tạo snapshot Boss chuẩn (đúng `speciesId`, `evolution`, `element`, `group`, `rarity`, kỹ năng tương ứng và ghi đè `maxHp` theo `ARENA_CONFIG.BOSS.TIERS[bossTier].maxHp`).
   - `getBossDailyStatus(userId, db)`: trả Boss hôm nay, 3 cấp độ kèm bảng mốc `30% / 60% / 100%`, tiến độ đã nhận hôm nay (`claimedMilk`, `claimedShards`, `bestTier`, `bestDamagePct`, `bestDamageRaw`, `attempts`).
   - `calculateBossMilestones(bossTier, damagePct)`: trả mốc đạt được (`0 | 30 | 60 | 100`) và `(targetMilk, targetShards)`.
   - `settleBossDailyReward(userId, { bossId, bossTier, damageRaw, damagePct }, conn)`:
     - Lock dòng `(user_id, boss_date)` trong `arena_boss_daily` bằng `FOR UPDATE` (hoặc `INSERT ... ON DUPLICATE KEY UPDATE` trước rồi `FOR UPDATE`).
     - Tính phần bù: `deltaMilk = Math.max(0, Math.min(MAX_DAILY_MILK, targetMilk) - claimed_milk)` và `deltaShards = Math.max(0, Math.min(MAX_DAILY_SHARDS, targetShards) - claimed_shards)`.
     - Cộng Sữa qua `grantMilkLedger(..., reason = 'arena_boss')` và cộng Mảnh đá (`stone_shard`, tự động gộp `10 mảnh = 1 Đá` qua hàm wallet hiện có) trong cùng transaction.
     - Cập nhật `claimed_milk`, `claimed_shards`, `best_tier`, `best_damage_pct`, `best_damage_raw`, `attempts = attempts + 1`.
3. Cập nhật `server/utils/arena-match-service.js`:
   - Mở rộng `startArenaMatch` hỗ trợ `mode = 'challenge_board'` và `mode = 'boss'`:
     - `challenge_board`: xác minh `validateBoardSelection`, đọc lại pet thật của 2 bên từ DB (hoặc AI filler đã chốt), kiểm tra vé (khi `ticketsEnforced()`), kiểm tra `< 2` trận/ngày với đối thủ thật, tạo trận 10 câu.
     - `boss`: `hasTicket = false`, không trừ vé, không kiểm tra giới hạn 2 trận/ngày, dựng Boss bằng `buildBossSnapshot`, sinh 10 câu hỏi + đáp án AI theo `ARENA_CONFIG.BOSS.TIERS[bossTier].accuracy`.
   - Mở rộng `answerArenaMatch` cho `mode = 'boss'`:
     - Khi HP người chơi chạm `0`, không kết thúc trận mà áp dụng `EXHAUSTED_DAMAGE_MULT` (`0.70`) cho sát thương người chơi gây lên Boss ở các lượt sau (`isExhausted = true`).
     - Theo dõi `totalDamageToBoss` (tính từ tổng sát thương gây lên Boss / `bossMaxHp - bossHp`), tính `bossDamagePct` (`0..100`) và danh sách mốc vừa đạt (`reachedMilestones`).
     - Nếu `bossHp <= 0` và `STOP_ON_BOSS_DEFEAT === true` → đánh dấu `bossDefeated = true` để client có thể gọi `/finish` chốt hạ gục ngay.
   - Mở rộng `finishArenaMatch`:
     - `challenge_board`: thưởng theo `ARENA_CONFIG.CHALLENGE_BOARD.REWARD_MODE` (`'bot'` = 50% hoặc `'ranked'` = 100%), cập nhật LP & Rương tuần, gọi `markBoardNeedsAutoRefresh(userId)` nếu `AUTO_REFRESH_AFTER_MATCH === true`.
     - `boss`: `0 LP`, `0 wins_this_week`, gọi `settleBossDailyReward`, lưu `boss_tier` & `boss_damage_pct` vào `arena_matches`, trả payload đầy đủ (mốc đạt, quà bù vừa nhận, tổng đã nhận hôm nay, kỷ lục sát thương, trạng thái luyện tập nếu hết quà ngày).

### Bước 4 — API Routes (`server/routes/arena.js`)
- `GET /api/arena/challenge-board` (`requireAuth`)
- `POST /api/arena/challenge-board/refresh` (`requireAuth`, `userRateLimit('board_refresh', 1, 1000)`)
- `GET /api/arena/boss/status` (`requireAuth`)
- Cho phép `POST /api/arena/match/start` nhận thêm `slotIndex`, `opponentId` (cho `mode = 'challenge_board'`) và `bossTier` (cho `mode = 'boss'`).

### Bước 5 — Giao diện Client (`src/features/duel/DuelPage.jsx`, `src/styles/arena.css`)
1. **Ẩn hoàn toàn nút `⚔️ Ghép cặp`** (và khối tìm trận 15s / số người chờ) khỏi giao diện sảnh `/duel`.
2. **Hiển thị ngay Bảng 3 Đối thủ (OMG3Q) ở vị trí chính trên `/duel`:**
   - Thanh tiêu đề: tên chế độ + thông tin vé/thưởng + nút **`🔄 Làm mới (còn X/5)`** (disable khi `X === 0`, báo *"Hết lượt hôm nay · Reset 00:00"*).
   - Lưới **3 thẻ đối thủ** (Desktop 3 cột ngang, Mobile gọn dễ chạm): `PetAvatar` + `PetAura`, `nickname`, badge `👥 Bạn bè` / `🤖 AI`, bậc LP, cấp `C1–C5` + hệ nguyên tố, lực chiến (`HP · ATK` / `powerScore`), nút **`⚔️ Chiến đấu`**.
   - Bấm **`⚔️ Chiến đấu`** → gọi `POST /api/arena/match/start` với `mode: 'challenge_board'`, `slotIndex`, `opponentId`, `clientRequestId` và vào sân đấu ngay.
3. **Thay nút `🤖 Luyện tập AI` bằng Khối `👹 Đánh Boss Nguyên tố` ngay phía dưới:**
   - Hiển thị **Boss hệ hôm nay** (ảnh C5 + Hào quang + hệ + gợi ý hệ khắc chế `×1.2`) và thanh tiến độ quà đã nhận hôm nay (`Đã nhận: X/40 🥛 · Y/2 🧩`).
   - 3 nút chọn cấp Boss trực quan (**🟢 Thường · 🟠 Tinh Anh · 🔴 Huyền Thoại**) ghi rõ HP và quà mốc `30% / 60% / 100%` → bấm chọn là vào trận Boss ngay (`0 vé · 0 LP`).
   - **Trong trận Boss:** Thanh HP Boss hiển thị **3 vạch mốc rương ở 30% · 60% · 100%** (sáng lên ngay khi vượt mốc), hiển thị tổng sát thương đã gây (`%`), badge **`😓 Suy yếu (−30% sát thương)`** khi HP người chơi về 0, và hiệu ứng **`🎉 HẠ GỤC BOSS!`** khi HP Boss về 0.
   - **Màn tổng kết Boss:** Hiển thị 3 mốc rương (`30% · 60% · 100%`), phần quà bù vừa nhận (`+Sữa`, `+Mảnh đá`), thông báo rõ nếu đã nhận đủ quà ngày (chế độ luyện tập), và nút đánh lại / quay về sảnh (tự reload `challenge-board` và `boss/status`).

### Bước 6 — Kiểm thử, Build & Cập nhật tài liệu
1. Viết bộ test tự động đầy đủ 20 kịch bản theo Mục 6 của `PROC-ARENA-CHALLENGE-BOARD-v1.0.md`:
   - `server/tests/arena-challenge-board.test.mjs` (`TC-CB-01` → `TC-CB-12`, gồm test concurrency `refresh` ở lượt thứ 5, test chống IDOR `opponentId` ngoài bảng, test chống rò `display_name`, test fallback AI filler).
   - `server/tests/arena-boss.test.mjs` (`TC-BS-01` → `TC-BS-08`, gồm test xoay 7 ngày VN, test 0 vé, test nhận thưởng bù giữa các cấp không vượt trần `40 Sữa + 2 Mảnh đá`, test gộp `10 Mảnh đá = 1 Đá`, test `exhausted` khi HP về 0, test `bossDefeated` sớm idempotent).
2. Chạy toàn bộ test (`npm test`) và build production (`npm run build`) — đảm bảo 0 lỗi.
3. Cập nhật `TASK.md` (Nhật ký + trạng thái) và đổi trạng thái `PROC-ARENA-CHALLENGE-BOARD-v1.0.md` sang `Approved` (cùng dòng trong `docs/00-general/REG-DOCUMENTS.md`).
4. Báo cáo ngắn gọn: file đã sửa/thêm, kết quả test + build, hướng dẫn chạy migration khi deploy. Không push, không deploy.
