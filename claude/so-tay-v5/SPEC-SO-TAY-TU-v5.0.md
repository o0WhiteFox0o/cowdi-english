# SPEC — Sổ tay từ v5.0 (bản gộp)

Ngày: 13/12/2026 · Người duyệt: Sonny · Soạn cho Gemini (Antigravity) trên repo `o0WhiteFox0o/cowdi-english` (commit `0afdaf3`).

**Bản này gộp và THAY THẾ** `GEMINI-SO-TAY-TU-v4.0` → `v4.4`. Gemini **không cần đọc** các bản v4.x; chỗ nào v4.x khác bản này thì làm theo bản này.
**Vẫn giữ** (không nhắc lại ở đây): `v3.0` §2.4–2.5 khung màn dò và thưởng Sữa · `v3.3-PET` (ôn cùng pet, câu thoại pet, điểm kỹ năng) · `STD-HUMAN-VOICE-v1.0` · `GEMINI-UI-APPLE-FEEL-v1.0` · `GEMINI-PRIVACY-PDPL-2025`.
**Bản vẽ:** `design/` trong gói này (mở bằng trình soạn Design) và canvas https://claude.ai/artifact/4j7K1QXwHWqESAuD9NiaN2

---

## 0. Ý tưởng trong 5 dòng

1. Sổ tay là **lưới tranh**: mỗi từ là một ô tranh thẻ Cowdi + từ tiếng Anh. Nhìn tranh là nhớ.
2. Chỉ có **2 nhãn**: **Đã nhớ** (gặp 3 ngày khác nhau, hoặc ôn đúng 2 lần ở 2 ngày) và **Có thể quên** (làm sai khi ôn).
3. Từ dễ không làm phiền: người học nhóm Trung bình / Luyện thi gặp từ **Cơ bản** thì tự vào Đã nhớ.
4. **Quét sách**: chụp trang từ vựng trong sách giáo khoa → máy đọc chữ ngay trên điện thoại → lưu thành một trang trong sổ → ôn ngay.
5. Ảnh chụp không bao giờ rời máy.

---

## 1. Công thức (thay v3.2 §1)

| Sự kiện | Kết quả |
|---|---|
| Gặp từ (bài học, tra web bằng Cowdi Dict, quét thẻ QR, **quét sách**) | `seenCount + 1`, **mỗi ngày tối đa 1 lần** |
| `seenCount ≥ 3` | **Đã nhớ** |
| Ôn **đúng** | `correctCount + 1`, mỗi ngày tối đa 1 lần, không tính ngày gặp đầu. `mayForget = false` |
| `correctCount ≥ 2` | **Đã nhớ** |
| Ôn **sai** (kể cả từ Đã nhớ) | `seenCount = 1`, `correctCount = 0`, **`mayForget = true`** → nhãn **Có thể quên** |
| Người học `intermediate` / `exam` gặp lần đầu từ **bậc Cơ bản** (§2) | Đã nhớ ngay, `rememberedBy = 'level'` |
| Không gặp lại lâu | **Không có gì xảy ra**. Bỏ hẳn luật 14 ngày |

Giao diện chỉ hiện 2 nhãn: ✓ **Đã nhớ** và **Có thể quên**. Từ còn lại không có chữ gì (trong dữ liệu vẫn là `seen`). **Không có nhãn "Sắp nhớ"** ở bất kỳ đâu.

### 1.1 `shared/notebook-core.js`

| Sửa | Chi tiết |
|---|---|
| `SEEN_REMEMBER_THRESHOLD` | `5` → `3`. Sửa chú thích dòng 78, 141 |
| Trường mới `mayForget: boolean` | `recordQuiz(…, false)` → `true`; `recordQuiz(…, true)` → `false`; `recordSeen` **không** đụng tới |
| Trường mới `rememberedBy: 'seen' \| 'quiz' \| 'level' \| null` | Gán khi `justRemembered` trong `recordSeen` (`'seen'`) và `recordQuiz` (`'quiz'`) |
| `isWordMayForget(entry, _today)` | `return Boolean(entry?.mayForget)`. Giữ tham số thứ 2 để không vỡ chỗ gọi |
| `normalizeEntry` | Thêm 2 trường mới (mặc định `false` / `null`). Từ đang Đã nhớ mà `rememberedAt` rỗng → đặt ngày hôm nay, `rememberedBy: 'seen'` |
| `mergeNotebookState` | `mayForget` lấy theo bản có `lastQuizAt` muộn hơn; `rememberedBy` theo bản thắng `status` |
| Hàm mới `rememberByLevel(state, word, today, meta)` | Chỉ khi entry **chưa có**: tạo `seenCount 1`, `status 'remembered'`, `rememberedAt today`, `rememberedBy 'level'` |
| `cleanSource` / `NOTEBOOK_SOURCES` | Thêm `'book'` |

