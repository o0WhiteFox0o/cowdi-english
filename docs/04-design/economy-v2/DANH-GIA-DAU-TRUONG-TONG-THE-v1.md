# Đấu trường Cowdi — Đánh giá tổng thể điểm yếu & cách khắc phục (v1)

> **Ngày:** 28/11/2026 · **Trạng thái:** Đề xuất
> **Gộp từ:** `PROC-ARENA-MATCHMAKING-v1.1.md` (AM-01…07), `de-xuat-ghep-tran-va-san-boss-v1.md` (AM-08…15, AR-01…09, Săn Boss) và rà soát bổ sung ngày 28/11/2026.
> **Yêu cầu mới:** gộp **Mini Games** vào **Đấu trường** (theo góp ý của thầy hướng dẫn).

---

## 0. Tóm tắt

| Nhóm | Số lỗi | Nặng nhất | Kết luận |
|---|---|---|---|
| A. Nền tảng kinh tế (ảnh hưởng Đấu trường) | 2 | **Critical** | Client tự khai tổng XP và bài đã học → tự tạo Sữa, Gem, Đá, vé đấu |
| B. Trọng tài trận | 9 | **Critical** | Client tự chấm, tự báo thời gian, tự gửi chỉ số pet → thắng chắc |
| C. Ghép cặp | 10 | High | Hàng đợi trên RAM, chờ 12 s, ghép trùng (đã vá một phần) |
| D. Xếp hạng & phần thưởng | 10 | High | Ghi đè số liệu, leo hạng bằng bot, mùa chưa chạy |
| E. Đấu với bạn | 5 | High | Chấm ở client, poll dày, hai hệ thống đấu song song |
| F. Mini Games | 6 | High | Client tự cộng thưởng, sát thương không theo pet, chấm chính tả quá chặt |

**Nguyên tắc chung để sửa: server là trọng tài.** Mọi thứ quyết định thắng thua, thưởng, LP, tài nguyên phải sinh và chấm trên server; trình duyệt chỉ gửi **lựa chọn** của người chơi.

**Phạm vi đã rà trong code (bản 28/11/2026):** `server/routes/arena.js`, `server/utils/arena-manager.js`, `server/utils/wallet.js`, `server/routes/api.js` (PUT /progress), `shared/game-config.js` (ARENA_CONFIG), `src/features/duel/DuelPage.jsx`, `src/features/mini-games/MiniGamePage.jsx`.
**Chưa rà sâu:** `shared/battle-engine.js` (chỉ đối chiếu ngưỡng crit), `FriendDuelInviteBanner.jsx`, route `/api/duel` cũ.

---

## 1. Nhóm A — Nền tảng kinh tế ảnh hưởng Đấu trường

| Mã | Mức | Vấn đề (vị trí) | Hậu quả | Cách sửa |
|---|---|---|---|---|
| **EC-01** | **Critical** | `PUT /api/progress` nhận `totalXP` từ client và lưu `total_xp = GREATEST(cũ, mới)`; `getWallet` tính **Sữa = total_xp − Sữa đã tiêu** (`server/utils/wallet.js`) | Gửi `totalXP: 1000000` → có ngay ~1 triệu Sữa, lên cấp, đứng đầu bảng xếp hạng XP | Bỏ `totalXP` khỏi whitelist. Mọi nguồn Sữa (bài học, mini game, Đấu trường, nhiệm vụ) ghi **ledger trên server** (`currency='milk'`), `total_xp` = tổng ledger dương |
| **EC-02** | **Critical** | `completedLessons` và `checkpointScores` do client gửi; server cấp Gem/Đá/vé dựa trên danh sách này (chỉ kiểm ID bài có tồn tại) | Gửi đủ 206 ID bài → nhận hết Gem, Đá, vé đấu; gửi điểm kiểm tra 100% → nhận thưởng unit 100% | Server ghi nhận hoàn thành bài qua endpoint riêng `POST /api/lessons/:id/complete` với **bài làm được chấm trên server**; chỉ endpoint này được cấp Gem/Đá/vé |

> Nhóm A không nằm trong Đấu trường nhưng **vé đấu, Rương tuần và Săn Boss đều dựa trên nó** — sửa Đấu trường mà không sửa A thì vẫn cày được.

---

## 2. Nhóm B — Trọng tài trận

