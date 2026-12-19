# Kế hoạch Mở rộng Kho Từ vựng chuẩn Oxford 5000+ & Ưu tiên Thu đủ Ảnh (Cowdi English)

- **Ngày lập:** 2026-12-16
- **Mục tiêu:** Mở rộng kho từ vựng Cowdi từ **3,622 từ (13 chủ đề `/vocabulary`)** lên **~5,200+ từ duy nhất (25 chủ đề `/vocabulary`)** đạt chuẩn **Oxford 5000 (A1–C1)**.
- **Nguyên tắc ưu tiên:** **THU ĐỦ ẢNH TRƯỚC** (tận dụng tối đa credit Google Cloud miễn phí còn > ₫6 triệu, chạy qua **Vertex AI Batch API -50%** trên project `optimal-mender-517601-b8`, bucket `cowdi-card-517601`), sau đó mới soạn file dữ liệu `src/data/vocab/*.js` và bật dần trên web.
- **Phong cách chuẩn bắt buộc:** Sách tranh màu nước pastel dịu mắt, nét mực than chì mảnh (`001_hello@sm.webp` & `002_please@sm.webp`), nền thoáng dịu, không viền sticker dày, không chữ/số/watermark.

---

## 1. Hiện trạng kho từ vựng & ảnh (Baseline 2026-12-16)

| Hạng mục | Số lượng hiện có | Ghi chú |
|---|---:|---|
| Tổng từ duy nhất (`shared/card-keys.json`) | **3,622** | 100% đã có ảnh WebP 2 cỡ (`public/cards/B01–B13`, 7,244 file) |
| Từ đang hiện trên `/vocabulary` (13 chủ đề) | **1,890** | `human`, `eating`, `drinking`, `house`, `transportation`, `love`, `numbers`, `sports`, `holidays`, `animals`, `nature`, `public-places`, `countries` |
| Từ đã có ảnh trong bài học (chưa đưa ra `/vocabulary`) | **1,737** | Tận dụng đưa thẳng vào 12 chủ đề mới (**0 tốn credit vẽ lại**) |
| Ảnh giao diện UI đã đồng bộ | **187** | Bìa 13 chủ đề, 58 chủ đề con, 13 icon, 6 Mini Games, 21 Practice, 26 Nền Shop, 15 Hào quang, 15 Vòng Hào quang, 20 Icon UI |

---

## 2. Danh sách 12 Chủ đề mới & 48 Chủ đề con (72 ảnh UI cần vẽ)

Mỗi chủ đề mới gồm:
- **1 ảnh bìa chủ đề:** `public/image/topics/<topic>.webp` (`768×1024`, tỷ lệ `3:4`)
- **4 ảnh bìa chủ đề con:** `public/image/subtopics/<topic>/<sub>.webp` (`768×1024`, tỷ lệ `3:4`)
- **1 icon tiêu đề đầu trang:** `public/image/icons/<topic>-icon.webp` (`512×512`, nền trong suốt)

| # | Mã chủ đề (`id`) | Tên Anh – Việt | 4 Chủ đề con (`subtopics`) | Chặng |
|---|---|---|---|---|
| 14 | `clothing` | **Clothing** — Quần áo & Thời trang | `tops-bottoms`, `shoes-accessories`, `fabrics-style`, `shopping-fitting` | Chặng 1 |
| 15 | `education` | **Education** — Trường học & Học tập | `classroom`, `subjects`, `exams-study`, `campus` | Chặng 1 |
| 16 | `jobs` | **Jobs** — Nghề nghiệp & Công việc | `professions`, `office`, `career`, `work-skills` | Chặng 1 |
| 17 | `health` | **Health** — Sức khỏe & Y tế | `symptoms`, `clinic`, `fitness`, `mental-health` | Chặng 2 |
| 18 | `technology` | **Technology** — Công nghệ & Internet | `devices`, `internet`, `ai-digital`, `security` | Chặng 2 |
| 19 | `business` | **Business** — Kinh doanh & Tài chính | `money-banking`, `marketing`, `management`, `economy` | Chặng 2 |
| 20 | `arts` | **Arts** — Âm nhạc & Nghệ thuật | `music`, `visual-art`, `cinema-books`, `performing` | Chặng 3 |
| 21 | `science` | **Science** — Khoa học & Vũ trụ | `physics-chem`, `biology-lab`, `space`, `innovation` | Chặng 3 |
| 22 | `daily-life` | **Daily Life** — Sinh hoạt & Thói quen | `routine`, `hobbies`, `time-calendar`, `etiquette` | Chặng 3 |
| 23 | `society` | **Society** — Xã hội & Pháp luật | `community`, `law-justice`, `media-news`, `global-issues` | Chặng 4 |
| 24 | `environment` | **Environment** — Môi trường & Năng lượng | `climate`, `green-energy`, `conservation`, `disasters` | Chặng 4 |
| 25 | `core-b1-c1` | **Core B1–C1** — Động từ & Tính từ cốt lõi | `action-verbs`, `thinking-feeling`, `adjectives`, `phrasal-verbs` | Chặng 4 |

