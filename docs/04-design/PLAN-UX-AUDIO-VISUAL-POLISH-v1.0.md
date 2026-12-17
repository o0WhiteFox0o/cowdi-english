# Kế hoạch Xử lý Dứt điểm Trải nghiệm Âm thanh, Hình ảnh & Giao diện Toàn Dự án (Cowdi English v1.0)

- **Ngày lập:** 2026-12-17
- **Phạm vi:** Toàn bộ 221 bài học, 25 chủ đề `/vocabulary` (4.390 ảnh thẻ), 16.667+ file âm thanh, giao diện iPhone PWA / Android / Desktop.
- **Nguyên tắc ưu tiên:** Trải nghiệm người học là số 1 (giọng nghe chuẩn từ điển, ngắt nghỉ tự nhiên, tranh rõ nghĩa trong 1 giây, không còn emoji hệ thống lạc tông). Tận dụng tối đa credit Google Cloud miễn phí (không tiết kiệm credit làm giảm chất lượng).

---

## 1. Phân tích Nguyên nhân Gốc (4 vấn đề ghi nhận trên iPhone 11 & Android)

### Vấn đề 1 — Từ đơn như `Family` phát âm khó chịu / méo tiếng trên iPhone
1. **Giọng `Chirp3-HD` là mô hình hội thoại sinh ngữ điệu (generative):** Khi đọc một từ đơn đứng lẻ (như `Family`), `Chirp3-HD` thường tự thêm ngữ điệu lên giọng/hơi thở/kéo dài bất thường (kiểm tra thực tế có **1.488 / 4.387 từ đơn** bị kéo dài > 1,3 giây; ví dụ `family.mp3` dài 1,56s, `heritage.mp3` dài 2,50s).
2. **Lỗi méo tiếng `playbackRate !== 1.0` trên iOS Safari:** Trong [src/audio/speak.js](../../src/audio/speak.js), công thức `a.playbackRate = rate / 0.88` khiến mọi lần gọi `rate = 0.85` bị ép `playbackRate = 0.966`, và nút chậm `rate = 0.55` bị ép `playbackRate = 0.70`. Bộ kéo giãn thời gian (time-stretcher) của iOS Safari làm file MP3 32kbps bị **rè kim loại / méo giọng** cực kỳ khó chịu.

### Vấn đề 2 — Đoạn văn (`T-04 Reading` & `ExamReading`) đọc liền tù tì không ngắt câu
1. [T04Reading.jsx](../../src/features/lesson/screens/focus/T04Reading.jsx) truyền nguyên cả chuỗi `reading.passage` dài (chứa nhiều dòng hội thoại `Minh: ... \n Lan: ...`) vào `speakWord(reading.passage)`.
2. Chuỗi nguyên đoạn không nằm trong `AUDIO_MANIFEST` → rơi về **giọng máy `speechSynthesis` của iPhone** → trình duyệt gộp ký tự xuống dòng thành khoảng trắng → đọc một mạch không nghỉ giữa các câu và đọc luôn cả tên nhân vật `Minh:`, `Lan:` gây mệt và khó nghe.

### Vấn đề 3 — Còn sót emoji hệ thống lạc tông trên iPhone (Lộ trình & Header)
Kiểm tra thực tế từ ảnh chụp iPhone 11:
- [LearningPathPage.jsx](../../src/pages/LearningPathPage.jsx): bong bóng thưởng `BẮT ĐẦU · 🥛 ~+180 Sữa + 💎`, nút nổi `Học tiếp: Gia đình 🥛 ~+180`, thông báo checkpoint `🥛` / `💎`, và một số icon node bài học vẫn dùng emoji hệ thống (`👥` màu xanh vuông của iOS) thay vì bộ `<Icon />` đồng bộ Cowdi.
- [RouteHeader.jsx](../../src/features/lesson/screens/RouteHeader.jsx): ký hiệu `📍` trước tên địa danh.
- Cần rà soát toàn bộ `src/pages/` và `src/features/` để thay sạch mọi emoji tài nguyên (`🥛`, `💎`, `🔥`, `⭐`, `📍`, `👥`, `🏆`, `🎁`) bằng `<Icon />` vẽ riêng.

