# Release Notes & Lưu ý Deploy — Cowdi English v2.4 (Sổ tay từ v5.0 + 344 tranh thẻ từ)

- **Ngày đóng gói:** 2026-12-13
- **Nhánh / Commit:** `main` (`4fdcbe5` → `0fc654d` + cập nhật doc & `verify-deploy.mjs`)
- **Môi trường:** Production (`https://cowdi.net`, aaPanel Nginx + Node.js)
- **Kiểm thử:** Toàn bộ unit test Sổ tay từ v5.0 (`notebook`, `word-tier`, `notebook-v5-ui`, `extractWords`, `dictSync`, `vocab/levels`), `npm run ext:build` và `npm run build:prod` PASS
- **Gói deploy:** `deploy.zip` (đóng gói theo đúng chuẩn `deploy.ps1`, 100% đường dẫn POSIX `/`, 0 file nhạy cảm)

---

## 1. Nội dung bản phát hành

### A. Sổ tay từ v5.0 (PR 1 → PR 5)
1. **Công thức ghi nhớ mới & 5 trình độ CEFR (`4038e7b` — PR 1):**
   - `shared/notebook-core.js`: hạ ngưỡng tự nhớ từ 5 → **3 ngày gặp** (`SEEN_REMEMBER_THRESHOLD = 3`), bỏ luật tự tụt sau 14 ngày; `isWordMayForget` chỉ kích hoạt khi bé trả lời sai (`mayForget: true`).
   - Thêm các trường `mayForget`, `rememberedBy` (`'seen' | 'quiz' | 'level' | null`), `rememberedAt`, `rememberByLevel`, nguồn `'book'`, `migrateNotebookV5` (tự chạy 1 lần, idempotent), và `selectReviewBatch`.
   - Tạo `shared/word-tier.js` phân 5 trình độ (`A1`, `A2`, `B1`, `B2`, `C1–C2`), lấy bậc thấp nhất giữa bài học & kho từ vựng.
   - Cập nhật `server/jobs/forget-reminder.js` (`MIN_MAY_FORGET_WORDS = 1`) và `server/routes/dictSync.js`.
2. **Giao diện Sổ tay tranh 3 cột & Thẻ từ trượt (`c758adc` — PR 2):**
   - Dựng lại `src/features/notebook/NotebookPage.jsx`: lưới bìa tranh 3 cột, tìm kiếm không dấu ưu tiên khớp đầu từ, nhóm "Đã nhớ" xếp gọn theo trình độ, bỏ toàn bộ emoji trang trí.
   - Tạo `src/features/notebook/WordDetailSheet.jsx`: xem chi tiết từ dạng thẻ trượt (vuốt ngang / phím mũi tên), nút Nghe / Nghe chậm, ôn nhanh 1 câu tại chỗ (không cộng Sữa/điểm kỹ năng).
   - Lưu `MonthDetailView.jsx` cũ vào `src/features/notebook/legacy/`.
   - Thêm script `scripts/report-missing-art.mjs` và báo cáo `docs/art/MISSING-CARD-ART.md` (3.278 từ chờ vẽ).
3. **Quét sách giáo khoa bằng OCR chạy ngay trên máy (`7437505` — PR 3):**
   - Tích hợp `tesseract.js@^5.1.1` chạy hoàn toàn trên trình duyệt (ảnh chỉ nằm trong RAM canvas, `cacheMethod: 'none'`, **không gửi ảnh lên server**); self-host bộ WASM + `eng.traineddata.gz` (`1,9 MB`) tại `public/ocr/`.
   - Đưa `lemmatizer.js` lên `shared/lemmatizer.js` dùng chung giữa web và extension.
   - Tạo trang `/notebook/scan` (`BookScanPage.jsx`), `ocr.js`, `extractWords.js` (tách & lọc từ tiếng Anh, khớp kho từ Cowdi) và lưu danh sách trang sách (`bookPages` whitelist trong `server/routes/api.js`).
   - Cập nhật mục quyền riêng tư xử lý ảnh trên máy trong `src/pages/PrivacyPage.jsx`.
4. **Cowdi Dict v1.1.0 lưu đủ nghĩa chi tiết (`84cbaf4` — PR 4):**
   - Migration `server/db/migrate-saved-words-detail.sql` thêm cột `detail_json JSON NULL` vào `user_saved_words` (server cũng tự chạy trong `ensureSavedWordsSchema()` khi khởi động).
   - `server/routes/dictSync.js`: thêm `sanitizeDetailJson` (lọc HTML, giới hạn ≤ 4 KB), endpoint `POST /api/dict/saved`, trả `detail` trong `GET /api/dict/saved` và `POST /api/dict/sync` (không cộng Sữa/Gem).
   - Nâng extension lên `1.1.0` (`DictTooltip.js`, `PopupApp.jsx`, `storage.js`, `background/index.js`) và hiển thị nghĩa phụ + ví dụ trên `WordDetailSheet.jsx`.
