# STD-OPS-SAFE-RELEASE-SECURITY-v1.2 — Chuẩn Bảo mật Chặt cho Gói Phát hành An toàn

| Mục | Giá trị |
|---|---|
| Loại tài liệu | STD — Quy chuẩn kỹ thuật & bảo mật · ISO/IEC/IEEE 12207 |
| Chức năng | `FT-14 OPS`, `FT-01 PLATFORM`, `FT-10 ARENA`, `FT-12 FRIENDS` |
| Phiên bản · Trạng thái | `1.2` · Review (bổ sung siết bảo mật trên nền `cowdi-safe-release-v1.1`) |
| Chủ sở hữu | Sonny (Product Owner) |
| Cập nhật gần nhất | 2026-12-03 · rà soát đối chiếu mã nguồn `server/` và nâng cấp 10 luật bảo mật chặt |
| Tài liệu liên quan | [README.md](README.md) · [PROMPT-PLATFORM-STAFF-GATE-v1.1.md](PROMPT-PLATFORM-STAFF-GATE-v1.1.md) · [PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md](PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md) · [PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md](PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md) · [PROMPT-OPS-PRIVACY-PDPL-v1.1.md](PROMPT-OPS-PRIVACY-PDPL-v1.1.md) |

---

## 1. Mục tiêu

Bổ sung các ràng buộc bảo mật bắt buộc (AppSec, chống lách luật, chống rò rỉ PII trẻ em, chống DoS/SSRF/race condition) cho 4 tài liệu trong gói `cowdi-safe-release-v1.1`, áp dụng **cùng đợt triển khai** để không tạo kẽ hở khi vận hành thực tế.

---

## 2. 10 Luật Bảo mật Chặt Bắt buộc

### Luật 1 — Fail-Closed & Default-Deny (Mặc định chặn)
- `requireFeature(feature)`: nếu truyền tên cờ không nằm trong `STAFF_ONLY_FEATURES` (`!(feature in STAFF_ONLY_FEATURES)`) phải **ném lỗi / trả `403`**, tuyệt đối không fail-open. Kiểm tra cờ động theo từng request.
- `requireConsent('core')` và kiểm tra tài khoản chưa khóa/chờ xóa (`delete_requested_at IS NULL AND privacy_locked_at IS NULL`) gắn làm **middleware toàn cục sau `requireAuth`** cho mọi `/api/*`, chỉ mở ngoại lệ theo allowlist cố định (`/api/me`, `/api/privacy/*`, `/api/me/export`, `/api/me/delete-*`, `/auth/logout`).

### Luật 2 — Thu hồi phiên tức thì & Cấm truyền JWT trên URL
- Thêm cột `token_version INT UNSIGNED NOT NULL DEFAULT 1` trên `users` và nhúng claim `tv` vào JWT; kiểm tra `tv` ở `requireAuth` và Socket.IO handshake.
- Khi đăng xuất, rút đồng ý `core`, bấm "Không đồng ý", yêu cầu xóa tài khoản hoặc bị thu hồi `is_admin`: tăng `token_version` trong DB + gọi `io.in('user:' + id).disconnectSockets(true)` ngắt toàn bộ socket đang mở.
- Thay `res.redirect('/auth-callback?token=JWT')` trong `server/routes/auth.js` bằng **one-time exchange code (TTL 30s)** đổi qua `POST /auth/exchange` (hoặc cookie `HttpOnly; Secure; SameSite=Lax`) để JWT không lọt vào log Nginx 90 ngày và lịch sử trình duyệt.
- Bổ sung **CSRF nonce** vào OAuth `state` (`server/utils/oauth-invite-state.js`) lưu trong session để chống Login CSRF.

### Luật 3 — Zero Real-Name / PII Leak tận gốc (Code + Dữ liệu cũ)
- Loại bỏ tham số `displayName` khỏi hàm gốc `resolveUserDisplayName()` trong `server/utils/friends-manager.js` để mọi API trả dữ liệu người khác không bao giờ fallback về tên Google.
- Vá toàn bộ các điểm rò `display_name` (ngoài danh sách ban đầu của v1.1):
  - `server/routes/inviteLanding.js` (`GET /i/:code` công khai)
  - `server/routes/invites.js` (`loadSenderDisplayName` và `GET /api/invites/:code` công khai)
  - `server/routes/friends.js` (`GET /api/friends/:friendCode/personal-invite`)
  - `server/utils/invite-rewards.js` (thông báo thưởng dùng `users.display_name`)
  - `server/realtime/matchmaking.js` (`matchmaking:join`)
  - `server/utils/arena-manager.js` (`findGhostBotOpponent`, `findArenaMatch`, `loadPlayerArenaSnap`)
