# GEMINI — Âm thanh: howler.js + giọng đọc dựng sẵn bằng Kokoro — Cowdi English

> v1.0 · 03/12/2026 · Người duyệt: Sonny · Repo: `o0WhiteFox0o/cowdi-english`
> Đọc trước: `AUDIO-DESIGN-BIBLE.md` (mục 2, 9), `GEMINI-SFX-INTEGRATION.md` (bước 6), `GEMINI-FLASHCARD-AUDIO-UX.md` (F1, F2), `GEMINI-SAFE-RELEASE-STAFF-GATE.md` (mục 2.1).
> Ký hiệu: **[F]** đã kiểm · **[A]** giả định, Gemini phải kiểm trong code ở Bước 0 trước khi sửa.
> Chỗ nào mâu thuẫn với các spec trên về **cách phát âm thanh** thì theo tài liệu này. Quy tắc nội dung âm (L1–L7 của SFX-INTEGRATION) giữ nguyên.

---

## 0. Mục tiêu và phạm vi

**Vấn đề:**
1. Giọng đọc tiếng Anh dùng `speechSynthesis` của máy → mỗi điện thoại một giọng, máy Android rẻ đọc như robot, có máy không có giọng `en-US`. Đây là app học nghe, giọng đọc là nội dung chính (Bible P1).
2. `useSound.jsx` tự tổng hợp 37 âm bằng oscillator, không có tầng âm lượng, không ducking (Bible D1, D5).

**Giải pháp:**
- **howler.js** (MIT) làm lớp phát âm thanh chung: SFX, ambience, giọng đọc dạng file.
- **kokoro-js** (mô hình Kokoro-82M, trọng số Apache-2.0) chạy **trên máy Sonny lúc build** để dựng sẵn file giọng đọc cho mọi câu/từ tiếng Anh cố định. App chỉ tải file `.m4a`, **không** chạy model trên điện thoại.
- Không có file → quay về `speechSynthesis` như hiện tại. App không bao giờ câm vì thiếu file.

**LÀM:** AudioManager trên Howler · hàm `speak()` thống nhất · pipeline dựng giọng · cache Service Worker · trang kiểm tra giọng cho admin · bật dần qua cờ staff.

**KHÔNG LÀM:** nhạc nền và Fog Filter (Bible T6, đợt sau) · giọng tiếng Việt · giọng pet bập bẹ (Bible mục 7) · chấm phát âm · đổi nội dung bài học · đổi kinh tế.

---

## 1. Luật bắt buộc

| # | Luật |
|---|---|
| V1 | Giữ nguyên chữ ký `play(name)` của `useSound` và tên 37 khoá SFX. |
| V2 | **Không chạy Kokoro trên thiết bị người dùng.** Model chỉ chạy trong script build (Node, `device: "cpu"`). |
| V3 | Chỉ dựng giọng cho **văn bản tiếng Anh cố định** có trong dữ liệu. Văn bản động (tên người dùng, câu AI sinh lúc chạy) → `speechSynthesis`. |
| V4 | Tiếng Việt **không** qua Kokoro (Kokoro không có tiếng Việt). Giữ `speechSynthesis` `vi-VN` như F2 của FLASHCARD-AUDIO-UX. |
| V5 | Một hàm chuẩn hoá khoá duy nhất `shared/voice-key.js`, dùng chung cho script build và client. Không viết lại logic băm ở chỗ khác. |
| V6 | File giọng đọc **không commit vào git** (dung lượng lớn). Chỉ commit script, `overrides.json`, sổ tài sản CSV. |
| V7 | Mọi lỗi phát (file 404, giải mã lỗi, bị chặn tự phát) → im lặng chuyển sang dự phòng, không toast lỗi. |
| V8 | Giọng đọc tiếng Anh **Mỹ** (STD-QUESTION-QUALITY 3.5, STD-LESSON-CONTENT 1.8). |

---

## 2. Bước 0 — Kiểm tra trước khi sửa (báo cáo trong PR đầu tiên)

