# PROC-ARENA-PVP-WORKFLOW — Quy trình Nghiệp vụ Triển khai Đấu trường (PvP)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROC — Quy trình nghiệp vụ · ISO/IEC/IEEE 12207 |
| Chức năng | `FT-10 ARENA` — Đấu trường & Duel |
| Phiên bản · Trạng thái | `1.0.1` · Review (bổ sung Bản sao số bạn bè 2026-12-03) |
| Chủ sở hữu | Trần Trọng Phúc · Sonny (PO) |
| Cập nhật gần nhất | 2026-12-03 · Trần Trọng Phúc — bổ sung quy trình ghép & đấu **Bản sao số bạn bè** từ danh sách kết bạn |
| Liên kết đặc tả | [SRS-ARENA-PVP-RULES-v1.0.md](SRS-ARENA-PVP-RULES-v1.0.md) · [PROC-ARENA-MATCHMAKING-v1.1.md](PROC-ARENA-MATCHMAKING-v1.1.md) · [SDD-ECONOMY-BATTLE-v2.1.md](../04-design/SDD-ECONOMY-BATTLE-v2.1.md) |

---

## 1. Sơ đồ tổng quan Quy trình Đấu trường

```mermaid
flowchart TD
    A["Người chơi vào Đấu trường"] --> B{"Chọn chức năng"}
    B -->|"1. Ghép cặp"| C["Kiểm tra Vé >= 1 & Chốt Snapshot Pet"]
    C --> D["Vào hàng đợi ghép cặp (10–15 giây)<br/>Lọc: Tiến hoá ±1, LP ±150, < 2 trận/ngày"]
    D -->|"Tìm thấy Người chơi thực"| E["Tạo trận Người vs Người<br/>(is_bot = 0 · Thưởng 100%)"]
    D -->|"Hết giờ chưa có người"| F1{"Có bạn trong danh sách<br/>thoả ±1 cấp, ±150 LP, <2 trận/ngày?"}
    F1 -->|"Có"| F2["Lấy Bản sao số bạn bè<br/>Đổi tên 'Bản sao số · Tên bạn' + Chỉ số thật<br/>(is_bot = 1, isDigitalTwin = true · Thưởng 50%)"]
    F1 -->|"Không"| F3["Fallback Ghost Bot hệ thống / AI Bot<br/>(is_bot = 1 · Thưởng 50%)"]

    B -->|"2. Bạn bè"| G["Chọn bạn từ Danh sách Bạn bè (accepted)"]
    G --> H{"Chọn chế độ"}
    H -->|"Mời đấu trực tiếp (có vé)"| I["Kiểm tra Vé >= 1 & < 2 trận/ngày với bạn<br/>(is_bot = 0 · Thưởng 100%)"]
    H -->|"Mời đấu giao hữu (0 vé)"| J["Tạo trận giao hữu<br/>(0 LP · 0 Sữa · 0 Rương)"]
    H -->|"Đấu Bản sao số (bất đồng bộ)"| TW["Kiểm tra Vé >= 1 & < 2 trận/ngày với bạn<br/>Đọc đúng pet & chỉ số thật của bạn từ DB<br/>Đổi tên 'Bản sao số · Tên bạn' (Thưởng 50%)"]

    E --> K["Thi đấu 10 câu hỏi<br/>(Engine v2.1 + Trigger v0.2)"]
    F2 --> K
    F3 --> K
    I --> K
    J --> K
    TW --> K

    K --> L["Server chấm kết quả (simulateBattle)<br/>So % HP → Tổng thời gian"]
    L --> M["Ghi DB Transaction:<br/>arena_matches · arena_profiles · wallet_ledger"]
    M --> N["Hậu trận: Phát lại Animation · Tặng Cỏ ba lá · Mở Rương tuần"]
```

---

## 2. Quy trình 1 — Ghép cặp Ngẫu nhiên (Matchmaking 10–15s)

### Bước 1: Kiểm tra điều kiện đầu vào
1. Client tải hồ sơ Đấu trường (`GET /api/arena/profile`), kiểm tra số **Vé đấu ≥ 1** (nếu hết vé, gợi ý học bài mới / hoàn thành unit để nhận thêm vé).
2. Chốt **Snapshot Pet** đang xuất chiến (`speciesId`, `evolution`, `skills`, `element`, `group`, `rarity`).

