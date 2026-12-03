# VOICE-PLAN — Kế hoạch thực hiện gói Âm thanh: howler.js + giọng đọc Kokoro

> Tài liệu sống · Cập nhật: 2026-12-03 · Người duyệt: Sonny
> Căn cứ: [specs/GEMINI-VOICE-HOWLER-KOKORO.md](specs/GEMINI-VOICE-HOWLER-KOKORO.md) (v1.0) + [specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md](specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md) (**đã chốt**, ưu tiên khi mâu thuẫn).
> Spec liên quan (đã chép vào `specs/` ngày 2026-12-03): [AUDIO-DESIGN-BIBLE](specs/AUDIO-DESIGN-BIBLE.md) · [GEMINI-SFX-INTEGRATION](specs/GEMINI-SFX-INTEGRATION.md) · [GEMINI-SAFE-RELEASE-STAFF-GATE](specs/GEMINI-SAFE-RELEASE-STAFF-GATE.md) (gói Safe Release dùng chung; A0 chỉ lấy §2.1 + §3.1).

---

## 1. Kết quả Bước 0 (kiểm tra code, 2026-12-03)

| Mục | Thực tế | Ảnh hưởng |
|---|---|---|
| A1 | 12 file gọi `speechSynthesis` trực tiếp: `LessonDetailPage`, `MiniGamePage` (2), `TyperSharkGame`, `PracticePage`, `ReviewPage`, `LearningPathPage`, `VocabularyPage`, `pet-director/tts.js`, `admin/pet-motion/StudyPreviewTab`, `utils/speech.js`; chỉ kiểm tra khả năng: `Flashcard`, `PictureLesson`, `PlacementTest` | Cần `canSpeak` / `hasVoice` / `onVoicesChanged` trong `src/audio/` |
| A2 | `utils/speech.js › speakWord(text, rate\|opts)` có `onStart/onEnd`, watchdog, **reject khi bị chặn**; `cleanSpeechText` biến đổi văn bản | Khoá phải băm SAU `cleanSpeechText` → chuyển vào `shared/` |
| A3 | `useSound.jsx` thuần oscillator, **42 khoá**; chưa có `public/audio/` | A1 chỉ làm hạ tầng |
| A4 | `src/data/lessons/**` (238 file: `word`/`example`/`audioText`/`listen`), `src/data/vocab/`, `listen-sentences.js`, `duel-quiz-pool.js`, `pet-lines/`; duel server ở `server/utils/arena-*.js` (bỏ đợt này) | Nguồn cho `collect.mjs` |
| A5 | `src/sw.js` chưa có route audio | Thêm route, ít rủi ro |
| A6 | `shared/lesson-ids.json`; `ttsRate` ở `src/data/config/groups.js` (0.80 / 0.85 / 0.95) | Map bài → nhóm khi collect |
| A7, A8 | Chưa kiểm (cần cài `kokoro-js`) | Đầu PR-A3 |
| Tiền đề | Chưa có `shared/feature-flags.js`; chưa có màn Cài đặt; máy build **chưa có ffmpeg** (Node 26 có sẵn) | A0 + cài ffmpeg |

## 2. Thứ tự PR (chốt theo Addendum §2)

