# Prompt Antigravity: Chuyển Đấu trường sang WebSocket (Socket.IO), tối ưu cho nhiều người chơi

> Dán phần dưới vào Antigravity (chế độ Planning). Làm **sau** hotfix lỗi kết nối (các Bước 1, 6, 7, 2, 3, 4 của `PROMPT-ANTIGRAVITY-SUA-LOI-KET-NOI-DAU-TRUONG.md`). **Bỏ qua Bước 5 (giảm polling)** vì prompt này thay hẳn polling.
> Nền tảng này dùng lại cho Săn Boss (P2), nên làm đúng từ đầu.

---

Đọc `.agents/rules/kinh-te-v2.md`, `TASK.md`, `docs/02-requirements/SRS-ARENA-PVP-RULES-v1.0.md`, `docs/04-design/economy-v2/DUYET-THIET-KE-BOSS-VA-LUAT-DAU-TRUONG-v1.md`.

**Mục tiêu:**
- Bỏ toàn bộ polling của Đấu trường: `friend-room/incoming` 2 giây, `friend-room/:id` 800 ms, `/matchmake` poll, banner lời mời.
- Thay bằng **một kết nối Socket.IO cho mỗi tab**: server đẩy sự kiện khi có thay đổi.
- Không đổi luật chơi, thưởng, LP.
- **Server vẫn là trọng tài:** mọi chấm điểm và thưởng vẫn đi qua `arena-match-service` và ledger như P0.

## Quy tắc kiến trúc (bắt buộc)

1. **Socket chỉ để đẩy trạng thái và nhận lựa chọn**, không chứa logic tính toán riêng. Mọi xử lý gọi lại đúng các hàm service hiện có (`startArenaMatch`, `answerArenaMatch`, `finishArenaMatch`, các hàm friend-room). REST giữ nguyên để: (a) dùng khi socket hỏng; (b) đồng bộ lại sau khi kết nối lại; (c) test.
2. **Trận Xếp hạng với Ghost Bot (1 người) vẫn dùng REST** `start/answer/finish`, vì không cần đẩy realtime. Socket chỉ dùng cho: hiện diện, lời mời, hàng đợi ghép, phòng 2 người, và sau này phòng Boss.
3. **Một tiến trình Node** (PM2 fork, 1 instance) cho tới khi có Redis. Viết sẵn chỗ cắm `@socket.io/redis-adapter`, nhưng **không** bật.
4. Mọi sự kiện có **ack** (callback) trả `{ ok, error?, data? }`. Client có timeout 5 giây cho mỗi lần emit.

## Bước 1: Hạ tầng Socket.IO

1. `server/package.json`: thêm `socket.io@^4`. Phía client thêm `socket.io-client@^4`.
2. Tạo `server/realtime/index.js`:
   - Gắn vào HTTP server: trong `server/index.js` đổi `app.listen(...)` thành `const server = http.createServer(app); attachRealtime(server); server.listen(PORT)`.
   - Cấu hình:
     ```js
     new Server(server, {
       path: '/socket.io',
       cors: { origin: process.env.FRONTEND_URL, credentials: true },
       transports: ['websocket', 'polling'],   // ưu tiên websocket, polling dài chỉ dự phòng
       pingInterval: 25000, pingTimeout: 20000,
       maxHttpBufferSize: 16 * 1024,           // gói tối đa 16 KB
       perMessageDeflate: false,               // gói nhỏ, nén chỉ tốn CPU
       connectionStateRecovery: { maxDisconnectionDuration: 20000, skipMiddlewares: false },
     })
     ```
   - **Xác thực ở handshake:** `socket.handshake.auth.token`, kiểm tra bằng `jwt.verify` giống `middleware/auth.js`. Sai token thì từ chối kết nối. Gắn `socket.data.userId`.
   - Mỗi user tự vào room `user:{id}` để server đẩy riêng cho người đó, ở mọi tab.
   - Giới hạn **tối đa 5 socket/user**. Quá thì ngắt socket cũ nhất.
   - **Rate limit theo socket:** tối đa 10 sự kiện/giây. Vượt thì ack lỗi `rate_limited`; vượt liên tục 10 giây thì ngắt kết nối.
   - Đếm số liệu: số socket, số room, số sự kiện mỗi phút. Hiện trong `/health` (`realtime: { sockets, rooms, eventsPerMin }`).