| Mục [A] | Cần xác định |
|---|---|
| A1 | Toàn bộ nơi gọi `speechSynthesis` / `SpeechSynthesisUtterance` trong `src/` (Bible ghi ≥5 file). Liệt kê file + dòng. |
| A2 | `speakWord` / `stopSpeaking` hiện ở đâu, chữ ký hiện tại (FLASHCARD-AUDIO-UX F1 có thể đã thêm `onStart/onEnd`). |
| A3 | Trạng thái `useSound.jsx`: còn oscillator thuần hay đã làm bước 6 của SFX-INTEGRATION (tải buffer từ `public/audio/sfx`). |
| A4 | Nguồn văn bản tiếng Anh cần đọc: file dữ liệu bài học (từ, câu ví dụ, câu nghe, `audioText` của câu hỏi), danh sách từ minigame, ngân hàng câu hỏi duel (server), câu cửa miệng pet, dòng tiếng Anh trong dẫn nhập cốt truyện. Ghi đường dẫn từng nguồn. |
| A5 | `src/sw.js` (Workbox `injectManifest` [F theo PWA-POLISH-FIX]): các route runtime cache hiện có. |
| A6 | Định danh ổn định của bài học (`lessonId`) dùng làm phạm vi tải. |
| A7 | `kokoro-js` bản mới nhất có tham số tốc độ (`speed`) trong `generate()` không. README không ghi; đọc mã nguồn package. |
| A8 | Giấy phép các phụ thuộc của `kokoro-js` (đặc biệt bộ chuyển chữ → âm vị/phonemizer, có thể dùng espeak-ng GPL). Vì chỉ chạy lúc build và không phát tán cùng app nên không ảnh hưởng app, nhưng phải ghi vào `licenses.csv`. |

---

## 3. Kiến trúc

```
                    ┌──────────── AudioManager (src/audio/AudioManager.js) ────────────┐
 play(name) ───────▶│ bus SFX     : Howl mỗi khoá, preload nhóm ưu tiên 1              │
 setAmbience(id) ──▶│ bus AMB     : 1 Howl loop                                        │──▶ Howler (Web Audio)
 speak(text,opts) ─▶│ bus VOICE   : file Kokoro (Howl) ─┬─ thiếu file ─▶ speechSynthesis│
                    │ ducking     : VOICE phát → AMB (và MUSIC sau này) −12 dB          │
                    └──────────────────────────────────────────────────────────────────┘
```

- Một instance duy nhất (module singleton), `useSound` và `speak` chỉ là lớp mỏng gọi vào.
- Âm lượng thật của mỗi âm = `volumeKhoá × volumeBus × (muted ? 0 : 1)`. Lưu `localStorage` khoá `cowdi.audio.v1` = `{ sfx: 0.7, amb: 0.3, voice: 1, muted: false }`; chuyển đổi giá trị cũ `cowdi_sound_muted` một lần rồi xoá.
- Ducking (Bible mục 2): khi VOICE bắt đầu → `fade` AMB xuống 25% trong 150 ms; khi VOICE kết thúc/dừng → về mức cũ trong 600 ms. Áp dụng cho cả hai nhánh (file và `speechSynthesis`, bắt `onstart/onend`).
- Mở khoá âm thanh: để Howler tự mở khoá ở lần chạm đầu (mặc định `Howler.autoUnlock = true`). Gỡ `getAudioCtx().resume()` thủ công nếu trùng chức năng.
- Music bus **chưa làm**. Ghi chú trong code: Fog Filter về sau sẽ dùng `Howler.ctx` + `BiquadFilterNode` riêng cho nhạc, không qua `Howler.masterGain` (để không lọc cả SFX).

---

## 4. PR-A1 — AudioManager trên Howler (SFX + ambience)

1. `npm i howler`. Import bản core nếu package hỗ trợ (`howler/dist/howler.core.min.js` [A]), không cần plugin spatial.
2. Tạo `src/audio/AudioManager.js` với API:
   ```js
   play(name)                  // SFX theo khoá
   setAmbience(id | null)      // crossfade 1,5 s
   speak(text, opts) → Promise // mục 5
   stopSpeaking()
   setBusVolume(bus, v), setMuted(b), getSettings()
   ```
3. `useSound.jsx`: giữ API, bên trong gọi `AudioManager.play`.
   - Khoá có file `public/audio/sfx/<khoá>.m4a` → Howl (`html5: false`, `preload` nhóm ưu tiên 1 sau lần chạm đầu, còn lại tải lười lần phát đầu).
   - Khoá chưa có file → **giữ bản tổng hợp cũ** làm dự phòng; riêng `wrong` dự phòng là sine nhẹ, không square (SFX-INTEGRATION bước 6).
   - Gọi `play` liên tục cùng khoá (vd. `click`) → tối đa 4 bản chồng nhau, bản thứ 5 dừng bản cũ nhất.
