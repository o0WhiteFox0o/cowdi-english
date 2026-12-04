# PROC-ARENA-MATCHMAKING — Kiểm toán Điểm yếu & Quy trình Nghiệp vụ Ghép cặp Đấu trường (v1.1)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROC — Quy trình nghiệp vụ · ISO/IEC/IEEE 12207 |
| Chức năng | `FT-10 ARENA` — Đấu trường & Duel |
| Phiên bản · Trạng thái | `1.1.1` · Review (bổ sung Bản sao số bạn bè 2026-12-03) |
| Chủ sở hữu | Trần Trọng Phúc · Sonny (PO) |
| Cập nhật gần nhất | 2026-12-03 · Trần Trọng Phúc — bổ sung ưu tiên **Bản sao số bạn bè** trong fallback ghép cặp và chế độ chọn đấu Bản sao số trực tiếp từ danh sách Bạn bè |
| Tài liệu gốc | [PROC-ARENA-PVP-WORKFLOW-v1.0.md](PROC-ARENA-PVP-WORKFLOW-v1.0.md) · [SRS-ARENA-PVP-RULES-v1.0.md](SRS-ARENA-PVP-RULES-v1.0.md) |
| Mã nguồn đối chiếu | `server/routes/arena.js` · `server/utils/arena-manager.js` · `server/utils/arena-match-service.js` · `server/realtime/matchmaking.js` · `src/features/duel/DuelPage.jsx` · `src/features/duel/FriendDuelInviteBanner.jsx` |

---

## Phần A — Kiểm toán Điểm yếu Hệ thống Ghép cặp Hiện tại

Kết quả rà soát trực tiếp trên mã nguồn nhánh `main` (tính đến `2026-11-28`) chỉ ra **7 điểm yếu** khi nhiều người chơi ghép cặp đồng thời hoặc vận hành trên môi trường production:

| Mã | Mức độ | Vấn đề & Vị trí mã nguồn | Tác động thực tế | Trạng thái |
|---|---|---|---|---|
| **AM-01** | **High** | **Race condition trong hàng đợi khi nhiều người ghép cùng lúc** (`server/utils/arena-manager.js` — `findArenaMatch`)<br/>Trước bản vá, vòng lặp quét `arenaMatchQueue` không khóa ứng viên (`cand`) trước các lệnh `await` DB (`SELECT COUNT(*)`, `loadPlayerArenaSnap`). Hai người B và C vào cùng lúc có thể ghép trúng cùng 1 người A đang chờ, ghi đè `matchedWith`/`matchedRoomId`. | Tạo phòng "ma" khiến một người vào phòng không có đối thủ hoặc rơi vào lỗi kết nối. | **Đã vá** (`cand.matching = true` đồng bộ) |
| **AM-02** | **High** | **Truy vấn N+1 trong vòng lặp hàng đợi** (`server/utils/arena-manager.js` — `findArenaMatch`)<br/>Mỗi lần user poll 2s, server chạy 1 query `SELECT COUNT(*) FROM arena_matches` cho từng ứng viên trong `arenaMatchQueue`. | Khi 20–50 người chờ cùng lúc, số query DB tăng theo bình phương (`O(N²)` mỗi 2 giây), dễ gây nghẽn connection pool. | **Đã vá** (gộp 1 query `GROUP BY opponent_id`) |
| **AM-03** | **High** | **Hàng đợi và Phòng đồng bộ lưu trên RAM 1 process** (`arenaMatchQueue`, `arenaFriendRooms`, `server/realtime/*`)<br/>Chạy 1 tiến trình Node (PM2 fork); đã có job hoàn vé phòng treo khi restart (`refundOrphanedFriendRoomTickets`) và chừa sẵn chỗ cắm `@socket.io/redis-adapter`. | Chưa chạy đa worker khi chưa bật Redis; restart làm mất phòng đang mở (đã hoàn vé tự động). | **Đã xử lý một phần** (chờ Redis adapter khi scale nhiều tiến trình) |
| **AM-04** | **Medium** | **Chưa kiểm tra Vé đấu (`tickets >= 1`) tại `POST /api/arena/matchmake`** (`arena-manager.js#L352-L541`)<br/>`findArenaMatch` không kiểm tra `profile.tickets > 0` trước khi cho vào hàng đợi và gán cứng `hasTicket: true` khi tạo phòng đồng bộ (`#L457`). | Người chơi hết vé (hoặc gọi API trực tiếp) vẫn ghép được vào phòng xếp hạng với người có vé; đến lúc `submitArenaMatch` mới bị hạ `useTicket = false`. | **Tồn đọng** |
| **AM-05** | **Medium** | **Rời tab / mất mạng khi chờ ghép hoặc đang đấu** (`server/realtime/matchmaking.js`, `friend-room.js`)<br/>Socket `disconnect` xoá khỏi hàng đợi ngay; trong phòng 2 người giữ chỗ 20 giây (`room:opponent_reconnecting`), quá 20s tự `forfeitFriendRoom`. | Không còn kẹt người đã thoát tab trong hàng đợi hay treo phòng vô hạn. | **Đã xử lý** |
| **AM-06** | **Medium** | **Tin cậy `petSnapshot` & `quizData` từ `req.body` của Client** (`arena.js#L57`, `arena-manager.js#L517-L518`)<br/>Dù `resolveSnapshot` chuẩn hoá chỉ số theo loài/cấp tiến hoá, `evolution` và `skills` vẫn lấy từ client gửi lên thay vì đọc từ `user_progress.pet_data` trong DB. | Nguy cơ client sửa payload để dùng pet cấp tiến hoá hoặc bộ câu hỏi tự tạo khi ghép cặp. | **Tồn đọng** |
| **AM-07** | **Low** | **HTTP Short Polling tần suất cao** (`DuelPage.jsx`, `FriendDuelInviteBanner.jsx`)<br/>Đã thay toàn bộ polling `incoming`, `/matchmake`, và `friend-room/:id` bằng 1 kết nối Socket.IO/tab; chỉ fallback REST `GET /friend-room/:id` (5s) khi mất kết nối > 15s (`useRealtimeDegraded`). | Giảm hẳn tải HTTP và loại bỏ độ trễ/lỗi poll mạng chập chờn. | **Đã xử lý** |

