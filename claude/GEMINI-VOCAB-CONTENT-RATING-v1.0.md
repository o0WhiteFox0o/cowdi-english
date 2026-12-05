# GEMINI-VOCAB-CONTENT-RATING v1.0: Gắn nhãn độ tuổi cho từ vựng

> 05/12/2026 · Sonny duyệt đề xuất: tách nhóm từ rượu bia (và một số từ hẹn hò) khỏi nội dung mặc định.
> Dữ liệu đo trên nhánh `content/vocab-batch2` (commit `8ecb5d2`). Gemini đối chiếu lại với code hiện tại trước khi sửa.
> Liên quan: `STD-HUMAN-VOICE-v1.0.md` (§6 câu ví dụ), `GEMINI-PRIVACY-PDPL-2025.md`.

---

## 0. Câu lệnh dán cho Gemini

```
Đọc claude/GEMINI-VOCAB-CONTENT-RATING-v1.0.md. Làm đúng thứ tự §5 (B1 → B6), một nhánh feat/vocab-content-rating.
Ràng buộc:
- Không xoá từ nào khỏi dữ liệu. Chỉ thêm trường rating.
- Không thu thập ngày sinh hay tuổi người dùng.
- Mọi nơi đọc từ vựng phải đi qua helper ở shared/content-rating.js. Không tự lọc riêng từng màn.
- Chạy node --test shared/content-rating.test.js phải PASS trước khi push.
- Có chỗ nào trong tài liệu không khớp code thực tế: dừng, báo, không tự đoán.
Push nhánh lên GitHub khi xong để Claude soát.
```

---

## 1. Vấn đề (Fact)

| | Số liệu |
|---|---|
| Từ về rượu bia trong `drinking.js` (subtopic `drinking-more`) | 33 từ, gồm Drunk, Hangover, Vodka, Tequila, Soju, Liquor, Pub, Happy hour, Nightcap… |
| Từ về ngoại tình, hẹn hò người lớn trong `love.js` (subtopic `love-more`) | 10 từ: Affair, Cheat, Unfaithful, Elope, Dating app, Blind date, Flirt, Flirty, Lover, Desire |
| Mô tả chủ đề Đồ uống | "…nước, trà, cà phê, sinh tố, **cocktail**" |
| Nơi đọc từ vựng | `VocabularyPage`, `PracticePage`, `ReviewPage`, `Flashcard`, `useUser` (đếm từ đã biết), `duel-quiz-pool.js` (câu hỏi đấu, server dùng), `AdminImageManager`, các script export |
| Trường tuổi người dùng | Không có. App chỉ có `learnerGroup` (`beginner`, `intermediate`, `exam`) |

Cowdi hướng tới phụ huynh và trẻ em, nên các từ trên không nên hiện mặc định. Người lớn học tiếng Anh vẫn có lúc cần chúng (đi du lịch, đọc thực đơn), nên **ẩn mặc định, không xoá**.

Các từ khác bộ lọc quét ra nhưng **giữ cho mọi người**, vì là từ đời sống bình thường: Knife, Funeral, Blood, Death, Kiss, Ex, Honeymoon, Non-alcoholic, Mocktail, Root beer, Ginger ale, Cheers, Toast, Cork.

*(Thay đổi so với đề xuất trước: Drunk và Hangover chuyển thành từ người lớn, không bỏ hẳn. Bỏ hẳn thì phải xử lý tiến độ học cũ của người đã học hai từ này; gắn nhãn thì không phải làm gì thêm.)*

---

## 2. Quyết định thiết kế (Recommendation)

| # | Quyết định | Lý do |
|---|---|---|
| Q1 | Chỉ có **2 mức**: `all` (mặc định, không cần ghi) và `adult` | Đủ cho nhu cầu hiện tại. Thêm mức 13+ thì phải quản lý thêm một ngưỡng mà chưa có dữ liệu tuổi để dùng |
| Q2 | Nhãn đặt **trên từng từ** (`rating: "adult"`) trong file `src/data/vocab/*.js` | Các file này là nguồn gốc dữ liệu (`vocab-topics.js` chỉ re-export) |
| Q3 | Bật bằng **công tắc tự khai** trong Cài đặt: "Từ vựng người lớn", mặc định **tắt**, bật thì hiện sheet xác nhận 18+ | Không thu thập ngày sinh, nên không phát sinh dữ liệu cá nhân mới (khớp hướng PDPL). Không gắn với `learnerGroup`, vì người lớn có thể học nhóm Mới học |
| Q4 | **Đấu trường và mọi chế độ chơi với người khác không bao giờ dùng từ `adult`**, kể cả khi người chơi đã bật công tắc | Hai người chơi chung một bộ câu hỏi. Không biết người kia đã bật hay chưa |
| Q5 | Tắt công tắc **không xoá** tiến độ học. Từ `adult` chỉ bị ẩn khỏi danh sách, ôn tập, thống kê | Bật lại thì mọi thứ còn nguyên |
| Q6 | Câu ví dụ của từ `all` **không được nhắc tới rượu bia, hẹn hò người lớn** | Tránh lọt nội dung qua đường câu ví dụ (ví dụ "Toast": không viết câu cụng ly rượu) |
| Q7 | Câu ví dụ của từ `adult` viết **trung tính**, không cổ vũ uống rượu; ít nhất một câu mỗi từ rượu bia nói tới an toàn hoặc giới hạn ("Never drive after drinking beer.") | Thêm luật E18 vào STD-HUMAN-VOICE |

