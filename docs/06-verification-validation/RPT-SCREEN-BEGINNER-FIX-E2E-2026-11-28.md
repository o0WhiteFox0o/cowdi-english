# RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28 — Báo cáo Sửa màn Mới học (Starter), Vá Boss/F-08 & Kiểm thử E2E 11 màn Friendly

| Mục | Giá trị |
|---|---|
| Loại tài liệu | RPT — Báo cáo kiểm chứng & nghiệm thu · ISO/IEC/IEEE 29119 |
| Chức năng | `FT-05 SCREEN` — Hệ thống Màn học (liên quan `FT-04 QUESTION`, `FT-06 STORY`) |
| Phiên bản · Trạng thái | Báo cáo chụp ngày 2026-11-28 · Approved |
| Chủ sở hữu | Sonny (PO) + Antigravity |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-28 · Sonny + Antigravity — Tổng hợp P0/P1 Mới học, vá Boss Legendary, vá treo F-08 & kết quả E2E 12/12 PASS |
| Tài liệu liên quan | [SDD-SCREEN-SYSTEM-v1.0](../04-design/SDD-SCREEN-SYSTEM-v1.0.md) · [TASK-SCREEN-SYSTEM](../05-implementation/TASK-SCREEN-SYSTEM.md) · [CHG-SCREEN](../01-project-management/changelog/CHG-SCREEN.md) · [RPT-SCREEN-COVERAGE-2026-11-27](RPT-SCREEN-COVERAGE-2026-11-27.md) |

> **Mục đích:** Ghi nhận kết quả triển khai, kiểm chứng tự động (`B1–B9`), mô phỏng E2E trên trình duyệt thật (Chrome `360×640`) cho toàn bộ 11 màn Thân thiện (`F-01`..`F-11`) và danh sách lệch dữ liệu/tài nguyên bàn giao cho đợt làm nội dung/mỹ thuật tiếp theo.

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-28 | Sonny + Antigravity | Bản báo cáo hoàn chỉnh sau khi gộp `fix/beginner-screens`, vá Boss Legendary (`F-06`), vá treo màn `F-08` và chạy E2E 12/12 PASS |

---

## 1. Phạm vi triển khai & các commit đã lên `main`

| Commit | Phạm vi chính | Ghi chú |
|---|---|---|
| `5bb8756` | Triển khai trọn bộ sửa màn Mới học (`P0.1–P0.3`, `P1.1–P1.4`, quyết định `D1–D7`): quy tắc câu hỏi & `AMBIGUOUS_WORDS`, `PictureQuestionCard` & `PictureVisual` dùng chung, Focus mode + sửa nav 1 tab sáng, `pictureAdapter`, `pickWeighted` không chọn trọng số `≤ 0`, biến thể `picture` cho màn F, sửa `F-04` (`micUsed: false` khi bấm tay) & `lesson-stars.js` (bỏ qua `speak` cho cả `beginner` và `intermediate`), mở Admin Matrix cho 12 bài Starter, thêm cờ dev `VITE_DEV_FORCE_SCREEN_TESTER=1` | Giữ nguyên 11 màn F ở trạng thái `'test'`; không sửa file dữ liệu bài học (`src/data/lessons/starter/*.js`) |
| `71ec345` | Gộp `fix/beginner-screens` → `main` & build `dist-prod` + `deploy.zip` | — |
| `0187025` | Khôi phục màn đánh Boss `F06FogBoss.jsx` & `arena.css` nguyên bản từ nhánh chính (`9280e97`) theo yêu cầu PO; trả `bossItems()` về `generateQuizFromLesson` (kiểm chứng 12/12 bài Starter đều sinh câu hỏi chữ hợp lệ) | Giữ trọn sân Đấu trường 230px/190px |
| `96c2646` | Sửa lỗi lệch trường `storyBoss.id` vs `storyBoss.pet_id` trong `F06FogBoss.jsx` & `resolveStory.js`: hiện đúng **Pet Boss Legendary theo kịch bản vùng** (`Leo`, `Flippy`, `Owlbert`, `Pingu`, `Draco`…) + đúng **hệ nguyên tố thật**; thay lớp phủ mặt mây `fog.svg` bằng vầng sương mờ ở viền/chân Boss | Thêm assertion trong `stage-intro.test.mjs` |
| `2569604` | Sửa lỗi treo cứng ở màn `F08MemoryPairs.jsx` khi ghép xong cặp cuối (`useEffect([..., onDone])` bị `clearTimeout` khi `ScreenHost` re-render), đổi header sang `X/Y cặp`, bỏ 3 chấm dễ nhầm, thêm popup **`Hoàn thành ghép cặp!`** + nút **`Sang màn tiếp theo →`**; đồng thời chặn 2 đáp án nhiễu cùng thuộc nhóm `AMBIGUOUS_WORDS` trong `quiz-gen.js` | Đã đóng gói lại `deploy.zip` (50.87 MB, 746 files) |