---

## Phần B — Quy trình Nghiệp vụ Chuẩn Ghép cặp Đấu trường (Target v1.1)

### 1. Sơ đồ Luồng Nghiệp vụ Tổng quát

```mermaid
flowchart TD
    A["Người chơi bấm Ghép cặp"] --> B["Client kiểm tra trạng thái kết nối & chuẩn bị vào hàng đợi"]
    B --> C["Server nhận POST /api/arena/matchmake"]
    C --> D{"Kiểm tra Vé đấu (tickets >= 1)"}
    D -->|"Hết vé"| E["Trả lỗi 400: Hết vé đấu<br/>Gợi ý học bài hoặc Luyện tập AI"]
    D -->|"Đủ vé"| F["Đọc Pet Snapshot chuẩn từ DB user_progress<br/>& Lấy danh sách số trận trong ngày (1 query)"]

    F --> G{"Đã được người khác<br/>ghép sẵn trong queue?"}
    G -->|"Có"| H["Xoá khỏi queue & Trả về Phòng đồng bộ"]
    G -->|"Chưa"| I["Quét hàng đợi tìm ứng viên hợp lệ<br/>(không khóa matching · tiến hoá ±1 · LP ±150 · <2 trận/ngày 2 chiều)"]

    I -->|"Tìm thấy"| J["Đặt cờ khóa đồng bộ cand.matching = true<br/>Tạo phòng đồng bộ 2 người (100% thưởng)"]
    J --> K["Ghi nhận ghép cặp & Trả trạng thái matched"]

    I -->|"Chưa có ai"| L{"allowBotFallback?"}
    L -->|"false (đang chờ 0–12s)"| M["Đưa vào hàng đợi & Trả waiting"]
    M --> N["Client chờ 12s (poll nhẹ 2s/lần, tự bỏ qua lỗi mạng tạm)"]
    N -->|"User bấm Huỷ / Đóng tab"| O["Gửi /matchmake/cancel (keepalive) & Xoá khỏi queue"]
    N -->|"Hết 15s hoặc bấm Đấu ngay với Máy"| P["Gọi lại với allowBotFallback = true"]
    L -->|"true"| Q1{"Có bạn bè (accepted) thoả<br/>±1 cấp, ±150 LP, <2 trận/ngày?"}
    Q1 -->|"Có"| Q2["Ghép Bản sao số bạn bè (50% thưởng)<br/>Đổi tên 'Bản sao số · Tên bạn' + Chỉ số thật"]
    Q1 -->|"Không"| Q3["Fallback Ghost Bot hệ thống (50% thưởng)<br/>hoặc AI Bot nếu DB chưa có ứng viên"]
```

