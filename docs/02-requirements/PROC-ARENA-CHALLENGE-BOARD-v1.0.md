# PROC-ARENA-CHALLENGE-BOARD — Quy trình Sảnh Đấu trường Mới: Chọn 3 Đối thủ (OMG3Q) & Đánh Boss (Mốc Sát thương)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROC — Quy trình nghiệp vụ & triển khai · ISO/IEC/IEEE 12207 |
| Chức năng | `FT-10 ARENA` — Đấu trường & Duel |
| Phiên bản · Trạng thái | `1.0` · Approved (đã triển khai trọn bộ 6 bước — 2026-12-04) |
| Chủ sở hữu | Trần Trọng Phúc · Sonny (PO) |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-12-04 · Antigravity — bổ sung quy trình **Đánh Boss theo mốc sát thương 30% / 60% / 100% (Cách B)** thay cho Luyện tập AI |
| Tài liệu liên quan | [PROC-ARENA-PVP-WORKFLOW-v1.0.md](PROC-ARENA-PVP-WORKFLOW-v1.0.md) · [PROC-ARENA-MATCHMAKING-v1.1.md](PROC-ARENA-MATCHMAKING-v1.1.md) · [SRS-ARENA-PVP-RULES-v1.0.md](SRS-ARENA-PVP-RULES-v1.0.md) · [SDD-ECONOMY-BATTLE-v2.1.md](../04-design/SDD-ECONOMY-BATTLE-v2.1.md) · [SDD-ARENA-REWARDS-v2.0.md](../04-design/economy-v2/SDD-ARENA-REWARDS-v2.0.md) · [TASK.md](../../TASK.md) |
| Mã nguồn đối chiếu | `src/features/duel/DuelPage.jsx` · `src/styles/arena.css` · `server/routes/arena.js` · `server/utils/arena-manager.js` · `server/utils/arena-match-service.js` · `shared/battle-engine.js` · `shared/game-config.js` · `shared/feature-flags.js` |

---

## 1. Mục tiêu & Phạm vi thay đổi

Tái thiết kế Sảnh Đấu trường (`/duel`) thành 2 trụ cột rõ ràng, dễ hiểu và có động lực quay lại mỗi ngày:
1. **Bảng Thách đấu 3 Đối thủ (kiểu OMG3Q):** Vào sảnh thấy ngay 3 người chơi ngẫu nhiên từ CSDL để chọn 1 trong 3 đánh ngay (tốn 1 vé, cày LP & Rương tuần, làm mới tối đa 5 lần/ngày).
2. **Đánh Boss Nguyên tố theo Mốc Sát thương (thay Luyện tập AI):** PvE **0 vé · 0 LP**, mỗi ngày xoay 1 Boss thuộc 1 hệ, chọn 1 trong 3 cấp độ và bào máu Boss trong 10 câu hỏi để mở rương mốc **30% · 60% · 100% HP Boss** (nhận Sữa + Mảnh đá nguyên tố).

### Bảng so sánh Trước → Sau trên Sảnh Đấu trường (`/duel`)

| Thành phần giao diện | Trước đây | Sau khi chuyển đổi |
|---|---|---|
| **1. Nút `⚔️ Ghép cặp`** | Nút chính bên trái, vào hàng đợi 15s (Socket.IO) rồi fallback Máy | **Ẩn hoàn toàn trên UI** (giữ nguyên code/route/socket phía sau cờ cấu hình để có thể bật lại nếu cần; không xoá dữ liệu) |
| **2. Nút `👥 Mời bạn đấu trực tiếp`** | Nút bên phải mở modal danh sách bạn bè để gửi lời mời đồng bộ / Bản sao số | **Thay bằng Bảng Thách đấu 3 Đối thủ (OMG3Q)**: vào là hiển thị ngay **3 người chơi ngẫu nhiên từ CSDL**, chọn **1 trong 3** chiến đấu ngay; có nút **🔄 Làm mới** giới hạn **5 lần/ngày** |
| **3. Nút `🤖 Luyện tập AI`** | Nút phụ bên dưới (`0 vé · 0 LP · 0 Sữa`) | **Đổi thành Khu vực `👹 Đánh Boss Nguyên tố` (0 vé · 0 LP)**: xoay 7 Boss hệ theo ngày trong tuần, 3 cấp độ (*Thường · Tinh Anh · Huyền Thoại*), tính thưởng theo **3 mốc sát thương 30% / 60% / 100%** (Cách B); sau khi nhận đủ quà ngày vẫn đánh thoải mái `0 thưởng` để luyện tập |

### Nguyên tắc bắt buộc (tuân thủ `kinh-te-v2` & Safe Release)
1. **Server là nguồn sự thật (Authoritative Server):** Danh sách 3 đối thủ, bộ đếm 5 lượt làm mới/ngày, cấu hình Boss ngày, tính `% sát thương lên Boss`, kiểm tra vé và cộng Sữa/Mảnh đá/LP đều thực hiện trên server qua `wallet_ledger`.
2. **Bảo vệ quyền riêng tư (`STD-OPS-SAFE-RELEASE-SECURITY-v1.2`):** Tuyệt đối **không** trả tên thật Google (`users.display_name`), email, IP hay số dư ví của đối thủ. Chỉ dùng `nickname` (fallback `"Người chơi Cowdi"`), pet, LP, bậc hạng và đồ trang trí đang mặc.
3. **Không hard-code hằng số:** Toàn bộ tham số Bảng 3 đối thủ và Đánh Boss đặt trong `shared/game-config.js` (`ARENA_CONFIG.CHALLENGE_BOARD` & `ARENA_CONFIG.BOSS`).
4. **Migration an toàn MySQL 5.6+:** Chỉ thêm bảng/cột mới idempotent (`CREATE TABLE IF NOT EXISTS`), không xoá dữ liệu người dùng hiện có.