### 1.2 Chỗ hiển thị "x/5" viết cứng → đọc hằng số
`src/features/notebook/MonthDetailView.jsx:138` · `src/components/learn/CowdiWordCard.jsx:250` · `src/features/card/WordCardPage.jsx:448, 451` · chú thích `notebookStore.js:186, 253`, `server/routes/dictSync.js:33`. Sau khi sửa: `grep -rn "/5" src shared server` không còn chỗ nào nói về sổ tay.

### 1.3 Gọi `rememberByLevel` — `markLessonCompleted` (`src/hooks/useUser.jsx`)
```
for word in lesson.vocabulary:
  if (['intermediate','exam'].includes(userData.learnerGroup)
      && wordTier(key).tier === 1 && !notebook.entries[key])
        rememberByLevel(...)
  else  recordSeen(..., 'lesson')
```

### 1.4 Chuyển dữ liệu cũ — chạy 1 lần, cờ `notebookV5Migrated`, idempotent
1. `mayForget = (lastResult === false)`.
2. Từ có `seenCount` 3–4 tự thành Đã nhớ nhờ ngưỡng mới; điền `rememberedAt` như §1.1.
3. Nhóm `intermediate` / `exam`: từ đang Đã gặp, `correctCount === 0`, `lastResult !== false`, và `wordTier(key).tier === 1` → Đã nhớ, `rememberedBy 'level'`.
4. Đổi nhóm học từ `beginner` sang nhóm khác → chạy lại bước 3 (xoá cờ riêng `notebookLevelApplied`).
5. Nhiều từ vượt mốc cùng lúc: ghi hết vào `milestonesReached`, pet **ăn mừng 1 lần** (mốc cao nhất) ở lần mở sổ kế tiếp.

### 1.5 Thông báo tuần — `server/jobs/forget-reminder.js`
`MIN_MAY_FORGET_WORDS` `3` → `1`. Đếm bằng `isWordMayForget` mới. Nội dung: "Có {n} từ bạn làm chưa đúng. Bạn hãy ôn lại cùng {pet}." Giữ Chủ nhật 19:00, tối đa 1 lần/tuần, công tắc tắt.

### 1.6 Nút Ôn cùng {pet}
Lấy tối đa 10 từ theo thứ tự: Có thể quên → không nhãn có `lastSeenDay` cũ nhất. Không có từ nào → nút đổi thành "Ôn lại từ đã nhớ" (10 từ Đã nhớ ngẫu nhiên).

---

## 2. Trình độ — `shared/word-tier.js` (mới, có test)

```js
export const TIERS = [
  { id: 1, vi: 'Cơ bản',    cefr: ['A1'] },
  { id: 2, vi: 'Sơ cấp',    cefr: ['A2'] },
  { id: 3, vi: 'Trung cấp', cefr: ['B1'] },
  { id: 4, vi: 'Trung cao', cefr: ['B2'] },
  { id: 5, vi: 'Nâng cao',  cefr: ['C1', 'C2'] },
];
export function wordTier(wordKey) // → { tier: 1..5|null, cefr: string|null }
```
Lấy **bậc thấp nhất** trong mọi bài chứa từ:
1. Bài có `cefrLevel` → theo bảng.
2. Bài chỉ có `level` → `starter`, `beginner` = 1 · `elementary` = 2 · `intermediate` = 3 · `upper-intermediate` = 4 · `advanced` = 5.
3. Từ chủ đề có trình độ trong `src/data/vocab/levels/<topic>.js` (PR 5) → theo CEFR.
4. Không có → `null` ("Chưa xếp trình độ").

Dựng bản đồ một lần (memo). Số liệu đo 11/12: 948 từ bài học có CEFR, 1.113 từ chỉ có `level`, 1.655 từ chủ đề chưa có trình độ.

Test: từ chỉ ở bài A1 → 1 · từ ở bài A1 và bài advanced → 1 · bài beginner không có `cefrLevel` → 1 · không ở đâu → null.

---

## 3. Giao diện

