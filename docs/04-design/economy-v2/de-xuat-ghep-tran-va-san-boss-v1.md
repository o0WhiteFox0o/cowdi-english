# Đánh giá ghép trận Đấu trường & Đề xuất chế độ Săn Boss (thay Luyện tập AI)

28/11/2026 · Bổ sung cho `PROC-ARENA-MATCHMAKING-v1.1.md`. Đối chiếu mã nguồn: `server/routes/arena.js`, `server/utils/arena-manager.js` (bản 28/11/2026).

---

## Phần A — Điểm yếu chưa có trong PROC v1.1

Bảng AM-01…AM-07 trong PROC v1.1 đúng, nhưng còn thiếu nhóm lỗi **nghiêm trọng nhất: server tin toàn bộ kết quả trận do client gửi lên.**

| Mã | Mức | Vấn đề (vị trí) | Hậu quả |
|---|---|---|---|
| **AM-08** | **Critical** | `POST /api/arena/submit` nhận từ client: `challengerAnswers` (đúng/sai), `challengerTimes`, `quizData`, `isBot`, `hasTicket`, `opponentId`, **cả `challengerPetSnap` lẫn `opponentPetSnap`**. Server không đối chiếu với trận nào đã ghép. | Gửi tay 1 request "10/10 đúng, mỗi câu 200 ms, đối thủ C1" → thắng chắc, +LP, +Sữa, cày Rương tuần. Có thể gửi `isBot:false` để nhận 100% thưởng dù đánh máy. |
| **AM-09** | **High** | Đúng/sai do client tự chấm (`submitArenaMatch` và `submitFriendRoomStep` nhận `correct: Boolean`). Đáp án nằm sẵn trong `quizData` ở client. | Chỉnh client để luôn "đúng"; đọc đáp án trong DevTools. |
| **AM-10** | **High** | Thời gian trả lời do client báo (`timeMs`). Trả lời < 3 s = chắc crit. | Gửi `timeMs = 100` → mọi câu đều crit. |
| **AM-11** | **High** | Vé chỉ bị trừ khi `submit`. Trận với Ghost Bot chạy hoàn toàn ở client, nộp ở cuối. | Thấy sắp thua → đóng tab → không mất vé, không mất LP. Tỉ lệ thắng ảo. |
| **AM-12** | **Medium** | Không có `matchId` do server cấp → `submit` không idempotent. | Mạng chập gửi lại 2 lần → nhận thưởng 2 lần; hoặc nộp nhiều lần cùng một trận. |
| **AM-13** | **Medium** | Thực tế ít người online cùng lúc (app học của sinh viên): hàng đợi thật hiếm khi ghép được → gần như ai cũng chờ đủ 12 s rồi gặp Ghost Bot. | Trải nghiệm "chờ lâu cho có". |
| **AM-14** | **Low** | `QUEUE_TTL_MS = 20 s` tính từ lúc vào hàng, không theo nhịp poll cuối. | Người đã mất kết nối vẫn "sống" trong hàng tới 20 s (liên quan AM-05). |
| **AM-15** | **Low** | Chưa có giới hạn tần suất (rate limit) cho `/matchmake`, `/submit`, `/friend-room/*/answer`. | Spam request làm nặng server. |

### Nguyên tắc sửa: **server là trọng tài**
Mọi thứ quyết định thắng thua, thưởng, LP phải sinh và chấm trên server; client chỉ gửi **lựa chọn** của người chơi.

---

## Phần B — Cách khắc phục để ghép trận mượt và an toàn

### B1. Vòng đời trận do server quản lý (sửa AM-08 → AM-12)
```
POST /api/arena/matchmake   → server tạo arena_matches (status='pending')
                              trả { matchId, questions (KHÔNG có đáp án), opponent (đã chuẩn hoá), deadlineAt }
                              Trừ 1 vé NGAY lúc này (ledger 'arena_ticket', ref=matchId)
POST /api/arena/answer      → { matchId, questionIndex, choice }
                              server chấm đúng/sai, tự đo thời gian từ lúc phát câu → trả { correct, hpState }
POST /api/arena/finish      → { matchId } (idempotent) → server tính kết quả, thưởng 1 lần duy nhất
Hết hạn (deadlineAt + 60 s) không finish → job tự chốt: câu chưa trả lời = sai → thường là thua
```
- `quizData` sinh ở server từ ngân hàng câu hỏi; đáp án lưu ở bảng tạm `arena_match_questions`, không gửi xuống client.
- Pet snapshot cả hai bên đọc từ DB (`user_progress.pet_data`), client chỉ gửi `petInstanceId` (đã nêu ở AM-06).
- `isBot`, `hasTicket` do server quyết định khi ghép, không nhận từ client.
- Thời gian: server ghi `servedAt` khi trả câu hỏi, tính `timeMs = answeredAt − servedAt`; trừ hao độ trễ mạng tối đa 300 ms.
- `finish` có khoá duy nhất `(match_id)` trên bảng thưởng → gửi lại không nhận thêm.