| Mã | Mức | Vấn đề (vị trí) | Hậu quả |
|---|---|---|---|
| **AM-08** | **Critical** | `POST /api/arena/submit` nhận từ client: đúng/sai, thời gian, `quizData`, `isBot`, `hasTicket`, `opponentId`, **cả hai `petSnapshot`**; không gắn với trận nào đã ghép | Gửi tay "10/10 đúng, 200 ms/câu, đối thủ C1" → thắng chắc; `isBot:false` để nhận 100% thưởng |
| **AM-09** | High | Client tự chấm đúng/sai (cả `submitFriendRoomStep`), đáp án có sẵn trong dữ liệu gửi xuống | Đọc đáp án trong DevTools |
| **AM-10** | High | Thời gian trả lời do client báo | `timeMs = 100` → mọi câu chí mạng |
| **AM-11** | High | Vé chỉ bị trừ khi nộp; trận với máy chạy ở client | Sắp thua → đóng tab → không mất vé/LP |
| **AM-12** | Medium | Không có `matchId` do server cấp → nộp không idempotent | Gửi lại = nhận thưởng lại |
| **DP-01** | High | `DuelPage.jsx` gửi `evolution: myPetInfo.evolution \|\| 1` — cấp tiến hoá đếm từ 0 nên pet C1 bị gửi thành C2 | Người chơi C1 đánh với chỉ số C2 (lợi thế sai) |
| **DP-02** | High | `selectAnswer`: nếu câu hỏi không có `correct` thì `isCorrect = true` | Khi server bỏ đáp án khỏi câu hỏi (đúng hướng sửa AM-09), **mọi câu sẽ thành đúng** nếu không sửa chỗ này |
| **DP-03** | Medium | Client crit khi < **3 s**, `ARENA_CONFIG.FAST_ANSWER_TRIGGER_MS = 5000` (5 s), đặc tả v2 ghi 3 s | Hoạt ảnh và kết quả server lệch nhau |
| **DP-04** | Medium | Trận với máy: client tự random `Math.random() < 0.72` để diễn hoạt ảnh, server lại random riêng `generateBotAnswers` | Hoạt ảnh cho thấy thắng, kết quả server báo thua (hoặc ngược lại) |

### Cách khắc phục — vòng đời trận do server quản lý
```
POST /api/arena/match/start  { mode, petInstanceId }
   → server: kiểm tra vé (nếu xếp hạng), đọc snapshot pet từ DB, chọn đối thủ,
     sinh bộ câu hỏi (KHÔNG kèm đáp án), trừ vé ngay (ledger 'arena_ticket', ref=matchId)
   ← { matchId, opponent, firstQuestion, deadlineAt }

POST /api/arena/match/:id/answer  { questionIndex, choice }
   → server chấm, đo thời gian = answeredAt − servedAt (trừ hao mạng ≤ 300 ms),
     tính đòn của cả hai bên bằng battle-engine (bot trả lời do server sinh)
   ← { correct, crit, hp: { me, opp }, nextQuestion | finished }

POST /api/arena/match/:id/finish  (idempotent)
   → chốt kết quả, cấp thưởng 1 lần (khoá duy nhất theo matchId)

Job dọn trận: quá deadlineAt + 60 s chưa finish → câu chưa trả lời = sai → chốt
```
- Client **chỉ diễn hoạt ảnh theo dữ liệu server trả về** (sửa DP-04).
- Một hằng số crit dùng chung từ `game-config.js` cho cả client và server (sửa DP-03).
- Client không gửi `evolution`, `skills`, `isBot`, `hasTicket` (sửa DP-01, AM-06).

---

## 3. Nhóm C — Ghép cặp

| Mã | Mức | Vấn đề | Trạng thái | Cách sửa |
|---|---|---|---|---|
| AM-01 | High | Ghép trùng khi nhiều người cùng ghép | Đã vá (`cand.matching`) | Giữ; thêm giải phóng khoá trong `finally` |
| AM-02 | High | N+1 query trong vòng quét hàng đợi | Đã vá | — |
| AM-03 | High | Hàng đợi, phòng lưu trên RAM 1 process | Tồn đọng | Trước mắt chạy **1 process** (PM2 fork); dài hạn Redis |
| AM-04 | Medium | Không kiểm tra vé ở `/matchmake` | Tồn đọng | Gộp vào `match/start` |
| AM-05 | Medium | Đóng tab không huỷ hàng đợi | Tồn đọng | `pagehide` + `navigator.sendBeacon` |
| AM-06 | Medium | Tin `petSnapshot`, `quizData` từ client | Tồn đọng | Đọc từ DB / server sinh |
| AM-07 | Low | Poll 2 s, lỗi mạng một nhịp huỷ phiên | Vá một phần | Poll 5–8 s khi tab hiển thị; SSE |
| AM-13 | Medium | Ít người online → ai cũng chờ đủ 12 s rồi gặp máy | Mới | **Async PvP**: ghép ngay với **bản ghi trận thật** của người khác cùng cấp ±1, LP ±150; chỉ thử ghép trực tiếp trong 5 s |
| AM-14 | Low | TTL hàng đợi 20 s tính từ lúc vào | Mới | Hết hạn khi **6 s không poll** (`lastSeenAt`); ready-check 5 s khi ghép người thật |
| AM-15 | Low | Không giới hạn tần suất request | Mới | Rate limit: `start` 1/1,5 s; `answer` 2/s; `finish` 5/phút |

