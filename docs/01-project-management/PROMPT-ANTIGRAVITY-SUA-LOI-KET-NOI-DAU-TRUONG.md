# Prompt Antigravity: sửa lỗi "Lỗi kết nối máy chủ Đấu trường."

> Dán nguyên phần dưới vào Antigravity (chế độ Planning). Làm xong thì ghi vào TASK.md mục "Hotfix Đấu trường".

---

Bạn đang làm trên repo Cowdi English. Hãy đọc `.agents/rules/kinh-te-v2.md` và TASK.md trước. Nhiệm vụ: sửa lỗi người chơi hay bị toast **"Lỗi kết nối máy chủ Đấu trường."** trên production. Làm đúng thứ tự, mỗi bước xong thì chạy test/lint rồi mới sang bước sau. **Không** đổi luật chơi, phần thưởng hay giá cả.

## Bối cảnh (đã điều tra)

- Toast này chỉ hiện ở 2 chỗ trong `src/features/duel/DuelPage.jsx`: catch của luồng `/api/arena/match/start` (≈ dòng 905) và catch của `/api/arena/match/:id/finish` (≈ dòng 1491).
- Nó hiện khi: (a) mất mạng; (b) server trả về **HTML thay vì JSON**, ví dụ nginx 502/504 khi Node đang restart/crash, hoặc Express trả 404 "Cannot POST" / lỗi parse body mặc định; (c) **bất kỳ lỗi JS nào** trong khối code dựng trận *sau* khi fetch đã xong (set state, PET_REGISTRY, resolvePetImage…). Vì thế thông báo đang che mất nguyên nhân thật.
- `/answer` lỗi thì bị nuốt im lặng: câu trả lời bị tính sai, câu tiếp theo không về.
- `cleanupExpiredArenaMatches` so sánh `deadline_at < DATE_SUB(NOW(), …)`. Nhưng pool mysql2 ghi Date theo `+00:00`, còn `NOW()` theo múi giờ phiên MySQL (VPS VN thường là +07:00). Nếu lệch, mọi trận đang chơi sẽ bị job chốt "hết giờ" trong ≤ 60 giây.

## Bước 1: Client không nói dối nữa (DuelPage.jsx)

1. Tạo helper `safeJson(res)`: đọc `res.text()` rồi `JSON.parse` trong try. Lỗi parse thì trả `{ __nonJson: true, status: res.status }`.
2. Tách try/catch: **chỉ** bọc phần `authFetch` + `safeJson` trong catch "mạng". Phần dựng trận sau đó bọc catch riêng: `console.error` + toast "Lỗi hiển thị trận đấu, vui lòng thử lại."
3. Thông báo theo trường hợp:
   - `TypeError` hoặc mất mạng → "Mất kết nối mạng, đang thử lại…"
   - status 502/503/504 hoặc `__nonJson` → "Máy chủ đang khởi động lại, thử lại sau vài giây (mã {status})."
   - 429 → dùng message của server.
   - Còn lại → `data.error`.
4. `/answer` và `/finish` (server đã idempotent): retry tối đa 3 lần với backoff 500 ms / 1 s / 2 s khi gặp lỗi mạng hoặc 5xx. Hết lượt retry thì hiện toast, **không** tự tính câu sai im lặng.
5. `/match/start` (có trừ vé): client tạo `clientRequestId` (uuid) gửi kèm, retry 1 lần với **cùng** id (xem bước 2.4).
6. Chặn bấm "Ghép cặp" 2 lần liên tiếp (disable nút khi `matchmaking === true`).

## Bước 2: Server luôn trả JSON và không chết im lặng

1. `server/index.js`, sau các route:
   - `app.use('/api', (req, res) => res.status(404).json({ error: 'API không tồn tại: ' + req.method + ' ' + req.originalUrl }))`
   - error middleware 4 tham số trả `res.status(err.status || 500).json({ error: … })`, bao gồm lỗi parse JSON của `express.json`.