---

## 2. Sơ đồ Quy trình Nghiệp vụ Tổng quan

```mermaid
flowchart TD
    A["Người chơi vào Sảnh Đấu trường (/duel)"] --> B["Tải đồng thời:<br/>GET /api/arena/challenge-board<br/>GET /api/arena/boss/status"]
    B --> C["Hiển thị 2 khu vực chính (Ẩn hoàn toàn Ghép cặp):<br/>1) Bảng 3 Đối thủ ngẫu nhiên (OMG3Q) + nút Làm mới (X/5)<br/>2) Thẻ Boss Nguyên tố hôm nay (3 cấp · 3 mốc 30%/60%/100%)"]

    C --> D{"Hành động người chơi"}

    %% Nhánh 1: Làm mới bảng 3 đối thủ
    D -->|"Bấm 🔄 Làm mới (Bảng 3 người)"| R1["POST /api/arena/challenge-board/refresh"]
    R1 --> R2{"Server kiểm refresh_count < 5?"}
    R2 -->|"Hết lượt (5/5)"| R3["Trả 400 (daily_refresh_limit)<br/>Disable nút, hẹn 00:00 VN"]
    R2 -->|"Còn lượt"| R4["Khoá FOR UPDATE · refresh_count += 1<br/>Sinh 3 đối thủ mới (tránh trùng 3 người cũ)"]
    R4 --> C

    %% Nhánh 2: Chọn 1 trong 3 đối thủ
    D -->|"Chọn 1 trong 3 thẻ → ⚔️ Chiến đấu"| M1["POST /api/arena/match/start<br/>mode = 'challenge_board', slotIndex, opponentId"]
    M1 --> M2{"Server xác minh:<br/>- opponentId thuộc 3 thẻ hiện tại<br/>- Vé >= 1 · < 2 trận/ngày với đối thủ"}
    M2 -->|"Không hợp lệ"| M3["Từ chối 400/403/409 + thông báo"]
    M2 -->|"Hợp lệ"| M4["Trừ 1 vé · Đọc pet thật 2 bên từ DB<br/>Thi đấu 10 câu (/answer → /finish)"]
    M4 --> M5["Cộng Sữa qua wallet_ledger · Cập nhật LP & Rương tuần<br/>Tự làm mới miễn phí 3 đối thủ mới (không trừ 5 lượt/ngày)"]

    %% Nhánh 3: Đánh Boss (Cách B)
    D -->|"Chọn cấp Boss (Thường/Tinh Anh/Huyền Thoại)<br/>→ 👹 Khiêu chiến Boss"| B1["POST /api/arena/match/start<br/>mode = 'boss', bossTier"]
    B1 --> B2["0 vé · 0 LP · Lấy Boss hệ hôm nay từ server<br/>Sinh 10 câu hỏi + AI phản đòn Boss"]
    B2 --> B3["Thi đấu 10 câu · Thanh HP Boss hiện 3 vạch mốc<br/>30% · 60% · 100% (Cách B)"]
    B3 --> B4["Chốt tổng sát thương gây lên Boss (bossDamagePct)<br/>Tính phần quà BÙ chưa nhận hôm nay trong arena_boss_daily"]
    B4 --> B5["Cộng Sữa + Mảnh đá (stone_shard) qua wallet_ledger<br/>Tự gộp 10 mảnh = 1 Đá nguyên tố · Lưu kỷ lục sát thương"]
```

---

## 3. Phần I — Quy trình Bảng 3 Đối thủ Ngẫu nhiên (Kiểu OMG3Q)

### 3.1 Quy tắc chọn 3 đối thủ ngẫu nhiên từ CSDL

Mỗi lần khởi tạo hoặc làm mới bảng, server chọn đúng **3 đối thủ phân biệt** (`slotIndex = 0, 1, 2`):

1. **Điều kiện loại trừ bắt buộc (Hard Filter):**
   - Không phải chính mình (`u.id != userId`).
   - Không nằm trong danh sách chặn hai chiều (`friendships.status = 'blocked'`).
   - Đã có dữ liệu pet hợp lệ trong `user_progress.pet_data`.
   - Tổng số trận có thưởng giữa 2 người trong ngày hôm nay (giờ VN, 2 chiều) `< 2` (`MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT = 2`).
   - 3 slot trong cùng 1 bảng **không trùng `user_id`**.
   - Khi bấm **Làm mới**, ưu tiên loại trừ cả 3 `user_id` của bảng ngay trước đó (chỉ cho lặp lại nếu tổng ứng viên hợp lệ trong toàn CSDL `< 6`).