---

## 3. Danh sách gắn nhãn `adult`

**drinking.js (33):** Beer, Wine, Cocktail, Champagne, Whiskey, Vodka, Cider, Alcohol, Sober, Drunk, Bar, Pub, Aperitif, Liquor, Rum, Gin, Tequila, Sake, Soju, Beer garden, Draft beer, Lager, Ale, Stout, Wine glass, Shot glass, Corkscrew, Sommelier, Chug, Happy hour, Nightcap, Hangover, Bartender.

**love.js (10):** Affair, Cheat, Unfaithful, Elope, Dating app, Blind date, Flirt, Flirty, Lover, Desire.

Bar và Pub có ở cả `drinking.js` và `public-places.js`: gắn nhãn **cả hai bản ghi** (tổng 45 bản ghi).

**Sửa mô tả chủ đề Đồ uống:** "Từ vựng về đồ uống: nước, trà, cà phê, sinh tố, sữa".

Danh sách này là bản Sonny duyệt. Gemini không tự thêm hay bớt; thấy từ nào đáng bàn thì liệt kê trong báo cáo.

---

## 4. Thiết kế kỹ thuật

### 4.1 Dữ liệu

```js
{
  word: "Beer",
  rating: "adult",          // MỚI. Không có trường này = "all"
  phonetic: "/bɪə(r)/",
  meaning: "Bia",
  ...
}
```

### 4.2 Helper dùng chung: `shared/content-rating.js`

```js
// shared/content-rating.js — dùng cho cả client và server
export const RATING_ADULT = 'adult';

export const isAdultWord = (w) => w?.rating === RATING_ADULT;

/** Lọc cây chủ đề theo quyền xem. Bỏ subtopic/topic rỗng sau khi lọc. Không sửa mảng gốc. */
export function filterTopics(topics, { adult = false } = {}) {
  if (adult) return topics;
  return topics
    .map((t) => ({
      ...t,
      subtopics: t.subtopics
        .map((s) => ({ ...s, words: s.words.filter((w) => !isAdultWord(w)) }))
        .filter((s) => s.words.length > 0),
    }))
    .filter((t) => t.subtopics.length > 0);
}

export const filterWords = (words, { adult = false } = {}) =>
  adult ? words : words.filter((w) => !isAdultWord(w));

/** Đấu trường, bạn bè, mọi chế độ nhiều người: luôn bỏ từ adult. */
export const filterWordsShared = (words) => words.filter((w) => !isAdultWord(w));
```

### 4.3 Cài đặt người dùng (`useUser.jsx`)

- Thêm vào user mặc định: `contentPrefs: { adultVocab: false, adultVocabAt: null }`.
- Hàm `setAdultVocab(on)`: ghi `adultVocab` và `adultVocabAt = Date.now()`.
- Khi gộp local và remote: lấy bản có `adultVocabAt` mới hơn. Không có dấu thời gian thì coi là `false`.
- Thêm `useAdultVocab()` trả về boolean để các màn dùng.

### 4.4 Giao diện Cài đặt

Trong phần Học tập:

| Thành phần | Nội dung |
|---|---|
| Nhãn công tắc | Từ vựng người lớn |
| Dòng phụ | Gồm từ về rượu bia và hẹn hò. Mặc định tắt. |
| Bật → sheet xác nhận | Tiêu đề: "Bật từ vựng người lớn?" · Nội dung: "Chỉ bật nếu bạn từ 18 tuổi trở lên. Thiết bị dùng chung với trẻ em thì nên để tắt." · Nút chính: "Tôi từ 18 tuổi, bật" · Nút phụ: "Để tắt" |
| Tắt | Tắt ngay, không cần xác nhận |