| # | PR | Nội dung | Phụ thuộc | Trạng thái |
|---|---|---|---|---|
| 0 | **A0 Tiền đề** | `shared/voice-text.js`, `shared/voice-key.js` + test K1 · `shared/feature-flags.js` (STAFF-GATE §2.1 nguyên văn + `voice_files: true`) + `useFeature` (§3.1) | — | ✅ code xong 2026-12-03 |
| 1 | **A2a Gom về `speak()`** | `src/audio/speak.js` (chỉ nhánh TTS), thay 12 file, `canSpeak`, giữ hợp đồng lỗi | A0 | ✅ code xong 2026-12-03, chờ quay video bản cũ + UAT N15 (§3.7) |
| 2 | **A3 Dựng giọng** (song song) | `scripts/voice/*`, `overrides.json`, sổ tài sản; chỉ thử 1 unit Mới học tới khi Sonny duyệt; test K2 | A0 | ⏳ (cần ffmpeg) |
| 3 | **A1 gọn** | howler, singleton, voice bus, `cowdi_sound_muted` → `cowdi.audio.v1`, `useSound` qua AudioManager, giới hạn 4 bản chồng, tắt `tick`/`tickUrgent` nhóm Mới học, `duck()` để trống. Không thanh trượt | A2a | ⏳ từ 17/12 |
| 4 | **A2b Nhánh file** | Howl (`html5: true` cho giọng trên iOS), chỉ mục theo `scope`, cờ `voice_files`, `slow`, fallback → TTS → reject, `voice_miss`, N8 trên iPhone thật | A1, A3 | ⏳ từ 17/12 |
| 5 | **A4 Cache** | SW: idx `StaleWhileRevalidate`; `.m4a` `CacheFirst` + `RangeRequestsPlugin` + `CacheableResponsePlugin([0,200])`; prefetch không header Range; `saveData` | A2b | ⏳ |
| 6 | **A5 `/admin/voice`** | Bảng so sánh, đánh dấu sai, xuất JSON, tỉ lệ khớp khoá theo scope | A3, A2b | ⏳ |

**Ưu tiên:** Safe Release #1 + #2, PDPL #4 (hạn 01/01/2027), `app_events` làm trước. Tới 16/12 chỉ A0 + A2a; A3 chạy trên máy build bất kỳ lúc nào.

## 3. PR-A2a — ghi chú cho mô tả PR

### 3.1 File đã đổi (A0 + A2a)
- Mới: `shared/voice-text.js`, `shared/voice-key.js`, `shared/voice-key.test.js`, `shared/feature-flags.js`, `shared/feature-flags.test.js`, `src/hooks/useFeature.js`, `src/audio/speak.js`, `src/audio/speak.test.js`.
- `shared/feature-flags.js` và `useFeature` chỉ được tạo, **chưa nơi nào dùng** trong A0/A2a (cờ `voice_files` dùng từ A2b; `arena`/`league` dùng trong gói Safe Release) → không đổi hành vi.
- Sửa: `src/utils/speech.js` (lớp bọc), `LessonDetailPage.jsx`, `PictureLesson.jsx`, `MiniGamePage.jsx`, `TyperSharkGame.jsx`, `PracticePage.jsx`, `ReviewPage.jsx`, `PlacementTest.jsx`, `LearningPathPage.jsx`, `VocabularyPage.jsx`, `Flashcard.jsx`, `pet-director/tts.js`, `admin/pet-motion/StudyPreviewTab.jsx`, `package.json` (thêm `src/audio/*.test.js` vào `npm test`).

### 3.2 Biến đổi văn bản riêng trước đây → đã chuyển đi đâu (Addendum §3.2)
| Chỗ cũ | Biến đổi | Nay |
|---|---|---|
| 8 bản sao regex làm sạch (LessonDetail, MiniGame ×2, Practice, Review, LearningPath, Vocabulary, pet-director) | bỏ ngoặc, `_`/`/` → `, ` | `shared/voice-text.js › cleanSpeechText` (một bản) |
| `LessonDetailPage.speakWord` khi không truyền `lang` | tách đoạn Anh ↔ Việt | `speak(…, { lang: 'auto' })` → `splitByLanguage` trong `src/audio/speak.js` |
| `TyperSharkGame` | không làm sạch (`String(text)`) | nay qua `cleanSpeechText` — từ đơn nên không khác |
| `StudyPreviewTab` (admin) | ghép `${word}. ${sample}` lúc chạy | giữ (trang admin, văn bản động → luôn TTS) |