2. **Chiến lược ghép cân bằng 3 tầng (tránh `ORDER BY RAND()` toàn bảng gây chậm MySQL):**
   - **Tầng 1 (Chuẩn cân bằng):** Lấy tối đa `60` ứng viên có `|LP_opp - LP_me| <= 150` và `|evo_opp - evo_me| <= 1`, trộn Fisher-Yates trên Node.js rồi lấy 3 người; sắp thứ tự 3 thẻ tăng dần theo lực chiến / LP từ trái sang phải (*Vừa sức → Ngang tài → Thử thách*).
   - **Tầng 2 (Nới biên độ):** Nếu Tầng 1 `< 3` người, nới `LP ±300` rồi bỏ giới hạn LP/cấp (vẫn giữ Hard Filter) để lấy đủ 3 người thật trong CSDL.
   - **Tầng 3 (AI Filler):** Nếu toàn CSDL thực tế vẫn `< 3` tài khoản hợp lệ, bù các slot thiếu bằng `generateAiBotOpponent` (`isAiFiller: true`) để **luôn hiển thị đủ 3 thẻ**.

3. **Nhãn Bạn bè & Chống rò rỉ PII (`AT-11`):**
   - Nếu ứng viên là bạn bè (`friendships.status = 'accepted'`), gắn cờ `isFriend: true` để hiển thị badge `👥 Bạn bè`.
   - Payload thẻ chỉ chứa: `slotIndex`, `opponentId`, `isAiFiller`, `isFriend`, `displayName` *(chỉ lấy `nickname`, cấm `users.display_name` Google)*, `lp`, `tier`, `petSnapshot` (loài, cấp `C1–C5`, hệ, nhóm, chỉ số chiến đấu), `powerScore`, `cosmetics`, `dailyMatchesPlayed`, `dailyMatchesLimit`.

### 3.2 Quy tắc Làm mới (Refresh — Giới hạn 5 lần/ngày)

1. **Định mức:** Tối đa **5 lần làm mới thủ công / ngày** (`ARENA_CONFIG.CHALLENGE_BOARD.DAILY_REFRESH_LIMIT = 5`), reset vào **00:00 giờ Việt Nam (`Asia/Ho_Chi_Minh`)**.
2. **Tải lại trang (F5) không tự đổi đối thủ:** Bộ 3 đối thủ đang hiện được lưu bền vững trong bảng `arena_challenge_boards`. Gọi lại `GET /api/arena/challenge-board` luôn trả đúng 3 người đã lưu cho tới khi user bấm Làm mới, đấu xong 1 trận, hoặc sang ngày mới.
3. **Chống race condition / bấm đúp:** `POST /api/arena/challenge-board/refresh` rate-limit `1 lần / 1000ms` và khoá dòng `SELECT ... FOR UPDATE` trong transaction. Hết `5/5` lượt → trả `400` (`code: 'daily_refresh_limit'`).
4. **Sau khi đấu xong 1 trận từ Bảng 3 đối thủ:** Server đánh dấu tự làm mới miễn phí ra 3 đối thủ mới (`AUTO_REFRESH_AFTER_MATCH = true`), **không trừ** vào 5 lượt/ngày (có thể cấu hình đổi ở Q2).

### 3.3 Chiến đấu & Chống gian lận (Bảng 3 đối thủ)

- Client gửi `POST /api/arena/match/start` với `{ mode: 'challenge_board', slotIndex, opponentId, petInstanceId, clientRequestId }`.
- Server **bắt buộc xác minh** `opponentId` nằm đúng trong 3 slot đang lưu của `userId` (chống gửi `opponentId` yếu ngoài bảng để cày điểm).
- Đọc lại snapshot pet thật của cả 2 bên từ DB, kiểm tra Vé ≥ 1 (khi bật vé) và hạn mức `< 2 trận/ngày`, chạy trọn vòng đời P0 (`start` → `answer` → `finish`, 10 câu, không cộng điểm kỹ năng học tập).

---

## 4. Phần II — Quy trình Đánh Boss Nguyên tố theo Mốc Sát thương (Cách B)

Thay thế hoàn toàn nút **🤖 Luyện tập AI** bằng khu vực **👹 Đánh Boss Nguyên tố**.

### 4.1 Lịch xoay vòng 7 Boss Nguyên tố theo ngày trong tuần (giờ VN)

Tái sử dụng hình dạng **Cấp 5 (C5) + Hào quang** của các pet sẵn có trong `PET_REGISTRY` (không cần vẽ thêm asset mới), khuyến khích người chơi đổi pet **khắc hệ (`×1.2` sát thương)**:

| Thứ (Giờ VN) | Mã Boss (`bossId`) | Tên hiển thị | Loài pet gốc (C5) | Hệ Boss | Hệ khắc chế gợi ý (`×1.2`) |
|---|---|---|---|---|---|
| Thứ 2 (`1`) | `boss_mon_fire` | **Draco Bạo Lửa** | `draco` | 🔥 Hỏa (`fire`) | 💧 Thủy (`water`) |
| Thứ 3 (`2`) | `boss_tue_water` | **Flippy Đại Dương** | `flippy` | 💧 Thủy (`water`) | 🪨 Thổ (`earth`) |
| Thứ 4 (`3`) | `boss_wed_wood` | **Leafy Cổ Thụ** | `leafy` | 🌿 Mộc (`wood`) | ⚙️ Kim (`metal`) |
| Thứ 5 (`4`) | `boss_thu_metal` | **Leo Hoàng Kim** | `leo` | ⚙️ Kim (`metal`) | 🔥 Hỏa (`fire`) |
| Thứ 6 (`5`) | `boss_fri_thunder` | **Storm Lôi Thần** | `storm` | ⚡ Lôi (`thunder`) | 🌪️ Phong (`wind`) |
| Thứ 7 (`6`) | `boss_sat_dark` | **Shadow Hắc Ám** | `shadow` | 🌑 Bóng tối (`dark`) | ✨ Ánh sáng (`light`) |
| Chủ nhật (`0`) | `boss_sun_light` | **Prisma Tinh Tú** | `prisma` | ✨ Ánh sáng (`light`) | 🌑 Bóng tối (`dark`) |