Phông, màu, nền giấy kẻ ô giữ như app hiện tại (Itim tiêu đề, Mali nội dung, xanh `#58a700`, chữ `#1f3319`, cam Có thể quên `#7a3d06` trên `#fff3dc`, viền `#f0b44c`). Không emoji trên giao diện; biểu tượng dùng SVG nét.

### 3.1 Bìa sổ — `NotebookPage.jsx` (bìa và kho từ là **một màn**) · artboard `design/Main.dc.html`

```
┌──────────────────────────────────┐
│ Sổ tay từ                    (🔍)│
│ ┌──────────────────────────────┐ │
│ │ (pet)  [18 Đã nhớ][2 Có thể quên]│
│ │ [Ôn cùng Bamboo] [📷 Quét sách]│ │
│ └──────────────────────────────┘ │
│ Có thể quên        làm chưa đúng │
│ [tranh][tranh]                   │
│ Tiếng Anh 3 · Unit 5   6 từ      │
│ [tranh✓][tranh✓][tranh]          │
│ [tranh][tranh✓][tranh]           │
│ Cơ bản            12 từ · nhớ hết│
└──────────────────────────────────┘
```

- Thẻ đầu: pet nhỏ, 2 ô số, 2 nút cao bằng nhau (≥ 50 px). Pet nói 1 câu khi vào màn (giữ `notebook_enter` của v3.3; bỏ biến `{nextMilestone}` ra khỏi câu nếu cần cho gọn).
- **Lưới tranh 3 cột**, chia nhóm theo thứ tự, mỗi từ chỉ ở **một** nhóm (nhóm đầu tiên khớp):
  1. **Có thể quên** — chỉ hiện khi có. Ô viền cam 2 px.
  2. **Mỗi trang sách đã quét** (§4), trang mới nhất trước. Tiêu đề = tên trang; dòng phụ "quét từ sách · {n} từ".
  3. **Các bậc trình độ** (§2) từ dễ đến khó, rồi **Chưa xếp trình độ**. Bậc đã nhớ hết: chỉ hiện dòng tiêu đề "Cơ bản · 12 từ · nhớ hết", chạm mới mở.
- Ô từ: tranh 76×76 · từ tiếng Anh (14 px, đậm) · huy hiệu ✓ tròn xanh 20 px góc trên phải khi Đã nhớ. **Không** hiện nghĩa, chấm tiến độ, nguồn.
- Mỗi nhóm hiện tối đa 6 ô; còn nữa thì ô thứ 6 là "+{n}", chạm mở cả nhóm (cùng màn, cuộn xuống).
- Kính lúp → ô tìm kiếm trượt xuống: khớp tiếng Anh hoặc tiếng Việt **không dấu** (`normalize('NFD')` bỏ dấu), khớp đầu từ trước. Kết quả hiện bằng cùng lưới tranh.
- Sổ trống: "Sổ tay của bạn chưa có từ nào. Bạn hãy học một bài hoặc quét một trang sách." + 2 nút.
- **Bỏ** khỏi màn: danh sách theo tháng, thanh mốc, hàng "Mới gặp gần đây", chip lọc, tab cách xem. `MonthDetailView.jsx` chuyển vào `src/features/notebook/legacy/`; route cũ chuyển về `/notebook`.

### 3.2 Thẻ từ — `WordDetailSheet.jsx` (mới) · artboard `design/TheTu.dc.html`

Sheet trượt lên (mobile), hộp giữa (desktop). Vuốt ngang / phím ← → sang từ trước / sau **trong cùng nhóm**.

Từ trên xuống, **không cuộn** ở 390×844:
1. Tranh 250×250 trên nền nhạt.
2. Từ (Itim 44 px) · phiên âm · nghĩa (Itim 24 px).
3. **Nghe** · **Chậm** (nút ≥ 44 px).
4. **Một** câu ví dụ + câu dịch (lấy `examples[0]` của từ Cowdi; từ web lấy `context_sentence`, tô đậm từ).
5. **Một** dòng trạng thái:
   - Có thể quên (nền cam): "Có thể quên · Lượt ôn {dd/mm} bạn chọn chưa đúng. {nguồn}."
   - Đã nhớ: "Đã nhớ từ {dd/mm}. {nguồn}."
   - Không nhãn: "Gặp {seenCount}/3 ngày. {nguồn}."
   - `{nguồn}`: tên trang sách đã quét · "Bài {tên unit}" · tên miền web — lấy **một**, gần nhất.
