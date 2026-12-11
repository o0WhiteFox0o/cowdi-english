# TASK-FLASHCARD-ART-BATCH — Kế hoạch sản xuất 6.000 ảnh Flashcard (Handoff 11/12/2026)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | TASK — Kế hoạch & Bàn giao phiên (Handoff đa thiết bị) |
| Chức năng | `FT-04 VOCAB` · `FT-05 FLASHCARD` |
| Cập nhật gần nhất | 2026-12-11 · Sonny + Antigravity |
| Nhánh / Commit nền | `main` @ `b83534c` |

> **Cách tiếp tục nhanh trên thiết bị khác:** Sau khi `git pull`, chỉ cần nhắn AI:
> *"Đọc `docs/05-implementation/TASK-FLASHCARD-ART-BATCH-2026-12.md` và làm tiếp từ mục 3."*

---

## 1. Hiện trạng đã hoàn thành (tính đến 11/12/2026)

- **Cấu trúc `public/cards/` đã chuẩn hoá (commit `0afdaf3`):**
  - Toàn bộ ảnh thẻ từ vựng được chia thư mục theo batch `public/cards/B01/` → `B07/` và đánh số thứ tự `001..300` (mỗi từ 2 file: `{stt}_{key}.webp` 960px & `{stt}_{key}@sm.webp` 480px).
  - Các file code đã hỗ trợ đọc/ghi `artPath`, `batch`, `stt`:
    - `shared/card-key.js` (`getCardArtUrls(key, artPath)`)
    - `shared/card-keys.json` (tự sinh qua `node scripts/build-card-keys.mjs`)
    - `src/utils/imageOverrides.js` (`resolveWordCardArt`)
    - `server/routes/card.js` (OG image `/w/:key`)
    - `scripts/build-card-art.mjs`, `scripts/build-card-keys.mjs`, `scripts/organize-card-batches.mjs`, `scripts/print-test-cards.mjs`
- **Tiến độ ảnh hiện có trên Git (`b83534c`):** **273 / 3.622 từ có ảnh** (0 file > 80 KB, `5/5` unit test PASS):
  - `B01`: **119 / 300** (còn thiếu 181; đã vẽ thêm 14 ảnh miền Tây + 13 ảnh chibi)
  - `B02`: **150 / 300** (còn thiếu 150)
  - `B03`: **0 / 300**
  - `B04`: **0 / 300**
  - `B05`: **0 / 300**
  - `B06`: **4 / 300** (`008_a-book`, `093_alarm`, `114_classroom`, `282_criteria`)
  - `B07`: **0 / 180**
- **3 ảnh cuối còn sót trong đợt 30 ảnh đầu của B01:**
  - `008_man` (chú / ông), `009_woman` (cô / bà), `087_muscular` (cơ bắp).
- **Lưu ý dữ liệu nằm ngoài Git (trên máy cũ):**
  - Bộ 7 file CSV nguồn (`flashcard_B01.csv .. flashcard_B07.csv`, tổng 1.980 từ) nằm tại `image/vocab-flashcards/csv-batches/`.
  - 27 ảnh gốc `.jpg` chưa nén của B01 nằm tại `image/vocab-flashcards/B01-originals/`.
  - Nếu đổi máy mới: chép thư mục `image/vocab-flashcards/csv-batches/` (từ Drive / máy cũ) về đúng đường dẫn đó trước khi chạy script.

---

## 2. Style chuẩn & Tài khoản API đã chốt

### A. Style vẽ chuẩn (khóa đồng nhất cho toàn bộ 6.000 ảnh)
- **Phong cách:** 2D cute chibi / storybook Việt Nam — nét mực đen đồng đều rõ ràng, màu pastel phẳng tối giản, má hồng phấn mềm, mắt tròn đen có chấm sáng trắng nhỏ, bóng oval xám nhạt dưới chân, nền trắng tinh `#FFFFFF`, tỉ lệ `1:1`, **tuyệt đối không chữ / không số / không khung viền**.
- **Ảnh tham chiếu cố định theo nhóm từ (đã nằm sẵn trong Git):**
  - Nhóm **người / hành động / cảm xúc**: `public/cards/B01/001_hello.webp` + `public/cards/B01/002_please.webp`
  - Nhóm **động vật**: `public/cards/B01/021_cat.webp`
  - Nhóm **đồ vật / đồ ăn / đồ uống**: `public/cards/B02/001_bowl.webp`

