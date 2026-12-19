# Quy trình Chuẩn Tạo & Kiểm định Hình ảnh v2.0 (Cowdi English)

- **Phiên bản:** `v2.0` (Cập nhật ngày `2026-12-19`)
- **Áp dụng cho:** Toàn bộ đợt vẽ mới hoặc vẽ lại thẻ từ vựng (`public/cards/B<XX>/`), ảnh bìa chủ đề (`public/image/topics/`, `subtopics/`), icon giao diện (`public/image/icons/`), vật phẩm cửa hàng & nền thú cưng.
- **Mục tiêu cốt lõi:** Đồng bộ 100% phong cách sách tranh màu nước pastel Cowdi, **rõ nghĩa trong 1 giây**, và **0% lọt chữ lộ đáp án (`HAS_TEXT = 0%`)**.

---

> Kinh nghiệm vận hành tổng hợp (ảnh, âm thanh, từ vựng, deploy): [LESSONS-LEARNED-2026-12.md](../05-implementation/LESSONS-LEARNED-2026-12.md).

## 1. Vì sao bắt buộc dùng Quy trình 2 bước v2.0? (Số liệu thực chứng)

Trong đợt kiểm định 4.390 thẻ và vẽ lại 1.714 thẻ (12/2026), việc so sánh trực tiếp hai cách viết prompt trên cùng model `gemini-2.5-flash-image` cho kết quả khác biệt rõ rệt:

| Tiêu chí | Cách cũ v1.0 (Đưa trực tiếp từ vựng vào prompt vẽ) | Chuẩn mới v2.0 (Tách 2 bước: Đạo diễn cảnh → Hoạ sĩ vẽ) |
| :--- | :--- | :--- |
| **Cách ra đề cho AI vẽ** | `...educational flashcard illustration for "Address" ("Địa chỉ")...` | **Không nhắc `"flashcard"`, không đưa từ Anh/Việt vào prompt vẽ** — chỉ mô tả cảnh vật thuần hình ảnh |
| **Tỉ lệ AI tự in chữ lên ảnh (`HAS_TEXT`)** | **25,0%** (`381 / 1.523` ảnh bị in chữ lộ đáp án) | **0,0%** (`0 / 65` ảnh thực nghiệm đầu tiên ở Vòng 2) |
| **Tỉ lệ đạt chuẩn ngay lượt đầu** | **69,0%** (`1.051 / 1.523`) | **87,7%** (`57 / 65` đạt 3–5 điểm ngay lượt đầu) |

> **Bài học cốt lõi:** Tuyệt đối **không bao giờ** cho model vẽ ảnh nhìn thấy từ `"flashcard"` hoặc bất kỳ chữ nào đặt trong dấu ngoặc đơn/ngoặc kép (`"Address"`, `'GIN'`, `"Đối lập"`). Khi chỉ nhận mô tả cảnh vật thuần tuý, model vẽ ảnh không biết từ vựng đang học là gì nên **không thể in chữ làm lộ đáp án**.

---

## 2. Hạ tầng Google Cloud & Định mức thực tế (Tránh bẫy `429` và Timeout)

- **GCP Project:** `optimal-mender-517601-b8` (Project Number: `583702398872`)
- **GCS Bucket:** `gs://cowdi-card-517601` *(lưu JSONL input/output cho Batch API — không tự ý xoá)*
- **Service Account Key:** `~/.config/cowdi-gcp-key.json` (hoặc biến môi trường `GOOGLE_APPLICATION_CREDENTIALS`)

### Bảng chọn Model & Endpoint chuẩn trên Project này