---

## 2. Kết quả Bước 0 & Kiểm chứng `B1–B9`

### 2.1. Khảo sát Bước 0 (12 bài Starter `S1–S3`)
- **Phạm vi dữ liệu:** Repo hiện có **12 bài Starter** (`s1-u1`..`s1-u3`, tổng 65 từ); các unit `s1-u4`..`s1-u10` đang ở trạng thái `comingSoon: true` (`lessons: []`).
- **Tài nguyên hiện có:** `0/65` từ có ảnh riêng trong `public/image/words/` và `0/65` từ có audio thu âm riêng → dùng dự phòng `PictureVisual` (`image` → `swatch` → đếm lặp `🐄` cho số 1–5 → `emoji`) và Web Speech TTS (`0.85`).
- **Độ dài từ cho `F-02` (`3–6` chữ cái `[A-Za-z]`):** **12/12 bài** đều có `≥ 4` từ đạt điều kiện.
- **Cặp dễ nhầm (`AMBIGUOUS_WORDS`):** `{cow, buffalo}`, `{friend, boy, girl}`. Bài `s1-hello` (lời chào) và `s1-size` (tính từ) chặn `pattern-fill`; từ `friend` loại khỏi `pattern-fill` khi chưa có ảnh riêng.
- **Rà soát `micUsed` (`D7`):** Chỉ `F04SpeakBridge.jsx` trước đó truyền nhầm `micUsed: isBeginner` (đã sửa thành `false`); `F10NpcDialog.jsx` đã đúng `false`; `T06Speak.jsx` không bắn `item_correct` khi fallback.

### 2.2. Bảng kiểm chứng `B1–B9`

| Mã | Hạng mục kiểm chứng | Kết quả | Bằng chứng |
|---|---|---|---|
| **B1** | Unit S1–S3 Checkpoint đủ dữ kiện hình/âm, 3 lựa chọn, không cặp `AMBIGUOUS_WORDS` | **PASS** | `beginner-screens.test.mjs` (50 lần sinh đề / unit) + `filterAndReplaceInvalidQuestions` |
| **B2** | `pattern-fill` dùng hình từ đích, chặn `s1-hello`/`s1-size`, loại `friend`, số 1–5 có `count` | **PASS** | `npm run validate:questions` → **0 ERROR** (2 WARNING đúng thiết kế cho `s1-hello`, `s1-size`) |
| **B3** | Phản hồi sai 1 dòng pet `"Đây là **word** — meaning"`, không trùng lặp | **PASS** | Unit test `formatWrongPetFeedback` + kiểm ảnh chụp `360×640` Checkpoint & Mẫu câu |
| **B4** | Không cuộn dọc và không đè nút ở `360×640` & `800×1280` | **PASS** | Đo tự động headless Chrome CDP: **0 overflow**, **0 overlap** (Checkpoint, Bước 4 Mẫu câu, và các màn F biến thể `picture`) |
| **B5** | Focus mode ẩn thanh tiền tệ, bottom nav và nút 🎁 khi vào bài & Checkpoint | **PASS** | Đo CDP trên mọi màn học & Checkpoint: `topBar=0`, `bottomNav=0`, `fab=0`, `focusMode="true"` |
| **B6** | Thanh điều hướng dưới cùng chỉ sáng đúng 1 tab ở mọi route (`/` chỉ sáng `Lộ trình`) | **PASS** | Unit test `resolveActiveMobileTab` + đo CDP trên `/`: `activeTabs=["Lộ trình"]` |
| **B7** | `pickWeighted` không chọn trọng số `≤ 0`; `beginner` chỉ chọn màn F; Admin Matrix đủ 12 bài Starter | **PASS** | `beginner-screens.test.mjs` + `mixer.test.mjs` |
| **B8** | `F-04` luôn hiện `✓ Con đã nói` cho `beginner`, ghi `micUsed: false`; `lesson-stars.js` bỏ `speak` | **PASS** | `beginner-screens.test.mjs` + kiểm tra thực tế trên Chrome |
| **B9** | `npm test`, `npm run validate:questions`, `npm run build:prod` đều xanh; 11 màn F giữ trạng thái `'test'` | **PASS** | **`310/310` test PASS** · **0 ERROR** validator · `dist-prod/sw.js` (391 entries) · `deploy.zip` 50.87 MB (0 file cấm) |