### B2. Ghép trận "tức thì" cho cộng đồng nhỏ (sửa AM-13)
1. **Mặc định là trận bất đồng bộ (async PvP):** ghép ngay với **bản ghi trận thật** của người chơi khác cùng cấp tiến hoá ±1, LP ±150 (lấy câu trả lời và thời gian họ đã đánh trước đó). Trải nghiệm như đánh người thật, không chờ.
2. **Trận đồng bộ thời gian thực** chỉ thử trong **5 s đầu** nếu có người trong hàng; quá 5 s → chuyển sang async ngay, không bắt chờ 12 s.
3. Thưởng: async với bản ghi người thật = **100%** (vì đối thủ là dữ liệu người thật); chỉ AI tổng hợp (khi DB chưa có bản ghi phù hợp) mới 50%.
4. Hiện "Đang có N người tìm trận" để người chơi biết có nên đợi.

### B3. Hàng đợi khoẻ hơn (AM-05, AM-14, AM-03)
- Entry trong hàng đợi lưu `lastSeenAt`; hết hạn nếu **không poll trong 6 s** (thay cho 20 s tính từ lúc vào).
- Khi ghép được người thật: **ready-check 5 s** — cả hai phải bấm "Sẵn sàng" (hoặc client tự xác nhận khi tab đang hiển thị). Ai không xác nhận bị loại, người còn lại được đưa lại **đầu hàng** chứ không bị huỷ.
- `pagehide` + `navigator.sendBeacon('/api/arena/matchmake/cancel')`.
- Chạy server **1 process** (PM2 fork, không cluster) cho tới khi chuyển hàng đợi sang Redis; ghi rõ trong tài liệu vận hành.
- Rate limit: `/matchmake` 1 lần/1,5 s; `/answer` 2 lần/s; `/finish` 5 lần/phút cho mỗi user.

### B4. Thứ tự làm
| Ưu tiên | Việc | Sửa |
|---|---|---|
| P0 | Server chấm điểm + matchId + trừ vé lúc bắt đầu + tự chốt khi bỏ dở | AM-08, 09, 10, 11, 12 |
| P1 | Async PvP từ bản ghi thật, rút chờ còn 5 s, ready-check, TTL theo lastSeen, sendBeacon | AM-05, 13, 14 |
| P1 | Kiểm vé + snapshot từ DB trong `findArenaMatch` | AM-04, 06 |
| P2 | SSE/long-poll, poll banner 5–8 s khi tab hiển thị | AM-07 |
| P3 | Redis cho hàng đợi và phòng | AM-03 |

**Lưu ý:** P0 phải xong trước khi mở Thẻ mùa / thanh toán (GĐ8), vì Rương tuần và thưởng mùa đang cày được bằng request giả.

---

## Phần C — Săn Boss (thay "Luyện tập AI")

### C1. Ý tưởng
- Thay nút "Luyện tập AI (0 vé · 0 LP · 0 Sữa)" bằng **"⚔️ Săn Boss"**: đánh một mình hoặc **mời tối đa 3 bạn** (đội 4 người) cùng đánh một Boss.
- **Hợp tác, không xếp hạng:** không tốn vé, không có LP. Là nơi luyện tập có mục tiêu và là **nguồn Mảnh đá** (hiện mảnh đá chưa có nguồn ngoài Rương Vàng).
- Câu hỏi theo **lượt chung**: mỗi lượt cả đội nhận cùng một câu, 15 giây; lượt chốt khi tất cả đã trả lời hoặc hết giờ. Cùng câu → dễ đồng bộ và tạo cảm giác "đánh chung".

### C2. Máu Boss tự cân theo đội
Mục tiêu: **mỗi thành viên cần khoảng K câu đúng** để hạ Boss, bất kể pet mạnh hay yếu, đội 1 hay 4 người.

```
D_i     = sát thương kỳ vọng mỗi câu đúng của thành viên i lên Boss
          (dùng đúng công thức battle-engine: ATK, hệ số khắc với hệ Boss, DEF Boss, tỉ lệ crit)
HP_Boss = K × (D_1 + D_2 + … + D_n) × (1 + 0,15 × (n − 1))
```
- Hệ số `(1 + 0,15 × (n − 1))` bù cho việc đội đông có nhiều lượt hồi máu/lá chắn hơn, để trận đội không quá nhanh.
- Pet yếu đóng góp ít máu Boss hơn → không bị "gánh team"; pet mạnh không làm Boss quá dễ cho cả đội.

**Ba cấp Boss (xoay theo ngày, mỗi ngày một hệ để luyện vòng tương khắc):**

| Cấp | K (câu đúng/người) | Thời gian | Boss đánh khi trả lời sai | Mở khi |
|---|---|---|---|---|
| 🟢 Boss Con | 6 | ≤ 12 lượt | 10% máu tối đa người đó | Mọi người |
| 🟡 Boss Tinh anh | 10 | ≤ 20 lượt | 14% | Pet đang dùng ≥ C2 |
| 🔴 Boss Vương | 15 | ≤ 30 lượt | 18% | Pet đang dùng ≥ C3 |

