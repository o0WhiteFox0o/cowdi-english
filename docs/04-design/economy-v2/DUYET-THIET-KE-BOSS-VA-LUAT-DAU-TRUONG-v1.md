# Duyệt thiết kế Săn Boss & Luật Đấu trường (v1)

> **Ngày:** 29/11/2026 · **Người duyệt:** Claude · **Kết luận chung:** **Chưa duyệt, cần sửa rồi duyệt lại.** Hướng thiết kế ổn, nhưng tài liệu đang lệch với code ở các điểm kinh tế quan trọng, và số liệu Boss đang cho kết quả ngược với mục tiêu.

**Tài liệu đã duyệt**
- `docs/02-requirements/SRS-ARENA-PVP-RULES-v1.0.md`: luật Đấu trường, đang ghi "Approved".
- `docs/02-requirements/PROC-ARENA-PVP-WORKFLOW-v1.0.md`: quy trình, đang ghi "Approved".
- `docs/02-requirements/PROC-ARENA-MATCHMAKING-v1.1.md`: ghép trận, bản Draft.
- `docs/04-design/economy-v2/de-xuat-ghep-tran-va-san-boss-v1.md`: Phần C, Săn Boss.

**Code đem ra đối chiếu (bản 28/11):** `shared/game-config.js`, `shared/battle-engine.js`, `server/utils/arena-match-service.js`, `server/utils/arena-manager.js`.

---

## 1. Luật Đấu trường (SRS + PROC)

### 1.1 Lỗi nặng: tài liệu và code đang khác nhau

| # | Mức | Tài liệu ghi | Code đang chạy | Hậu quả | Đề xuất |
|---|---|---|---|---|---|
| R-01 | **Cao** | Thưởng Sữa trận có vé: **8 / 5 / 2** (người), **4 / 2 / 1** (máy) | `2 × số câu đúng + 8` khi thắng (máy: `2 × đúng + 4`); hoà và thua chỉ nhận phần câu đúng | Thắng 10/10 được **28 Sữa**, gấp 3,5 lần tài liệu. 15 vé/ngày → tới **~420 Sữa/ngày** từ xếp hạng, phá mục tiêu "Đấu trường chỉ 10–20% thu nhập Sữa" | **Chốt một bên.** Mình đề xuất giữ đúng tài liệu (8/5/2 và 4/2/1, không cộng theo câu đúng). Nếu muốn thưởng theo câu đúng thì tối đa `1 × đúng + 4`, rồi cập nhật lại SRS |
| R-02 | **Cao** | Luyện tập: **0 Sữa** | Luyện tập (mini game cũ) trả `max(15, đúng × 6)` khi thắng, trần **120 Sữa/ngày** | Tài liệu không phản ánh luật thật. Cộng thêm Boss, tổng Sữa từ Đấu trường còn cao hơn | Viết lại mục 2 thành **4 chế độ** (Xếp hạng, Đấu bạn, Săn Boss, Luyện tập), ghi rõ trần ngày của từng chế độ |
| R-03 | **Cao** | Kỹ năng nhóm mở theo độ hiếm: Thường C2 · Hiếm C2 · Sử thi C3 · Huyền thoại C1 | `RARITIES.groupSkillFromStage`: Thường **C3** · Hiếm C2 · Sử thi **C1** · Huyền thoại C1 | Người chơi đọc luật sẽ hiểu sai sức mạnh pet | Code khớp với bảng cân bằng v2 (`BALANCE-REPORT-v2`), nên **sửa tài liệu theo code** |
| R-04 | **Cao** | Mục 4.2, 9.3 và PROC mục 4: client gửi `true/false` + `timeMs` lên `/api/arena/submit` | P0 đã chuyển sang `start / answer / finish`. Server chấm và tự đo thời gian. `/submit` trả 410 | Tài liệu mô tả luồng cũ, có lỗ hổng gian lận | Viết lại 4.2, 9 và PROC mục 4 theo vòng đời mới. Ghi rõ "trừ hao mạng 300 ms" và "trận bỏ dở tự chốt sau hạn 5 phút + 60 giây" |

### 1.2 Lỗi trung bình