- **Tổng ảnh UI cần vẽ (Giai đoạn A):** `12 + 48 + 12 = 72 ảnh` (~₫36,000 credit qua Batch API, ~1 giờ).

---

## 3. Lộ trình Lô ảnh Flashcard mới (`B14 – B19`)

Mọi từ mới đều được **lọc trùng tự động với `shared/card-keys.json`** (3,622 từ hiện có) trước khi xuất danh sách vẽ. Mỗi từ tạo 2 file chuẩn: `public/cards/B<XX>/<stt>_<slug>.webp` (`512×512`) và `<stt>_<slug>@sm.webp` (`256×256`).

| Lô | Phạm vi chủ đề | Số từ mới dự kiến | Trạng thái danh sách | Trạng thái ảnh |
|---|---|---:|---|---|
| **UI-NEW** | 72 ảnh UI cho 12 chủ đề mới (bìa + subtopics + icons) | 72 ảnh | Sẵn sàng | ✅ **Đã thu 72/72 (0 lỗi)** |
| **B14** | Chặng 1: `clothing` + `education` + `jobs` | 221 từ mới | `docs/art/B14-WORDS-LIST.json` | ✅ **Đã thu 221/221 (0 lỗi)** |
| **B15** | Chặng 2: `health` + `technology` + `business` | 136 từ mới | `docs/art/B15-WORDS-LIST.json` | ✅ **Đã thu 136/136 (0 lỗi)** |
| **B16** | Chặng 3: `arts` + `science` + `daily-life` | 120 từ mới | `docs/art/B16-WORDS-LIST.json` | ✅ **Đã thu 120/120 (0 lỗi)** |
| **B17** | Chặng 4: `society` + `environment` + `core-b1-c1` | 104 từ mới | `docs/art/B17-WORDS-LIST.json` | ✅ **Đã thu 104/104 (0 lỗi)** |
| **B18** | Oxford 5000 B2 (ẩm thực, thiên nhiên, du lịch, nội thất) | 114 từ mới | `docs/art/B18-WORDS-LIST.json` | ✅ **Đã thu 114/114 (0 lỗi)** |
| **B19** | Oxford 5000 C1 (kiến trúc, văn hóa, học thuật, IELTS/TOEIC) | 73 từ mới | `docs/art/B19-WORDS-LIST.json` | ✅ **Đã thu 73/73 (0 lỗi)** |

- **Tổng ảnh mới (72 UI + ~1,800 Flashcard):** ~**1,872 ảnh**.
- **Chi phí dự kiến (Vertex AI Batch API -50%):** ~**₫900,000 – ₫950,000 credit** (còn dư > ₫5 triệu credit miễn phí).
- **Thời gian chạy Batch trên Google Cloud:** ~60 ảnh/giờ → mỗi lô 300 ảnh mất ~4–5 giờ chạy hoàn toàn trên server Google Cloud (không phụ thuộc máy bật/tắt).

---

## 4. Quy trình chuẩn thu ảnh từng lô (Dùng lại được trên mọi máy)

> **[CẬP NHẬT CHUẨN MỚI v2.0 — 2026-12-19]:** Mọi đợt vẽ mới hoặc vẽ lại từ nay bắt buộc áp dụng **[GUIDE-ART-PIPELINE-v2.0.md](./GUIDE-ART-PIPELINE-v2.0.md)** (tách 2 bước *Đạo diễn cảnh không chữ → Hoạ sĩ vẽ*, chia Batch `100–120` thẻ/job + chạy kép Sync điều tốc + kiểm định Vision tự động với chốt chặn `isBetter`, giúp giảm tỉ lệ lọt chữ từ `25%` xuống **`0%`**).

