# Kinh nghiệm làm việc — Đợt ảnh, âm thanh, từ vựng (tháng 12/2026)

Tổng hợp những gì đã rút ra khi vẽ lại 1.714 thẻ, render âm thanh Studio, mở rộng lên 25 chủ đề và bổ sung loại từ. Đọc trước khi làm đợt tương tự. Quy trình ảnh chi tiết: [GUIDE-ART-PIPELINE-v2.0.md](../art/GUIDE-ART-PIPELINE-v2.0.md).

## 1. Ảnh (Vertex AI / Gemini)

| Bài học | Cách làm đúng |
|---|---|
| Đưa từ vựng và nghĩa vào prompt vẽ khiến AI in chữ lên ảnh (25% ảnh lỗi) | Tách 2 bước: Gemini 3 Flash viết cảnh thuần hình, rồi model ảnh vẽ. Prompt vẽ không có từ `flashcard`, không có dấu ngoặc kép, không có từ Anh/Việt. Lọt chữ còn 0%. |
| Batch API có trần 24 giờ (~60 ảnh/giờ). Job 300 thẻ bị `FAILED` khi chưa xong | Chia 100–120 thẻ/job. Job `FAILED`/`CANCELLED` vẫn có `predictions.jsonl` trên GCS, nên thu cả những job đó. |
| Hủy job đang chạy sẽ xả kết quả đã vẽ về GCS | Dùng khi Batch và Sync đã phủ kín cùng một lô. |
| Sync image bị `429` khi bắn song song | Quota tính theo cả project. Chạy 1 luồng, cách ≥17 giây/ảnh. Đổi vùng không giúp nhiều. |
| Text và Vision chậm, hay timeout | Bật `responseMimeType: 'application/json'` và `thinkingConfig.thinkingBudget: 0`. Vision chấm ~130 ảnh/phút, tạo cảnh ~10 thẻ/giây. |
| Ảnh mới thay vào mà thiết bị vẫn hiện ảnh cũ | Cache ảnh 30 ngày. URL ảnh gắn `?v=<commit>`. Thứ tự bắt buộc: commit → `build:prod` → đóng gói. |
| Ảnh vẽ lại có thể xấu hơn ảnh cũ | Chấm điểm trước khi ghi đè, chỉ giữ bản tốt hơn (`isBetter`). Luôn sao lưu ảnh cũ vào `image/backup-*/` (đã `.gitignore`). |
| Số, phép tính, đồng hồ hay sai (ví dụ "14" vẽ 12 quả táo) | Với từ số/toán, vẽ thẳng chữ số hoặc ký hiệu lớn, không vẽ đếm đồ vật. |
| Từ ngữ pháp trừu tượng (clause, hedging, passive voice...) khó vẽ | Chấp nhận 3 điểm. Còn khoảng 70 thẻ ≤2 điểm trong báo cáo, xử lý sau nếu cần. |

## 2. Âm thanh

- Chirp3-HD đọc từ đơn bị kéo dài. Dùng `en-US-Studio-O` render sẵn (0.92x và 0.70x), không dựa vào TTS của máy.
- Trên iOS Safari: `playbackRate` khác 1.0 gây méo tiếng, nên render tốc độ vào file. Dùng một `HTMLAudioElement` dùng chung, mở khoá ở lần chạm đầu tiên.
- Câu ví dụ viết bằng helper `v(...)` không bị regex bắt. Nạp dữ liệu bằng import thật rồi mới liệt kê câu cần render.

## 3. Dữ liệu từ vựng và loại từ

- `pos` ghi tiếng Anh đầy đủ: `noun`, `verb`, `adjective`, `adverb`, `phrasal verb`, `phrase`, `preposition`, `pronoun`, `conjunction`, `interjection`, `determiner`, `number`. Không dùng `n`/`adj`.
- Phân loại theo nghĩa tiếng Việt + ví dụ, không theo từ đơn lẻ (`Clean` = dọn dẹp là verb).
- Bảng tra lưu ở `docs/art/POS-LEXICON-MAP.json`, script `scripts/enrich-vocab-pos.mjs` chạy lại được. Từ mới chỉ cần chạy lại script.
- Bài Starter (dạng ảnh) không dùng loại từ, giữ nguyên.

## 4. Giao diện học từ

- Trạng thái ghi nhớ tính hoàn toàn theo công thức (`shared/notebook-core.js`, `wordProgress.js`). Không để người học tự bấm "Đã thuộc/Chưa nhớ".
- Không dùng emoji thô trong UI. Dùng ảnh thẻ (`resolveWordCardArt`), hoặc `<Icon />`, hoặc chữ cái đầu khi thiếu ảnh.
- Ảnh đầu trang: `fetchpriority="high"`. Ảnh trong danh sách dài: `loading="lazy"`.

## 5. Vận hành

- macOS tự ngủ làm job nền đứt. Chạy `caffeinate -dimsu` khi cần chạy qua đêm, và tắt sau khi xong.
- Server khởi động lại sẽ dừng task nền. Script phải có checkpoint (`ROUND2-PROGRESS.json`, `REAUDIT-1714.json`) để chạy tiếp, không làm lại từ đầu.
- Máy này không có lệnh `powershell` `deploy.ps1`. Đóng gói `deploy.zip` bằng shell (mirror các bước trong `deploy.ps1`), rồi kiểm tra: 0 file `server/.env|storage|node_modules|tests`, không có `\` trong đường dẫn, đủ `sw.js`, `scripts/package.json`, `src/data/package.json`.
- Dừng dev server và tiến trình nền trước khi build production.