2. Thêm `process.on('unhandledRejection', …)` và `process.on('uncaughtException', …)` để log đầy đủ stack (uncaughtException log xong thì `process.exit(1)` để PM2 dựng lại).
3. Xoá lời gọi `startArenaCleanupJob()` bị lặp (hiện gọi 2 lần trong `start()`). Đổi log khởi động cho đúng.
4. Idempotency cho `/match/start`: thêm cột `client_request_id VARCHAR(64) NULL` + `UNIQUE (challenger_id, client_request_id)` vào `arena_matches`. Viết migration mới `server/db/migrate-v2-arena-p0b.sql`, idempotent theo mẫu procedure của p0. Nếu id đã tồn tại thì trả lại trận cũ (match + câu hỏi đang phục vụ), không trừ vé lần 2.
5. `startArenaMatch`: gộp 10–15 câu `INSERT INTO arena_match_questions` thành **1 câu INSERT nhiều dòng** để transaction ngắn lại.
6. `server/config/database.js`: thêm `connectTimeout: 10000`, `enableKeepAlive: true`, `keepAliveInitialDelay: 10000`. Giữ `connectionLimit: 10`.

## Bước 3: Sửa lệch múi giờ của job dọn trận

1. Trong `cleanupExpiredArenaMatches`, thay `NOW()` bằng `UTC_TIMESTAMP()`.
2. Rà toàn bộ `server/` các chỗ so sánh cột DATETIME do Node ghi (deadline_at, finished_at…) với `NOW()`/`CURDATE()`, rồi đổi sang UTC tương ứng. **Không** đổi `time_zone` của cả session (sẽ ảnh hưởng nhiều chỗ khác).
3. Viết test: tạo trận có `deadline_at = now + 5 phút` → chạy cleanup → trận vẫn `pending`.

## Bước 4: Health check sâu + log

1. `GET /health` thêm `db: 'ok' | 'error'` (chạy `SELECT 1` có timeout 2 s), `uptimeSec`, `rssMB` (`process.memoryUsage().rss`).
2. Log 1 dòng cho mỗi request `/api/arena/*` lỗi: method, path, status, userId, thời gian xử lý.

## Bước 5: Giảm polling (lỗi ERR_HTTP2_PROTOCOL_ERROR)

Hiện mỗi người chơi gửi khoảng 1,5–2 request/giây: `incoming` 2 s, `friend-room/:id` 800 ms bằng `setInterval` không chờ request trước, cộng thêm vòng chờ 1,5 s. Lượng này dễ vượt ngưỡng chống CC của tường lửa aaPanel; khi bị chặn, nginx cắt kết nối và trình duyệt báo `ERR_HTTP2_PROTOCOL_ERROR`.

1. Viết hook `usePoll(fn, { interval, enabled })` dùng `setTimeout` nối tiếp: chỉ gọi lần sau khi lần trước xong, không chồng request. Khi lỗi thì backoff: interval × 2, tối đa 10 s. Thành công thì về lại interval gốc. Tạm dừng khi `document.hidden`.
2. `incoming`: 5 s. Chỉ chạy ở lobby **và** khi không có phòng đang chờ hoặc đang đấu.
3. Sync trận bạn bè: 1,2 s. Bỏ các dep `waitingStepSync`, `currentQ` khỏi useEffect (đọc qua ref), để không bị tạo lại interval và gọi ngay mỗi lần đổi câu.
4. Mỗi thời điểm chỉ **một** vòng poll cho một roomId: vòng chờ chấp nhận lời mời, vòng sync và vòng chờ nộp bài không được chạy song song.
5. Server: endpoint `GET /friend-room/:roomId` nhận `?since=<version>`. Room thêm trường `version` tăng mỗi lần đổi trạng thái; nếu không đổi thì trả `204` để tiết kiệm.
6. (P1, ghi vào TASK.md) Chuyển sang SSE `/api/arena/stream` thay cho polling.

## Bước 6: Chống deploy thiếu file (đã làm sập server 28/11)

Log PM2 ngày 28/11: `Cannot find module '/www/wwwroot/cowdi.net/src/data/quiz/duel-quiz-pool.js'`. Server chết và khởi động lại liên tục khoảng 25 phút.