### Bước 2: Tìm đối thủ trong 10–15 giây
1. Người chơi bấm **Ghép cặp**. Hệ thống gửi yêu cầu lên server và hiển thị trạng thái *"Đang tìm đối thủ..."* kèm bộ đếm thời gian **10–15 giây**.
2. Server quét hàng đợi người chơi thực đang cùng tìm trận thoả mãn đồng thời:
   - `opponent_id != challenger_id`
   - Chênh lệch cấp tiến hoá pet `|evo_A - evo_B| <= 1`
   - Chênh lệch LP `|LP_A - LP_B| <= 150`
   - Số trận đã đấu giữa 2 người trong ngày hôm nay `< 2`
   - *(Nếu người chơi đang trong 10 trận đầu tiên)*: chỉ ghép với người mới khác.

### Bước 3: Rẽ nhánh kết quả ghép cặp
- **Nhánh A — Tìm thấy Người chơi thực trong 10–15s:**
  - Ghép cặp 2 người chơi (`is_bot = false`).
  - Mức thưởng áp dụng: **100% (Tỉ lệ 2)** — Sữa **8 / 5 / 2**, LP **+20 / +5 / −12**.
- **Nhánh B — Hết 10–15s không có người đang ghép:**
  - **Tầng 1 (Ưu tiên) — Bản sao số bạn bè:** Server truy vấn danh sách bạn đã kết bạn (`friendships.status = 'accepted'`, không bị chặn) của người chơi, lọc các bạn thoả `|evo_A - evo_B| <= 1`, `|LP_A - LP_B| <= 150` và số trận có vé trong ngày `< 2`. Nếu có ứng viên phù hợp, lấy **đúng pet chính & chỉ số thật** của bạn đó (`user_progress.pet_data` + `arena_profiles`) và đổi tên hiển thị thành **`Bản sao số · <Tên bạn>`** (`is_bot = true`, `isDigitalTwin = true`).
  - **Tầng 2 (Fallback) — Ghost Bot hệ thống / AI Bot:** Chỉ khi không có bạn bè nào thoả điều kiện trên, server mới lấy hồ sơ người chơi phù hợp trong hệ thống (`users` + `arena_profiles` + `user_progress`) làm Ghost Bot, hoặc fallback `generateAiBotOpponent`.
  - Mức thưởng áp dụng cho cả 2 tầng Máy: **50% (Tỉ lệ 1)** — Sữa mức Máy, LP **+10 / +2 (hoặc +3) / −6**.

---

## 3. Quy trình 2 — Mời bạn (Đấu trực tiếp với Người chơi)

### Bước 1: Chọn đối thủ từ Bạn bè
1. Người chơi mở danh sách **Bạn bè** (`/api/friends`) hoặc bấm nút **Mời bạn** ngay tại màn hình Đấu trường.
2. Chọn 1 người bạn (trạng thái `accepted`, không bị chặn).

### Bước 2: Xác nhận chế độ & Điều kiện
- **Nếu chọn Đấu có vé (tính thưởng & LP):**
  - Kiểm tra người chơi có **Vé ≥ 1**.
  - Kiểm tra số trận có vé giữa 2 người bạn trong ngày `< 2 trận` (chống cày hộ / nhường điểm).
  - Áp dụng **100% thưởng (Tỉ lệ 2)**: Sữa **8 / 5 / 2**, LP **+20 / +5 / −12**, có tính trận thắng Rương tuần.
- **Nếu chọn Đấu giao hữu (0 vé):**
  - Không kiểm tra vé, không giới hạn số trận, **0 LP – 0 Sữa – 0 Rương**.

### Bước 3: Thực hiện lời mời & Thi đấu đồng bộ 2 người (hoặc Đấu Bản sao số bất đồng bộ)
1. **Nếu chọn Mời đấu trực tiếp (Đồng bộ 2 người):**
   - Bên mời bấm **Đấu 1 vé** hoặc **Giao hữu (0 vé)** → Server tạo phòng chờ qua Socket.IO (`friend-room`) kèm bộ 10 câu hỏi chung; màn hình bên mời hiển thị *"Đang chờ [Tên bạn] đồng ý vào phòng..."*.
   - Bên được mời nhận **Banner thông báo lời mời** (`FriendDuelInviteBanner`) với 2 nút: **Đồng ý vào phòng** hoặc **Từ chối**.
   - Khi bên được mời bấm **Đồng ý**, cả 2 người chơi cùng lúc vào trận đồng bộ từng câu do server trọng tài; ngay khi cả hai hoàn thành 10 câu, server chạy `simulateBattle` bằng **đáp án thật & thời gian thật của cả hai**.