| Nhiệm vụ | Endpoint & Model BẮT BUỘC dùng | Cấu hình tối ưu & Lưu ý sống còn |
| :--- | :--- | :--- |
| **1. Đạo diễn cảnh (Text)** | `locations/global` → `gemini-3-flash-preview` | Bật `responseMimeType: 'application/json'` và **`thinkingConfig: { thinkingBudget: 0 }`** → tốc độ **~10 thẻ/giây** (`1,1s/request`), 0 lỗi timeout. |
| **2. Chấm điểm ảnh (Vision QA)** | `locations/global` → `gemini-3-flash-preview` | Gửi bản nhẹ `@sm.webp` (`256×256`), concurrency `10–12`, tắt thinking → tốc độ **~130–140 ảnh/phút**, 0 lỗi parse. *(Không dùng `gemini-2.5-flash` vì trả 404; không dùng Batch Vision trên `2.5-flash-image` vì lỗi hàng loạt).* |
| **3. Vẽ ảnh lô lớn (-50% giá)** | `locations/us-central1` → `gemini-2.5-flash-image` (`batchPredictionJobs`) | **Chia nhỏ `100–120` thẻ/job** (tối đa ≤ 200 thẻ/job). Không dồn > 1.500 thẻ vào các job 300 thẻ cùng lúc vì sẽ chạm trần SLA **24 giờ** của Vertex Batch (~60 ảnh/giờ). |
| **4. Vẽ ảnh trực tiếp (Sync)** | Luân phiên `global`, `europe-west1`, `europe-north1`, `europe-southwest1`, `europe-west8`, `us-south1`, `us-west4`, `us-central1` → `gemini-2.5-flash-image` | Quota Sync là bình chứa (token bucket) cấp **toàn project**: burst đầu ~18 ảnh, sau đó nạp đều **~2,5 – 3,5 ảnh/phút**. Phải **điều tốc `>= 17 giây/ảnh`** (1 worker êm); nếu bắn dồn nhiều worker sẽ dính phạt `429` liên hoàn. |

---

## 3. Quy trình 5 Bước Chuẩn v2.0 (Từ danh sách từ → Lên Web)

### Bước 1: Chuẩn bị danh sách & Ngữ cảnh chống nhầm nghĩa đồng âm
1. Kiểm tra `shared/card-keys.json` bằng `toCardKey(word)` để lọc trùng với kho ảnh hiện có (`public/cards/B01..B19`).
2. Mỗi mục cần vẽ phải có đủ 3 trường:
   - `word`: Từ tiếng Anh (VD: `"Square"`).
   - `meaning`: Nghĩa tiếng Việt chính xác trong bài (VD: `"Hình vuông"` — để không vẽ nhầm thành quảng trường thành phố).
   - `context`: Tên bài học hoặc chủ đề (VD: `"Hình khối & Màu sắc cơ bản"`).

### Bước 2: Đạo diễn cảnh thuần hình ảnh (`Gemini 3 Flash` — `stepScenes`)
Đưa `{ word, meaning, context }` (kèm `reasonVi` nếu là vẽ sửa lỗi) qua `gemini-3-flash-preview` để sinh trường `sceneEn` (25–42 từ tiếng Anh) với **5 luật cứng**:
1. **Cấm từ nhạy cảm kích hoạt chữ:** Không dùng các từ `"flashcard"`, `"card"`, `"text"`, `"word"`, `"letter"`, `"label"`, `"caption"`, `"title"`, `"English"`, `"Vietnamese"`.
2. **Cấm mọi dấu ngoặc đơn & ngoặc kép:** Không trích dẫn bất kỳ chữ nào kiểu `'GIN'`, `"SOLD"`, `"Địa chỉ"`.
3. **Thay chữ trên đạo cụ bằng ký hiệu:** Nếu cảnh có tờ giấy, bảng trắng, màn hình, lịch, thẻ giá, biển báo hay bóng thoại → mô tả bề mặt chỉ chứa **nét lượn sóng nhỏ (`tiny wavy squiggly lines`)** hoặc **biểu tượng không chữ** (dấu tích xanh, gạch chéo đỏ, đồng xu, ngôi sao, ghim bản đồ, mũi tên).
4. **Ngoại lệ duy nhất cho số đếm/toán học:** Chỉ khi bản thân từ vựng là con số hoặc phép toán (`thousand`, `plus`, `minus`, `percent`, `quarter`...) mới cho phép ký hiệu số/toán (`1000`, `+`, `-`, `%`), vẫn tuyệt đối không có chữ cái.
5. **Hậu kiểm bằng Regex (`sanitizeSceneText`):** Trước khi lưu JSON, luôn chạy bộ lọc xoá sạch mọi cụm `labeled 'X'` / `"..."` / `'...'` phòng trường hợp AI lỡ tay.

