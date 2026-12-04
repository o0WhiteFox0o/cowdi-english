# Quy định Đấu trường Pet Cowdi (Arena v2)

| Trường | Giá trị |
| :--- | :--- |
| **Mã tài liệu** | `RULE-ARENA-PET-v1.0` |
| **Ngày ban hành** | 2026-12-04 |
| **Phạm vi** | Trang Đấu trường Pet (`/duel`) — Đấu Bản sao số & Đánh Boss Nguyên tố |
| **Cấu hình nguồn** | `shared/game-config.js` (`ARENA_CONFIG`) |

---

## 1. Tài nguyên & Vé Đấu trường

- **Vé Đấu trường (`tickets`)**:
  - Học bài mới hoặc hoàn thành nhiệm vụ hàng ngày để nhận vé (tối đa tích trữ **15 vé**).
  - Mỗi trận **Đấu Bản sao số** tiêu tốn **1 vé**.
  - **Đánh Boss Nguyên tố** hoàn toàn miễn phí (**0 vé**), có thể chơi bất kỳ lúc nào kể cả khi hết vé.
- **Mọi phần thưởng (Sữa, LP, Mảnh đá, Đá nguyên tố, Rương tuần)** đều do **server tính toán và ghi sổ cái (ledger)**, chống gian lận từ trình duyệt.

---

## 2. Chế độ 1: Đấu Bản sao số (3 Đối thủ OMG3Q)

### 2.1. Cách ghép & làm mới đối thủ
- Sảnh luôn hiển thị **3 thẻ Bản sao số** được chọn từ người chơi trong hệ thống theo độ mạnh tăng dần từ trái sang phải (nếu hệ thống chưa đủ 3 người hợp lệ sẽ tự bù Bản sao số AI cân bằng).
- Tải lại trang (F5) **không làm thay đổi** 3 đối thủ hiện tại.
- **Lượt Làm mới thủ công**:
  - Tích trữ tối đa **5 lượt**.
  - **Tự động hồi +1 lượt mỗi 30 phút** (hiện đồng hồ đếm ngược trực tiếp trên nút Làm mới).
  - Sau khi hoàn tất 1 trận đấu từ bảng, hệ thống **tự động đổi 3 đối thủ mới miễn phí** (không trừ lượt Làm mới).
- Hệ thống tự loại bỏ chính mình, tài khoản đã chặn (`blocked`), và giới hạn tối đa **2 trận có thưởng / ngày / cùng 1 đối thủ** để chống farm.

### 2.2. Luật đấu & Phần thưởng
- Mỗi trận gồm **10 câu hỏi tiếng Anh** (từ vựng, ngữ pháp, nghe/đọc tổng hợp).
- Trả lời đúng & nhanh (< 5 giây) tăng tỉ lệ **Chí mạng (CRIT)** và kích hoạt **Kỹ năng Pet** (pet từ Cấp 2 trở lên).
- **Phần thưởng**:
  - **Sữa**: `+2 Sữa / câu đúng`, thắng được cộng thêm `+4 Sữa` (tối đa `24 Sữa/trận` ở chế độ Bản sao số 50%).
  - **Điểm Xếp hạng (LP)** & **Hạng (Đồng → Bạc → Vàng → Bạch Kim → Kim Cương → Cao Thủ)**: thắng cộng LP, thua trừ LP (ở hạng **Đồng** không bị trừ âm LP).
  - **Rương Tuần** (reset thứ Hai hàng tuần): tính số trận thắng từ Đấu Bản sao số để mở Rương Đồng (5 thắng), Rương Bạc (15 thắng), Rương Vàng (30 thắng).

### 2.3. Quyền riêng tư & An toàn
- Không hiển thị email, tên thật Google hay ảnh đại diện Google của người chơi khác; chỉ hiển thị **biệt danh trong game** (hoặc `Người dùng Cowdi` nếu chưa đặt biệt danh) kèm nhãn **`🤖 Bản sao số`**.
- Mọi trận Đấu Bản sao số là đấu bất đồng bộ với bản sao AI, không có chat hay tương tác trực tiếp với người lạ.

---

## 3. Chế độ 2: Đánh Boss Nguyên tố (0 vé · 0 LP)

### 3.1. Lịch xoay vòng 7 Boss trong tuần (theo giờ Việt Nam)
| Thứ | Boss | Hệ | Hệ khắc chế (×1.2 sát thương) |
| :--- | :--- | :--- | :--- |
| Thứ 2 | Draco Bạo Lửa | Hỏa | Thủy |
| Thứ 3 | Flippy Đại Dương | Thủy | Thổ |
| Thứ 4 | Leafy Cổ Thụ | Mộc | Kim |
| Thứ 5 | Leo Hoàng Kim | Kim | Hỏa |
| Thứ 6 | Storm Lôi Thần | Lôi | Phong |
| Thứ 7 | Shadow Hắc Ám | Bóng tối | Ánh sáng |
| Chủ nhật | Prisma Tinh Tú | Ánh sáng | Bóng tối |

### 3.2. Ba cấp độ & Mốc thưởng sát thương
| Cấp độ | Máu Boss (HP) | Mốc 30% | Mốc 60% | Mốc 100% (Hạ gục) |
| :--- | :---: | :---: | :---: | :---: |
| 🟢 **Thường** | 160 HP | 5 🥛 | 10 🥛 | 15 🥛 |
| 🟠 **Tinh Anh** | 300 HP | 10 🥛 | 18 🥛 | 25 🥛 + 1 🧩 |
| 🔴 **Huyền Thoại** | 460 HP | 15 🥛 | 25 🥛 + 1 🧩 | 40 🥛 + 2 🧩 |

### 3.3. Luật chiến đấu Boss
- Mỗi trận tối đa **10 câu hỏi**.
- **Trả lời ĐÚNG**: Pet của bạn tấn công Boss, **Boss không phản công**.
- **Trả lời SAI**: Boss phản công gây sát thương lên Pet của bạn.
- **Kết thúc sớm & Tổng kết ngay**:
  - Hạ gục Boss (HP Boss về `0`) → thắng ngay, nhận mốc 100%.
  - Pet của bạn hết HP (HP về `0`) → kết thúc trận và tổng kết ngay; bạn **vẫn nhận đủ phần thưởng** của các mốc 30% / 60% đã đạt được trước khi thua.

### 3.4. Quy tắc nhận thưởng bù & Trần ngày (High-Water Mark)
- **Trần thưởng Boss mỗi ngày**: tối đa **40 Sữa + 2 Mảnh đá nguyên tố / ngày** (reset lúc 00:00 giờ Việt Nam).
- **Cơ chế thưởng bù**: nếu lượt trước bạn đã nhận mốc thấp hơn (ví dụ 10 Sữa), lượt sau đánh cao hơn đạt mốc 25 Sữa + 1 Mảnh đá → hệ thống chỉ cộng thêm phần chênh lệch (**+15 Sữa + 1 Mảnh đá**).
- **Tự động gộp Mảnh đá**: tích đủ **10 Mảnh đá nguyên tố (🧩)** hệ thống tự động gộp thành **+1 Đá nguyên tố (🪨)**.
- Sau khi đã nhận đủ trần quà trong ngày, bạn vẫn có thể đánh Boss thoải mái ở chế độ **Luyện tập** (0 thưởng thêm).
- Đánh Boss **không tốn vé**, **không cộng/trừ LP**, và **không tính vào Rương Tuần**.