2. **Nếu chọn Đấu Bản sao số (Bất đồng bộ — bạn có thể offline):**
   - Người chơi bấm **"Đấu Bản sao số"** trên thẻ của 1 người bạn (`accepted`).
   - Server xác minh quan hệ `friendships.status = 'accepted'`, kiểm tra **Vé ≥ 1** và tổng số trận có vé trong ngày giữa 2 người **< 2 trận**.
   - Server đọc **đúng pet chính & chỉ số thật** của người bạn đó từ `user_progress.pet_data` và `arena_profiles` (không lọc bỏ nếu chênh lệch cấp tiến hoá hay LP; chỉ cảnh báo trên UI nếu chênh `> 1` cấp hoặc `> 150` LP), đổi tên hiển thị đối thủ thành **`Bản sao số · <Tên bạn>`**.
   - Server tạo trận theo vòng đời chuẩn (`/api/arena/match/start`, `mode = 'friend_twin'`, `is_bot = 1`, `opponent_id = friendId`), sinh 10 câu hỏi & đáp án AI của Bản sao số theo `BOT_ACCURACY_BY_TIER` ứng với bậc của người bạn đó.
   - Người chơi trả lời 10 câu (`/answer` → `/finish`) như trận đơn; server trả thưởng mức Máy (**50% Sữa & 50% LP**) và tính vào hạn mức `2 trận/ngày` với bạn đó.

---

## 4. Quy trình 3 — Diễn biến trong Trận & Chấm điểm Server

1. **Trong trận (Client):**
   - Hiển thị 10 câu hỏi trắc nghiệm tiếng Anh theo lượt.
   - Ghi nhận đáp án (`true/false`) và thời gian trả lời từng câu (`timeMs`).
   - **Không** cộng điểm kỹ năng pet từ các câu trả lời trong Đấu trường (D15).
2. **Chấm trận (Server — `POST /api/arena/submit`):**
   - Nếu đối thủ là Ghost Bot (`is_bot = true`), server sinh bộ 10 câu trả lời cho Bot (`generateBotAnswers`).
   - Server chạy hàm thuần `simulateBattle(snapA, snapB, answersA, answersB, seed)` đủ **10 câu** (`STOP_AT_ZERO = false`):
     - Mỗi câu: Tích `energy`/`comboCount` → Đòn cơ bản A trước B sau → Xét Trigger kỹ năng pet v0.2 (ưu tiên: `energy_full > low_hp > combo_streak > skill_match > fast_answer`, tối đa 1 kỹ năng/bên/lượt, huỷ nếu HP = 0) → Giảm hồi chiêu → Tính Bỏng cuối lượt.
   - Xác định thắng/hoà/thua theo **% HP còn lại** → bằng nhau xét **tổng thời gian trả lời ít hơn** (tính theo mili-giây).
   - *Lý do thiết kế:* Đánh đủ 10 câu giúp bên đi sau (B) không bị xử thua oan nếu hai bên cùng trả lời đúng ở lượt kết liễu, đồng thời người chơi được luyện đủ 10 câu tiếng Anh; nhánh Hoà chỉ là dự phòng khi bằng nhau cả % HP lẫn mili-giây nên thực tế hầu hết trận đều phân thắng bại rõ ràng.
3. **Ghi nhận Database (Atomic Transaction):**
   - Trừ 1 vé (nếu trận có vé).
   - Cập nhật `lp`, `tier`, `wins_this_week` trong `arena_profiles` (bậc Đồng không trừ LP).
   - Cộng thưởng Sữa vào `wallet_ledger` (`reason = 'arena_match'`, tỉ lệ 1:2 giữa Máy và Người) và `user_progress.total_xp`.
   - Lưu log trận đấu (`battle_log`, `seed`, `is_bot`) vào `arena_matches`.