---

## 3. Ma trận 12 bài Starter (`S1–S3`) × màn F chạy được

> Các unit `S4–S10` hiện đang ở trạng thái `comingSoon: true` (`lessons: []`).

| Unit | Bài (`id`) | Tiêu đề | Số từ | Từ 3–6 chữ (F-02) | F-01 | F-02 | F-03 | F-04 | F-06 | F-08 | F-05/07/09/10/11 & T-* | `pattern-fill` |
|---|---|---|---:|---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| S1 | `s1-hello` | Xin chào | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ (chặn `D2`) |
| S1 | `s1-me` | Tôi là… | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ (trừ `friend`) |
| S1 | `s1-num-1` | Số 1–5 | 5 | 5 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ (đếm `🐄`) |
| S1 | `s1-num-2` | Số 6–10 | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |
| S2 | `s1-color-1` | Màu cơ bản | 6 | 6 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ (`swatch`) |
| S2 | `s1-color-2` | Thêm màu sắc | 6 | 6 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ (`swatch`) |
| S2 | `s1-shape` | Hình khối | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |
| S2 | `s1-size` | To và nhỏ | 6 | 5 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ (chặn `D2`) |
| S3 | `s1-pets` | Thú cưng | 6 | 6 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |
| S3 | `s1-farm` | Động vật nông trại | 6 | 5 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ (lọc `cow`/`buffalo`) |
| S3 | `s1-wild` | Động vật hoang dã | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |
| S3 | `s1-water` | Sinh vật dưới nước | 5 | 4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |

---

## 4. Kết quả mô phỏng E2E trên Chrome thật (`360×640`)

Thực thi tự động qua Chrome DevTools Protocol (CDP), chơi từng bước thật (bao gồm nhánh trả lời sai bật popup và nhánh đúng tới chuyển màn / Tổng kết bài): **12/12 kịch bản PASS · 0 lỗi Console/Exception · 0 treo màn**.

### 4.1. Chuỗi 6 màn Mới học liên tục trên `s1-pets` → Tổng kết bài
| Màn | Kịch bản mô phỏng | Thời gian | Lỗi JS | Kết quả |
|---|---|---:|---:|---|
| **F-01** (`picture`) | Lật đủ 6 thẻ → popup xác nhận → bấm `Sang màn tiếp theo →` | 1.5s | 0 | **PASS** |
| **F-03** (`picture`) | Thử sai bật popup `Chưa đúng rồi` → `Tiếp theo →` → hết lượt | 8.5s | 0 | **PASS** |
| **F-08** (`picture`) | Lật sai thử + ghép đủ `4/4 cặp` → popup `Hoàn thành ghép cặp!` → `Sang màn tiếp theo →` | 2.7s | 0 | **PASS** |
| **F-02** (`picture`) | Bấm phím sai rung + ghép đủ các từ → tự chuyển màn | 8.3s | 0 | **PASS** |
| **F-04** (`picture`) | Bấm `✓ Con đã nói` qua hết các từ → tự chuyển màn | 2.3s | 0 | **PASS** |
| **F-06** (Boss) | Xác nhận Boss thật (`hasPetImgOrCanvas=true`, `hasFogSvg=false`, HUD **`👑 Leo · Kim · C5`**) + trả lời tới Tổng kết | 8.8s | 0 | **PASS** |