### 4.2 Phân bổ 3 Cấp độ Boss & 3 Mốc sát thương (30% · 60% · 100%)

Người chơi tự chọn **1 trong 3 cấp độ Boss** phù hợp với sức mạnh pet của mình:

| Cấp Boss (`bossTier`) | Đối tượng khuyến nghị | Cấp pet Boss | Hệ số HP Boss *(căn theo sức đánh 10 câu)* | Độ chính xác AI phản đòn | Mốc 1: **≥ 30% HP** *(Tổng quà)* | Mốc 2: **≥ 60% HP** *(Tổng quà)* | Mốc 3: **100% — Hạ gục** *(Tổng quà)* |
|---|---|---|---|---|---|---|---|
| 🟢 **Thường** (`normal`) | Người mới (pet C1–C2) | C2 (`evo=1`) | **160 HP** *(hoặc `max(150, round(myBase10Q * 0.95))`)* | `55%` | **5 Sữa** | **10 Sữa** | **15 Sữa** |
| 🟠 **Tinh Anh** (`elite`) | Trung bình (pet C3–C4) | C4 (`evo=3`) | **300 HP** | `70%` | **10 Sữa** | **18 Sữa** | **25 Sữa + 1 Mảnh đá** |
| 🔴 **Huyền Thoại** (`legendary`) | Cao thủ (pet C4–C5) | C5 (`evo=4`) | **460 HP** | `82%` | **15 Sữa** | **25 Sữa + 1 Mảnh đá** | **40 Sữa + 2 Mảnh đá** |

> **Ghi chú cân bằng HP Boss (kiểm chứng bằng unit test trước khi chốt số cuối):**
> - Ở **Thường (`normal`)**, một pet C1–C2 (trả lời đúng 8/10 câu + vài câu nhanh crit) gây khoảng `150–190` sát thương → có thể hạ gục 100% Boss Thường.
> - Ở **Tinh Anh (`elite`)**, pet C3–C4 trả lời đúng 8–9/10 câu + kỹ năng pet gây khoảng `280–340` sát thương → hạ gục được Boss Tinh Anh (hoặc ăn chắc mốc 60%).
> - Ở **Huyền Thoại (`legendary`)**, đòi hỏi pet C4–C5 trả lời đúng 9–10/10 câu + crit nhanh `< 3s` + ưu tiên **khắc hệ (`×1.2`)** để đạt 100% hạ gục; nếu chưa đủ mạnh vẫn có quà rõ ràng ở mốc 30% / 60%.
> - Toàn bộ chỉ số `hp`, `atk`, `def`, `agi`, `accuracy` của 3 cấp Boss nằm trong `ARENA_CONFIG.BOSS.TIERS` ở `shared/game-config.js` để tinh chỉnh dễ dàng không cần sửa logic.

### 4.3 Luật chiến đấu Đánh Boss (Cách B — 10 câu hỏi)

1. **Chi phí & Xếp hạng:** **0 vé đấu · 0 LP · không tính Rương tuần Đấu trường** (giữ nguyên vai trò tách biệt với Bảng 3 đối thủ; hết vé vẫn đánh Boss được).
2. **Diễn biến 10 câu hỏi (chạy trên Server qua `simulateBossRound` / mở rộng `battle-engine.js`):**
   - Mỗi câu người chơi trả lời đúng → pet tấn công Boss (áp dụng đầy đủ công thức v2.1: tương khắc 10 hệ, crit nhanh `< 3s`, né tránh, kỹ năng nhóm, 5 trigger kỹ năng pet v0.2).
   - Mỗi câu Boss cũng tung đòn phản công theo độ chính xác `accuracy` của cấp Boss.
   - **Quy tắc HP người chơi về 0 giữa trận (để vẫn học đủ 10 câu theo D9):**
     - HP người chơi kẹp tối thiểu ở `0` (không bị đá văng khỏi trận, vẫn trả lời đủ 10 câu tiếng Anh).
     - Từ lúc HP người chơi `= 0`, pet rơi vào trạng thái **Suy yếu (`exhausted`)**: sát thương gây lên Boss giảm **30%** (vẫn gây được 70% sát thương để cố chạm mốc 30%/60%!).
   - **Quy tắc khi HP Boss về 0 (Hạ gục sớm):**
     - Ngay khi `bossHp` chạm `0`, đánh dấu `bossDefeated = true` (`bossDamagePct = 100%`), trận vẫn cho phép kết thúc sớm gọn gàng (hoặc dừng ngay với hoạt ảnh **"🎉 HẠ GỤC BOSS!"** để cảm giác cực kỳ thoả mãn — *mặc định đề xuất: kết thúc ngay khi Boss về 0 HP với màn chúc mừng hạ gục!*).