4. **Hậu trận (Client):**
   - Phát lại hoạt ảnh chiến đấu & hàng đợi kỹ năng v0.2 kèm nhãn thông báo 1s.
   - Hiển thị bảng tổng kết (Sữa nhận, biến động LP, tiến độ Rương tuần).
   - Cho phép bấm **Tặng Cỏ ba lá 🍀** cho đối thủ thực (+5 Sữa cho người nhận, miễn phí, tối đa 5 lần tặng/ngày).
   - Nếu đủ mốc **5 / 15 / 30 thắng** trong tuần → mở **Rương Đồng / Bạc / Vàng** qua `POST /api/arena/claim-chest`.

---

## 5. Trạng thái triển khai trên nhánh `feat/arena` (Đã hoàn thành 2026-11-27)

| STT | Phạm vi | Việc đã làm | Trạng thái |
|---|---|---|---|
| 1 | `shared/game-config.js` | Thêm `REWARD_MILK_BOT` (`4 / 2 / 1`) theo tỉ lệ Máy 1 : Người 2 và `MATCHMAKING_WAIT_MS: 12000`. | `[x]` |
| 2 | `server/utils/arena-manager.js` | - Hàng đợi ghép cặp 12s; ghép 2 người thật tự tạo phòng đồng bộ; hết 12s fallback `findGhostBotOpponent` mang tên & pet người chơi thật.<br>- Phòng đồng bộ 2 người: `createFriendRoom`, `respondFriendRoom`, `submitFriendRoomStep` (real-time từng câu), `submitFriendRoomAnswers`, `forfeitFriendRoom` (rời trận bị xử thua), giữ đúng `evolution = 0` (Trứng C1).<br>- `submitArenaMatch`: chia thưởng Sữa `8/5/2` vs `4/2/1`, chỉ tính LP khi `useTicket === true`. | `[x]` |
| 3 | `server/routes/arena.js` | Cập nhật `/matchmake`, `/matchmake/cancel` và 7 endpoint `/friend-room*` (`/incoming`, `/respond`, `/cancel`, `/forfeit`, `/answer`, `/submit`). | `[x]` |
| 4 | `src/features/duel/` & `arena.css` | - `FriendDuelInviteBanner.jsx` thông báo lời mời toàn app (2s poll).<br>- `DuelPage.jsx`: 3 chế độ gọn (**Ghép cặp**, **Mời bạn**, **Luyện tập AI**), bỏ Tạo phòng tự do, đồng bộ từng câu (lock-step), phát hoạt ảnh đối thủ phản công, đứng im khi Hoà, xử thua khi rời trận.<br>- `arena.css`: căn giữa sân đấu & đồng bộ vị trí HUD/Pet hai bên. | `[x]` |
| 5 | `server/tests/arena-v2.test.mjs` | Bổ sung 5 test `GĐ5-11..GĐ5-15` (tỉ lệ 1:2, 0 vé = 0 thưởng, phòng đồng bộ, real-time từng câu, forfeit & Trứng C1). | `[x]` |
| 6 | **Bản sao số bạn bè (Kế hoạch 2026-12-03)** | - `arena-manager.js` + `arena-match-service.js` + `arena.js` + `migrate-v2-arena-friend-twin.sql`: ưu tiên lấy bạn bè `accepted` làm **Bản sao số** khi ghép cặp hết giờ (lọc `±1` cấp, `±150` LP) và thêm chế độ `friend_twin` + route `/api/arena/friend-twin/:friendId/preview` đấu trực tiếp từ danh sách Bạn bè (không lọc chênh lệch, giữ chỉ số thật, nhãn `Bản sao số · <Tên bạn>`).<br>- `FriendsPage.jsx` / `FriendPetPage.jsx` / `DuelPage.jsx`: nút **Đấu Bản sao số** kèm hộp xác nhận và cảnh báo chênh lệch sức mạnh nếu có.<br>- Test `server/tests/arena-friend-twin.test.mjs` (`AT-12`, `AT-11`): kiểm tra IDOR (chặn không phải bạn), giữ đúng chỉ số & tên Bản sao số, dùng chung hạn mức 2 trận/ngày 2 chiều. | `[x]` |

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-26 | Trần Trọng Phúc | Bản đầu: quy trình Ghép cặp 12s + Ghost Bot, Mời bạn đồng bộ 2 người, chấm trận trên server |
| 1.0.1 | 2026-12-03 | Trần Trọng Phúc + Antigravity | Bổ sung luồng **Bản sao số bạn bè** (tầng ưu tiên 1 khi ghép cặp fallback + nút đấu trực tiếp Bản sao số trong danh sách Bạn bè, đồng bộ vòng đời trận server P0) |