**Ví dụ số (pet C3, ATK ~20, Boss DEF 30, không khắc):** sát thương 1 đòn ≈ 20 × 100 / 130 ≈ 15; tính cả crit trung bình ≈ 18/câu đúng.

| Đội | Boss Con (K=6) | Boss Tinh anh (K=10) | Boss Vương (K=15) |
|---|---|---|---|
| 1 người | ~108 HP | ~180 HP | ~270 HP |
| 2 người | ~248 HP | ~414 HP | ~621 HP |
| 4 người | ~626 HP | ~1 044 HP | ~1 566 HP |

(Số thật do server tính lúc tạo phòng từ snapshot từng người.)

### C3. Boss đánh lại
- **Trả lời sai / hết giờ:** Boss đánh người đó theo % máu tối đa của họ (bảng trên) → pet yếu và pet mạnh chịu số lần sai như nhau trước khi ngất (~7–10 lần), công bằng.
- **Cú dậm mỗi 5 lượt:** đánh cả đội 8% máu. **Nếu cả đội trả lời đúng lượt đó → chặn hoàn toàn** (khuyến khích cả đội cùng tập trung).
- **Ngất và hồi sinh:** người hết máu chuyển sang "cổ vũ" (vẫn trả lời; mỗi câu đúng góp 50% sát thương). Đồng đội có chuỗi 3 câu đúng liên tiếp → hồi sinh 1 người với 30% máu.
- **Kết thúc:** Boss về 0 → thắng. Hết lượt hoặc cả đội ngất → thua (vẫn nhận thưởng tham gia).
- Hiệu ứng hệ và kỹ năng nhóm của pet vẫn áp dụng như Đấu trường (bỏng, hồi máu, lá chắn, hút máu…).

### C4. Phần thưởng
| | Boss Con | Boss Tinh anh | Boss Vương |
|---|---|---|---|
| Thắng | 20 🥛 + 1 mảnh đá | 35 🥛 + 2 mảnh đá | 50 🥛 + 3 mảnh đá + 1 💎 (10% cơ hội) |
| Thua (≥ 5 câu đúng) | 10 🥛 | 15 🥛 | 20 🥛 + 1 mảnh đá |
| Đánh cùng bạn | +20% Sữa cho cả đội | | |

- **Giới hạn nhận thưởng: 3 trận Boss/ngày** (đánh tiếp vẫn được, không thưởng).
- Mỗi người phải có **≥ 5 câu đúng** mới nhận thưởng (chống treo máy ăn ké).
- Tối đa ~9 mảnh đá/ngày → ~1 đá/ngày nếu cày đủ Boss Vương; cân lại nếu thấy đá ra quá nhanh so với đổi 15 💎 (1/tuần).
- Câu đúng trong Boss **có cộng điểm kỹ năng** cho pet? Đề xuất: **có, 50%** (Boss là luyện tập, khác Đấu trường xếp hạng).

### C5. Mời bạn
- Chủ phòng bấm "Săn Boss" → chọn cấp → phòng chờ có mã 6 ký tự + nút "Mời bạn" (dùng lại danh sách bạn/`FriendDuelInviteBanner`).
- Bạn nhận banner "X mời bạn săn Boss Tinh anh" → Vào phòng (chọn pet của mình).
- Chủ phòng bấm "Bắt đầu" khi đủ người; người vào trễ được nhận trong 2 lượt đầu.
- Rời phòng giữa trận: pet coi như ngất, không phạt; không nhận thưởng nếu < 5 câu đúng.

### C6. Kỹ thuật
- Dùng lại hạ tầng phòng (`arenaFriendRooms`) nhưng **server chấm điểm** như Phần B1; phòng có tối đa 4 người, trạng thái `waiting → playing → finished`.
- Bảng mới: `boss_runs (id, boss_level, element, party_size, hp_max, result, created_at)`, `boss_run_members (run_id, user_id, pet_instance_id, correct_count, damage_dealt, reward_claimed)`.
- Ledger: `reason = 'boss_reward'`, `ref = run_id:user_id` (không nhận trùng).
- Hằng số trong `game-config.js`: `BOSS_LEVELS`, `BOSS_PARTY_BONUS = 0.15`, `BOSS_DAILY_REWARD_CAP = 3`, `BOSS_MIN_CORRECT = 5`, `BOSS_STOMP_EVERY = 5`.
- Mô phỏng trước khi mở (dùng `scripts/simulate-balance.js`): đội 1/2/4 người, pet C1–C5, tỉ lệ đúng 60–80% → kiểm tra thời gian trận 3–6 phút và tỉ lệ thắng ~70% (Con), ~55% (Tinh anh), ~40% (Vương).

## Cần chốt
- Đổi trận mặc định sang async PvP từ bản ghi thật (B2) không.
- Câu đúng khi săn Boss cộng điểm kỹ năng 50% không.
- Số mảnh đá thưởng Boss có hợp với tốc độ đá mong muốn không.