3. **Tính tỷ lệ sát thương & Mốc thưởng:**
   $$\text{bossDamagePct} = \min\!\left(100,\; \left\lfloor \frac{\text{totalDamageToBoss}}{\text{bossMaxHp}} \times 100 \right\rfloor\right)$$
   - `bossDamagePct >= 100` (hoặc `bossHp === 0`) → Đạt **Mốc 3 (100% — Hạ gục)**.
   - `60 <= bossDamagePct < 100` → Đạt **Mốc 2 (60%)**.
   - `30 <= bossDamagePct < 60` → Đạt **Mốc 1 (30%)**.
   - `< 30` → Chưa đạt mốc thưởng (`0 Sữa · 0 Mảnh đá`).

### 4.4 Cơ chế Nhận thưởng Bù trong ngày (Chống cày lặp · Không giới hạn tập luyện)

- **Chống cày trùng nhiều cấp (Daily High-Water Mark):**
  - Server lưu 1 dòng/user/ngày VN trong `arena_boss_daily`: `claimed_milk` (đã nhận hôm nay) và `claimed_shards` (mảnh đá đã nhận hôm nay).
  - Khi kết thúc 1 trận Boss đạt tổng mốc `(targetMilk, targetShards)`:
    - `deltaMilk = Math.max(0, targetMilk - row.claimed_milk)`
    - `deltaShards = Math.max(0, targetShards - row.claimed_shards)`
  - Chỉ cộng đúng phần chênh lệch `(deltaMilk, deltaShards)` qua `wallet_ledger` (`reason = 'arena_boss'`). Nếu `stone_shard` tích đủ `10` mảnh → tự động gộp thành `+1 Đá nguyên tố` (`shard_combine`) theo quy chuẩn sẵn có.
  - **Ví dụ thực tế:**
    - Trận 1: Đánh Boss Tinh Anh đạt `45%` (Mốc 30% = `10 Sữa`) → Nhận **`+10 Sữa`**.
    - Trận 2: Đổi pet khắc hệ, hạ gục `100%` Boss Tinh Anh (Mốc 100% = `25 Sữa + 1 Mảnh đá`) → Nhận bù **`+15 Sữa + 1 Mảnh đá`**.
    - Trận 3: Thử sức Boss Huyền Thoại đạt `65%` (Mốc 60% = `25 Sữa + 1 Mảnh đá`) → Phần bù = `0`, nhưng lưu kỷ lục mới.
    - Trận 4: Hạ gục `100%` Boss Huyền Thoại (`40 Sữa + 2 Mảnh đá`) → Nhận bù **`+15 Sữa + 1 Mảnh đá`**.
    - **Trần cứng tuyệt đối mỗi ngày:** Tối đa `40 Sữa + 2 Mảnh đá / ngày` (không thể đánh lặp 10 lần Boss Thường để farm Sữa; **Thẻ tháng ×1.5 không nhân Sữa Boss**).
- **Lượt đánh không giới hạn:** Sau khi đã chạm trần quà ngày (hoặc muốn tập luyện / phá kỷ lục sát thương), người chơi vẫn đánh Boss thoải mái với nhãn **`Chế độ Luyện tập · 0 thưởng thêm hôm nay`**, giữ trọn công năng luyện tập của nút AI cũ.
- **Thưởng chuyên cần Boss tuần (tùy chọn Phase 2):** Đạt ít nhất 1 mốc Boss trong **5 ngày khác nhau / tuần** → thưởng `+1 Gem + 2 Mảnh đá`.

---

## 5. Thiết kế Kỹ thuật & Lộ trình Triển khai (6 Bước)

> Chỉ bắt đầu sửa code sau khi PO duyệt file quy trình này và chốt các điểm ở Mục 7.

### Bước 1 — Cấu hình hằng số & Cờ tính năng (`shared/game-config.js`, `shared/feature-flags.js`)
- Thêm `ARENA_CONFIG.CHALLENGE_BOARD`:
  ```js
  CHALLENGE_BOARD: {
    SLOTS: 3,
    DAILY_REFRESH_LIMIT: 5,
    LP_WINDOW: 150,
    LP_WINDOW_FALLBACK: 300,
    MAX_STAGE_DIFF: 1,
    CANDIDATE_POOL_LIMIT: 60,
    AUTO_REFRESH_AFTER_MATCH: true,
    REWARD_MODE: 'bot', // 'bot' (50%) hoặc 'ranked' (100%) — chờ PO chốt Q1
  },
  ```
- Thêm `ARENA_CONFIG.BOSS`:
  ```js
  BOSS: {
    DAILY_SCHEDULE: [ /* 0=CN Prisma .. 6=T7 Shadow */ ],
    TIERS: {
      normal:    { labelVi: 'Thường',      evolution: 1, maxHp: 160, accuracy: 0.55, milestones: [ { pct: 30, milk: 5,  shards: 0 }, { pct: 60, milk: 10, shards: 0 }, { pct: 100, milk: 15, shards: 0 } ] },
      elite:     { labelVi: 'Tinh Anh',    evolution: 3, maxHp: 300, accuracy: 0.70, milestones: [ { pct: 30, milk: 10, shards: 0 }, { pct: 60, milk: 18, shards: 0 }, { pct: 100, milk: 25, shards: 1 } ] },
      legendary: { labelVi: 'Huyền Thoại', evolution: 4, maxHp: 460, accuracy: 0.82, milestones: [ { pct: 30, milk: 15, shards: 0 }, { pct: 60, milk: 25, shards: 1 }, { pct: 100, milk: 40, shards: 2 } ] },
    },
    EXHAUSTED_DAMAGE_MULT: 0.70,
    STOP_ON_BOSS_DEFEAT: true,
    MAX_DAILY_MILK: 40,
    MAX_DAILY_SHARDS: 2,
  },
  ```
