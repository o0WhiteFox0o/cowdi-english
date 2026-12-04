# Cowdi — Gói cập nhật “Phát hành an toàn” (`safe-release` v1.1 + Chuẩn bảo mật v1.2)

Gói này đưa Cowdi về định vị **ứng dụng học tiếng Anh (EdTech)**: tính năng thi đấu người–người chỉ đội quản trị thấy, bạn bè so tài qua **bản sao** trong Mini Games, có **Điểm Chăm theo quý** để khích lệ học, và tuân thủ **PDPL 2025** + chuẩn bảo mật chặt `STD-v1.2`.

> Đã chuyển từ thư mục tải về vào `docs/05-implementation/safe-release/` theo chuẩn đặt tên [DOCP-COWDI-v2.0](../../00-general/DOCP-COWDI-v2.0.md).

## 1. Thứ tự làm

| # | File | Nội dung | Ghi chú |
|---|---|---|---|
| 0 | [STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md](STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md) | **10 Luật bảo mật chặt bắt buộc** (AppSec, chống lách luật, chống rò PII, DoS/SSRF, Audit log) | **Áp song song xuyên suốt #1–#4** |
| 1 | [PROMPT-PLATFORM-STAFF-GATE-v1.1.md](PROMPT-PLATFORM-STAFF-GATE-v1.1.md) | Khóa Đấu trường/Duel/League cho admin; ẩn tên Google; sửa SEO, sitemap | Làm trước (tên gốc: `GEMINI-SAFE-RELEASE-STAFF-GATE.md`) |
| 2 | [PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md](PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md) | Chuyển Mini Games sang `/api/minigame`; so tài với bản sao bạn bè ở cả 6 game; icon `friend_copy` | **Mục 1 bắt buộc xong trước khi deploy #1** (tên gốc: `GEMINI-MINIGAME-FRIEND-COPY.md`) |
| 3 | [PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md](PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md) | Điểm Chăm theo quý, 5 bậc lúa, quà, giấy khen | Bật nội bộ trước, mở cho mọi người 01/01/2027 (tên gốc: `GEMINI-QUARTER-POINTS.md`) |
| 4 | [PROMPT-OPS-PRIVACY-PDPL-v1.1.md](PROMPT-OPS-PRIVACY-PDPL-v1.1.md) | Chính sách quyền riêng tư mới, màn đồng ý + luồng phụ huynh, “Dữ liệu của tôi”, xóa tài khoản, hàng chờ yêu cầu, job lưu trữ, quy trình sự cố 72 giờ | Làm song song #3; **phải xong trước 01/01/2027** (tên gốc: `GEMINI-PRIVACY-PDPL-2025.md`) |

`assets/friend_copy.svg` và `assets/friend_copy.png`: icon bản sao (bản xem trước; code JSX nằm trong spec #2 mục 5).

## 2. Quy tắc deploy

- **#1, #2 và các luật hardening Auth/Express/PII của #0 lên cùng một đợt.** Nếu khóa `/api/arena` trước khi Mini Games chuyển sang `/api/minigame`, Mini Games sẽ hỏng với người dùng thường.
- Mỗi spec có mục **Tiêu chí nghiệm thu** và **Báo cáo khi xong**: chạy hết, gửi báo cáo cho Sonny trước khi deploy.
- Chạy toàn bộ test hiện có (`shared/*.test.js`, `server/tests`) sau mỗi spec.

## 3. Những thứ KHÔNG được đổi (áp dụng cả 4 spec)

- `shared/battle-engine.js`, công thức sát thương, kỹ năng pet.
- Kinh tế hiện có: Sữa, Gem, điều kiện tiến hóa, giá shop, tỉ lệ và pool gacha. (Spec #3 chỉ **cộng thêm** quà qua ledger.)
- Không thêm nạp tiền.
- Không xóa bảng, migration, route hay component của Đấu trường: chỉ khóa.

## 4. Khung an toàn — kiểm tra lần cuối

Khung này dựa trên rủi ro theo Nghị định 147/2024/NĐ-CP (game trên mạng) và Luật Bảo vệ dữ liệu cá nhân 2025. Đây là đánh giá kỹ thuật–sản phẩm, **không phải tư vấn pháp lý**; Sonny sẽ xác nhận phân loại với Sở VHTTDL Cần Thơ hoặc luật sư.

| # | Nguyên tắc | Spec đảm bảo | Trạng thái sau gói này |
|---|---|---|---|
| 1 | Không có tương tác người–người qua server với người dùng thường | #1 khóa REST + socket; #2 bản sao do server điều khiển, bạn bè không nhận gì | Đạt |
| 2 | Không quảng cáo tính năng game chưa phép | #1 mục 5: sửa `index.html`, `seo-config.js`, `sitemap.xml`, `robots.txt` | Đạt sau khi sửa |
| 3 | Không có tiền thật đi vào sức mạnh pet, gacha | Không có nạp tiền; Gem chỉ từ học | Đạt (giữ nguyên) |
| 4 | Phần thưởng gắn với học | #2 thưởng như practice, chung trần ngày; #3 điểm chủ yếu từ học, hoạt động có trần | Đạt |
| 5 | Không xếp hạng thắng/thua công khai | #1 khóa League/Leaderboard; #3 đổi `/student-ranking` sang bậc trong nhóm bạn bè | Đạt |
| 6 | Không lộ dữ liệu trẻ em cho người khác | #1 mục 4 + #0 Luật 3 bỏ `display_name`/`avatar_url` Google ở mọi API & tẩy `invites.sender_name`; #2 không lộ số liệu học; #3 giấy khen `POST` | Đạt |
| 7 | Không có quà hiện vật, không may rủi gắn với tiền/hiện vật | #3 chỉ quà trong app + giấy khen | Đạt |
| 8 | Không làm phiền trẻ ban đêm | #3 + #0 Luật 6 khóa giờ yên lặng push 21:00–07:00 cho mọi job | Đạt |
| 9 | Đội quản trị vẫn phát triển được Đấu trường | #1 cờ `STAFF_ONLY_FEATURES`, nhãn “STAFF ONLY” | Đạt |
| 10 | Đồng ý rõ ràng, phụ huynh đồng ý cho dưới 16 tuổi; quyền xem/tải/xóa trong app | #4 + #0 Luật 4 & 5 | Đạt sau khi làm #4 |
| 11 | Bảo mật phiên, chống IDOR/DoS/SSRF/race condition | #0 Luật 1, 2, 6, 7, 8, 9 | Đạt sau khi áp #0 |
| 12 | Kiểm toán quản trị & ẩn danh hóa sạch PII khi xóa | #0 Luật 5 & 10 | Đạt sau khi làm #4 |