6. Nút chính **Ôn từ này cùng {pet}**: 1 câu "Nghe → chọn nghĩa" (v3.3 §2.2). Gọi `recordQuiz`. **Không** cộng Sữa, **không** cộng điểm kỹ năng pet.
7. Chữ nhỏ **Xem thêm** ở cuối: mở nghĩa khác, mẹo nhớ, từ liên quan, các bài có từ này. Mặc định đóng.

Từ web có nút **Xoá khỏi sổ** trong phần Xem thêm (giữ v3.0 §4.3).

### 3.3 Tranh cho từng từ — `src/features/notebook/wordImage.js` (hàm thuần, có test)
`getWordImage(key) → { kind: 'card'|'illustration'|'mindmap'|'letter', src?, letter? }`, theo thứ tự:
1. `shared/card-keys.json`: mục có `hasArt: true` → `/cards/${artPath}@sm.webp` (hiện có **260** tranh, đang tăng).
2. `illustration` của từ trong bài học / chủ đề, **nếu là đường dẫn ảnh** (bỏ qua emoji).
3. Tranh nhánh sơ đồ chủ đề (`/image/mindmap/<topic>/<branch>.webp`) nếu từ thuộc một nhánh đã có tranh.
4. Ô chữ: nền `#eef3ea`, chữ cái đầu viết hoa, Itim.
- Ảnh `loading="lazy"`, `decoding="async"`, khung cố định để không giật bố cục.
- Script `scripts/report-missing-art.mjs`: liệt kê từ trong bài học / chủ đề chưa có tranh, sắp theo số bài chứa từ, ghi ra `docs/art/MISSING-CARD-ART.md` để Sonny ưu tiên vẽ.

### 3.4 Dữ liệu chi tiết — `src/features/notebook/wordDetail.js` (hàm thuần, có test)
`getWordDetail(key, { savedWeb }) → { word, phonetic, meaning, altMeanings[], examples[], memoryTip, related[], tier, lessons[≤3], web: {domain, context} | null, book: {pageId, title} | null }`.
- Ưu tiên: `ALL_LESSONS` → `VOCAB_TOPICS` → bản ghi `user_saved_words`. Nghĩa chính luôn là nghĩa Cowdi nếu có.
- Sửa `wordMapHelper.getCowdiWordMap()` giữ thêm `phonetic, examples, example, exampleVi, memoryTip, related, lessonIds[]`. Vẫn memo một lần.

---

## 4. Quét sách

### 4.1 Luồng · artboard `design/QuetSach.dc.html`, `design/KetQuaQuet.dc.html`
1. Bìa → **Quét sách** → màn máy ảnh (route `/notebook/scan`). Lần đầu: xin quyền máy ảnh và tải bộ đọc chữ, hiện "Đang chuẩn bị… {phần trăm}".
2. Khung ngắm 4 góc trên nền tối. Mỗi 800 ms đọc thử một khung hình nhỏ (cạnh dài 800 px), hiện "Thấy {n} từ · Bạn hãy giữ máy yên rồi chụp". Không vẽ khung lên chữ.
3. Nút chụp (76 px) hoặc **Chọn ảnh có sẵn** (`<input type="file" accept="image/*">`) → đọc ảnh đầy đủ → màn **Từ quét được**.
4. Màn kết quả:
   - Tiêu đề "Tìm thấy {n} từ".
   - Ô **Tên trang trong sổ**: gợi ý từ dòng chứa `Unit \d+` / `Lesson \d+` nếu đọc được; không có thì "Trang sách {dd/mm}". Có danh sách gợi ý tên trang đã quét trước (để gộp).
   - Lưới tranh 3 cột, ô **đã chọn** viền xanh + dấu ✓; chạm để bỏ (mờ 50 %). Từ đã có trong sổ ghi "đã có trong sổ".
   - Từ **không có trong kho Cowdi**: ô chữ, ghi "nghĩa tham khảo", mặc định **không chọn**.
   - Nút chính **Lưu {n} từ và ôn ngay** → lưu rồi mở lượt ôn cùng pet với đúng các từ đó. Nút phụ **Chỉ lưu, ôn sau**.
   - Dòng nhỏ: "Ảnh chụp không được lưu lại, chỉ lưu danh sách từ."
5. Không đọc được từ nào: "Mình chưa đọc được chữ. Bạn hãy chụp gần hơn và đủ sáng." + **Chụp lại**.