4. Màn Cài đặt: 2 thanh trượt **Hiệu ứng** và **Giọng đọc** + nút tắt tiếng tổng (thanh **Nhạc** thêm khi có nhạc). Tắt hiệu ứng không tắt giọng đọc.
5. Nhóm Mới học: `tick`/`tickUrgent` không phát (Bible T4), nếu chưa làm.

---

## 5. PR-A2 — Hàm `speak()` thống nhất (Bible T3)

```js
speak(text, {
  lang = 'en',            // 'en' | 'vi'
  rate,                   // mặc định rules.ttsRate của nhóm đang học
  slow = false,           // nút 🐢
  scope,                  // lessonId hoặc 'shared-*' (mục 7.3) — để tra chỉ mục
  onStart, onEnd,
}) → Promise<'file' | 'tts' | 'none'>
```

Thứ tự xử lý:
1. `lang === 'vi'` → `speechSynthesis` `vi-VN` (không có giọng vi-VN thì trả `'none'`, theo F2 FLASHCARD).
2. Bật cờ `voice_files` cho người dùng này (mục 9) **và** khoá có trong chỉ mục của `scope` → phát file qua Howl (`html5: false`).
3. Ngược lại → `speechSynthesis` như hiện tại, giữ `rate`.
4. Gọi `speak` mới khi đang đọc → dừng bản cũ ngay (mọi nhánh). Chỉ một giọng đọc tại một thời điểm.

Thay **mọi** lời gọi `speechSynthesis` trực tiếp ở A1 bằng `speak`. `speakWord`/`stopSpeaking` cũ thành lớp bọc gọi `speak`/`stopSpeaking`, để `useAutoSpeak` (FLASHCARD F1) không phải sửa.

Chọn file theo tốc độ:
- `slow: true` → biến thể `slow` (mục 6.2).
- Còn lại → biến thể có tốc độ gần `rate` nhất trong chỉ mục, chênh ≤ 0,1. Không có → `speechSynthesis`.
- **Không** dùng `Howl.rate()` để đổi tốc độ: Web Audio đổi tốc độ là đổi luôn cao độ, giọng sẽ méo.

---

## 6. PR-A3 — Pipeline dựng giọng (chạy trên máy Sonny)

### 6.1 Chuẩn hoá khoá — `shared/voice-key.js`

```js
export const VOICE_KEY_VERSION = 1;
export function normalizeVoiceText(s) {
  return s.normalize('NFC')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ').trim();          // GIỮ chữ hoa và dấu câu: ảnh hưởng ngữ điệu
}
export async function voiceKey(text, voice, speed) {
  const input = `${VOICE_KEY_VERSION}|${voice}|${speed.toFixed(2)}|${normalizeVoiceText(text)}`;
  // Node: crypto.createHash('sha256'); trình duyệt: crypto.subtle.digest('SHA-256')
  return sha256Hex(input).slice(0, 16);
}
```
Test: cùng đầu vào cho cùng khoá ở Node và trình duyệt (chạy trong `npm test` với 20 mẫu có dấu nháy cong, khoảng trắng kép, chữ có dấu).

### 6.2 Biến thể tốc độ

| Loại văn bản | Biến thể dựng | Tốc độ Kokoro |
|---|---|---|
| Từ / cụm ≤ 4 từ | `normal` + `slow` | `normal` = `ttsRate` của nhóm sở hữu bài (0,80 / 0,85 / 0,95); `slow` = 0,60 |
| Câu (> 4 từ) | `normal` | `ttsRate` của nhóm sở hữu bài |
| Nội dung dùng chung (duel, minigame ngoài bài, câu cửa miệng pet) | `normal` | 0,90 |

Nếu A7 cho thấy `kokoro-js` không có `speed`: dựng ở tốc độ gốc rồi dùng `ffmpeg -af atempo=<speed>` (giữ cao độ). Ghi rõ cách đã dùng trong PR.

### 6.3 Script

`scripts/voice/`:

| File | Việc |
|---|---|
| `collect.mjs` | Đọc các nguồn ở A4, xuất `voice-jobs.json`: `{ scope, text, kind: 'word'|'sentence', speeds: [..] }`. Bỏ chuỗi trùng trong cùng `scope`. Áp `overrides.json` (6.4). |
| `render.mjs` | Với mỗi job × speed: tính `voiceKey`; file đã có thì **bỏ qua** (chạy lại chỉ dựng phần mới). Gọi Kokoro: `KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" })`, `voice` theo D1, lưu WAV tạm. |
| `post.mjs` | `ffmpeg`: cắt im lặng đầu/cuối (ngưỡng −50 dB), thêm 30 ms im lặng ở đầu (tránh mất âm đầu trên Bluetooth), chuẩn hoá −18 LUFS, mono 24 kHz, AAC 32 kbps → `out/voice/<khoá>.m4a`. Ghi thời lượng. |
| `index.mjs` | Ghi chỉ mục theo phạm vi: `out/voice/idx/<scope>.json` = `{ v: 1, voice, items: { "<khoá>": <durationMs> } }`. |
| `qa.mjs` | Tự gắn cờ cần nghe lại: (a) tỉ lệ thời lượng/ký tự lệch > 3σ so với trung bình; (b) file gần như im lặng; (c) văn bản có số, ký hiệu `& % / @ #`, chữ viết tắt (`Mr.`, `e.g.`, `a.m.`), chữ IN HOA toàn bộ. Xuất `qa-report.csv`. |
| `sync.sh` | `rsync` `out/voice/` lên server, thư mục `/audio/voice/` do nginx phục vụ (đường dẫn thật [A] theo cấu hình aaPanel). Không xoá file cũ trên server (bản app cũ đang cache có thể còn cần). |

Lệnh gộp: `npm run voice:build` = collect → render → post → index → qa. `npm run voice:sync` riêng (Sonny chạy tay sau khi nghe QA).

### 6.4 Sửa phát âm — `content/voice/overrides.json` (commit)

```json
{
  "read (past)": { "say": "red" },
  "Mr. Son":     { "say": "Mister Son" },
  "thầy Sơn":    { "skip": true }
}
```
- `say`: văn bản thay thế đưa vào Kokoro; **khoá vẫn tính theo văn bản gốc** để client tra được.
- `skip`: không dựng, client dùng `speechSynthesis`.
- Tên riêng tiếng Việt trong câu tiếng Anh (Cowdi, Cần Thơ, thầy Sơn…) → QA phải nghe kỹ; đọc sai thì thêm `say` gần âm (vd. "Can Taw") hoặc `skip`.

### 6.5 Sổ tài sản

`docs/05-implementation/audio/licenses.csv` thêm dòng (theo mẫu SFX-INTEGRATION mục 2):
```csv
kokoro-82m,Kokoro-82M (hexgrad),https://github.com/hexgrad/kokoro,Apache-2.0 (weights),yes,no,none,build-time only,Sonny,
howler,howler.js,https://github.com/goldfire/howler.js,MIT,yes,no,none,,Sonny,
```
`docs/05-implementation/audio/voice-build-log.csv`: mỗi lần chạy ghi ngày, phiên bản `kokoro-js`, model, `dtype`, voice, số file mới, tổng dung lượng.

---

## 7. PR-A4 — Tải và cache

### 7.1 Service Worker (`src/sw.js`)
Được phép thêm route (ngoại lệ của mục 5 PWA-POLISH-FIX, không đổi phần khác):
- `/audio/voice/idx/` → `StaleWhileRevalidate`.
- `/audio/voice/*.m4a` → `CacheFirst`, cache `cowdi-voice-v1`, `ExpirationPlugin({ maxEntries: 2000, maxAgeSeconds: 60 ngày })`, nhận cả phản hồi `200` (Howler tải qua XHR, không phải range request).
- `/audio/sfx/*.m4a` → `CacheFirst`, cache `cowdi-sfx-v1`.

### 7.2 Tải trước
- Mở bài học → tải chỉ mục `scope` của bài, rồi tải nền các file của **màn đang hiển thị và màn kế tiếp** (không tải cả bài một lúc).
- Đến màn kết quả bài → tải chỉ mục bài kế tiếp.
- `navigator.connection?.saveData === true` → không tải trước, chỉ tải khi bấm.
- Chỉ mục chưa về kịp khi cần đọc → dùng `speechSynthesis` cho lần đó (không chờ).

### 7.3 Phạm vi (`scope`)
`<lessonId>` cho mọi văn bản thuộc bài · `shared-minigame` · `shared-duel` · `shared-pet` (câu cửa miệng) · `shared-story` (dẫn nhập ngoài bài).

---

## 8. PR-A5 — Trang kiểm tra giọng cho admin