### B. Tài khoản Google Cloud & Phương án chi phí
- **Plugin đã cài:** `Gemini API` (`antigravity-plugins-official/plugin/gemini-api`).
- **Tài khoản `nguyenhongson24021990@gmail.com`:** Đã là `Paid account` (Free Trial 2020 đã `Expired`, không nợ, `Total cost = ₫0`).
- **Tài khoản `hongson@ctu.edu.vn`:** Đang hiện sẵn gói **\$300 Free Trial trong 90 ngày, không tự trừ tiền khi hết credit**.
  - Lưu ý: Khi kích hoạt chọn **`Individual`** và **không bấm Upgrade**. Nếu tổ chức `.edu.vn` chặn Billing, đổi sang 1 Gmail `@gmail.com` phụ chưa từng đăng ký Google Cloud.
- **Phương án chạy 6.000 ảnh tiết kiệm & chuẩn nhất:**
  - Dùng **Gemini Batch API** (giảm 50% giá) với `gemini-2.5-flash-image` hoặc `gemini-3.1-flash-image` → 6.000 ảnh lẻ `1024px` tốn ~**\$90–\$120** (nằm gọn trong gói \$300 miễn phí, còn dư hơn nửa quỹ để vẽ lại ảnh lỗi).
  - Nếu tự trả tiền túi (không dùng Free Trial): cân nhắc chế độ **lưới 2×2** (4 từ / 1 ảnh, tự cắt bằng `sharp`, giảm thêm 4× → ~\$25–\$35 cho 6.000 ảnh).

---

## 3. Các bước làm tiếp (tối 12/12/2026)

1. **Bước 1 — Lấy `GEMINI_API_KEY`:**
   - Kích hoạt gói \$300 Free Trial trên `hongson@ctu.edu.vn` (hoặc Gmail phụ) → tạo API key tại https://aistudio.google.com/apikey.
   - Đặt vào file `.env` ở gốc repo (tuyệt đối không commit `.env`):
     ```env
     GEMINI_API_KEY=AIza...
     ```
2. **Bước 2 — Viết 2 script sản xuất hàng loạt trong `scripts/`:**
   - `scripts/gen-cards-batch.mjs`:
     - Đọc danh sách từ từ `image/vocab-flashcards/B0x/MISSING.csv` (hoặc CSV 6.000 từ).
     - Tự chọn ảnh tham chiếu theo nhóm từ (`person` / `animal` / `object`).
     - Hỗ trợ `--mode realtime --limit 10` (test nhanh có khóa trần an toàn) và `--mode batch` (xuất JSONL + nộp Gemini Batch API theo lô 500–1.000 ảnh).
     - Có **checkpoint** (tự bỏ qua ảnh đã có trong `B0x-originals/`), tự retry lỗi mạng/429.
   - `scripts/make-contact-sheet.mjs`:
     - Ghép 100 ảnh/trang kèm STT bằng `sharp` để Sonny duyệt mắt 1 phút lọc ảnh lỗi.
3. **Bước 3 — Chạy thử & kiểm duyệt:**
   - Chạy thử trước 3 ảnh cuối đợt đầu (`008_man`, `009_woman`, `087_muscular`) + 10 ảnh tiếp theo của B01 (`--limit 13`).
   - Xem Contact Sheet xác nhận style khớp 100% với `001_hello.webp` & `002_please.webp`.
4. **Bước 4 — Chạy Batch API hàng loạt & nạp vào app:**
   - Chạy lần lượt phần còn lại của B01 (181 từ) → B02 (150 từ) → B03–B07 → mở rộng đủ 6.000 từ.
   - Sau mỗi lô, chạy 2 lệnh nạp vào web & kiểm thử:
     ```bash
     node scripts/build-card-art.mjs --in image/vocab-flashcards/B01-originals
     node scripts/build-card-keys.mjs
     node --test shared/card-keys.test.js server/routes/card.test.js
     ```
   - Commit `public/cards/` + `shared/card-keys.json` và đẩy lên GitHub.
