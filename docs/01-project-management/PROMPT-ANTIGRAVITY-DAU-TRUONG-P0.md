# Prompt Antigravity — Đấu trường đợt P0 (server làm trọng tài)

28/11/2026 · Dựa trên `docs/04-design/economy-v2/DANH-GIA-DAU-TRUONG-TONG-THE-v1.md`. Đợt này sửa: EC-01, EC-02, AM-08…12, DP-01…04, FR-01, MG-01, MG-03, AR-01, AR-02.

## Prompt

```
Áp dụng .agents/rules/kinh-te-v2.md. Đọc kỹ docs/04-design/economy-v2/DANH-GIA-DAU-TRUONG-TONG-THE-v1.md (mục 0–8). Nhiệm vụ: làm ĐỢT P0 — "server là trọng tài". Không làm P1/P2/P3 trong đợt này.

## Bước 0 — Ghi quyết định và việc vào TASK.md (commit riêng `docs(task): ...`)
Thêm vào "Quyết định đã chốt" (đánh số tiếp theo, ngày hôm nay):
- Đấu trường P0: mọi kết quả trận, thưởng, LP, tài nguyên do server sinh và chấm; client chỉ gửi lựa chọn.
- Bot Đấu trường mạnh dần theo bậc: Đồng 60% · Bạc 65% · Vàng 70% · Bạch kim 75% · Kim cương 80% · Cao thủ 85% câu đúng; trận với máy vẫn 50% LP.
- Bậc Cao thủ tạm giữ minLp 2000 (xem lại ở P2).
- Mini Games sẽ gộp vào Đấu trường thành chế độ Luyện tập (làm ở P1); trần thưởng Luyện tập giữ 120 Sữa/ngày, tính trên server.
Thêm mục mới "## GĐ5b — Sửa Đấu trường theo đánh giá tổng thể" với các việc P0-1 … P0-7 dưới đây ([ ] từng việc), và ghi P1, P2, P3 thành 3 dòng [ ] chờ làm sau.

## Bước 1 — Khảo sát (không sửa), gửi kế hoạch, chờ tôi "ok"
- Xác nhận từng lỗi trong bảng (EC-01, EC-02, AM-08…12, DP-01…04, FR-01, MG-01, MG-03, AR-01, AR-02) bằng vị trí code thật (file:dòng).
- Liệt kê: endpoint mới, bảng/cột DB mới, migration, những chỗ client phải đổi, rủi ro với dữ liệu người dùng đang có.
- Đề xuất chia commit theo P0-1 … P0-7.

## Bước 2 — Làm (sau khi tôi "ok"), mỗi việc một hoặc vài commit, chạy test + build sau mỗi việc

### P0-1 · Sữa và bài học do server ghi nhận (EC-01, EC-02)
- Bỏ `totalXP` khỏi whitelist `PUT /api/progress`. Không còn cách nào client tăng total_xp/Sữa qua PUT.
- Thêm `POST /api/lessons/:lessonId/complete { answers }`: server chấm bài (đáp án lấy từ dữ liệu bài trên server, không tin client), ghi completed_lessons, cộng Sữa qua wallet_ledger (currency 'milk', reason 'lesson', ref lessonId; làm lại bài theo tỉ lệ 1/3, ref lessonId:retry:N), cấp Gem/Đá/vé đấu. Checkpoint unit: `POST /api/units/:unitId/checkpoint { answers }` tương tự, server chấm điểm và ghi checkpointScores.
- `completedLessons`, `checkpointScores` trong PUT /progress chỉ còn để đọc/đồng bộ hiển thị: server KHÔNG cấp Gem/Đá/vé dựa trên chúng nữa (grantLessonAndUnitRewards chỉ gọi từ 2 endpoint mới).
- total_xp = tổng các dòng milk dương trong ledger (cập nhật trong cùng transaction khi cộng). getWallet giữ công thức hiện tại nhưng nguồn đã an toàn.
- Mọi nơi khác đang cộng Sữa ở client (nhiệm vụ ngày, thành tựu, streak, ôn tập, luyện tập) chuyển sang endpoint server tương ứng, có ref chống cộng trùng. Liệt kê đầy đủ trong kế hoạch.
- Migration: giữ nguyên số dư hiện tại của người dùng (ghi 1 dòng ledger 'migration_p0' bằng phần chênh nếu cần), không làm mất Sữa người dùng thật.

### P0-2 · Vòng đời trận do server quản lý (AM-08, 09, 10, 11, 12)
- Endpoint mới:
  - `POST /api/arena/match/start { mode: 'ranked'|'friend'|'practice', petInstanceId, friendRoomId? }` → server: kiểm tra vé (ranked), đọc snapshot pet từ user_progress.pet_data (client KHÔNG gửi evolution/skills), chọn đối thủ, sinh bộ câu hỏi từ ngân hàng câu hỏi trên server, lưu đáp án ở bảng `arena_match_questions` (không gửi đáp án xuống), TRỪ VÉ NGAY (ledger 'arena_ticket', ref matchId), tạo `arena_matches.status='pending'`, `deadline_at`. Trả { matchId, opponent (đã chuẩn hoá), question[0] (không có đáp án), deadlineAt }.
  - `POST /api/arena/match/:id/answer { questionIndex, choice }` → server chấm, timeMs = answeredAt − servedAt (trừ hao ≤ 300 ms, ghi served_at khi phát câu), sinh câu trả lời của bot/ghost trên server, chạy battle-engine cho lượt đó, trả { correct, crit, myHit, oppHit, hp: {me, opp}, nextQuestion | finished }.
  - `POST /api/arena/match/:id/finish` → idempotent (khoá duy nhất theo matchId trên bảng thưởng), chốt kết quả, cấp Sữa/LP/số thắng tuần đúng 1 lần.
  - Job chạy mỗi phút: trận pending quá deadline_at + 60 s → câu chưa trả lời tính sai → chốt như finish.
- `POST /api/arena/submit` cũ: trả 410 Gone (hoặc chỉ chấp nhận khi đi kèm matchId hợp lệ và chuyển sang finish). Không còn nhận challengerAnswers/Times/petSnap/isBot/hasTicket từ client.
- isBot, hasTicket do server quyết định khi start.
- Rate limit cơ bản: start 1 lần/1,5 s; answer 2 lần/s; finish 5 lần/phút mỗi user.

### P0-3 · Client Đấu trường chỉ diễn theo server (DP-01, 02, 03, 04)
- DuelPage.jsx dùng 3 endpoint mới; mọi hoạt ảnh máu, crit, kỹ năng lấy từ response của /answer. Bỏ `Math.random() < 0.72` ở client.
- Bỏ `evolution: ... || 1` và mọi chỗ client tự gửi chỉ số pet.
- Bỏ nhánh `isCorrect = true` khi câu hỏi không có đáp án (selectAnswer) — đúng/sai luôn lấy từ server.
- Một hằng số crit duy nhất trong shared/game-config.js (theo đặc tả v2: < 3 s) dùng cho cả server lẫn client; sửa FAST_ANSWER_TRIGGER_MS cho khớp hoặc tách rõ 2 hằng số nếu là 2 khái niệm khác nhau (ghi chú lý do).

### P0-4 · Đấu với bạn dùng chung trọng tài (FR-01)
- Phòng đấu bạn: mỗi người gọi /match/:id/answer như trên; bỏ việc client gửi `correct` ở submitFriendRoomStep. liveBattle tính từ câu trả lời đã chấm trên server.

### P0-5 · Mini Games không tự cấp thưởng (MG-01, MG-03)
- MiniGamePage.jsx: bỏ addXP/addCoins ở client. Tạm thời mỗi ván mini game gọi /api/arena/match/start { mode:'practice' } + /answer + /finish như Đấu trường (bot cùng cấp, không vé, không LP), thưởng Sữa và trần 120/ngày tính ở server (ledger reason 'practice', đếm theo ngày giờ Việt Nam).
- Sửa MG-03: không gọi setTimeout/side-effect trong hàm cập nhật state; kết quả ván lấy từ /finish.
- (Việc gộp giao diện Mini Games vào trang Đấu trường để P1.)

### P0-6 · Cập nhật hồ sơ Đấu trường an toàn (AR-01)
- Trong finish: transaction + `SELECT ... FROM arena_profiles WHERE user_id=? FOR UPDATE`, hoặc cập nhật tương đối (`tickets = tickets - 1 WHERE tickets > 0`, `lp = GREATEST(0, lp + ?)`, `wins_this_week = wins_this_week + ?`). Không ghi đè bằng giá trị tuyệt đối đọc ngoài transaction.

### P0-7 · Bot theo bậc (AR-02)
- generateBotAnswers nhận tỉ lệ theo bậc của người chơi: bronze 0.60, silver 0.65, gold 0.70, platinum 0.75, diamond 0.80, master 0.85 (để trong ARENA_CONFIG.BOT_ACCURACY_BY_TIER). Thời gian trả lời bot cũng do server sinh.

## Kiểm thử bắt buộc (viết test tự động + mô tả thủ công)
1. Gửi tay PUT /api/progress với totalXP 1 000 000 và 206 completedLessons → Sữa, Gem, Đá, vé KHÔNG đổi.
2. Gửi tay /api/arena/submit kiểu cũ → bị từ chối.
3. Gửi /answer với choice sai nhưng tự ghi "correct:true", timeMs nhỏ → server vẫn chấm sai, thời gian theo server.
4. Start trận xếp hạng rồi không làm gì → vé bị trừ ngay; sau deadline + 60 s trận tự chốt (thua), không cộng thưởng.
5. Gọi finish 2 lần → thưởng 1 lần. Hai trận finish đồng thời → trừ đúng 2 vé, wins/LP đúng.
6. Hoạt ảnh máu trên client khớp 100% số máu server trả.
7. Pet C1 vào trận → server dùng chỉ số C1; bot C1 ±1 (không còn bot luôn C2 nếu đã sửa kèm, ghi chú nếu để P1).
8. Mini game: chơi qua trần 120 Sữa/ngày → server ngừng cộng; client sửa code không cộng thêm được.
9. Học 1 bài mới qua endpoint mới → nhận đúng Sữa, đến mốc thì Gem/Đá/vé; làm lại bài → 1/3 Sữa, không Gem/Đá.
10. Dữ liệu người dùng cũ: số dư Sữa/Gem/Đá trước và sau migration không giảm.

## Kết thúc
- npm run build, toàn bộ test pass. Cập nhật TASK.md (đánh dấu P0-1…P0-7, Nhật ký). Commit theo quy ước (feat/fix/test/docs). Không push, không deploy.
- Báo tôi: danh sách thay đổi, endpoint mới/cũ, migration, kết quả 10 kiểm thử, việc còn lại cho P1.
```