1. **Chuẩn bị danh sách & lọc trùng:** Kiểm tra `docs/art/B<XX>-WORDS-LIST.json` không trùng với `shared/card-keys.json` và các lô trước.
2. **Submit Batch Job (-50%):**
   - Dùng model `gemini-2.5-flash-image` tại `us-central1`, đính kèm 2 ảnh mẫu `001_hello@sm.webp` + `002_please@sm.webp`.
   - Prompt flashcard: ưu tiên mô tả **vật thể/tình huống trực quan dễ nhớ**, không chữ/số/watermark để tránh bộ lọc an toàn (`NO_IMAGE`).
3. **Thu kết quả & tối ưu WebP:**
   - Tải JSONL từ `gs://cowdi-card-517601/...`, xuất ra `public/cards/B<XX>/<stt>_<slug>.webp` (512×512) và `@sm.webp` (256×256).
   - Nếu sót vài từ `NO_IMAGE`, vét nốt bằng Sync đa vùng (`us-east4, us-west1, us-east1, us-south1, europe-west4, europe-west1`) với prompt cụ thể hơn.
4. **Cập nhật chỉ mục & dữ liệu web (Giai đoạn C):**
   - Soạn `src/data/vocab/<topic>.js` (gom từ có sẵn trong bài học + từ mới lô `B14–B19`), đăng ký vào `src/data/vocab/index.js`, `src/pages/VocabularyPage.jsx`, `src/data/config/cardTopics.js`.
   - Chạy `node scripts/build-card-keys.mjs` + `npm run build`.

---

## 5. Lệnh thu kết quả & Bàn giao (Cập nhật 2026-12-17)

### ✅ Trạng thái thu ảnh đợt 1 & 2 (Đã hoàn tất 840/840 ảnh, 0 lỗi)
- **`UI-72`:** ✅ **72/72 ảnh UI** cho 12 chủ đề mới (`public/image/topics/*.webp`, `public/image/subtopics/*/*.webp`, `public/image/icons/*-icon.webp` nền trong suốt).
- **`B14` (`Clothing` + `Education` + `Jobs`):** ✅ **221/221 từ** (`442` file WebP trong `public/cards/B14/`).
- **`B15` (`Health` + `Technology` + `Business`):** ✅ **136/136 từ** (`272` file WebP trong `public/cards/B15/`).
- **`B16` (`Arts` + `Science` + `Daily Life`):** ✅ **120/120 từ** (`240` file WebP trong `public/cards/B16/`).
- **`B17` (`Society` + `Environment` + `Core B1–C1`):** ✅ **104/104 từ** (`208` file WebP trong `public/cards/B17/`).
- **`B18` (Oxford 5000 B2):** ✅ **114/114 từ** (`228` file WebP trong `public/cards/B18/`).
- **`B19` (Oxford 5000 C1):** ✅ **73/73 từ** (`146` file WebP trong `public/cards/B19/` — 72 từ Batch + vét Sync 1 từ `050_motivate`).
- **Tổng ảnh thẻ hiện có trên máy:** **4,390 từ duy nhất** (`8,780` file WebP, `B01–B19`).

### 📋 Việc làm tiếp theo (trên bất kỳ máy nào)
1. **Giai đoạn C — Đưa 12 chủ đề mới lên `/vocabulary` (nâng từ 13 → 25 chủ đề):**
   - Soạn 12 file `src/data/vocab/<topic>.js` kết hợp **581 từ mới** (`docs/art/B14..B17-WORDS-LIST.json`) + từ đã có ảnh sẵn trong bài học.
   - Đăng ký vào `src/data/vocab/index.js`, `src/pages/VocabularyPage.jsx`, `src/data/config/cardTopics.js`.
   - Chạy `node scripts/build-card-keys.mjs` để cập nhật `shared/card-keys.json` từ `3,622 → 4,203` từ, rồi chạy `npm run build`.
2. **Mở rộng tiếp `B18–B19` (tùy chọn, +~800 từ Oxford 5000 B2–C1):**
   - Lập `docs/art/B18-WORDS-LIST.json` & `B19-WORDS-LIST.json` (lọc trùng với `B01–B17`), chạy lại bằng `scripts/gen-oxford-art-batch.mjs --mode submit-cards`.
   - Lưu ý: **KHÔNG xóa bucket `gs://cowdi-card-517601`** cho đến khi xong toàn bộ các đợt vẽ ảnh.
