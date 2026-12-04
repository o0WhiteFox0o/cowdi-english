# GLO-GENERAL — Thuật ngữ nghiệp vụ chung của Cowdi English

| Mục | Giá trị |
|---|---|
| Loại tài liệu | GLO — Thuật ngữ (tài liệu sống) · ISO/IEC/IEEE 24765 |
| Chức năng | `FT-15 DOCS` |
| Cập nhật gần nhất | 2026-12-03 · Trần Trọng Phúc + Antigravity — bổ sung thuật ngữ Bản sao số (bạn bè) |

> Chữ viết tắt (SRS, SDD, WS, GĐ, LP, T-01, F-01…) → [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md). Key code tiếng Anh ↔ nhãn tiếng Việt của Kinh tế & Chiến đấu → [GLO-ECONOMY-BATTLE-VI-EN](GLO-ECONOMY-BATTLE-VI-EN.md).

## 1. Học tập

| Thuật ngữ | Giải thích |
|---|---|
| Nhóm người học | 3 nhóm: **Mới học** (Starter, bài hình ảnh), **Trung bình** (Intermediate), **Luyện thi** (IELTS/TOEIC/B1/B2). Chọn ở GroupPicker hoặc qua Kiểm tra đầu vào |
| Kiểm tra đầu vào | Bài test `/placement` xếp người mới vào nhóm phù hợp |
| Lộ trình (Path) | Bản đồ các Unit và bài học người học đi theo thứ tự |
| Unit | Một chủ đề gồm nhiều bài; xong unit có bài kiểm tra unit và thưởng Gem |
| Bài học (Lesson) | Một đơn vị học; khi chơi được chia thành **6 màn** |
| Ải | Một lần chơi một bài học (6 màn liên tiếp) |
| Màn | Một bước trong ải. Có 2 kiểu: **màn T** (Tập trung, dạng sách) và **màn F** (Thân thiện, dạng trò chơi) |
| Luật trộn 6 màn | Thuật toán chọn 6 màn cho mỗi ải theo nhóm người học và dữ liệu bài |
| Màn Boss | Màn thứ 6 của ải (T-07 hoặc F-06), trộn 4 kỹ năng |
| Sao ★ | Đánh giá 1–3 sao sau mỗi ải; số Sữa thưởng theo sao (quyết định Q13) |
| Dẫn nhập / Mở ải | Đoạn lời dẫn & hội thoại trước khi vào ải, lấy từ `lesson.story` |
| Mùa (Season) | Một mạch cốt truyện nhiều tập trải qua nhiều unit |
| Khách quen | Từ vựng của bài trước quay lại trong bài sau để ôn |
| Điểm nhớ | Điểm ghi nhớ từng từ (`wordProgress`), tăng/giảm tự động khi học flashcard |
| Golden lesson | 3 bài mẫu chuẩn v2 trong `src/data/lessons/_golden/` dùng làm khuôn |

## 2. Pet

| Thuật ngữ | Giải thích |
|---|---|
| Pet | Thú ảo đồng hành; 23 loài × 5 cấp tiến hoá (C1–C5) |
| Cowdi | Con bò — pet mặc định & linh vật của ứng dụng |
| Tiến hoá | Nâng cấp pet lên cấp tiếp theo, tốn Sữa (và Đá từ pet thứ hai) |
| Hệ (Element) | Thuộc tính tương khắc của pet (Kim, Mộc, Thủy, Hỏa, Thổ…) |
| Nhóm pet | Nông trại, Thảo mộc, Thú săn, Biển, Bầu trời, Rồng, Linh thể — mỗi nhóm có kỹ năng nhóm |
| Pet Motion / Rig | Hệ thống cắt ảnh pet thành bộ phận và tạo động tác (`/admin/pet-motion`) |
| Pet Director | Bộ điều phối để pet "phản ứng" theo việc học (lời thoại, cảm xúc) |
| PetStage | Khu vực pet đứng cạnh nội dung bài học |
| Gắn bó | Chỉ số thân thiết với pet (0–1500) |

## 3. Kinh tế

| Thuật ngữ | Giải thích |
|---|---|
| Sữa 🥛 | Tiền chính, kiếm từ học; dùng để tiến hoá pet và mua vật phẩm |
| Gem 💎 | Tiền hiếm, kiếm từ hoàn thành unit / mời bạn; dùng mua vé gacha |
| Đá nguyên tố | Vật liệu tiến hoá theo hệ, khan hiếm; có mảnh đá (stone shard) |
| Coins | Tiền cũ, **đã bỏ** theo quyết định D12 (đổi sang Sữa ×3) |
| Giữ nhịp | Nhóm vật phẩm cửa hàng giúp giữ chuỗi ngày học (streak) |
| Streak | Chuỗi ngày học liên tiếp, tính phía server (D13) |
| Đồ trang trí | Nền & hào quang cho pet, 6 bậc giá (D14) |
| Vé đấu | Vé vào Đấu trường, có được nhờ học (D4) |
| Vé gacha | Vé quay gacha, 50 Gem/vé (D5) hoặc nhận từ mời bạn |
| Thẻ mùa / Thẻ tháng | Gói trả phí dự kiến ở GĐ8 |

## 4. Xã hội

| Thuật ngữ | Giải thích |
|---|---|
| Thiệp mời | Link/QR mời người mới; người mới chọn Cowdi hoặc quay pet khởi đầu |
| Mã bạn (friend code) | Mã ngắn để kết bạn |
| Thăm pet bạn | Xem phòng pet của bạn bè |
| Đấu bạn | Đấu trực tiếp 2 người (có vé hoặc giao hữu không tính LP) |
| Bản sao số (bạn bè) | Đối thủ AI lấy từ danh sách bạn bè (`accepted`), đổi tên thành `Bản sao số · <Tên bạn>` và giữ nguyên chỉ số pet thật của bạn đó từ DB để đấu bất kỳ lúc nào (kể cả khi bạn offline); dùng cho cả fallback Ghép cặp và thách đấu trực tiếp |

## 5. Quản trị dự án

| Thuật ngữ | Giải thích |
|---|---|
| Tài liệu sống | Tài liệu cập nhật liên tục, không có số phiên bản trong tên file (vd `LOG-PROGRESS.md`); lịch sử ghi bên trong |
| Nguồn sự thật (source of truth) | Tài liệu được ưu tiên khi các tài liệu mâu thuẫn |
| Superseded | Đã có bản mới thay thế, chỉ giữ để tham khảo |
| Obsolete | Hết hiệu lực hoàn toàn, nằm trong `_archive/` |
| Gói bàn giao (.zip) | Gói tài liệu + code mẫu do PO soạn trên claude.ai giao cho đội phát triển |
