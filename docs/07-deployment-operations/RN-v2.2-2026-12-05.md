# Release Notes — Cowdi English v2.2

- **Phiên bản:** `v2.2.0`
- **Ngày phát hành:** 2026-12-05
- **Nhánh / Commit baseline:** `main` @ `60e2970` (ghép từ `release/2026-12-05` gồm Sổ tay từ + `claude/vocab-lot3`)
- **Môi trường:** Production (`https://cowdi.net`)
- **Trạng thái kiểm thử:** Unit tests không cần MySQL (gồm 36/36 test Sổ tay từ, Pet Director, 26 câu thoại mới, Content Rating, Forget Reminder) **PASS** · `npm run build:prod` **PASS** (396 precache entries) · 3 file integration test cũ (`pet-motion-step1`, `pet-motion-step2`, `realtime-leave`) cần MySQL local chưa chạy nên xác minh sau trên server.

---

## 1. Tính năng mới & Nâng cấp chính

### A. Sổ tay từ v3.0 + v3.2 + Addendum v3.3 (Ôn cùng pet)
- **Công thức nhớ v3.2 (`shared/notebook-core.js`)**:
  - `seenCount` tăng +1 mỗi ngày gặp từ (tối đa 1 lần/ngày); `seenCount ≥ 5` → **Đã nhớ**.
  - `correctCount` tăng +1 mỗi ngày dò đúng (tối đa 1 lần/ngày, không tính ngày gặp đầu); `correctCount ≥ 2` → **Đã nhớ**.
  - Dò sai → về **Đã gặp**, `seenCount = 1`, `correctCount = 0`.
  - Trạng thái **"Có thể quên"** chỉ áp dụng cho từ **Đã gặp** có `lastSeenDay ≥ 14 ngày`; từ **Đã nhớ** không bao giờ bị nhắc.
- **Ôn cùng pet (v3.3)**:
  - Bìa sổ có `<PetAvatar>` đứng cạnh số **Đã nhớ**, nói 1 câu theo tình trạng sổ; chạm pet đọc ngẫu nhiên 1 từ Đã nhớ kèm nghĩa (không lặp trong 10 lần chạm gần nhất).
  - Sheet chọn cách ôn rút gọn 2 câu hỏi (*Ai ôn?* · *Bao nhiêu từ?*).
  - Màn dò `QuizScreen.jsx` vừa khung `390×844` không cuộn cho cả 2 chế độ: **Con tự ôn với pet** (trắc nghiệm 3 lựa chọn 50/50 Nghe/Đọc, chạm giữ thẻ tiếng Anh để nghe, đáp án nhiễu không trùng nghĩa & lọc bỏ từ gắn nhãn người lớn) và **Ba mẹ ôn cùng con** (2 kiểu hỏi có nút gạt nhớ lựa chọn, nhãn *Chưa đúng*, pet đọc lại từ).
  - Cộng điểm kỹ năng pet qua `addSkillPoints` (chỉ lượt dò thường, bỏ qua *Dò lại từ sai*); ăn mừng `word_remembered` ≤ 1,2s; vượt mốc chạy `skill_level_up`.
  - Kho câu thoại `src/data/pet-lines/notebook.js` đã áp dụng 26 câu chỉnh sửa (giữ `reviewed: false` chờ Sonny duyệt).
- **Đồng bộ server & điều hướng**:
  - Lưu vào `userData.notebook`, đồng bộ đa thiết bị qua `PUT /api/progress` + `mergeNotebookState`; `localStorage` chỉ làm cache; phân trang tải đủ toàn bộ từ web `/api/dict/saved`.
  - `/review` tự động redirect sang `/notebook` (giữ query string); bỏ mục "Ôn nhanh" khỏi menu; bỏ nút "+ Thêm từ"; bổ sung Trang chi tiết tháng, Sheet Thành tích và dòng *"Lần dò gần nhất"*.
  - Job server `server/jobs/forget-reminder.js` gửi push nhắc nhẹ mỗi 6 giờ (dedupe 7 ngày) theo đúng điều kiện v3.2.