---

## 4. Nhóm D — Xếp hạng & phần thưởng

| Mã | Mức | Vấn đề | Cách sửa |
|---|---|---|---|
| **AR-01** | High | `submitArenaMatch` đọc hồ sơ ngoài transaction rồi ghi đè vé/LP/số thắng bằng **giá trị tuyệt đối** → 2 trận nộp cùng lúc chỉ trừ 1 vé | `SELECT ... FOR UPDATE` trong transaction hoặc cập nhật tương đối (`tickets = tickets - 1 WHERE tickets > 0`, `lp = GREATEST(0, lp + ?)`) |
| **AR-02** | High | Bot mọi bậc đúng ~72% → leo Cao thủ bằng đánh máy | Bot giỏi dần theo bậc (Đồng 60% → Cao thủ 85%), hoặc trận máy chỉ cộng LP tới hết bậc Vàng |
| **AR-03** | Medium | Bot: `Math.max(1, evolution)` → người C1 luôn gặp bot C2 | `Math.max(0, Math.min(4, evolution))` |
| **AR-04** | Medium | Mốc ngày theo UTC (vé cấp lúc 7:00 giờ VN), mốc tuần theo giờ máy chủ, streak theo giờ người dùng | Một hàm ngày/tuần chung theo `Asia/Ho_Chi_Minh` (hoặc múi giờ người dùng như streak) |
| **AR-05** | Medium | Mùa cố định `season_1`: không kết thúc, không reset mềm, không thưởng mùa | Bảng `arena_seasons`; job cuối mùa: thưởng theo bậc cao nhất, LP về 50% (tối đa ngưỡng Vàng) |
| **AR-06** | Medium | Rương tuần tính cả thắng máy | Thắng máy tính 0,5 |
| **AR-07** | Low | Cỏ ba lá không cần vừa đấu với nhau → tài khoản phụ tặng qua lại | Chỉ tặng đối thủ trận trong 24 h |
| **AR-08** | Low | Nhận rương 2 lần cùng lúc → lỗi 500 (đã chặn nhờ `uq_grant`) | Bắt lỗi trùng khoá → thông báo thân thiện |
| **AR-09** | Low | Nút ghép quá nhiều chữ; "0W 0L" đọc thành "OW OL" | "⚔️ Ghép cặp · 1 vé"; "0 thắng · 0 thua" |
| **AR-10** | Low | Bậc Cao thủ trong code = `minLp: 2000`, thiết kế là **Top 100 Kim cương** | Chốt một cách; nếu giữ Top 100 thì tính bậc Cao thủ từ bảng xếp hạng mùa |

---

## 5. Nhóm E — Đấu với bạn

| Mã | Mức | Vấn đề | Cách sửa |
|---|---|---|---|
| **FR-01** | High | Phòng đấu bạn: client gửi `correct` từng câu, server tin (`submitFriendRoomStep`) | Dùng chung vòng đời trận của Nhóm B (server chấm) |
| **FR-02** | Medium | Poll trạng thái trận mỗi **800 ms** + banner lời mời mỗi **2 s** trên mọi trang | Trận: SSE hoặc poll 1,5 s chỉ khi đang trong trận; banner: 6–8 s, chỉ khi tab hiển thị |
| **FR-03** | Medium | `beforeunload` → xử thua ngay, kể cả khi **tải lại trang** hoặc rớt mạng 1 giây | Cho phép kết nối lại trong 20 s (giữ chỗ), quá hạn mới xử thua |
| **FR-04** | Medium | Còn hệ đấu cũ `/api/duel` (tạo thách đấu, chấm điểm ở client, gửi cả `quizData` có đáp án) song song với Đấu trường mới | Gỡ hoặc chuyển hết sang Đấu trường mới; chỉ giữ một hệ |
| **FR-05** | Low | Phòng lưu RAM, hết hạn 10 phút, mất khi khởi động lại server (cùng AM-03) | Như AM-03 |

---

## 6. Nhóm F — Mini Games

Antigravity đã đổi Mini Games sang "đánh tới khi một bên hết máu" (bỏ số câu cố định). Còn các điểm sau:

| Mã | Mức | Vấn đề (MiniGamePage.jsx) | Hậu quả | Cách sửa |
|---|---|---|---|---|
| **MG-01** | High | Thưởng cấp ở client: `addXP(raw, 'game')`, `addCoins(20)`; trần 120 XP/ngày cũng tính ở client | Sửa client là có thưởng không giới hạn (cộng thêm EC-01) | Mini game chạy qua vòng đời trận server (Nhóm B), thưởng và trần ngày tính ở server |
| **MG-02** | Medium | Sát thương cố định 16–20, máu cố định 100, đối thủ luôn "Cowdi Jr." | Pet mạnh hay yếu như nhau; không liên quan hệ thống pet | Dùng battle-engine: pet đang dùng vs bot cùng cấp, hệ khắc, crit |
| **MG-03** | Medium | `triggerMatchEnd` đọc `matchScore`, `matchRounds` từ closure cũ; gọi `setTimeout` bên trong hàm cập nhật state | Đếm sai số câu; trong React StrictMode có thể **cấp thưởng 2 lần** | Tính kết quả từ dữ liệu server trả về; không đặt side-effect trong updater |
| **MG-04** | Medium | Spelling Bee, Xáo chữ so khớp chuỗi y hệt (`toLowerCase() ===`) | Từ có gạch nối/khoảng trắng/chú thích ("take-away" vs "takeaway") → gõ đúng vẫn bị chấm sai, pet mất máu | Chuẩn hoá cả hai phía: bỏ dấu câu, gạch nối, khoảng trắng thừa, phần trong ngoặc; chấp nhận danh sách biến thể; chấm ở server |
| **MG-05** | Low | Lật thẻ (Memory Match) cố định 6 cặp, không hợp với "đánh tới khi hết máu" | Trận kết thúc khi hết thẻ dù chưa ai hết máu | Hết 6 cặp thì chia ván mới |
| **MG-06** | Low | Mini Games và Đấu trường là 2 trang riêng, 2 hệ máu/sát thương khác nhau | Người học khó hiểu; trùng code | Gộp (mục 7) |

---

## 7. Gộp Mini Games vào Đấu trường

### 7.1 Ý tưởng
**Mỗi mini game trở thành một "dạng câu hỏi" (đòn đánh) trong Đấu trường**, và có thêm chế độ Luyện tập để chơi riêng từng dạng. Cùng một engine trận (server chấm, battle-engine tính máu), cùng pet, cùng hoạt ảnh.

| Mini game cũ | Dạng câu hỏi trong Đấu trường | Kỹ năng cộng điểm |
|---|---|---|
| Cowdi Bắt Từ (Word Catch) | Chọn nghĩa đúng của từ | Đọc |
| Speed Match | Chọn nghĩa nhanh (giới hạn giờ ngắn) | Đọc |
| Spelling Bee | Nghe rồi gõ từ | Nghe |
| Ghép câu (Sentence) | Sắp xếp từ thành câu | Viết |
| Xáo chữ (Scramble) | Sắp xếp chữ cái thành từ | Viết |
| Lật thẻ nhớ (Memory) | Ghép cặp từ – nghĩa (mỗi cặp đúng = 1 đòn) | Đọc |
| *(sau này)* Phát âm | Đọc to câu, chấm bằng nhận dạng giọng nói | Nói |

→ Trận xếp hạng trộn nhiều dạng; người chơi có lý do luyện đủ 4 kỹ năng (khớp với chỉ số pet: Nghe→HP, Nói→ATK, Đọc→DEF, Viết→AGI).

### 7.2 Trang Đấu trường mới (4 chế độ)
| Chế độ | Đối thủ | Vé | Thưởng | Kết thúc |
|---|---|---|---|---|
| ⚔️ **Xếp hạng** | Người thật (đồng bộ ≤ 5 s) hoặc bản ghi người thật (async) | 1 vé | LP, Sữa 8/5/2, Rương tuần | 10 câu (D9) |
| 👥 **Đấu bạn** | Bạn bè (mời qua banner) | Tuỳ chọn | 100% nếu có vé | 10 câu |
| 🐲 **Săn Boss** (thay Luyện tập AI) | Boss, chơi một mình hoặc đội ≤ 4 | Không | Sữa + mảnh đá, 3 trận/ngày | Boss hết máu / đội ngất / hết lượt |
| 🎮 **Luyện tập** (Mini Games cũ) | Bot cùng cấp pet | Không | Sữa theo trần ngày (server), không LP | Một bên hết máu |