3. Tách module theo chức năng: `realtime/presence.js`, `realtime/invites.js`, `realtime/matchmaking.js`, `realtime/friend-room.js`. Mỗi module export `register(io, socket)`.
4. **Client:** tạo `src/lib/realtime.js`:
   - Singleton `getSocket()`, chỉ kết nối khi đã đăng nhập. `auth: { token }` lấy từ `useAuth`; token đổi thì kết nối lại.
   - `reconnectionDelay` 1 giây → tối đa 10 giây, có jitter.
   - Hook `useRealtime(event, handler)` tự gỡ listener khi unmount.
   - Hook `useSocketStatus()` trả `connected | reconnecting | offline`. Hiện chấm trạng thái nhỏ ở góc màn hình Đấu trường.
   - Tab bị ẩn quá 5 phút thì ngắt socket. Tab hiện lại thì kết nối lại và đồng bộ lại.
5. **Nginx (aaPanel):** thêm vào cấu hình site cowdi.net, **trước** `location ^~ /api/`; ghi cả vào `nginx-spa.conf` để làm mẫu:
   ```nginx
   location ^~ /socket.io/ {
       proxy_pass http://127.0.0.1:3001;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "upgrade";
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_read_timeout 75s;
       proxy_send_timeout 75s;
       proxy_buffering off;
   }
   ```
   Ghi vào `docs/07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md`:
   - Thêm `/socket.io/` vào **danh sách trắng của Nginx WAF** (chống CC) trên aaPanel.
   - Kiểm tra bằng `curl -i "https://cowdi.net/socket.io/?EIO=4&transport=polling"`; kết quả đúng phải trả `0{"sid":...`.

## Bước 2: Lời mời và hiện diện (bỏ poll `incoming`)

1. Server: khi tạo phòng bạn bè (`createFriendRoom`), emit `invite:new` tới `user:{friendId}`. Khi huỷ, hết hạn, hoặc được trả lời: emit `invite:closed`.
2. Socket kết nối xong thì server gửi `invite:list` (các lời mời còn hiệu lực), để người vừa mở app vẫn thấy.
3. `FriendDuelInviteBanner.jsx` và lobby `/duel`: **xoá `setInterval` 2 giây**, chuyển sang nghe sự kiện.
4. Hiện diện: `presence:online/offline` cho danh sách bạn bè (chỉ gửi cho bạn bè, có debounce 10 giây để mạng chập chờn không làm nhấp nháy). Danh sách mời bạn hiện chấm xanh cho bạn đang online.

## Bước 3: Hàng đợi ghép Xếp hạng (bỏ poll `/matchmake`)

1. `matchmaking:join { petInstanceId }` → server kiểm tra vé và snapshot từ DB (như AM-04, AM-06), đưa vào hàng đợi, rồi ack `{ queuedAt, waitMs: 15000 }`.
2. Server tự quét hàng đợi **mỗi khi có người vào** và theo nhịp 1 giây (một vòng lặp chung, không phải mỗi người một vòng). Ghép được thì emit `matchmaking:matched { room }` cho cả hai.
3. **Hết 15 giây:** server xoá người đó khỏi hàng và emit `matchmaking:timeout`. Client gọi REST `/match/start {mode:'ranked'}` để vào trận Ghost Bot (Bước 7 của hotfix).
4. `matchmaking:leave`, hoặc socket `disconnect`, thì xoá khỏi hàng ngay. Không cần `sendBeacon` nữa (sửa AM-05, AM-14).
5. Lobby hiện "Đang có N người tìm trận", gửi qua `matchmaking:stats` tối đa 1 lần mỗi 5 giây.

## Bước 4: Phòng đấu 2 người (bỏ poll 800 ms)

