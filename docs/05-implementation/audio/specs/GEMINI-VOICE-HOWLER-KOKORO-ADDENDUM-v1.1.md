# GEMINI-VOICE-HOWLER-KOKORO — Bổ sung v1.1 (trả lời Bước 0)

> 03/12/2026 · Người duyệt: Sonny · **Trạng thái: ĐÃ CHỐT**
> Đi kèm `GEMINI-VOICE-HOWLER-KOKORO.md` v1.0 và `GEMINI-SAFE-RELEASE-STAFF-GATE.md` (gửi kèm).
> Chỗ nào mâu thuẫn với v1.0 thì theo tài liệu này.

Báo cáo Bước 0 tốt. Đồng ý cách sắp lại thứ tự PR, có chỉnh như dưới.

---

## 1. Trả lời các câu hỏi

| # | Câu hỏi | Quyết định |
|---|---|---|
| Q1 | Chỗ đặt thanh trượt âm lượng | **Đợt này không làm thanh trượt.** Giữ nút tắt tiếng trong `BookShell.jsx`. Lý do: chưa có file SFX, chưa có nhạc và âm nền, nên thanh trượt và ducking chưa có gì để chỉnh. Vẫn lưu `cowdi.audio.v1` đủ trường `{ sfx, amb, voice, muted }` để sau này thêm UI. |
| Q2 | STAFF-GATE | File spec gửi kèm. Trong PR-A0 **chỉ** làm mục 2.1 (`shared/feature-flags.js`, đúng nguyên văn, thêm `voice_files: true`) và hook `useFeature` ở mục 3.1. Phần còn lại của STAFF-GATE đi theo gói Safe Release (deploy cùng `GEMINI-MINIGAME-FRIEND-COPY.md`), không làm trong gói âm thanh. |
| Q3 | Thứ tự PR | Đồng ý đưa A2a lên trước A1. Thứ tự chốt ở mục 2. |
| Q4 | D1–D6 | Giữ mặc định: `af_heart`, tốc độ theo `ttsRate` của nhóm, `slow` 0,60, không commit file âm thanh, tiếng Việt giữ `speechSynthesis`, phát hành qua cờ `voice_files`. |
| Q5 | Lưu kế hoạch vào `docs/05-implementation/` | **Có.** Lưu kế hoạch thành `docs/05-implementation/audio/VOICE-PLAN.md`. Chép thêm các spec liên quan vào `docs/05-implementation/audio/specs/` để repo là nguồn sự thật: `AUDIO-DESIGN-BIBLE.md`, `GEMINI-SFX-INTEGRATION.md`, `GEMINI-VOICE-HOWLER-KOKORO.md`, file bổ sung này. Sonny gửi các file còn thiếu. |

---

## 2. Thứ tự PR chốt

| # | PR | Nội dung | Phụ thuộc |
|---|---|---|---|
| 0 | **A0 Tiền đề** | Như đề xuất: `shared/feature-flags.js` + `canUseFeature`, `useFeature`, `shared/voice-text.js`, `shared/voice-key.js` + test | — |
| 1 | **A2a Gom về `speak()`** | Như đề xuất, cộng mục 3.2–3.4 | A0 |
| 2 | **A3 Dựng giọng** (song song) | Chỉ **thử với 1 unit nhóm Mới học** cho tới khi Sonny nghe duyệt. Bỏ nguồn duel trên server (mục 3.5) | A0 |
| 3 | **A1 gọn** | Cài `howler`, singleton, voice bus, chuyển `cowdi_sound_muted` → `cowdi.audio.v1`, `useSound` gọi qua AudioManager (vẫn âm tổng hợp), giới hạn 4 bản chồng, tắt `tick`/`tickUrgent` cho nhóm Mới học. **Bỏ** thanh trượt. Hàm `duck()` có sẵn nhưng để trống (chưa có âm nền để hạ). | A2a |
| 4 | **A2b Nhánh phát file** | Như đề xuất, cộng mục 3.6–3.8 | A1, A3 |
| 5 | **A4 Cache** | Như đề xuất, cộng mục 3.7 | A2b |
| 6 | **A5 `/admin/voice`** | Như đề xuất, cộng tỉ lệ khớp khoá (mục 3.8) | A3, A2b |

**Ưu tiên so với việc khác** (theo `PLAN-COWDI-12-TUAN-2026-12.md`): Safe Release #1 + #2, PDPL #4 (hạn 01/01/2027) và đo lường `app_events` **làm trước**. Trong gói âm thanh, từ nay tới 16/12 chỉ làm **A0 và A2a**: A0 dùng chung với STAFF-GATE, A2a không đổi hành vi. A3 chạy trên máy build lúc nào cũng được. A1, A2b, A4, A5 làm từ 17/12. Không quá 3 spec mở cùng lúc.

---

## 3. Sửa v1.0 theo kết quả Bước 0

### 3.1 Số khoá SFX
V1: **42 khoá**, không phải 37. Giữ đủ 42.