- Thêm `'arena_boss'` vào `LEDGER_REASONS` trong `shared/game-config.js`.
- Thêm cờ ẩn UI ghép cặp trong `shared/feature-flags.js` (không xoá code cũ).

### Bước 2 — Migration cơ sở dữ liệu (MySQL 5.6+ an toàn chạy lại)
- Tạo **`server/migrations/migrate-v2-arena-challenge-board.sql`**:
  1. Bảng **`arena_challenge_boards`** (`user_id INT PRIMARY KEY`, `refresh_date DATE`, `refresh_count TINYINT UNSIGNED DEFAULT 0`, `slots_json MEDIUMTEXT`, `needs_refresh TINYINT(1) DEFAULT 0`, `updated_at TIMESTAMP`).
  2. Bảng **`arena_boss_daily`** (`user_id INT NOT NULL`, `boss_date DATE NOT NULL`, `boss_id VARCHAR(40) NOT NULL`, `claimed_milk INT UNSIGNED NOT NULL DEFAULT 0`, `claimed_shards INT UNSIGNED NOT NULL DEFAULT 0`, `best_tier VARCHAR(16) DEFAULT NULL`, `best_damage_pct TINYINT UNSIGNED NOT NULL DEFAULT 0`, `best_damage_raw INT UNSIGNED NOT NULL DEFAULT 0`, `attempts INT UNSIGNED NOT NULL DEFAULT 0`, `updated_at TIMESTAMP`, `PRIMARY KEY (user_id, boss_date)`).
  3. Kiểm tra cột `mode` của `arena_matches` đảm bảo lưu được `'challenge_board'` và `'boss'` (và thêm cột `boss_tier VARCHAR(16) DEFAULT NULL`, `boss_damage_pct TINYINT UNSIGNED DEFAULT NULL` idempotent qua `information_schema.COLUMNS`).

### Bước 3 — Backend Services (`server/utils/`)
- **`server/utils/arena-challenge-board.js`**:
  - `getOrInitChallengeBoard(userId, opts, db)`
  - `refreshChallengeBoard(userId, opts, db)` (transaction `FOR UPDATE`, giới hạn 5/ngày VN)
  - `validateBoardSelection(userId, { slotIndex, opponentId }, db)`
  - `markBoardNeedsAutoRefresh(userId, db)`
- **`server/utils/arena-boss.js`**:
  - `getDailyBossConfig(nowMs)` — xác định Boss hệ hôm nay theo thứ giờ VN.
  - `getBossDailyStatus(userId, db)` — trả Boss hôm nay + tiến độ đã nhận (`claimedMilk`, `claimedShards`, `bestDamagePct`, `bestTier`, `attempts`) + 3 cấp Boss & bảng mốc 30%/60%/100%.
  - `buildBossSnapshot(bossConfig, bossTier)` — dựng `petSnapshot` Boss với `maxHp` cấu hình riêng theo `ARENA_CONFIG.BOSS.TIERS`.
  - `settleBossDailyReward(userId, { bossId, bossTier, damageRaw, damagePct }, conn)` — khoá dòng `FOR UPDATE` trên `arena_boss_daily`, tính `(deltaMilk, deltaShards)`, ghi `wallet_ledger` (`reason = 'arena_boss'`) và tự gộp `stone_shard` → `stone` nếu đủ 10 mảnh.
- **`server/utils/arena-match-service.js`**:
  - Mở rộng `startArenaMatch` hỗ trợ `mode = 'challenge_board'` và `mode = 'boss'`.
  - Trong `answerArenaMatch` cho `mode = 'boss'`: tính sát thương tích luỹ gây lên Boss (`totalDamageToBoss`), áp dụng `EXHAUSTED_DAMAGE_MULT = 0.70` nếu HP người chơi chạm 0, trả kèm `bossDamagePct` và `reachedMilestones: [30, 60, 100]` theo từng câu để UI bật hiệu ứng mở rương ngay trong trận; nếu `bossHp === 0` và `STOP_ON_BOSS_DEFEAT === true` thì đánh dấu trận sẵn sàng chốt (`bossDefeated = true`).
  - Trong `finishArenaMatch`:
    - `mode = 'challenge_board'`: chốt Sữa/LP/Rương tuần + gọi `markBoardNeedsAutoRefresh`.
    - `mode = 'boss'`: gọi `settleBossDailyReward` (`0 LP`, cộng phần bù Sữa + Mảnh đá qua ledger), trả chi tiết mốc đạt được & phần quà vừa mở.

### Bước 4 — API Routes (`server/routes/arena.js`)
- `GET /api/arena/challenge-board` (`requireAuth`)
- `POST /api/arena/challenge-board/refresh` (`requireAuth`, rate-limit `1 lần / 1s`)
- `GET /api/arena/boss/status` (`requireAuth`)
- Mở rộng `POST /api/arena/match/start` nhận `mode = 'challenge_board'` (`slotIndex`, `opponentId`) và `mode = 'boss'` (`bossTier`).