- Chạy migration SQL tẩy dữ liệu cũ trong `invites.sender_name` và `invite_notifications.payload` nếu chứa tên thật Google.
- Chặn `PUT /api/pet-data` (`server/routes/api.js`) ghi đè `users.nickname` / `user_progress.nickname` bỏ qua `validateNickname()` (chỉ đổi biệt danh qua `PUT /api/me/nickname`).

### Luật 4 — Cưỡng chế Đồng ý 2 lớp (Trẻ em + Phụ huynh) trên Server
- Lưu chuẩn `POLICY_VERSIONS` (`policy_version`, `policy_hash`, `ui_text`) ở `shared/privacy-policy-meta.js`; server tự tra cứu để ghi `consent_records`, không tin chuỗi client gửi lên.
- Khóa cứng `account_type`: tài khoản đã chọn `'child'` không được tự đổi sang `'self16'` qua API.
- Với `account_type = 'child'`, `friends_visibility` chỉ có hiệu lực khi **bản ghi mới nhất của `parent` VÀ bản ghi mới nhất của `child` đều `granted = 1`**. Thêm xác nhận PIN phụ huynh (4–6 số lưu hash `scrypt`) hoặc xác nhận email khi thay đổi cài đặt nhạy cảm.
- Cưỡng chế `friends_visibility = true` ở cả Socket `server/realtime/presence.js`, `createAutoFriendshipFromInvite` (`server/routes/invites.js`), `GET /api/friends/lookup` (ưu tiên chỉ tìm bằng mã 8 ký tự / QR, tránh dò email trẻ em), `GET /api/friends/:friendCode/personal-invite`, `GET /api/invites/:code`, `GET /i/:code`, và `GET /api/student-rankings` (bắt buộc `requireAuth`).

### Luật 5 — Xóa tài khoản & Ẩn danh hóa triệt để
- Yêu cầu xóa tài khoản phải xác thực mạnh hơn biệt danh: nhập **email tài khoản** (hoặc xác thực OAuth lại trong vòng 10 phút) + gửi email cảnh báo cho phụ huynh biết có yêu cầu xóa và cách hủy trong 7 ngày.
- Khi xóa tài khoản, ẩn danh hóa `consent_records` và `privacy_requests`: không chỉ đặt `user_id = NULL` mà phải đặt `subject_hash = HMAC(user_id)` và **xóa trắng** `contact = '[deleted]'`, `detail = NULL`, `note = NULL`, `user_agent = NULL`.
- Bổ sung kiểm thử tự động quét `information_schema.COLUMNS` để đảm bảo không bảng nào chứa `user_id` (hoặc `sender_id`, `claimed_by`, `reporter_id`, `reported_id`, `user_low`, `user_high`, `challenger_id`, `opponent_id`) bị bỏ sót khi chạy job xóa.
- Khi bấm "Không đồng ý" hoặc xóa tài khoản, client xóa sạch `localStorage`, `sessionStorage`, `IndexedDB` và Cache Storage PWA.

### Luật 6 — Cổng Push tập trung: Giờ yên lặng + Consent + Chống SSRF
- Kiểm tra **giờ yên lặng 21:00–07:00 VN**, **`push` consent** và **`delete_requested_at IS NULL`** tại 1 điểm duy nhất là `sendPushToUser()` (`server/config/push.js`), áp dụng đồng loạt cho `reminder.js`, `schedule-reminder.js` và Điểm Chăm.
- Tại `POST /api/push/subscribe`: kiểm tra `push` consent + **whitelist domain endpoint** (`https://` của Google/Mozilla/Apple/Windows) để chặn SSRF; không cho `ON DUPLICATE KEY UPDATE` chiếm endpoint của user khác.
- Khóa `requireAdmin` hoặc tắt `POST /api/push/test` ở môi trường production.

### Luật 7 — Chống Gian lận, CPU DoS & Race Condition ở Mini Games Friend Copy
- Rate-limit `/api/minigame/start` **1 lần / 5 giây / user**, tối đa **1 trận `in_progress` / user**, validate `gameId` theo whitelist 6 game, và cache `computeCopyProfile` theo bucket `(rBucket, pBucket, tBucket, gameId)` (TTL 10 phút) để chống CPU DoS trên single-thread Node.
- `/api/minigame/:id/finish` chạy trong DB transaction + `SELECT ... FOR UPDATE` kiểm tra trạng thái chưa chốt trước khi cộng Sữa và Điểm Chăm.
- Kiểm tra `MIN_EVENT_GAP_MS[gameId]`, `MIN_WIN_DURATION_MS[gameId]`, giới hạn `maxEventsPerMatch`, và `endAtMs <= now - startedAtMs + 1000`.
- Không trả số bài chính xác `lessonsToEven` (`{n}`) hoặc thông số nội bộ (`copy_p_target`, `copy_ratio`, `copy_accuracy`) về client; chỉ trả khoảng thô (`1–3 bài`, `4–10 bài`, `>10 bài`).