### 3.3 Hợp đồng `speak()`
- `speak(text, { lang, rate, slow, scope, onStart, onEnd, eagerStart, watchdog, timeoutMs }) → Promise<'file'|'tts'|'none'>`; reject khi bị chặn (trừ `canceled`/`interrupted`). `speakQuiet()` = không reject (nút loa bấm-là-đọc).
- `speakWord`/`stopSpeaking`/`hasVietnameseVoice` trong `utils/speech.js` thành lớp bọc, giữ `eagerStart + watchdog` như cũ → `useAutoSpeak` không sửa.
- `canSpeak('en')` hiện = có `speechSynthesis` (đúng kiểm tra cũ — code cũ **không** kiểm giọng tiếng Anh). A2b mở rộng: `|| (voice_files && scope có chỉ mục)`.

### 3.4 Khác biệt hành vi đã biết (nhỏ, có chủ đích)
1. Hàng đợi tách đoạn Anh/Việt của LessonDetail: trước đây `cancel()` vẫn đọc tiếp đoạn sau (onerror → next); nay dừng hẳn. Sửa lỗi.
2. `PracticePage` / `StudyPreviewTab`: văn bản rỗng sau làm sạch nay vẫn gọi `onEnd` (pet về trạng thái nghỉ) — không có tác dụng thấy được.
3. Giữ tham chiếu utterance đang phát (Chrome có thể GC và không bắn `onend`).
4. **Sửa 2026-12-03 sau deploy (Sonny báo: lời dẫn `intro_vi` ở StageIntro bị giọng Tây đọc tiếng Việt).** Nguyên nhân có từ bản cũ: chỉ đặt `u.lang = 'vi-VN'`, không chọn giọng → máy không có giọng Việt (hoặc Chrome desktop không tự chọn) thì dùng giọng mặc định tiếng Anh. Sửa theo V4/F2: tiếng Việt chọn hẳn giọng `vi` (`pickVoice`, nhận cả `vi_VN` của Android); danh sách giọng đã nạp mà không có giọng Việt → **không đọc** (`'none'`); câu trộn `auto` bỏ đoạn Việt, vẫn đọc đoạn Anh. Tiếng Anh giữ nguyên (không đặt `voice`). Thêm `src/audio/useCanSpeak.js`; StageIntro ẩn loa lời dẫn khi máy không có giọng Việt. Đã kiểm: tách đoạn Anh/Việt bản mới = bản cũ trên 25.179 chuỗi dữ liệu bài (0 khác biệt).

### 3.5 Lỗi cũ phát hiện, để lại cho A2b
- `LessonDetailPage.speakWord` dùng `useCallback(…, [])` → `defaultTtsRate` bị chốt ở lần render đầu (trước khi có bài). Giữ nguyên ở A2a (N15), sửa khi thêm `scope: lesson.id` ở A2b.

### 3.6 Kiểm thử (2026-12-03)
- **Đính chính:** commit `5addc4a` thiếu dấu cách trong script `test` của `package.json` → `src/audio/*.test.js` và `src/features/lesson/screens/*.test.mjs` không chạy; số 404/408 dưới đây thiếu 2 nhóm này. Đã sửa ở `fix(audio)`; chạy đủ: **440/444 pass** (4 fail realtime như dưới).
- `npm test` (số cũ, thiếu 2 nhóm): 404/408 pass; 4 fail `server/tests/realtime-*` do máy dev không có MySQL `:3306` (có sẵn, không liên quan — `ECONNREFUSED 127.0.0.1:3306`). Chạy lại trên máy có DB trước khi deploy.
- Test mới: K1 (20 mẫu × 5 tốc độ, khoá WebCrypto = `node:crypto`), `speak.test.js` (7 ca với speechSynthesis giả), `feature-flags.test.js` (3 ca).
- `npm run build:prod` **xanh** (prebuild validate bài + câu hỏi 0 lỗi cứng, PWA precache 395 file).
- N1: `grep speechSynthesis|SpeechSynthesisUtterance|getVoices src` → chỉ `src/audio/speak.js` (+ test cùng thư mục).