### Bước 5 — Giao diện Client (`src/features/duel/DuelPage.jsx`, `src/styles/arena.css`)
1. **Ẩn hoàn toàn nút `⚔️ Ghép cặp`** (và khối chờ 15s / số người trong hàng đợi).
2. **Khu vực 1 — Bảng Thách đấu 3 Đối thủ (OMG3Q):**
   - Hiển thị ngay khi vào `/duel`: tiêu đề + nút **`🔄 Làm mới (còn X/5)`** + 3 thẻ đối thủ ngang (Desktop) / gọn 1 màn hình (Mobile) kèm `PetAvatar`, `PetAura`, `nickname`, badge `👥 Bạn bè` (nếu có), bậc LP, cấp `C1–C5`, hệ nguyên tố, lực chiến và nút **`⚔️ Chiến đấu`**.
3. **Khu vực 2 — Đánh Boss Nguyên tố (thay nút Luyện tập AI):**
   - Banner gọn đẹp hiển thị **Boss hệ hôm nay** (ảnh C5 + Hào quang + gợi ý hệ khắc chế `×1.2`) + thanh tiến độ quà đã nhận hôm nay (`Đã nhận: X/40 🥛 · Y/2 🧩`).
   - 3 nút chọn cấp độ ngay trong khối: **🟢 Thường** · **🟠 Tinh Anh** · **🔴 Huyền Thoại** (hiển thị rõ quà mốc `30% / 60% / 100%`) → bấm vào đánh ngay (`0 vé · 0 LP`).
   - **Trong trận Boss:** Thanh máu Boss có **3 vạch mốc rương ở 30% · 60% · 100%** phát sáng ngay khi bào máu vượt qua mốc; hiển thị nhãn `⚡ Tổng sát thương: X%`; nếu HP mình về 0 hiện badge `😓 Suy yếu (−30% sát thương)` và vẫn cho trả lời nốt câu để cố ăn mốc; khi HP Boss về 0 hiện hiệu ứng **🎉 HẠ GỤC BOSS!**.
   - **Màn kết quả Boss:** Hiển thị thanh mốc 30%/60%/100% đã đạt, phần quà mới cộng thêm (`+Sữa`, `+Mảnh đá`), kỷ lục sát thương hôm nay, và nút **Đánh lại / Đổi cấp Boss**.

### Bước 6 — Kiểm thử tự động & Xác minh
- Tạo **`server/tests/arena-challenge-board.test.mjs`** & **`server/tests/arena-boss.test.mjs`** phủ đủ 20 kịch bản ở Mục 6.
- Chạy `npm test` và `npm run build` đảm bảo 100% pass.

---

## 6. Bộ Tiêu chí Nghiệm thu & Kịch bản Kiểm thử

### 6.1 Kiểm thử Bảng 3 Đối thủ OMG3Q (`TC-CB-01` → `TC-CB-12`)

| Mã | Kịch bản kiểm thử | Kết quả mong đợi |
|---|---|---|
| **TC-CB-01** | Vào `/duel` lần đầu trong ngày (`GET /challenge-board`) | Trả đúng **3 đối thủ** khác nhau, không có chính mình/người bị chặn; `refreshesRemaining = 5`. |
| **TC-CB-02** | Reload (F5) gọi lại `GET /challenge-board` nhiều lần | Trả **đúng 3 đối thủ cũ**, không tự đổi để lách giới hạn 5 lượt/ngày. |
| **TC-CB-03** | Bấm **Làm mới** 5 lần liên tiếp | 5 lần đều trả bộ 3 mới (tránh trùng 3 người ngay trước); quota giảm `5 → 0`. |
| **TC-CB-04** | Bấm **Làm mới** lần thứ 6 trong ngày | Trả lỗi `400` (`daily_refresh_limit`), giữ nguyên bộ 3 cũ, nút UI disable. |
| **TC-CB-05** | Gửi 2 request `POST /refresh` song song ở lượt cuối | Nhờ `FOR UPDATE`, chỉ 1 request thành công, request còn lại bị từ chối. |
| **TC-CB-06** | Sang ngày mới (00:00 giờ VN) | `refresh_count` tự reset về `0` (`5/5`), sinh bộ 3 mới. |
| **TC-CB-07** | CSDL ít hơn 3 người hợp lệ | Tự bù AI filler (`isAiFiller = true`) đủ 3 thẻ, không lỗi 500. |
| **TC-CB-08** | Kiểm tra quyền riêng tư payload (`AT-11`) | Không chứa `display_name` (Google), `email`, `google_sub`, `wallet`. |
| **TC-CB-09** | Gọi `POST /match/start` (`challenge_board`) với `opponentId` ngoài 3 thẻ hiện tại | Từ chối `400/403` (`invalid_board_opponent`), không trừ vé. |
| **TC-CB-10** | Đấu xong 1 trận từ Bảng 3 đối thủ | Ghi `arena_matches`, cộng Sữa qua `wallet_ledger`, cập nhật LP & Rương tuần đúng 1 lần; bảng tự làm mới miễn phí. |
| **TC-CB-11** | Đấu với đối thủ đã đạt `2/2` trận có thưởng hôm nay | Bị loại khỏi bảng mới; gọi thẳng lần 3 bị chặn `409`. |
| **TC-CB-12** | Kiểm tra UI sảnh `/duel` | Ẩn hoàn toàn **Ghép cặp**; thấy ngay 3 đối thủ + nút **Làm mới (X/5)**. |