1. Tạo `scripts/verify-deploy.mjs`: import thử `src/data/quiz/duel-quiz-pool.js`, `src/data/lessons/index.js`, `shared/battle-engine.js`, `shared/game-config.js`. Thiếu file nào thì in rõ đường dẫn và `exit 1`.
2. `deploy.ps1` in thêm bước: "Chạy `node scripts/verify-deploy.mjs`, thấy OK rồi mới Restart."
3. (Tuỳ chọn) Chuyển `duel-quiz-pool.js` sang `shared/` để server không còn phụ thuộc thư mục `src/` của frontend.

## Bước 7: Ghép trận Xếp hạng tối đa 15 giây, sau đó dùng Ghost Bot mang tên người thật

Luật (đã chốt):
- Tìm người thật tối đa **15 giây**.
- Hết 15 giây mà không có ai thì đấu với **Ghost Bot**. Ghost Bot mang tên hiển thị và pet (snapshot từ DB) của một người chơi thật, nhưng **do server điều khiển**.

1. `shared/game-config.js`: `ARENA_CONFIG.MATCHMAKING_WAIT_MS = 15000`. Mọi chỗ dùng số này phải đọc từ config, không hard-code (client countdown, server).
2. Server `arena-manager.js`:
   - `QUEUE_TTL_MS` ≥ `MATCHMAKING_WAIT_MS + 5000` (= 20000), để người đang chờ không bị xoá khỏi hàng đợi trước khi hết 15 giây.
   - Lưu `queuedAt` khi vào hàng đợi. Nếu client gọi `/matchmake` khi đã quá 15 giây thì trả `{ status: 'timeout' }`.
3. Client `DuelPage.jsx`:
   - Countdown 15 → 0. Gọi poll `/matchmake` qua `usePoll` của Bước 5, mỗi 2 giây.
   - Hết giờ: gọi `/matchmake/cancel`, rồi gọi **ngay** `/match/start` `{ mode: 'ranked' }`. Server tự chọn Ghost Bot.
   - Chống race: nếu `/matchmake/cancel` trả về là đã ghép được phòng thật, thì vào phòng thật, **không** gọi `/match/start`. Server `cancel` phải trả `{ room }` nếu người này vừa được ghép.
   - Nút "Huỷ tìm trận" dừng mọi thứ, không trừ vé.
4. Chọn Ghost Bot (`findGhostBotOpponent`):
   - Lấy người chơi thật có LP gần nhất (±150, nới dần ±300 → ±600 → bất kỳ).
   - Không chọn chính mình. Không chọn người vừa đấu trong 3 trận gần nhất. Ưu tiên người đã chơi trong 14 ngày gần đây.
   - Dùng `display_name` và snapshot pet **thật** của họ (loài, tiến hoá, hệ, kỹ năng), không bịa.
   - Độ chính xác của bot theo `BOT_ACCURACY_BY_TIER` của **người tìm trận**.
   - Không còn người thật nào phù hợp thì dùng `generateAiBotOpponent`.
   - Sửa luôn lỗi `Math.max(1, …)` tiến hoá trong hàm này.
5. Người bị mượn tên/pet **không** bị ảnh hưởng gì: không đổi LP, không đổi trận thắng tuần, không có trong lịch sử của họ.
6. Phần thưởng và LP khi thắng Ghost Bot giữ nguyên quy tắc hiện có trong `ARENA_CONFIG`. **Không** đổi số.
7. Giao diện: trận Ghost Bot hiển thị như trận thường (tên + pet của người kia). Không hiện chữ "Bot".
8. Test:
   - (a) 2 người cùng tìm trong 15 giây → ghép với nhau.
   - (b) 1 người → đúng khoảng 15 giây thì vào trận Ghost Bot, không trừ 2 vé.
   - (c) Ghép được người thật đúng lúc cancel → vào phòng thật.
   - (d) Ghost Bot không bao giờ là chính mình.

## Thứ tự ưu tiên khi làm

Bước 5 → 1 → 6 → 7 → 2 → 3 → 4.

## Kiểm tra cuối

- `npm test` (server) pass. Thêm test cho `safeJson`, 404 JSON và cleanup múi giờ.
- Thử tay: tắt server giữa trận → client báo "Máy chủ đang khởi động lại", bật lại → `/answer` retry thành công, không mất vé.
- Cập nhật TASK.md + ghi quyết định (skill `ghi-quyet-dinh`) nếu có thay đổi schema.