### 4.2. 5 màn Friendly Trung bình còn lại + `F-08` bản chuẩn
| Màn | Bài kiểm thử | Thời gian | Lỗi JS | Kết quả |
|---|---|---:|---:|---|
| **F-05** (Săn từ đoạn văn) | `alphabet` (tìm đủ ô sương → dịch → trả lời câu hỏi) | 10.8s | 0 | **PASS** |
| **F-07** (Chợ nổi) | `family` (thử sai bật popup `Nghe & chọn lại` → giao đủ 6 đơn) | 15.5s | 0 | **PASS** |
| **F-08** (Ghép cặp chuẩn) | `greetings` (lật đủ `6/6 cặp` → popup hoàn thành → chuyển màn) | 16.8s | 0 | **PASS** |
| **F-09** (Xếp câu) | `alphabet` (bấm sai + xếp đủ 4 câu → popup `Đò đã qua sông!` → chuyển màn) | 12.8s | 0 | **PASS** |
| **F-10** (Hội thoại NPC) | `greetings` (chế độ không mic → chạm chọn câu trả lời qua hết lượt) | 2.3s | 0 | **PASS** |
| **F-11** (Đúng / Sai) | `greetings` (thử sai + đúng qua hết thẻ) | 5.7s | 0 | **PASS** |

### 4.3. Rà soát tĩnh 7 màn Tập trung (`T-01`, `T-02`, `T-04`, `T-05`, `T-06`, `T-07`, `T-08`)
- Tất cả 7 màn `T-*` đều gọi `onDone` trực tiếp trong click/complete handler — không có màn nào dính mẫu bug `useEffect([..., onDone]) + clearTimeout` như `F-08` trước khi sửa.
- Ghi chú kỹ thuật: `F-02`, `F-03`, `F-05`, `F-06`, `F-09` đang đặt `onEvent` trong dependency array của `useEffect` reset lượt; hiện an toàn do `useScreenEvents` memoize ổn định, nhưng khi refactor về sau cần giữ `onEvent` ổn định (hoặc đọc qua `ref`).

---

## 5. Danh sách lệch dữ liệu & tồn đọng tài nguyên bàn giao PO

1. **Lệch từ vựng `src/data/lessons/starter/s1-hello.js`:** Hiện chứa từ `please` (`🥺`) thay vì `hi` như `SRS-LESSON-3-LEVELS-v1.0.md §2.4` — chờ PO quyết định đổi dữ liệu hay cập nhật SRS.
2. **Tồn đọng tài nguyên Starter (`R1–R6`):**
   - **R1:** Vẽ/bổ sung bộ ảnh minh hoạ cho 65 từ `S1–S3` dưới `public/image/words/<word>.webp|png` (ưu tiên `cow`/`buffalo`, `friend`/`boy`/`girl`, `s1-hello`, `s1-size`).
   - **R2:** Ảnh ngữ cảnh câu mẫu cho `s1-hello` và `s1-size` nếu muốn mở lại `pattern-fill`.
   - **R3:** Ảnh riêng cho `friend` (`s1-me`) để tự động mở lại trong `pattern-fill`.
   - **R4:** Audio thu âm bản xứ cho 65 từ `S1–S3` (hiện dự phòng Web Speech TTS `0.85`).
   - **R5:** Kiểm tra độ tương phản ô màu `swatch` của `s1-color-1` và `s1-color-2` (nhất là `white`/`yellow`).
   - **R6:** Bổ sung nội dung các unit `S4–S10` (hiện đang là `comingSoon: true`).