> **Ví dụ chuyển đổi chuẩn:**
> - `Antithesis` (*Đối lập*) → *"A split-screen illustration showing a roaring orange campfire with flickering flames on the left side, contrasted against a large translucent blue ice cube melting into a small puddle on the right side."*
> - `Bargain` (*Món hời*) → *"A joyful shopper hugs a shiny golden teapot, holding a price tag showing five large coins crossed out with a thick red diagonal line and one small glowing coin below with sparkles."*

### Bước 3: Hoạ sĩ vẽ đồng bộ phong cách Cowdi (`gemini-2.5-flash-image`)
1. **Luôn đính kèm 2 ảnh mẫu gốc (`inlineData`):**
   - `public/cards/B01/001_hello@sm.webp`
   - `public/cards/B01/002_please@sm.webp`
2. **Ghép Prompt vẽ chuẩn:**
   ```text
   Pure wordless children's storybook spot illustration: <sceneEn> Match the EXACT art style of the attached reference illustrations: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm soft matte pastel watercolor children's picture-book coloring on a clean airy warm off-white paper background, centered 1:1 square spot illustration with generous clean margin and soft tiny ground shadow. Purely visual storytelling ONLY: any paper, sign, screen, book, calendar, banner, or speech bubble MUST show only tiny wavy squiggly lines or simple wordless icons — strictly ZERO letters, ZERO words, ZERO labels, ZERO watermarks, ZERO borders.
   ```
3. **Chiến lược chạy Gọng kìm kép (Dual-Engine) cho lô 100–700 ảnh:**
   - **Đầu Batch:** Chia lô `100–110` ảnh/job gửi lên Vertex Batch (-50% chi phí), chạy từ đầu danh sách xuống. *Lưu ý: khi thu Batch, phải thu cả các job có trạng thái `JOB_STATE_FAILED` (timeout 24h) hoặc `PARTIALLY_SUCCEEDED` vì Vertex vẫn lưu đầy đủ các ảnh đã vẽ xong trong `predictions.jsonl` trên GCS.*
   - **Đầu Sync + Chấm trực tiếp:** Chạy ngược từ cuối danh sách lên với nhịp điều tốc `17s/ảnh`, tự bỏ qua các thẻ Batch đã thu xong. Hai đầu gặp nhau ở giữa giúp rút ngắn một nửa thời gian chờ mà không lãng phí quota.
4. **Quy cách nén WebP chuẩn bằng `sharp`:**
   - Thẻ từ vựng chuẩn: `<stt>_<slug>.webp` (`512×512`, `quality: 86, effort: 5`) **và** `<stt>_<slug>@sm.webp` (`256×256`, `quality: 84, effort: 5`).
   - Ảnh bìa chủ đề / chủ đề con: `768×1024` (tỉ lệ `3:4`).
   - Icon giao diện: `512×512` nền trong suốt (tách nền giấy kem sang alpha mượt nếu cần).

### Bước 4: Kiểm định tự động & Chốt chặn `isBetter` (`Gemini 3 Flash Vision`)
Mọi ảnh sau khi vẽ **bắt buộc** đi qua bước chấm tự động trước khi chốt:
1. **Sao lưu an toàn trước khi ghi đè:** Copy bản cũ vào `image/backup-<ngày>/` (đảm bảo thư mục này nằm trong `.gitignore` để không làm phình Git).
2. **Tiêu chí ĐẠT:** `score >= 3` **VÀ** `hasText === false`.
3. **Chốt chặn `isBetter` (khi vẽ lại ảnh cũ):**
   - Chỉ ghi đè lên `public/cards/` nếu ảnh mới xoá được chữ (`!next.hasText`) hoặc có `next.score > prev.score`.
   - Nếu ảnh mới thấp điểm hơn hoặc vô tình dính chữ trong khi ảnh cũ sạch chữ → **huỷ ảnh mới, giữ nguyên ảnh cũ** để chất lượng kho ảnh chỉ tiến chứ không bao giờ lùi.
   - Nếu lần vẽ đầu vẫn còn lỗi, tự động lấy nhận xét lỗi của Vision gửi lại Bước 2 để sinh cảnh khác cụ thể hơn và thử lại tối đa 1–2 vòng.