5. **Gắn trình độ CEFR cho toàn bộ 12 chủ đề từ vựng (`f8287cd`, `dcf9751`, `0fc654d` — PR 5):**
   - Hoàn thiện 12 file trong `src/data/vocab/levels/` (`human`, `eating`, `house`, `animals`, `nature`, `numbers`, `holidays`, `sports`, `transportation`, `drinking`, `public-places`, `countries`) = **1.858 từ** (`A1: 523 · A2: 531 · B1: 550 · B2: 232 · C1: 22`).
   - Nối toàn bộ vào `src/data/vocab/levels/index.js` và `shared/word-tier.js`; thêm `levels.test.mjs` (`18/18` PASS).

### B. Tranh thẻ từ Flashcard (`4fdcbe5`)
- Vẽ mới/vẽ lại **116 thẻ B01** (960 px + `@sm` 480 px WebP) qua Vertex AI (`gemini-2.5-flash-image`) theo nét chuẩn `001_hello` & `002_please`, nâng tổng tranh trong app từ 260 → **344 / 3.622** từ.
- Làm sạch khung viền kem trên **50/51 thẻ B02** không cắt phạm chủ thể (`scripts/fix-b02-cream-frames.mjs`).
- Sinh thêm danh sách CSV `B08–B13` cho 1.642 từ còn lại (`scripts/generate-remaining-batches.mjs`) và cập nhật `shared/card-keys.json`.

---

## 2. Lưu ý khi deploy lên aaPanel

### A. Database
- **Tự động:** Khi khởi động Node, `ensureSavedWordsSchema()` trong `server/routes/dictSync.js` sẽ tự kiểm tra và thêm cột `detail_json JSON NULL` vào bảng `user_saved_words` nếu chưa có.
- **Nếu muốn chạy tay trước khi restart** (hoặc user DB app không có quyền `ALTER`):
  ```bash
  mysql -u <db_user> -p <db_name> < /www/wwwroot/cowdi.net/server/db/migrate-saved-words-detail.sql
  ```

### B. Cấu hình Nginx
- Giữ nguyên cấu hình đã có từ v2.3 (đã có `location ^~ /w/`, `location /api`, `location /auth`, `location /socket.io/`).
- Kiểm tra file tĩnh trong `/ocr/` (`worker.min.js`, `*.wasm`, `eng.traineddata.gz`): Nginx mặc định phục vụ trực tiếp từ `root /www/wwwroot/cowdi.net` với `try_files $uri $uri/ /index.html;`, không cần thêm rule proxy.

### C. Thứ tự các bước deploy `deploy.zip`
1. **Sao lưu:** Backup `/www/wwwroot/cowdi.net` (chú ý `deploy.zip` **không** chứa `server/.env` và `server/storage/` nên không ghi đè).
2. Upload `deploy.zip` lên `/www/wwwroot/cowdi.net/` qua aaPanel File Manager.
3. Giải nén (**Unzip / Overwrite**) tại `/www/wwwroot/cowdi.net/`, sau đó xoá file `deploy.zip`.
4. Cài lại dependency server (nếu có) và chạy kiểm tra bắt buộc:
   ```bash
   cd /www/wwwroot/cowdi.net/server && npm install --omit=dev
   cd /www/wwwroot/cowdi.net && node scripts/verify-deploy.mjs
   ```
   Phải thấy `Tất cả module bắt buộc đều hợp lệ` rồi mới restart.
5. **Restart Node project** trong aaPanel (hoặc `pm2 restart all`).
6. Kiểm tra log khởi động có dòng `✅ user_saved_words schema sẵn sàng`.

---

## 3. Checklist kiểm tra nhanh sau khi deploy

| # | Bài kiểm tra | Kết quả mong đợi |
|---|---|---|
| 1 | Mở `https://cowdi.net/notebook` | Hiện lưới tranh 3 cột, không còn emoji trang trí, thanh tìm kiếm hoạt động không dấu |
| 2 | Chạm 1 thẻ từ bất kỳ | Mở `WordDetailSheet`, bấm Nghe / Nghe chậm có tiếng, vuốt chuyển từ mượt, bấm "Ôn nhanh" trả lời 1 câu không cộng Sữa |
| 3 | Mở `https://cowdi.net/notebook/scan` | Chọn 1 ảnh trang sách tiếng Anh → OCR tải `ocr/worker.min.js` + `ocr/eng.traineddata.gz` từ chính domain `cowdi.net` (status 200), tách được danh sách từ và lưu vào sổ |
| 4 | Mở `https://cowdi.net/w/mango` | Ảnh `cards/B01/189_mango.webp` hiển thị sắc nét, lật thẻ và nghe bình thường |
| 5 | Kiểm tra Cowdi Dict (nếu đã nạp bản `1.1.0`) | Lưu 1 từ trên web → mở lại từ đó trong Sổ tay thấy đủ nghĩa phụ & ví dụ |
