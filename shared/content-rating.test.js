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
  const low = (x) => String(x).trim().toLowerCase();
  // Nghĩa trùng với một từ "all" (vd "Khao khát" = Desire nhưng cũng = Longing, Yearn) thì được phép
  const allMeanings = new Set(all.filter((w) => !isAdultWord(w)).map((w) => low(w.meaning)));
  const banned = new Set(all.filter(isAdultWord).flatMap((w) => [low(w.word), ...(allMeanings.has(low(w.meaning)) ? [] : [low(w.meaning)])]));
  const strings = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
  const bad = questions.filter((q) => strings(q).some((x) => banned.has(low(x))));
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