### Bước 5: Chỉ mục, Âm thanh, Chống kẹt Cache PWA & Đóng gói Deploy
1. **Nếu thêm từ vựng mới (không phải vẽ lại từ cũ):**
   - Chạy `node scripts/build-card-keys.mjs` để cập nhật `shared/card-keys.json`.
   - Render bổ sung âm thanh chuẩn giọng **`en-US-Studio-O`** cho từ mới (`0.92x` vào `public/audio/words/` và `0.70x` vào `public/audio/words-slow/`) + **`en-US-Chirp3-HD-Leda`** cho câu ví dụ mới (`public/audio/sentences/`).
2. **Quy tắc chống kẹt Cache 30 ngày khi thay ảnh (`?v=<commit>`):**
   - Nginx và Service Worker cache file `.webp` 30 ngày, nên `shared/card-key.js` (`getCardArtUrls`) đã tự động gắn `?v=<commitHash>` dựa trên hằng số `__BUILD_ID__` lúc build.
   - **Thứ tự BẮT BUỘC khi deploy ảnh mới/vẽ lại:**
     1. Chạy `npm run build` kiểm tra 0 lỗi.
     2. **`git add` & `git commit` (+ `git push`) TRƯỚC** để Git sinh ra mã commit mới nhất.
     3. **Sau khi đã có commit mới**, mới chạy `npm run build:prod` để `dist-prod/version.json` và toàn bộ URL ảnh `?v=<commit>` mang đúng mã commit mới đó (và kiểm tra PWA precache `< 8 MB`).
     4. Đóng gói `deploy.zip` theo đúng cấu trúc `deploy.ps1` rồi xoá thư mục tạm `deploy-package/`.

---

## 4. Bảng tra cứu nhanh Script công cụ có sẵn

| Script | Công dụng chính | Lệnh mẫu thường dùng |
| :--- | :--- | :--- |
| [round2-wordless-pipeline.mjs](../../scripts/round2-wordless-pipeline.mjs) | **Pipeline chuẩn v2.0 khép kín:** Đạo diễn cảnh không chữ → Gửi Batch lô nhỏ → Chạy kép (Batch + Sync điều tốc + Chấm Vision trực tiếp + chốt chặn `isBetter`) | `node scripts/round2-wordless-pipeline.mjs --step scenes`<br>`node scripts/round2-wordless-pipeline.mjs --step submit`<br>`node scripts/round2-wordless-pipeline.mjs --step run` |
| [audit-art-clarity.mjs](../../scripts/audit-art-clarity.mjs) | Quét chấm điểm độ rõ nghĩa toàn bộ kho ảnh (4.390+ thẻ) hoặc nhóm bài Starter bằng `gemini-3-flash-preview` | `node scripts/audit-art-clarity.mjs --mode starter`<br>`node scripts/audit-art-clarity.mjs --mode sync-all` |
| [reaudit-and-fix-redraw.mjs](../../scripts/reaudit-and-fix-redraw.mjs) | Chấm kiểm định theo lô (`--ready-only 1` cho ảnh đã về trước) và xuất báo cáo Markdown | `node scripts/reaudit-and-fix-redraw.mjs --step reaudit --ready-only 1` |
| [redraw-audit-batch.mjs](../../scripts/redraw-audit-batch.mjs) | Thu kết quả Batch (bao gồm cả cứu dữ liệu từ các job chạm mốc timeout 24h) | `node scripts/redraw-audit-batch.mjs --mode collect` |
| [gen-card-art-vertex.mjs](../../scripts/gen-card-art-vertex.mjs) | Tạo lô thẻ mới từ file CSV (`B01..B19`) và xuất trang HTML duyệt ảnh nhanh (`--mode review`) | `node scripts/gen-card-art-vertex.mjs --mode review --batch B19` |
| [build-card-keys.mjs](../../scripts/build-card-keys.mjs) | Quét `public/cards/B*` để đồng bộ danh mục khoá ảnh vào `shared/card-keys.json` | `node scripts/build-card-keys.mjs` |