Lời theo `STD-HUMAN-VOICE` §5 (không "nhé", không "!"). Sheet theo công thức R2 của `GEMINI-UI-APPLE-FEEL-v1.0.md` nếu đã có, chưa có thì dùng modal hiện tại.

### 4.5 Từng nơi đọc từ vựng

| Nơi | Thay đổi |
|---|---|
| `VocabularyPage.jsx` | Dùng `filterTopics(VOCAB_TOPICS, { adult })`. Số từ của chủ đề và subtopic tính trên danh sách đã lọc. Ô tìm kiếm cũng lọc |
| `PracticePage.jsx`, `ReviewPage.jsx`, `Flashcard.jsx` | Dùng `filterWords`. Từ `adult` đang nằm trong hàng ôn tập thì bỏ qua khi công tắc tắt; không xoá khỏi tiến độ |
| `useUser.jsx` (đếm từ đã biết, % tiến độ, thành tích) | Chỉ tính trên từ đang hiện. Lưu tiến độ vẫn lưu đủ |
| `duel-quiz-pool.js` | Trong `buildVocabTopicsQuestions()`, lọc `filterWordsShared(sub.words)` ngay ở vòng gom `allWords`, để từ `adult` không thành câu hỏi và cũng không thành đáp án nhiễu |
| Mini game chơi với bản sao bạn bè, Gacha, nhiệm vụ | Gemini grep mọi chỗ còn lại dùng `VOCAB_TOPICS` / `getAllTopicWords`; chế độ nhiều người dùng `filterWordsShared`, chế độ một người dùng `filterWords` |
| `AdminImageManager.jsx` | Hiện tất cả, kèm nhãn chữ "18+" cạnh từ `adult` |
| `scripts/export-flashcards.mjs`, `build-dict-pack.mjs` | Thêm cờ `--include-adult` (mặc định không) |
| Từ điển tra cứu trong app (nếu có) | Từ `adult` vẫn tra được, nhưng chỉ hiện nghĩa, không hiện câu ví dụ khi công tắc tắt |

---

## 5. Thứ tự làm

| Bước | Việc | Nghiệm thu |
|---|---|---|
| B1 | Tạo `shared/content-rating.js` + `shared/content-rating.test.js` (§6). Test lúc này FAIL ở R1 | Test chạy được |
| B2 | Gắn `rating: "adult"` cho 43 từ ở §3, sửa mô tả chủ đề Đồ uống | R1 PASS |
| B3 | Rà câu ví dụ: từ `all` có nhắc rượu bia/hẹn hò thì viết lại (Q6); từ `adult` viết lại theo Q7. Claude đã chạy thử R2 trên nhánh `content/vocab-batch2`: 15 câu cần viết lại, đều ở `drinking.js`, gồm cả trường `example` cũ và mảng `examples` của các từ Light, Hard, Dark, Cork, Tumbler, Can, Cold, Taste, Foam, Shake (ví dụ "Hard liquor.", "Light beer.", "The champagne cork popped…") | R2 PASS. Gửi bảng: mọi câu đã sửa (cũ / mới) |
| B4 | Thêm `contentPrefs` + màn Cài đặt (§4.3, §4.4) | Bật/tắt, đăng xuất, đăng nhập lại trên máy khác: giá trị giữ đúng |
| B5 | Nối helper vào mọi nơi ở §4.5 | R3–R5 PASS. Thử tay: tắt công tắc → chủ đề Đồ uống hiện 125 từ; bật → 158 |
| B6 | Cập nhật `STD-HUMAN-VOICE-v1.0.md` §6 thêm E18 (nội dung Q6, Q7) | |

---

## 6. Test: `shared/content-rating.test.js`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB_TOPICS } from '../src/data/vocab-topics.js';
import { filterTopics, filterWordsShared, isAdultWord } from './content-rating.js';

const all = VOCAB_TOPICS.flatMap((t) => t.subtopics.flatMap((s) => s.words.map((w) => ({ ...w, topic: t.id }))));