### B. Bộ từ vựng viết lại 13 file & Nhãn độ tuổi (`claude/vocab-lot3`)
- **Viết lại câu ví dụ theo `STD-HUMAN-VOICE-v1.0`**: cập nhật trọn bộ 13 file từ vựng (`animals`, `countries`, `drinking`, `eating`, `holidays`, `house`, `human`, `love`, `nature`, `numbers`, `public-places`, `sports`, `transportation`).
- **Nhãn độ tuổi từ vựng (`shared/content-rating.js`, `GEMINI-VOCAB-CONTENT-RATING-v1.0`)**: mặc định ẩn từ gắn nhãn người lớn khỏi danh sách học, kho câu đấu và kho đáp án nhiễu Sổ tay từ; người dùng tự bật/tắt trong `AccountPage` (`contentPrefs`), đồng bộ qua `PUT /api/progress`.

### C. Các hạng mục đã lên `main` từ sau v2.1
- **Friend Copy & Bản sao số bạn bè**: đấu bản sao của bạn trong minigame & Đấu trường (`MINIGAME-FRIEND-COPY`, `ARENA-FRIEND-TWIN`).
- **Safe Release Staff Gate**: khoá Đấu trường / PvP / League cho tài khoản staff qua `shared/feature-flags.js` + `useFeature`.
- **Hàm `speak()` thống nhất (`WS-12` PR-A0 + A2a)**: `src/audio/speak.js` chọn đúng giọng Việt/Anh, thay thế toàn bộ lời gọi `speechSynthesis` trực tiếp.
- **Chuẩn giao diện Apple Feel + lint**: thêm `scripts/ui-feel-lint.mjs` và baseline.

---

## 2. Thay đổi Database & Migration (MySQL 5.5/5.6+)

Chạy theo thứ tự trước/khi khởi động lại server Node (tất cả đều idempotent):
1. `server/db/migrate-notebook.sql` — thêm cột `notebook LONGTEXT` và `last_forget_reminder_at DATETIME` vào `user_progress` (cũng tự chạy idempotent qua `ensureNotebookSchema()` khi server khởi động).
2. `server/db/migrate-vocab-content-rating.sql` — thêm cột `content_prefs LONGTEXT` vào `user_progress`.

---

## 3. Sao lưu & Kiểm tra sau deploy (Smoke test)

- **Đường dẫn bản sao lưu trên server (điền khi thực hiện deploy):**
  - Backup DB MySQL: *(chờ Sonny thực hiện trên server trước khi giải nén `deploy.zip`)*
  - Backup thư mục site: *(chờ Sonny thực hiện trên server trước khi giải nén `deploy.zip`)*
- **Bảng Smoke test trên điện thoại thật (điền sau khi upload `deploy.zip`):**

| # | Hạng mục kiểm tra | Kết quả |
|---|---|---|
| 1 | Đăng nhập; học 1 bài; từ của bài xuất hiện trong Sổ tay từ | ⬜ Chờ deploy |
| 2 | Mở `cowdi.net/review` → tự chuyển sang `/notebook` | ⬜ Chờ deploy |
| 3 | Lưu 1 từ bằng extension Cowdi Dict → từ hiện trong sổ | ⬜ Chờ deploy |
| 4 | Dò 5 từ ở "Con ôn với pet" và "Ba mẹ ôn cùng con"; pet đọc từ, phản ứng, màn kết quả đúng | ⬜ Chờ deploy |
| 5 | Đăng nhập cùng tài khoản trên máy thứ hai → sổ giống hệt máy đầu | ⬜ Chờ deploy |
| 6 | Đấu trường vẫn bị khoá với tài khoản thường | ⬜ Chờ deploy |
| 7 | Log server có dòng job `forget-reminder` đã khởi động | ⬜ Chờ deploy |

---

## 4. Không bao gồm trong đợt phát hành này
- Quyền riêng tư PDPL v2.0, Điểm Chăm theo quý, đo lường `app_events`, Howler SFX (giữ nguyên cho đợt sau theo kế hoạch 12 tuần).