### Luật 8 — An toàn Điểm Chăm & Giấy khen PDF
- Dùng **`POST /api/quarter/:quarterId/certificate.pdf`** (nhận `{ recipientName }` qua body JSON, **cấm `GET` với `?name=...`** để tên thật trẻ không rơi vào log Nginx và lịch sử trình duyệt). Cấm log body route này; trả header `Cache-Control: no-store`.
- Sinh PDF bằng thư viện thuần (`pdfkit`), **cấm render HTML→PDF** (chống XSS/SSRF/LFI); lọc `recipientName` theo whitelist chữ Việt + dấu cách (2–60 ký tự); rate-limit 5 lần/giờ/user.
- Quà mốc Điểm Chăm: `INSERT IGNORE INTO quarter_rewards_claimed` trước trong transaction, chỉ cộng ví khi `affectedRows === 1`.
- `streak7` chỉ tính từ lịch sử hoàn thành bài do server ghi nhận, tuyệt đối không tin `streak` gửi từ `PUT /api/progress`.

### Luật 9 — Gia cố Hạ tầng Express & Socket.IO
- Xóa fallback `'cowdi_session_secret'` ở `server/index.js`: ở production, thiếu hoặc secret < 32 ký tự phải từ chối khởi động (`process.exit(1)`).
- Bổ sung `helmet` (CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`).
- Giảm `express.json({ limit: '10mb' })` xuống `256kb`.
- Ẩn `err.message` chi tiết ở error handler 5xx trên production; thu gọn `/health` công khai chỉ trả `{ status: 'ok' }`.
- Trong `server/realtime/index.js`: khóa cả `registerInvites` (ngoài `registerMatchmaking`, `registerFriendRoom`) và đăng ký stub handler trả `{ ok: false, error: 'feature_locked' }` cho socket thường.

### Luật 10 — Audit Log Quản trị Bất biến (`admin_audit_logs`)
- Mọi thao tác admin trên dữ liệu cá nhân/PDPL (`/admin/privacy`, đổi trạng thái yêu cầu, chạy/dry-run job xóa, `admin_adjust` điểm quý, xem danh sách user) bắt buộc ghi vào `admin_audit_logs` (`admin_id`, `action`, `target_user_id`, `reason`, `before_json`, `after_json`, `ip`, `created_at`).

---

## 3. Áp dụng theo từng tài liệu trong gói

| Tài liệu | Bổ sung bắt buộc theo `STD-v1.2` |
|---|---|
| [PROMPT-PLATFORM-STAFF-GATE-v1.1.md](PROMPT-PLATFORM-STAFF-GATE-v1.1.md) | Áp Luật 1 (fail-closed `requireFeature`), Luật 2 (JWT exchange code + `token_version` + OAuth nonce), Luật 3 (vá đủ 7 chỗ rò `display_name` + tẩy `invites.sender_name` + khóa `PUT /api/pet-data` nickname), Luật 4 (gắn `requireAuth` cho `/api/student-rankings`), Luật 9 (khóa `registerInvites` + stub ack Socket.IO + hardening Express). |
| [PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md](PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md) | Áp Luật 1 (`requireConsent('core')`), Luật 4 (kiểm `friends_visibility` 2 chiều), Luật 7 (chống CPU DoS `computeCopyProfile`, khóa transaction `/finish`, giới hạn nhịp sự kiện theo game, ẩn số liệu chính xác `lessonsToEven`). |
| [PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md](PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md) | Áp Luật 6 (giờ yên lặng push ở tầng `sendPushToUser`), Luật 8 (`POST certificate.pdf`, `pdfkit`, `INSERT IGNORE` trước khi cộng quà, `streak7` server-authoritative), Luật 10 (`admin_audit_logs` cho `admin_adjust`). |
| [PROMPT-OPS-PRIVACY-PDPL-v1.1.md](PROMPT-OPS-PRIVACY-PDPL-v1.1.md) | Áp Luật 1 (middleware `requireConsent` mặc định chặn), Luật 2 (`token_version` + ngắt socket), Luật 4 (PIN phụ huynh / khóa `account_type` + chặn `presence`/auto-friend/email lookup khi chưa đồng ý), Luật 5 (xác thực email khi xóa + xóa sạch PII trong `consent_records`/`privacy_requests` + test tự động quét mọi bảng), Luật 10 (`admin_audit_logs` + bổ sung bước xoay secret khẩn cấp vào Runbook 72h). |