### 4.2 Đọc chữ — `src/features/notebook/scan/`
- `ocr.js`: **Tesseract.js v5** (Apache-2.0). Ngôn ngữ `eng`. Tự host `corePath`, `workerPath`, `langPath` trong `public/ocr/` (không dùng CDN mặc định). Import động khi mở màn quét; worker tạo 1 lần và giữ trong phiên, `terminate()` khi rời màn.
- Tiền xử lý: thu cạnh dài 1600 px, chuyển xám, tăng tương phản nhẹ (canvas 2D).
- `extractWords.js` (hàm thuần, có test):
  1. Tách token chữ cái, bỏ < 2 ký tự, bỏ số, chữ thường.
  2. Ghép cụm 2–3 từ nếu cụm có trong kho Cowdi ("thank you", "ice cream").
  3. Đưa về dạng gốc bằng `lemmatizer.js` — **chuyển** `extension/src/shared/lemmatizer.js` sang `shared/lemmatizer.js`, extension import lại từ đó.
  4. Bỏ `SCAN_STOPWORDS`: từ chức năng (a, an, the, and, or, is, are, it, this, that…) và chữ hướng dẫn trong sách (look, listen, repeat, point, say, read, write, match, circle, tick, unit, lesson, page, activity…).
  5. Khử trùng, giữ thứ tự xuất hiện, tối đa **40** từ.
  6. Gắn cờ `known` nếu có trong kho Cowdi (`getCowdiWordMap`).
- Mục tiêu: ≤ 4 giây từ lúc chụp tới màn kết quả trên điện thoại tầm trung (không tính lần tải đầu).

### 4.3 Lưu
- Mỗi từ chọn: `recordSeen(word, today, 'book')`.
- `userData.bookPages`: `[{ id: 'book-<slug>', title, createdAt, updatedAt, words: [] }]`, tối đa 50 trang, thêm vào whitelist `PUT /api/progress` và hàm merge (gộp `words` theo hợp, `updatedAt` muộn hơn thắng `title`).
- Cùng tên trang (so sánh không dấu, không phân biệt hoa thường) → **gộp** vào trang cũ.
- Từ đã có trong sổ vẫn thêm vào `words` của trang; không tạo entry thứ hai.
- Từ "nghĩa tham khảo" được chọn: lưu không nghĩa; Thẻ từ hiện "Chưa có nghĩa trong Cowdi". (Tra nghĩa tự động để sau.)

### 4.4 Quyền riêng tư
- Ảnh chỉ nằm trong bộ nhớ (canvas / `ImageBitmap`) lúc đọc, giải phóng ngay. Không gửi mạng, không IndexedDB, không Cache Storage.
- Chữ đọc được chỉ giữ danh sách từ người dùng chọn.
- Cập nhật trang Quyền riêng tư: thêm 1 dòng về Quét sách.

---

## 5. Cowdi Dict lưu đủ nội dung popup (ưu tiên thấp)
- Cột mới `user_saved_words.detail_json JSON NULL` (migration `server/db/migrate-saved-words-detail.sql`).
- `POST /api/dict/saved` nhận `detail: { alt[≤5], defs[≤4]{pos,vi,example}, cowdi{topicVi,tip,example,exampleVi}|null, v:1 }`; bỏ HTML, tổng ≤ 4 KB (quá thì bỏ `defs[].example`, rồi cắt `defs`); sai cấu trúc thì bỏ `detail`, vẫn lưu từ. Upsert chỉ ghi đè khi bản mới không rỗng. `GET` trả `detail` đã parse.
- Extension gửi `detail` từ đúng kết quả popup; tra lại từ đã lưu thì gửi lại. Tăng `version`.
- Thẻ từ hiện các nghĩa này trong **Xem thêm**, dưới nhãn "Nghĩa tham khảo". Nghĩa chính vẫn ưu tiên Cowdi.
- Không cộng Sữa / Gem.

---