1. Vào trận: client `room:join { roomId }`, server kiểm tra người này thuộc phòng rồi cho socket vào room `room:{id}`, sau đó trả **toàn bộ trạng thái** (`room:state`).
2. **Đồng hồ lượt chạy trên server:** mỗi câu 15 giây. Server ghi `servedAt` và emit `room:question { index, question, deadlineAt }` (câu hỏi không kèm đáp án).
3. Trả lời: `room:answer { roomId, index, choice }` + ack. Server chấm (đo thời gian trên server), rồi emit `room:progress { side, answered:true }` cho đối thủ. **Không** lộ đúng/sai trước khi lượt chốt.
4. Lượt chốt khi cả hai đã trả lời hoặc hết giờ (người chưa trả lời bị tính sai). Server emit `room:round { lastRound, hp, nextIndex }`. Client chỉ diễn hoạt ảnh theo dữ liệu này.
5. Kết thúc thì emit `room:result` (giống payload REST finish). Thưởng chỉ cấp 1 lần qua ledger.
6. **Mất kết nối:**
   - Server giữ chỗ **20 giây**, emit `room:opponent_reconnecting` cho người còn lại. Đồng hồ vẫn chạy.
   - Vào lại trong 20 giây: `room:join` nhận lại toàn bộ trạng thái và chơi tiếp.
   - Quá 20 giây: xử thua (`forfeit`) như luật hiện tại.
7. **Gói tin nhỏ:**
   - `room:round` chỉ gửi phần thay đổi: hp hai bên, sự kiện của lượt, kỹ năng kích hoạt. Không gửi lại cả `battleLog`.
   - Mục tiêu mỗi gói dưới 1 KB.
   - Hoạt ảnh trang trí (biểu cảm, cỏ ba lá) gửi kiểu `volatile` (mất cũng không sao).

## Bước 5: Dọn polling cũ và chạy dự phòng

1. Xoá mọi `setInterval` / vòng `for … setTimeout` poll trong `DuelPage.jsx` và `FriendDuelInviteBanner.jsx`.
2. **Dự phòng:** nếu `useSocketStatus()` = `offline` quá 15 giây, hiện thông báo "Mất kết nối thời gian thực, đang thử lại…". Trong lúc chờ, gọi REST `GET /friend-room/:id` mỗi 5 giây (`usePoll` có backoff). Socket kết nối lại thì dừng ngay.
3. Giữ REST endpoints cũ (không xoá), nhưng ghi chú "dự phòng/đồng bộ lại".

## Bước 6: Kiểm thử tải và kiểm thử nghiệp vụ

1. Script `scripts/load-test-realtime.mjs` dùng `socket.io-client`:
   - Mở **300 kết nối** có token thật (tạo user test bằng seed).
   - 100 người vào hàng đợi; 50 cặp đánh phòng 2 người 10 câu, trả lời ngẫu nhiên 1–8 giây.
   - In ra: RAM tiến trình Node trước/sau, CPU, độ trễ ack p50/p95, số lỗi.
   - **Ngưỡng đạt:** RSS tăng < 150 MB, p95 ack < 200 ms, 0 trận lệch kết quả giữa hai bên.
2. Test tự động (`server/tests/realtime.test.mjs`):
   - token sai bị từ chối;
   - vượt rate limit;
   - ghép 2 người trong 15 giây, hết 15 giây thì nhận timeout;
   - rớt mạng 10 giây rồi vào lại vẫn chơi tiếp;
   - rớt mạng quá 20 giây thì xử thua;
   - thưởng chỉ cấp 1 lần.
3. Thử tay: 2 điện thoại chung wifi + 1 máy 4G đánh liên tục 10 trận. Access log của nginx không còn mã 444.

## Bước 7: Ghi tài liệu
- Quyết định mới (skill `ghi-quyet-dinh`): "Đấu trường realtime dùng Socket.IO, 1 tiến trình, REST giữ làm dự phòng; Redis adapter khi cần nhiều tiến trình."
- Cập nhật `PROC-ARENA-MATCHMAKING` (AM-03, AM-05, AM-07 → đã xử lý một phần / đã xử lý) và `TASK.md` mục "Realtime Đấu trường".
- Liệt kê lệnh deploy: `npm install` trong `server/`, cập nhật nginx, thêm whitelist WAF, chạy verify-deploy, restart.

Làm theo thứ tự Bước 1 → 7. Mỗi bước xong thì chạy `npm run build` + test server, báo kết quả, rồi chờ tôi duyệt mới sang bước sau.