### 2. Sơ đồ Tuần tự Chống Trùng Ghép (Concurrency Safe)

```mermaid
sequenceDiagram
    participant A as Người chơi A (đang chờ)
    participant B as Người chơi B
    participant C as Người chơi C
    participant S as Server (arenaMatchQueue)
    participant DB as MySQL

    A->>S: POST /matchmake (allowBotFallback=false)
    S-->>A: { status: "waiting", waitMs: 12000 }

    par B và C cùng bấm Ghép cặp
        B->>S: POST /matchmake
        C->>S: POST /matchmake
    end

    S->>DB: 1 query lấy dailyOppCount của B & C
    S->>S: B khóa đồng bộ A (cand.matching = true)
    Note over S,C: C thấy A.matching === true nên bỏ qua A,<br/>không bao giờ ghép đè phòng của B
    S->>DB: loadPlayerArenaSnap(A) & loadPlayerArenaSnap(B)
    S-->>B: { status: "matched", room: room_AB }

    A->>S: Poll POST /matchmake (allowBotFallback=false)
    S-->>A: { status: "matched", room: room_AB }
    S-->>C: { status: "waiting" } (chờ ứng viên khác hoặc Ghost Bot sau 12s)
```

---

### 3. Quy định Nghiệp vụ Chi tiết Từng Bước

#### Bước 1: Kiểm tra Điều kiện Đầu vào (Server-side Gate)
1. Xác thực JWT (`requireAuth`) và lấy `arena_profiles` của người chơi.
2. **Chế độ Xếp hạng (Ghép cặp)**:
   - Bắt buộc `tickets >= 1`. Nếu `tickets <= 0`, từ chối ngay (`400`) trước khi đưa vào hàng đợi.
   - Chốt `petSnapshot` từ `user_progress.pet_data` trên server (chỉ cho phép client chọn `petInstanceId` hợp lệ thuộc sở hữu của user, không tin chỉ số `evolution`/`skills` thô từ client).
3. **Chế độ Luyện tập AI (`practice = true`)**: không kiểm tra vé, không vào hàng đợi, tạo ngay đối thủ AI Bot (`0` LP, `0` Sữa, `0` Rương).

#### Bước 2: Tiêu chí Ghép cặp & Chống Trùng Lặp
Khi quét hàng đợi `arenaMatchQueue`:
1. **Bỏ qua chính mình** (`otherId === userId`) và **bỏ qua ứng viên đã ghép hoặc đang được ghép** (`cand.matchedWith || cand.matching`).
2. **Lọc cân bằng**:
   - Chênh lệch tiến hoá pet: `|evo_A - evo_B| <= 1`.
   - Chênh lệch điểm hạng LP: `|LP_A - LP_B| <= 150` (có thể nới lên `±300` ở giây thứ `6..12` nếu chưa có đối thủ).
   - Tân thủ (≤ 10 trận đầu): ưu tiên ghép với người chơi mới khác.
3. **Chống cày điểm (2 chiều)**:
   - Tổng số trận đã đấu có vé trong ngày giữa cặp `(A, B)` ở **cả 2 chiều** (`(A,B)` hoặc `(B,A)`) phải `< 2 trận/ngày`.
4. **Khóa đồng bộ trước `await`**:
   - Ngay khi chọn được ứng viên `cand`, gán `cand.matching = true` trước khi thực hiện bất kỳ truy vấn DB bất đồng bộ nào. Nếu tạo phòng gặp lỗi, phải giải phóng `cand.matching = false` trong `catch/finally`.

#### Bước 3: Rẽ nhánh Kết quả & Huỷ Hàng đợi
- **Nhánh 1 — Ghép thành công 2 Người chơi thực (`is_bot = false`)**:
  - Tạo phòng đồng bộ (`arenaFriendRooms`), dùng chung bộ 10 câu hỏi do server sinh hoặc xác thực.
  - Cả 2 bên cùng vào trận đồng bộ câu hỏi; rời trận giữa chừng bị xử thua (`forfeitFriendRoom`).
  - Áp dụng **100% thưởng**: Sữa `8 / 5 / 2`, LP `+20 / +5 / −12`, tính thắng Rương tuần.