## 6. Gắn trình độ cho từ chủ đề (dữ liệu, theo lô)
- File `src/data/vocab/levels/<topic>.js`: `export const <TOPIC>_LEVELS = { 'dog': 'A1', … }`. Không sửa `src/data/vocab/<topic>.js` (file sinh tự động).
- Một chủ đề mỗi lô, theo thứ tự: Human, Eating, House, Animals, Nature, Numbers, Holidays, Sports, Transportation, Drinking, Public places, Countries. Ghi `claude/WORKLOG-VOCAB.md`.
- Căn cứ: độ thông dụng và sách tiếng Anh tiểu học / THCS Việt Nam. Được tra English Vocabulary Profile để đối chiếu, **không chép** danh sách vào repo.
- Mỗi lô nộp bảng đếm theo CEFR + 10 từ mẫu mỗi bậc để Claude duyệt trước khi merge.
- Test: mọi khoá có trong chủ đề tương ứng; giá trị thuộc A1–C2.

---

## 7. Tiêu chí nghiệm thu

**PR 1 — Công thức**
1. Tra "harvest" 3 ngày khác nhau → Đã nhớ; 3 lần trong 1 ngày → vẫn chưa.
2. Ôn sai "tiger" → Có thể quên, `seenCount 1`. Ôn đúng hôm sau → mất nhãn. Đúng thêm ngày khác → Đã nhớ.
3. Từ Đã nhớ, 60 ngày không gặp → **không** có nhãn.
4. Ôn sai từ Đã nhớ → Có thể quên; số Đã nhớ giảm 1; mốc đã đạt vẫn giữ.
5. `intermediate` học xong bài Greetings lần đầu → Hello, Yes, No là Đã nhớ (`rememberedBy 'level'`). `beginner` → không.
6. Tài khoản cũ có từ 3/5, 4/5 → Đã nhớ sau cập nhật, pet ăn mừng mốc đúng 1 lần.
7. `grep -rn "Sắp nhớ\|/5" src shared server` không còn kết quả liên quan sổ tay.
8. Thông báo tuần gửi khi có ≥ 1 từ Có thể quên.
9. Test `notebook-core` (2 trường mới, `rememberByLevel`, chuyển dữ liệu) và `word-tier` qua.

**PR 2 — Giao diện**
10. Bìa 390×844: thẻ đầu (2 số + 2 nút) và ≥ 1 hàng tranh hiện trong màn đầu.
11. Từ có `hasArt` hiện tranh thẻ; từ không có tranh hiện ô chữ; không emoji nào trên màn.
12. Một từ chỉ xuất hiện ở một nhóm.
13. Thẻ từ: tranh, từ, nghĩa, Nghe/Chậm, ví dụ, trạng thái, nút ôn hiện đủ, không cuộn ở 390×844.
14. Gõ "con ho" (không dấu) → ra "tiger". Gõ "ti" → "tiger" đứng trước các từ chỉ chứa "ti" ở giữa (ví dụ "practice").
15. "Ôn từ này": Sữa và điểm kỹ năng pet không đổi.
16. `ui-feel-lint` và test giọng văn qua.

**PR 3 — Quét sách**
17. Ảnh mẫu `tests/fixtures/scan/unit5-animals.jpg` (Gemini chụp một trang sách thật, chữ in) → tìm được ≥ 5/6 từ in đậm; gợi ý tên "Unit 5".
18. "look", "listen", "repeat" không có trong kết quả.
19. DevTools Network khi quét: không request nào mang ảnh; không file nào ghi vào IndexedDB / Cache Storage ngoài dữ liệu `eng` của Tesseract.
20. Bundle chính tăng ≤ 20 KB; Tesseract chỉ tải khi mở Quét sách.
21. Lưu 6 từ → bìa có nhóm trang sách với đúng 6 tranh. Quét lại cùng tên → không tạo nhóm thứ hai.
22. Test `extractWords` (ghép cụm, lemma, stopword, giới hạn 40) qua.

**PR 4 — Cowdi Dict**: như v4.0 cũ — `detail` 10 KB bị cắt ≤ 4 KB; `<script>` bị bỏ; bản ghi cũ không có `detail` không lỗi.

**PR 5 — Trình độ từ chủ đề**: test file levels qua; mỗi lô có bảng duyệt.

Mọi PR: `node --test` và `npm run build` qua.

---

## 8. Giả định (làm theo mặc định, ghi trong PR)
- G1: Từ không nhãn để lâu không bị nhắc. Chỉ làm sai mới bị nhắc.
- G2: Quét sách đọc chữ in. Chữ viết tay chưa hỗ trợ.
- G3: Chưa làm danh mục sách giáo khoa có sẵn (chọn sách → chọn unit).
- G4: Bản vẽ dùng số liệu mẫu (18 Đã nhớ, 2 Có thể quên…), không phải dữ liệu thật.