| # | Vấn đề | Đề xuất |
|---|---|---|
| R-05 | Ghép trận ghi "10–15 giây", code đang 12 giây | Chốt **15 giây** (bạn đã quyết). Sửa SRS 4.1, PROC và `MATCHMAKING_WAIT_MS` |
| R-06 | Ghost Bot đúng "~72%" cố định | Code đã đổi sang `BOT_ACCURACY_BY_TIER` (60% → 85%). Cập nhật bảng trong SRS |
| R-07 | Rương tuần tính **mọi** trận thắng có vé. Vì hiếm khi có người online cùng lúc, gần như mọi trận là Ghost Bot, nên Rương Vàng (2 Gem + 2 mảnh đá) cày bằng đánh máy (AR-06) | Thắng Ghost Bot tính **0,5 trận** cho rương, hoặc nâng mốc rương khi đánh máy |
| R-08 | "Ngày" và "tuần" chưa nói theo múi giờ nào. Code dùng UTC cho vé/ngày và giờ máy chủ cho tuần (AR-04) | Ghi rõ: **mọi mốc ngày/tuần theo `Asia/Ho_Chi_Minh`**, reset 0:00, tuần bắt đầu thứ Hai |
| R-09 | Hoà với máy: tài liệu +2 LP, code `Math.round(5 × 0,5) = +3` | Chọn một: đổi code sang `Math.floor` (+2), hoặc sửa tài liệu thành +3 |
| R-10 | Đấu bạn có vé: chưa nói **ai trả vé** | Code đang trừ **cả hai**. Ghi rõ vào SRS |
| R-11 | Bảo vệ người mới: "10 trận đầu chỉ ghép người mới hoặc **Máy luyện tập**". Nhưng Luyện tập không tốn vé và không có thưởng, nên không rõ trận đó có tính vé/LP không | Đổi thành: 10 trận đầu chỉ gặp người mới hoặc Ghost Bot của người mới, vẫn tốn vé, thưởng bình thường |
| R-12 | Mục 3.2 nói "đối thủ không phản hồi trong 24 giờ thì hoàn vé" (trận bất đồng bộ), trong khi hệ thống không có loại trận này | Xoá, hoặc chuyển xuống mục "Dự kiến P1: async PvP" |
| R-13 | Chưa có luật **mất mạng giữa trận** | Thêm: mất kết nối ≤ 20 giây được vào lại, câu đang chạy tính theo đồng hồ server. Quá hạn thì tự chốt (câu chưa trả lời = sai). Riêng phòng bạn bè: quá 20 giây thì xử thua |
| R-14 | Cao thủ: tài liệu ghi "Top 100 Kim cương", code ghi `minLp 2000` | Chốt một luật. Với cộng đồng nhỏ, đề xuất **≥ 2000 LP** cho đơn giản, rồi sửa D15 |

### 1.3 Lỗi nhỏ
- Hai tài liệu SRS/PROC ghi **"Approved"** nhưng đã lỗi thời. Nên nâng lên **v1.1 – Draft** và duyệt lại sau khi sửa.
- Ghost Bot dùng tên và pet người thật: nên có tuỳ chọn "Không cho mượn hồ sơ của tôi" trong cài đặt.
- Cỏ ba lá chưa kiểm tra hai người có vừa đấu với nhau không (AR-07).
- Câu hỏi 10 câu (D9, không dừng khi hết máu) vẫn giữ cho **Xếp hạng**. Còn chế độ **Luyện tập** thì "đánh tới khi một bên hết máu" như bạn muốn, nhưng code đang cố định 15 câu. Cần ghi rõ vào SRS chế độ nào theo luật nào.

---

## 2. Săn Boss (Phần C)

### 2.1 Đánh giá chung
Ý tưởng tốt và hợp với app học: chơi hợp tác, không tốn vé, Boss đổi hệ mỗi ngày, máu tự cân theo đội. **Nhưng có 3 lỗi số liệu phải sửa trước khi code.**

### 2.2 Lỗi nặng

**B-01: Boss cấp cao lại DỄ hơn cấp thấp.** Cả 3 cấp đều yêu cầu đúng **50% số lượt** (6/12, 10/20, 15/30). Trận càng dài thì may rủi càng ít, nên người giỏi càng chắc thắng. Mình tính xác suất có đủ K câu đúng (chưa tính crit, crit còn làm dễ hơn nữa):

| Cấp | K / lượt | Đúng 60% | Đúng 70% | Đúng 80% | Mục tiêu tài liệu |
|---|---|---|---|---|---|
| Con | 6 / 12 | 84% | 96% | 100% | ~70% |
| Tinh anh | 10 / 20 | 87% | 98% | 100% | ~55% |
| Vương | 15 / 30 | **90%** | 99% | 100% | ~40% |

→ **Đề xuất đổi số lượt:** Con 6/12 · Tinh anh **10/16** · Vương **15/22**:

| Cấp | K / lượt | Đúng 60% | Đúng 70% | Đúng 80% |
|---|---|---|---|---|
| Con | 6 / 12 | 84% | 96% | 100% |
| Tinh anh | 10 / 16 | 53% | 82% | 97% |
| Vương | 15 / 22 | 29% | 67% | 94% |

Sau khi chốt số, vẫn phải chạy mô phỏng đủ engine (crit, né, kỹ năng, ngất) để tinh chỉnh lần cuối.

**B-02: Chưa có chỉ số của Boss.** Công thức máu dùng "sát thương kỳ vọng D_i", tính từ DEF của Boss, hệ, crit và né. Nhưng tài liệu **chưa định nghĩa** những điều sau:
- DEF và AGI của Boss theo từng cấp.
- Boss có né không.
- Boss có dính Bỏng, Choáng, hút máu không.
- D_i giả định tỉ lệ crit bao nhiêu.

Ví dụ trong tài liệu tự đặt "DEF 30".

→ Thêm bảng `BOSS_LEVELS`:

| Cấp | DEF | AGI | Né | Miễn hiệu ứng |
|---|---|---|---|---|
| Con | 20 | 0 | 0 | không |
| Tinh anh | 30 | 10 | 0 | Choáng |
| Vương | 40 | 20 | 5% | Choáng + Bỏng giảm 50% |