Route `/admin/voice`, chỉ `isAdmin` (dùng lại cách chặn của trang admin hiện có).
- Chọn `scope` → bảng: văn bản · loại · tốc độ · nút ▶ file Kokoro · nút ▶ `speechSynthesis` (so sánh) · cờ QA từ `qa-report.csv` · ô đánh dấu **Sai phát âm** + ghi chú.
- Lọc nhanh: "chỉ dòng có cờ QA", "chỉ tên riêng".
- Nút **Xuất JSON** các dòng bị đánh dấu → Sonny dán vào `overrides.json` rồi chạy lại `voice:build` (chỉ các khoá bị đổi được dựng lại vì `say` đổi thì xoá file cũ của khoá đó trong `render.mjs`).
- Không cần API server mới; dữ liệu đánh dấu giữ trong `localStorage` tới khi xuất.

---

## 9. Phát hành dần

Thêm vào `shared/feature-flags.js` (cùng file của STAFF-GATE):
```js
export const STAFF_ONLY_FEATURES = Object.freeze({
  arena: true,
  league: true,
  voice_files: true,   // giọng Kokoro: staff nghe trước; đổi false để mở cho mọi người
});
```
`speak()` kiểm `canUseFeature('voice_files', user)`. Người dùng thường vẫn nghe `speechSynthesis` như hôm nay → bật/tắt không làm vỡ gì.

Thứ tự đề xuất: dựng `scope` của 1 unit nhóm Mới học → staff nghe trên 3 máy (iPhone, Android tầm trung, Android rẻ) → sửa overrides → dựng toàn bộ → mở cờ.

---

## 10. Nghiệm thu

| # | Kiểm tra | Đạt khi |
|---|---|---|
| N1 | `grep -rn "speechSynthesis\|SpeechSynthesisUtterance" src` | Chỉ còn trong `src/audio/` |
| N2 | Tài khoản admin, mở 1 bài đã dựng, DevTools › Network | Giọng đọc tải từ `/audio/voice/*.m4a`, không gọi `speechSynthesis` cho tiếng Anh |
| N3 | Tài khoản thường, cùng bài | Vẫn `speechSynthesis` như cũ, không lỗi console mới |
| N4 | Xoá 1 file `.m4a` trên server rồi bấm loa | Đọc bằng `speechSynthesis`, không toast lỗi |
| N5 | Bấm 🐢 trên flashcard | Phát biến thể `slow`, cao độ giọng không đổi |
| N6 | Chuyển nhanh 5 thẻ flashcard | Chỉ thẻ cuối được đọc (F1 FLASHCARD vẫn đúng) |
| N7 | Bật chế độ máy bay sau khi đã học xong 1 bài | Mở lại bài đó: giọng đọc vẫn phát (từ cache) |
| N8 | iPhone Safari, gạt công tắc im lặng | Ghi lại kết quả. Nếu giọng bị câm: dùng `navigator.audioSession.type = 'playback'` khi trình duyệt hỗ trợ [A], kiểm lại |
| N9 | Âm lượng | Tắt Hiệu ứng → giọng đọc vẫn nghe; ambience tự hạ khi đọc |
| N10 | `npm test` | Test khoá Node = trình duyệt (6.1) và test cũ đều xanh |
| N11 | Dung lượng | Báo cáo: số file, MB tổng, KB trung bình/từ và /câu, thời gian dựng trên máy Sonny |
| N12 | `npm run voice:build` chạy lần 2 không đổi dữ liệu | 0 file mới |

---

## 11. Quyết định — mặc định, Sonny xác nhận hoặc đổi

| # | Nội dung | Mặc định |
|---|---|---|
| D1 | Giọng | `af_heart` (Mỹ, nữ, hạng A theo bảng của kokoro-js). Phương án: `af_bella` (A−). Giọng nam Mỹ cao nhất chỉ hạng C+ (`am_michael`, `am_puck`, `am_fenrir`) → chưa dùng cho thầy Sơn |
| D2 | Tốc độ | Theo `ttsRate` của nhóm sở hữu bài; `slow` = 0,60; nội dung dùng chung 0,90 (mục 6.2) |
| D3 | Lưu file | Không commit git; `rsync` lên server (V6) |
| D4 | Tiếng Việt | Giữ `speechSynthesis` |
| D5 | Kokoro trên điện thoại | Không (V2) |
| D6 | Phát hành | Qua cờ `voice_files`, staff trước (mục 9) |

---

## 12. Báo cáo Gemini phải nộp

1. Kết quả Bước 0 (A1–A8).
2. Danh sách file đã đổi theo từng PR.
3. Số văn bản thu được theo `scope` và theo loại; số bị `skip`.
4. `qa-report.csv`: số dòng bị gắn cờ theo từng lý do.
5. Bảng N1–N12 với kết quả thật.