### Vấn đề 4 — Ảnh thẻ từ vựng sai nghĩa / sai giới tính (ví dụ `Uncle` vẽ bé gái buộc tóc)
- Từ `Uncle` (*chú, bác, cậu*) trong `public/cards/` hiện đang hiển thị hình **bé gái buộc tóc 2 bên** — sai hoàn toàn nghĩa và giới tính.
- Cần quét Vision toàn bộ **4.390 ảnh thẻ** (đang chạy job Vertex AI Batch Vision `9070791923505037312`) kết hợp **danh sách ưu tiên bắt buộc** (nhóm Gia đình/Con người: `uncle`, `aunt`, `nephew`, `niece`, `cousin`, `grandfather`, `grandmother`, `husband`, `wife`, `father`, `mother`, `son`, `daughter`, `brother`, `sister`...) để vẽ lại dứt điểm 100%.

---

## 2. Kiến trúc & Phương án Xử lý Dứt điểm (4 Trụ cột)

### Trụ cột A — Nâng cấp Giọng Từ điển Studio Chuẩn Mỹ (`en-US-Studio-O`) + Bản Chậm Gốc
1. **Render lại toàn bộ 4.387 từ đơn (`public/audio/words/*.mp3`):**
   - Dùng giọng phát thanh viên phòng thu cao cấp nhất của Google Cloud: **`en-US-Studio-O`** (ổn định tuyệt đối 100%, không bao giờ sinh ngữ điệu lạ trên từ đơn, chuẩn phát âm Mỹ như Oxford Learner's Dictionary).
   - Chuẩn hóa đầu vào bằng SSML `<speak><prosody rate="92%">word.</prosody></speak>` ở chất lượng **MP3 64kbps / 24kHz**.
2. **Render thêm bộ 4.387 từ bản chậm gốc (`public/audio/words-slow/*.mp3`):**
   - Render sẵn ở tốc độ `rate="70%"` trực tiếp trên Google Cloud TTS Studio.
   - Khi bấm nút con ốc sên 🐌, phát thẳng `/audio/words-slow/<key>.mp3` với **`a.playbackRate = 1.0`** → **loại bỏ 100% hiện tượng rè/méo tiếng của iOS Safari** ở cả chế độ thường lẫn chế độ chậm!
3. **Khóa `a.playbackRate = 1.0`** trong [src/audio/speak.js](../../src/audio/speak.js) đối với tất cả file MP3 đã render sẵn (chỉ giảm nhẹ `0.85` cho câu ví dụ khi người dùng bấm chậm nếu câu chưa có bản chậm riêng).
- *Chi phí ước tính:* ~₫280.000 credit GCP (trong tổng > ₫5 triệu còn dư).

### Trụ cột B — Đoạn văn Đọc có Ngắt câu Tự nhiên + Giọng Hội thoại Nam/Nữ (`T-04` & `ExamReading`)
1. **Phân tách toàn bộ 209 đoạn văn (`reading.passage` trong 221 bài học):**
   - Tách theo từng dòng hội thoại & từng câu kết thúc bằng `.` / `?` / `!`.
   - Nhận diện tự động người nói trong hội thoại (`Minh:`, `Nam:`, `Tom:`, `Dad:`, `Mr...` → giọng Nam **`en-US-Studio-Q`**; `Lan:`, `Mai:`, `Anna:`, `Mom:`, `Ms...` → giọng Nữ **`en-US-Studio-O`**).
   - Dùng SSML chèn khoảng nghỉ tự nhiên **`<break time="500ms"/>`** giữa các câu và **`<break time="700ms"/>`** khi đổi lượt nói, **không đọc to tên nhân vật** trước dấu `:` để nghe như hội thoại thật ngoài đời!
2. **Pre-render 2 bản cho toàn bộ 209 đoạn văn (`public/audio/readings/<lessonId>.mp3` và `<lessonId>@slow.mp3`):**
   - Đồng thời bổ sung **phát từng dòng có highlight dòng đang đọc** và nút **Dừng / Tiếp tục** rõ ràng trên [T04Reading.jsx](../../src/features/lesson/screens/focus/T04Reading.jsx) và [ExamReading.jsx](../../src/features/lesson/ExamReading.jsx).
- *Chi phí ước tính:* ~₫180.000 credit GCP.

### Trụ cột C — Quét Sạch 100% Emoji Hệ thống trên iPhone & Mobile
1. Thay toàn bộ emoji `🥛`, `💎`, `📍`, `🔥`, `⭐`, `🏆` trong [LearningPathPage.jsx](../../src/pages/LearningPathPage.jsx), [RouteHeader.jsx](../../src/features/lesson/screens/RouteHeader.jsx), [StageSummary.jsx](../../src/features/lesson/screens/StageSummary.jsx), [StageIntro.jsx](../../src/features/lesson/screens/StageIntro.jsx) bằng `<Icon />` (dùng bộ ảnh vẽ tay `public/image/icons-ui/*.webp`).
2. Chuẩn hóa icon của 221 node bài học trên Lộ trình: ánh xạ tự động các emoji bài học (`👨‍👩‍👧‍👦`, `🎨`, `🍎`, `✈️`...) sang `<Icon />` hoặc ảnh chủ đề tương ứng để **không bao giờ hiện emoji vuông màu xanh của iOS** trên các vòng tròn ải.

### Trụ cột D — Vẽ lại Toàn bộ Ảnh Sai nghĩa / Sai giới tính (Đợt 2 — Toàn kho 4.390 thẻ)
1. **Thu kết quả Batch Vision 4.390 ảnh (`9070791923505037312`):** đang chạy ngầm trên Google Cloud (`task-2393`).
2. **Ghim bắt buộc nhóm Gia đình & Từ hay nhầm giới tính/nghĩa:** đảm bảo `uncle` (*chú/bác/cậu — người đàn ông trưởng thành thân thiện*), `aunt`, `nephew`, `niece`, `cousin`, `grandfather`, `grandmother`, `father`, `mother`, `husband`, `wife`... luôn được kiểm tra và vẽ lại đúng tuyệt đối nếu dưới 4/5 điểm (hoặc ép vẽ lại `uncle` ngay).
3. Backup toàn bộ ảnh cũ vào `image/backup-redraw-clarity-2026-12-17/`, chạy **Vertex AI Batch Image (-50%)**, tự động kiểm tra lại và cập nhật lên web.

---

## 3. Lộ trình Thực thi (Thứ tự ưu tiên theo tác động UX)

| Pha | Hạng mục | Thời gian dự kiến | Trạng thái |
|---|---|---:|---|
| **Pha 1** | Sửa `speak.js` (`playbackRate = 1.0` + hỗ trợ `words-slow` & `readings`) + render lại **4.387 từ đơn bằng `en-US-Studio-O`** (bản thường + bản chậm) | ~35 phút | Sẵn sàng chạy ngay |
| **Pha 2** | Render **209 đoạn văn (`reading.passage`)** bằng **Studio Nam/Nữ + SSML ngắt câu tự nhiên** (bản thường + bản chậm) & nâng cấp UI `T04Reading.jsx` / `ExamReading.jsx` (có nút Dừng + phát mượt) | ~10 phút | Sẵn sàng chạy ngay |
| **Pha 3** | Thay sạch 100% emoji hệ thống trên `LearningPathPage`, `RouteHeader`, node bài học bằng `<Icon />` vẽ tay | ~15 phút | Sẵn sàng chạy ngay |
| **Pha 4** | Vẽ lại ngay `uncle` + thu Batch Vision 4.390 ảnh (`task-2393`) → tự động chạy Batch Image vẽ lại toàn bộ thẻ `≤ 3/5 điểm` | Xuyên đêm (tự động) | Đang chạy ngầm |
| **Pha 5** | `npm run build` + `npm run build:prod`, commit, push GitHub, đóng gói `deploy.zip` bản hoàn thiện cuối cùng | ~5 phút | Tự động sau khi xong |

---

## 4. Tiêu chí Nghiệm thu trên iPhone 11 thật
- [ ] Bấm nghe `Family`, `Father`, `Mother`, `Uncle` ở cả nút **Nghe** và nút **Chậm (🐌)**: giọng Mỹ studio trong trẻo, gọn gàng (~0.6–0.9s), **0 rè, 0 méo tiếng, 0 ngữ điệu lạ**.
- [ ] Vào màn **Đoạn văn (`T-04`)** bài `Gia đình`, bấm **Nghe toàn bộ** và **Nghe chậm**: nghe rõ **giọng Nam (Minh) & Nữ (Lan)** đối đáp tự nhiên, có nghỉ ~0.5–0.7s giữa mỗi câu/lượt nói, không đọc chữ `"Minh:" / "Lan:"`, có nút **Dừng**.
- [ ] Mở **Lộ trình học** trên iPhone 11: không còn emoji `🥛`, `💎`, `📍`, `👥` mặc định của iOS; toàn bộ hiển thị bằng icon vẽ tay đồng bộ Cowdi.
- [ ] Ảnh từ `Uncle` hiển thị rõ ràng hình **người chú/bác nam trưởng thành thân thiện**; toàn bộ thẻ `≤ 3/5 điểm` trong kho 4.390 thẻ đã được vẽ lại đúng nghĩa.