- Bỏ mục "Mini Games" ở thanh bên; `/mini-games` chuyển hướng sang `/duel?mode=practice`.
- Ở chế độ Luyện tập, người chơi chọn một dạng (Spelling Bee, Ghép câu…) hoặc "Trộn".
- Thanh "XP game hôm nay: 33/120" chuyển vào thẻ chế độ Luyện tập, số do server trả.

### 7.3 Săn Boss — tóm tắt (chi tiết ở `de-xuat-ghep-tran-va-san-boss-v1.md`, Phần C)
- **Máu Boss tự cân:** `HP_Boss = K × Σ(sát thương mỗi câu đúng của từng thành viên) × (1 + 0,15 × (n − 1))`; K = 6 / 10 / 15 cho Boss Con / Tinh anh / Vương. Ví dụ pet C3: Boss Tinh anh ~180 HP (1 người), ~414 (2 người), ~1 044 (4 người).
- **Boss đánh lại:** sai = mất 10/14/18% máu tối đa; Cú dậm mỗi 5 lượt (cả đội đúng thì chặn được); hồi sinh bằng chuỗi 3 câu đúng.
- **Thưởng:** 20–50 Sữa + 1–3 mảnh đá; +20% khi đánh cùng bạn; 3 trận/ngày; mỗi người ≥ 5 câu đúng.
- **Câu hỏi Boss dùng các dạng ở 7.1** (Boss mỗi ngày có một hệ và ưu tiên một dạng câu hỏi).

---

## 8. Lộ trình sửa

| Đợt | Nội dung | Mã lỗi |
|---|---|---|
| **P0 — Bắt buộc trước khi mở thanh toán (GĐ8)** | Ghi nhận bài học và Sữa qua ledger trên server; vòng đời trận server (start/answer/finish), trừ vé lúc bắt đầu, tự chốt trận bỏ dở; client chỉ diễn hoạt ảnh theo server; cập nhật hồ sơ trong transaction; bot theo bậc | EC-01, EC-02, AM-08…12, DP-01…04, FR-01, MG-01, MG-03, AR-01, AR-02 |
| **P1 — Gộp & ghép trận mượt** | Trang Đấu trường 4 chế độ; mini game thành dạng câu hỏi + Luyện tập; chuẩn hoá chấm chính tả; async PvP từ bản ghi thật, chờ ≤ 5 s, ready-check, TTL theo lastSeen, sendBeacon; kiểm vé + snapshot DB; sửa bot C1; múi giờ chung; rương tính 0,5 với máy | AM-04…06, AM-13, AM-14, AR-03, AR-04, AR-06, MG-02, MG-04…06, FR-04 |
| **P2 — Săn Boss & mùa đấu** | Săn Boss (phòng ≤ 4, mời bạn, máu tự cân, thưởng mảnh đá); hệ thống mùa (kết thúc, reset mềm, thưởng mùa, Cao thủ Top 100); giảm poll, kết nối lại 20 s | AR-05, AR-10, FR-02, FR-03, AM-07 |
| **P3 — Hạ tầng** | Redis cho hàng đợi/phòng, SSE/WebSocket; rate limit đầy đủ; dọn lỗi nhỏ giao diện | AM-03, FR-05, AM-15, AR-07…09 |

**Kiểm thử bắt buộc sau P0**
- Gửi tay request đổi `totalXP`, `completedLessons`, `correct`, `timeMs`, `isBot`, `petSnapshot` → server bỏ qua, kết quả không đổi.
- Bắt đầu trận rồi đóng tab → vé bị trừ, trận tự chốt thua sau hạn.
- Gửi `finish` 2 lần → thưởng 1 lần.
- 2 trận nộp đồng thời → trừ đúng 2 vé.
- Hoạt ảnh máu trên client khớp 100% với kết quả server.

---

## 9. Cần chốt
1. Trận xếp hạng mặc định **async PvP từ bản ghi người thật** (không chờ) — đồng ý?
2. Trận với máy: **bot mạnh dần theo bậc** hay **chỉ cộng LP tới hết bậc Vàng**?
3. Bậc Cao thủ: **2 000 LP** (như code) hay **Top 100 Kim cương** (như thiết kế)?
4. Trận xếp hạng trộn dạng câu hỏi nào (gợi ý: 4 chọn nghĩa · 2 nghe-gõ · 2 ghép câu · 2 xáo chữ)?
5. Câu đúng ở Săn Boss và Luyện tập có cộng điểm kỹ năng cho pet không (gợi ý: 50%)?
6. Trần thưởng Luyện tập mỗi ngày (giữ 120 Sữa)?
7. Gỡ hẳn hệ đấu cũ `/api/duel` không?