### 3.7 Báo cáo trước deploy A0 + A2a (theo yêu cầu Sonny)
1. **File đã đổi:** §3.1.
2. **N1:** đạt (§3.6).
3. **`npm test` (có K1) + `build:prod`:** xanh, trừ 4 test realtime cần MySQL (§3.6).
4. **Biến đổi văn bản riêng → đã chuyển đi đâu:** §3.2.
5. **Câu Anh rồi câu Việt liên tiếp — có bị cắt không?** Không có chỗ nào gọi hai lần liên tiếp mà không chờ:
   - Câu trộn Anh + Việt trong `LessonDetailPage` là **một** lời gọi `speak(…, { lang: 'auto' })`; hàng đợi đoạn nằm bên trong `speakAuto`, đoạn sau chỉ phát sau `onend` của đoạn trước → không tự cắt.
   - `ScreenIntro.jsx:43-47` là `if/else` (Anh **hoặc** Việt, không cả hai).
   - `F04SpeakBridge.jsx:297`, `F10NpcDialog.jsx:271`, `LessonDetailPage.jsx:978` đều `await`.
   - Ngoài ra **mọi** helper cũ đều đã gọi `speechSynthesis.cancel()` trước khi đọc, nên "lời gọi mới dừng giọng cũ" không phải hành vi mới của A2a. Khác biệt duy nhất: hàng đợi `auto` giờ dừng hẳn khi bị huỷ (trước đây đọc tiếp đoạn sau — lỗi).
   - Rủi ro còn lại: người dùng bấm loa khác trong lúc câu trộn đang đọc → câu cũ dừng (đúng ý). UAT dòng 8 kiểm trên máy thật.

### 3.8 UAT N15 (Sonny, Android Chrome + iPhone Safari, tài khoản thường)
Quay video 4 chỗ trên **bản đang chạy** trước khi deploy, giữ bản build cũ để rollback. Bảng 11 dòng: Flashcard tự đọc 0,3 s · vuốt nhanh 5 thẻ · lật không đọc · bấm 🔊 hai lần · 🐢 · loa ở 10 trang · Practice nhép miệng · câu Anh + Việt · rời trang dừng · tắt tiếng BookShell · câu dài không bị ngắt. Lỗi → ghi số dòng, máy, trình duyệt, video.

## 4. Nghiệm thu (v1.0 + Addendum §4)

| # | Kiểm tra | PR | Kết quả |
|---|---|---|---|
| N1 | `speechSynthesis`/`SpeechSynthesisUtterance`/`getVoices` chỉ trong `src/audio/` | A2a | ✅ 2026-12-03 |
| N2–N7 | xem spec v1.0 §10 | A2b/A4 | ⏳ |
| N8 | Công tắc im lặng: giọng vẫn phát, SFX im (iPhone thật) | A2b | ⏳ |
| N9 | Âm lượng | — | Hoãn |
| N10 | `npm test` K1 + K2 | A0/A3 | K1 ✅ · K2 ⏳ |
| N11–N12 | Dung lượng, chạy lại 0 file mới | A3 | ⏳ |
| N13 | Máy không có giọng tiếng Anh, cờ bật → nút loa hiện + phát file | A2b | ⏳ |
| N14 | `voice_miss` = 0 cho unit thử | A2b | ⏳ |
| N15 | Tài khoản thường: âm thanh giống hệt trước khi sửa | A2a, A1 | ⏳ UAT |

## 5. Việc còn chờ Sonny
1. Cài ffmpeg + git trên máy build (`winget install Gyan.FFmpeg`, `winget install Git.Git`), kiểm `ffmpeg -version`, `git --version`, chạy `npm run docs:update`. Kiểm ngày 2026-12-03: **chưa có** cả hai.
2. Quay video bản cũ → deploy A0 + A2a → UAT N15 (§3.8).
3. Sau UAT đạt: gói âm thanh dừng tới 17/12 (làm A1 gọn); trong thời gian đó ưu tiên Safe Release #1 + #2 và PDPL. A3 thử 1 unit Mới học chạy được bất cứ lúc nào khi đã có ffmpeg.