// Danh sách Sonny đã duyệt (§3). Sửa danh sách = sửa ở đây VÀ trong dữ liệu.
const ADULT = new Set([
  'Beer','Wine','Cocktail','Champagne','Whiskey','Vodka','Cider','Alcohol','Sober','Drunk','Bar','Pub',
  'Aperitif','Liquor','Rum','Gin','Tequila','Sake','Soju','Beer garden','Draft beer','Lager','Ale','Stout',
  'Wine glass','Shot glass','Corkscrew','Sommelier','Chug','Happy hour','Nightcap','Hangover','Bartender',
  'Affair','Cheat','Unfaithful','Elope','Dating app','Blind date','Flirt','Flirty','Lover','Desire',
]);
// Cụm an toàn được bỏ ra trước khi quét (đồ uống không cồn)
const SAFE = /\b(root beer|ginger ale|non-alcoholic|no alcohol|zero alcohol|alcohol-free)\b/gi;
const SENSITIVE = /\b(beer|wine|cocktail|champagne|whiske?y|vodka|cider|alcohol|drunk|liquor|rum|tequila|soju|sake|lager|ale|stout|pub|hangover|happy hour|nightcap|bartender|affair|cheat(ed|ing)?|unfaithful|flirt\w*|lover|dating app|blind date)\b/i;

test('R1: đúng danh sách từ adult, không thừa không thiếu', () => {
  const tagged = new Set(all.filter(isAdultWord).map((w) => w.word));
  assert.deepEqual([...ADULT].filter((w) => !tagged.has(w)), [], 'Thiếu nhãn');
  assert.deepEqual([...tagged].filter((w) => !ADULT.has(w)), [], 'Thừa nhãn');
});

test('R2: câu ví dụ của từ "all" không nhắc rượu bia, hẹn hò người lớn', () => {
  const bad = [];
  for (const w of all.filter((x) => !isAdultWord(x))) {
    for (const e of [w.example, ...(w.examples || []).map((x) => x.en)]) {
      if (e && SENSITIVE.test(e.replace(SAFE, ''))) bad.push(`${w.topic}/${w.word}: ${e}`);
    }
  }
  assert.deepEqual(bad, [], bad.join('\n'));
});

test('R3: filterTopics(adult:false) không còn từ adult, không còn subtopic rỗng', () => {
  const f = filterTopics(VOCAB_TOPICS, { adult: false });
  const words = f.flatMap((t) => t.subtopics.flatMap((s) => s.words));
  assert.equal(words.filter(isAdultWord).length, 0);
  assert.ok(f.every((t) => t.subtopics.every((s) => s.words.length > 0)));
  assert.equal(filterTopics(VOCAB_TOPICS, { adult: true }), VOCAB_TOPICS);
});

test('R4: kho câu hỏi đấu không chứa từ adult, kể cả làm đáp án nhiễu', async () => {
  const { getDuelQuizPool } = await import('../src/data/quiz/duel-quiz-pool.js');
  const questions = getDuelQuizPool();
  assert.ok(questions.length > 0);
  const banned = new Set(all.filter(isAdultWord).flatMap((w) => [w.word, w.meaning]).map((x) => String(x).toLowerCase()));
  const strings = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
  const bad = questions.filter((q) => strings(q).some((x) => banned.has(x.trim().toLowerCase())));
  assert.deepEqual(bad.slice(0, 5).map((q) => JSON.stringify(q)), []);
});

test('R5: không bài học nào có từ adult trong phần từ vựng', async () => {
  const { ALL_LESSONS } = await import('../src/data/lessons/index.js');
  const bad = ALL_LESSONS.flatMap((l) => (l.vocabulary || []).filter((v) => ADULT.has(v.word)).map((v) => `${l.id}: ${v.word}`));
  assert.deepEqual(bad, []);
});

test('R6: filterWordsShared luôn bỏ từ adult', () => {
  assert.equal(filterWordsShared(all).filter(isAdultWord).length, 0);
});
```

R4 kiểm cả đáp án nhiễu: `buildVocabTopicsQuestions()` lấy nghĩa của các từ cùng subtopic làm đáp án sai, nên phải lọc `filterWordsShared` **ngay khi gom `allWords`**, không phải lọc câu hỏi sau khi sinh.

---

## 7. Ngoài phạm vi (ghi lại để quyết sau)

- **Cả chủ đề Tình yêu với trẻ nhỏ.** Sau khi gắn nhãn 10 từ, phần còn lại của `love.js` (Crush, Boyfriend, Kiss, Break up, Divorced…) vẫn hiện cho mọi người. Nếu Sonny muốn ẩn cả chủ đề với nhóm `beginner`, thì làm thêm một nhãn cấp chủ đề. Chưa làm trong bản này.
- **Thiết bị dùng chung.** Công tắc lưu theo tài khoản. Phụ huynh bật trên tài khoản của con thì con sẽ thấy. Bản này chỉ nhắc trong sheet xác nhận, không khoá bằng mật khẩu.