D_i lấy **tỉ lệ crit giả định 30%** (công khai trong config).

**B-03: Đá ra quá nhanh, lấn át việc học.**
- Tối đa 3 trận Boss Vương mỗi ngày cho **9 mảnh**, tức khoảng **0,9 viên đá/ngày**, hay **~27 viên/tháng**.
- Đá từ học bài: 1 viên mỗi 10 bài mới. Đổi bằng Gem: 1 viên/tuần.
- Pet C1 → C5 cần **11 viên**. Chỉ cày Boss là khoảng 12 ngày có đủ đá cho một pet C5.
- Điều này đi ngược nguyên tắc "học mở đường".

→ Đề xuất:
- Mảnh đá: Con **0**, Tinh anh **1**, Vương **2**.
- **Trần 3 mảnh/ngày** từ Boss, tức khoảng 1 viên mỗi 3–4 ngày.
- Bỏ "10% ra 1 Gem", hoặc giữ nhưng tối đa 1 Gem/tuần.

### 2.3 Lỗi trung bình

| # | Vấn đề | Đề xuất |
|---|---|---|
| B-04 | Boss đánh theo **% máu tối đa**, bỏ qua DEF, nên kỹ năng Đọc (tăng DEF) vô dụng trong Boss | `sát thương = %máu × 100 / (100 + DEF × 0,5)`: pet có DEF chịu được thêm khoảng 1–2 đòn |
| B-05 | **Người vào trễ** (trong 2 lượt đầu): máu Boss đã tính lúc bắt đầu | Người vào trễ thì cộng thêm `K × D_mới × hệ số` vào máu tối đa **và** máu hiện tại |
| B-06 | **Người rời trận sớm** làm đội còn lại phải gánh phần máu của người đó | Rời trong 3 lượt đầu: trừ phần máu tương ứng. Rời sau đó: giữ nguyên máu, nhưng Boss không đánh vào chỗ trống |
| B-07 | Điểm kỹ năng 50% trong Boss **trái với D15** (Đấu trường không cộng điểm kỹ năng). Có thể biến Boss thành chỗ cày kỹ năng thay cho học | Nếu cho cộng: **chỉ trong 3 trận có thưởng/ngày**, mỗi trận tối đa 5 điểm. Ghi thành quyết định D mới |
| B-08 | Thưởng +20% khi đánh cùng bạn: dễ bị lạm dụng bằng tài khoản phụ (cùng IP) | Chỉ tính bạn đã kết bạn ≥ 24 giờ và đã học ≥ 3 bài |
| B-09 | Chuỗi 3 câu đúng vừa **hồi sinh đồng đội** vừa kích hoạt **`combo_streak`** của pet | Ghi rõ: cả hai cùng xảy ra. Hồi sinh xử lý trước, kỹ năng pet xử lý sau |
| B-10 | Câu hỏi: SRS chỉ có trắc nghiệm, còn bản đánh giá tổng thể muốn Boss dùng thêm các dạng mini game | Chốt: Boss dùng **trộn các dạng**, ưu tiên dạng theo hệ của Boss trong ngày |
| B-11 | **Hạ tầng:** 4 người, mỗi lượt 15 giây, đồng bộ từng câu. Làm bằng polling thì sẽ bị tường lửa aaPanel chặn như lỗi ngày 28/11 | Làm Boss trên **Socket.IO** (đã đề xuất), đồng hồ lượt chạy trên server |

### 2.4 Lỗi nhỏ
- Bảng ví dụ máu dùng pet C3 có "ATK ~20", nhưng C3 gốc là ATK 15 cộng phần Nói. Nên ghi rõ đang giả định bao nhiêu điểm Nói.
- Boss đổi hệ theo ngày cũng phải theo `Asia/Ho_Chi_Minh` (giống R-08).
- Thua mà đủ ≥ 5 câu đúng vẫn có thưởng: nên áp dụng trần 3 trận/ngày **chung** cho cả thắng lẫn thua.

---

## 3. Cần bạn chốt (6 điểm)

1. **R-01, thưởng xếp hạng:** về lại 8/5/2 như tài liệu, hay giữ kiểu cộng theo câu đúng (giảm xuống `1 × đúng + 4`)?
2. **R-07, rương tuần:** thắng Ghost Bot tính 0,5 trận?
3. **B-01, số lượt Boss:** đồng ý 12 / 16 / 22?
4. **B-03, mảnh đá Boss:** 0/1/2 mảnh, trần 3 mảnh/ngày?
5. **B-07, điểm kỹ năng trong Boss:** cho (giới hạn trong 3 trận/ngày) hay không?
6. **R-14, Cao thủ:** ≥ 2000 LP hay Top 100?

Sau khi chốt, mình sẽ:
- (a) cập nhật SRS/PROC lên **v1.1**;
- (b) viết `SDD-BOSS-RAID-v1.0.md`, gồm bảng chỉ số Boss, luật vào trễ/rời trận và thưởng;
- (c) viết prompt Antigravity cho Socket.IO + Săn Boss + script mô phỏng cân bằng.