### 6.2 Kiểm thử Đánh Boss Mốc Sát thương (`TC-BS-01` → `TC-BS-08`)

| Mã | Kịch bản kiểm thử | Kết quả mong đợi |
|---|---|---|
| **TC-BS-01** | `GET /api/arena/boss/status` vào các ngày Thứ 2 → Chủ nhật (giờ VN) | Trả đúng Boss hệ tương ứng theo lịch 7 ngày + tiến độ nhận quà hôm nay. |
| **TC-BS-02** | Hết vé Đấu trường (`tickets = 0`) vẫn gọi `POST /match/start` (`mode: 'boss'`) | Cho vào trận bình thường (`0 vé`, không trừ vé, `0 LP`). |
| **TC-BS-03** | Gây `< 30%` HP Boss | Kết thúc trận không cộng Sữa/Mảnh đá (`deltaMilk = 0`, `deltaShards = 0`), vẫn ghi `attempts`. |
| **TC-BS-04** | Trận 1 Boss Tinh Anh đạt `45%` (Mốc 30%) → Trận 2 hạ `100%` Boss Tinh Anh | Trận 1 cộng `+10 Sữa`; Trận 2 chỉ cộng phần bù `+15 Sữa + 1 Mảnh đá` (tổng ngày = `25 Sữa + 1 Mảnh đá`, không cộng trùng). |
| **TC-BS-05** | Đã hạ `100%` Boss Huyền Thoại (`40 Sữa + 2 Mảnh đá`), đánh thêm Boss Huyền Thoại hoặc Boss Thường | Cho đánh luyện tập bình thường nhưng `deltaMilk = 0`, `deltaShards = 0`; không vượt trần `40 Sữa + 2 Mảnh đá / ngày`. |
| **TC-BS-06** | Tích đủ `10` mảnh đá từ Boss (`stone_shard >= 10`) | Tự động gộp thành `+1 Đá nguyên tố` (`stone`) qua `wallet_ledger` (`shard_combine`). |
| **TC-BS-07** | HP người chơi chạm `0` giữa trận Boss | Không bị đá văng; chuyển sang trạng thái `exhausted` (`×0.7` sát thương) để trả lời hết 10 câu và vẫn tính mốc sát thương đã gây. |
| **TC-BS-08** | HP Boss chạm `0` trước câu 10 (`STOP_ON_BOSS_DEFEAT = true`) | Đánh dấu `bossDefeated = true` (`bossDamagePct = 100%`), chốt thưởng Mốc 100% đúng 1 lần (idempotent nếu gọi `/finish` 2 lần). |

---

## 7. Điểm cần PO chốt trước khi bắt đầu lập trình

Trước khi triển khai code, PO vui lòng xác nhận nhanh 4 điểm sau (nếu đồng ý hết chỉ cần nhắn **"ok theo mặc định"**):

| # | Điểm cần chốt | Phương án mặc định đề xuất | Phương án thay thế |
|---|---|---|---|
| **Q1** | **Mức thưởng Sữa & LP của Bảng 3 đối thủ (OMG3Q)** | **Mức Máy / Bản sao số (50%)**: `+2 Sữa/câu đúng`, thắng `+4 Sữa`, LP `+10 / +3 / −6` | **Mức Xếp hạng chính (100%)**: `+2 Sữa/câu đúng`, thắng `+8 Sữa`, LP `+20 / +5 / −12` |
| **Q2** | **Sau khi đấu xong 1 trong 3 đối thủ** | **Tự động làm mới miễn phí** ra 3 đối thủ mới (không trừ vào 5 lượt/ngày) | Giữ 3 thẻ cũ, đánh dấu *"Đã đấu"* trên thẻ vừa đánh |
| **Q3** | **Phạm vi người dùng thấy Sảnh mới** | **Mở cho mọi người chơi** (cả Bảng 3 đối thủ và Đánh Boss đều là đấu bất đồng bộ với AI, không vi phạm Safe Release) | Chỉ mở cho Admin (`is_admin = 1`) |
| **Q4** | **Nút đấu ở trang Bạn bè (`FriendsPage` / `FriendPetPage`)** | **Giữ nguyên** nút *Đấu Bản sao số* ở trang Bạn bè | Ẩn luôn ở trang Bạn bè, gom hết vào `/duel` |

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 (Draft 1) | 2026-12-04 | Trần Trọng Phúc + Antigravity | Bản đầu: quy trình ẩn Ghép cặp và chuyển Đấu trường sang Bảng chọn 1 trong 3 đối thủ ngẫu nhiên từ CSDL kiểu OMG3Q (giới hạn 5 lượt làm mới/ngày) |
| 1.0 (Draft 2) | 2026-12-04 | Trần Trọng Phúc + Antigravity | Bổ sung trọn bộ quy trình **Đánh Boss Nguyên tố theo Mốc sát thương 30% / 60% / 100% (Cách B)** thay cho nút Luyện tập AI: lịch 7 Boss hệ, 3 cấp độ, cơ chế nhận thưởng bù không vượt trần ngày (`40 Sữa + 2 Mảnh đá`), bảng `arena_boss_daily` và 8 test case `TC-BS-01..08` |