### 3.2 Làm sạch văn bản và khoá (mở rộng V5)
- `shared/voice-text.js` chứa `cleanSpeechText` (chuyển nguyên văn từ `speech.js`, không đổi hành vi) và `normalizeVoiceText`.
- Khoá luôn tính theo đúng một đường: `voiceKey(normalizeVoiceText(cleanSpeechText(text)), voice, speed)`. `speech.js`, `speak.js`, `collect.mjs` đều import từ `shared/`. Không giữ bản sao.
- **Luật gọi `speak`:** nơi gọi truyền **nguyên giá trị trường dữ liệu** (`word`, `example`, `audioText`, câu `listen`…). Không tự cắt, ghép, viết thường trước khi gọi. Mọi biến đổi phải nằm trong `cleanSpeechText`. Trong mô tả PR A2a, liệt kê những chỗ trước đây có biến đổi riêng và đã chuyển đi đâu.

### 3.3 Giữ hành vi lỗi của `speakWord`
`speak()` giữ đúng hợp đồng hiện tại: `onStart`/`onEnd`, timeout canh chừng, **reject khi bị chặn**. Ở A2b: Howl `onloaderror`/`onplayerror` → thử `speechSynthesis` → nếu cũng bị chặn thì reject như cũ. `useAutoSpeak` không phải sửa.

### 3.4 Kiểm tra "máy có đọc được không"
Thêm vào `src/audio/`:
```js
canSpeak(lang, scope?) → boolean
```
- `lang === 'vi'` → máy có giọng `vi-VN`.
- `lang === 'en'` → máy có giọng tiếng Anh **hoặc** (cờ `voice_files` bật **và** `scope` có chỉ mục).

`Flashcard.jsx`, `PictureLesson.jsx`, `PlacementTest.jsx` dùng `canSpeak` thay cho kiểm tra trực tiếp. **Ý nghĩa:** máy không có giọng tiếng Anh hiện đang bị ẩn nút loa. Khi có file Kokoro thì máy đó phải thấy nút loa và nghe được, đây là một lợi ích chính của gói này.

### 3.5 Nguồn văn bản cho `collect.mjs`
- Lấy: `src/data/lessons/**`, `src/data/vocab/`, `listen-sentences.js`, `pet-lines/` (chỉ dòng tiếng Anh).
- `src/data/duel-quiz-pool.js`: nếu Mini Games dùng thì gộp vào `shared-minigame`. Nếu chỉ Đấu trường dùng thì bỏ.
- **Bỏ** `server/utils/arena-*.js` trong đợt này (Đấu trường đang khoá cho staff). `collect.mjs` chỉ đọc `src/`.
- Bỏ chuỗi có biến ghép lúc chạy (`{…}`, `${…}`, `{{…}}`, tên pet/người dùng). Liệt kê các câu ghép lúc chạy tìm được trong báo cáo.

### 3.6 iPhone và công tắc im lặng (chốt cách làm)
- Trên iOS: Howl của **giọng đọc** dùng `html5: true`. Khi gạt công tắc im lặng, phần tử audio HTML5 vẫn phát, giống `speechSynthesis` hiện nay. SFX giữ `html5: false` (im theo công tắc là đúng ý người dùng).
- **Không** dùng `navigator.audioSession.type = 'playback'`: thuộc tính này áp cho cả trang, sẽ làm SFX kêu cả khi máy đang để im lặng.
- iOS không cho đổi âm lượng phần tử audio: tắt tiếng giọng đọc bằng cách không phát/dừng phát, không bằng `volume(0)`.
- N8 kiểm ngay trong A2b trên iPhone thật (Sonny), không chờ tới nghiệm thu cuối.

### 3.7 Service Worker với audio HTML5
Safari phát phần tử audio bằng yêu cầu Range (trả 206). Route `/audio/voice/*.m4a`:
- Thêm `RangeRequestsPlugin` (`workbox-range-requests`) và `CacheableResponsePlugin({ statuses: [0, 200] })`.
- Tải trước (prefetch) bằng `fetch` **không** header Range, để cache giữ bản đầy đủ 200.
- Kiểm N7 trên cả iPhone Safari và Android Chrome.

### 3.8 Đo tỉ lệ khớp khoá trên máy thật
Khi `speak()` có `scope`, cờ bật, mà khoá **không** có trong chỉ mục → ghi sự kiện `voice_miss` vào `app_events`: `{ scope, key, len }`. **Không ghi văn bản** (câu ghép lúc chạy có thể chứa tên). `/admin/voice` hiện tỉ lệ khớp theo `scope` để phát hiện khoá lệch giữa lúc build và trên máy người dùng.

Test bổ sung trong `npm test`:
- **K1:** 20 mẫu, khoá Node = khoá WebCrypto (như đề xuất).
- **K2:** chạy `collect` dry-run trên dữ liệu bài thật. Với mỗi mục, gọi hàm tính khoá phía client với **giá trị trường gốc** → 100% khớp với khoá collect ghi ra.

---

## 4. Nghiệm thu: thay đổi so với v1.0

| # | Thay đổi |
|---|---|
| N1 | `speechSynthesis` / `SpeechSynthesisUtterance` / `getVoices` chỉ còn trong `src/audio/` |
| N8 | Chuyển vào A2b. Đạt khi: công tắc im lặng bật → giọng đọc vẫn phát, SFX im |
| N9 | **Hoãn** (chưa có thanh trượt, chưa có âm nền) |
| N13 (mới) | Máy không có giọng tiếng Anh, cờ bật, bài đã dựng → nút loa hiện và phát file |
| N14 (mới) | `voice_miss` = 0 cho unit thử nghiệm sau khi học hết unit |
| N15 (mới) | Tài khoản thường (cờ tắt) sau A2a và A1: hành vi âm thanh **giống hệt** trước khi sửa |