- **Nhánh 2 — Hết thời gian chờ (hoặc chọn Đấu ngay với Máy)**:
  - Xoá user khỏi `arenaMatchQueue` (`leaveArenaQueue`).
  - **Tầng 1 — Bản sao số bạn bè (`findFriendDigitalTwinOpponent`):** truy vấn danh sách bạn đã kết bạn (`friendships.status = 'accepted'`, không bị chặn), lọc cân bằng `|evo_A - evo_B| <= 1`, `|LP_A - LP_B| <= 150`, số trận có vé trong ngày 2 chiều `< 2`. Lấy **đúng pet & chỉ số thật** của bạn đó qua `resolveSnapshot`, gắn tên hiển thị **`Bản sao số · <Tên bạn>`** (`isBot = true`, `isDigitalTwin = true`).
  - **Tầng 2 — Ghost Bot hệ thống (`findGhostBotOpponent`):** chỉ chạy khi người chơi chưa có bạn bè hoặc không có bạn nào thoả điều kiện cân bằng trên; nếu DB vẫn chưa có ứng viên thì fallback `generateAiBotOpponent`.
  - Áp dụng **50% thưởng**: Sữa mức Máy, LP `+10 / +2 (hoặc +3) / −6`.
- **Nhánh 2b — Chọn đấu Bản sao số trực tiếp theo `friendId` (`mode = 'friend_twin'`)**:
  - Không qua hàng đợi; gọi thẳng `/api/arena/match/start` với `{ mode: 'friend_twin', friendId, petInstanceId }`.
  - Server xác minh `friendships.status = 'accepted'` (`403` nếu không phải bạn), kiểm tra Vé ≥ 1 và tổng trận trong ngày với `friendId` `< 2`.
  - **Không lọc loại trừ chênh lệch tiến hoá / LP**: giữ nguyên pet & chỉ số thật của bạn đó từ DB, gắn tên **`Bản sao số · <Tên bạn>`** (cả lúc tạo trận lẫn lúc khôi phục trận `getArenaMatchState`). Áp dụng **50% thưởng Máy**.
- **Nhánh 3 — Huỷ tìm trận / Thoát trang / Mất kết nối**:
  - Client gửi `POST /api/arena/matchmake/cancel` (dùng `keepalive: true` khi `pagehide`/`beforeunload`) để xoá ngay entry khỏi hàng đợi.
  - Hàng đợi tự dọn các entry quá `QUEUE_TTL_MS = 20s`.

#### Bước 4: Xử lý Lỗi Mạng & Chịu tải (Resilience)
- Client **không** gửi lại `quizData` ở các nhịp poll `2s`; chỉ gửi ở lượt đăng ký đầu tiên.
- Một nhịp poll lỗi mạng tạm thời (`502/504/network`) **không** được ngắt phiên ghép; client giữ bộ đếm chờ và thử lại ở nhịp tiếp theo.
- Khi kết thúc 12s gọi `allowBotFallback = true`, nếu gặp lỗi nhất thời thì retry tự động 1 lần trước khi thông báo lỗi cho người dùng.

---

### 4. Lộ trình Nâng cấp Kỹ thuật Đề xuất

| Ưu tiên | Hạng mục | Giải pháp đề xuất |
|---|---|---|
| **P1 (Ngắn hạn)** | Khắc phục **AM-04, AM-05, AM-06** | Kiểm tra `tickets >= 1` và đọc `pet_data` từ DB ngay trong `findArenaMatch`; kiểm tra giới hạn 2 trận/ngày theo cả 2 chiều; thêm `pagehide` cancel với `keepalive: true`. |
| **P2 (Trung hạn)** | Giảm tải polling (**AM-07**) | Tăng chu kỳ poll banner `/friend-room/incoming` lên 5–8s (hoặc chỉ poll khi tab đang `visibilityState === 'visible'`), ghép cặp dùng long-polling hoặc SSE. |
| **P3 (Dài hạn)** | Chuyển trạng thái khỏi RAM (**AM-03**) | Lưu `arenaMatchQueue` và `arenaFriendRooms` trên Redis (hoặc bảng tạm MySQL + WebSocket/Socket.IO) để hỗ trợ chạy nhiều worker/server không mất trận. |

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.1 | 2026-11-28 | Trần Trọng Phúc | Kiểm toán AM-01..AM-07 & quy trình ghép cặp Target v1.1 (cập nhật AM-03/05/07 sau Socket.IO 2026-11-29) |
| 1.1.1 | 2026-12-03 | Trần Trọng Phúc + Antigravity | Bổ sung tầng ưu tiên **Bản sao số bạn bè** vào Nhánh 2 fallback của Ghép cặp và bổ sung Nhánh 2b đấu trực tiếp Bản sao số theo `friendId` |
