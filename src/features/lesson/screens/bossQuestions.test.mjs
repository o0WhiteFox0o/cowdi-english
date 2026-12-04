/**
 * Bộ kiểm thử tự động cho sửa lỗi câu hỏi Boss nhảy/lặp & PRNG có seed (L1, L2, L3).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_LESSONS } from '../../../data/lessons/index.js';
import { generateQuizFromLesson } from '../../../utils/quiz-gen.js';
import { createRng } from './seededRandom.js';
import { buildBossQuestions } from './friendly/friendlyLogic.js';

const SAMPLE_LESSON =
  ALL_LESSONS.find(
    (l) =>
      Array.isArray(l.vocabulary) &&
      l.vocabulary.length >= 6 &&
      Array.isArray(l.grammar) &&
      l.grammar.length >= 1,
  ) || ALL_LESSONS.find((l) => Array.isArray(l.vocabulary) && l.vocabulary.length >= 6);

const SAMPLE_GUEST_WORDS = [
  { id: 'guest-apple', word: 'apple', meaning: 'quả táo' },
  { id: 'guest-river', word: 'river', meaning: 'dòng sông' },
];

const pickComparable = (arr) =>
  arr.map((q) => ({
    question: q.question,
    options: q.options,
    correct: q.correct,
    isGuest: Boolean(q.isGuest),
  }));

test('L1: buildBossQuestions cùng seed + cùng input trả về cùng mảng câu hỏi (bất biến trong lượt)', () => {
  assert.ok(SAMPLE_LESSON, 'Phải tìm thấy bài học mẫu');
  const seed = 20261203;
  const baseItems = generateQuizFromLesson(SAMPLE_LESSON, { count: 10, rng: createRng(seed) });

  const run1 = buildBossQuestions({
    items: baseItems,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed,
  });
  const run2 = buildBossQuestions({
    items: baseItems,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed,
  });

  assert.ok(run1.length >= 8, 'Danh sách câu hỏi Boss phải đủ câu');
  assert.deepEqual(pickComparable(run1), pickComparable(run2));

  // Khi bấm "Đánh lại" (isRetry: true) với seed mới → tạo đề mới ổn định theo seed mới
  const retrySeed = seed + 1009;
  const retry1 = buildBossQuestions({
    items: baseItems,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed: retrySeed,
    isRetry: true,
  });
  const retry2 = buildBossQuestions({
    items: baseItems,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed: retrySeed,
    isRetry: true,
  });
  assert.deepEqual(pickComparable(retry1), pickComparable(retry2));
});

test('L2: generateQuizFromLesson với cùng rng(seed) gọi 2 lần trả kết quả giống hệt', () => {
  assert.ok(SAMPLE_LESSON, 'Phải tìm thấy bài học mẫu');
  const q1 = generateQuizFromLesson(SAMPLE_LESSON, { count: 10, rng: createRng(42) });
  const q2 = generateQuizFromLesson(SAMPLE_LESSON, { count: 10, rng: createRng(42) });

  assert.ok(q1.length > 0, 'Phải sinh được ít nhất 1 câu quiz');
  assert.deepEqual(q1, q2);
});

test('L3: buildBossQuestions khử trùng question và chèn câu khách đúng vị trí 3 và 7 khi đủ dài', () => {
  assert.ok(SAMPLE_LESSON, 'Phải tìm thấy bài học mẫu');
  const seed = 777;
  const rawItems = generateQuizFromLesson(SAMPLE_LESSON, { count: 10, rng: createRng(seed) });
  // Cố tình chèn bản sao câu đầu tiên và một câu trùng với từ khách để kiểm tra lọc trùng
  const itemsWithDuplicates = [
    rawItems[0],
    rawItems[0],
    ...rawItems.slice(1),
    {
      question: `"${SAMPLE_GUEST_WORDS[0].word}" nghĩa là:`,
      options: ['quả táo', 'con mèo', 'cái bàn', 'chiếc ghe'],
      correct: 0,
    },
  ];

  // Trường hợp chuẩn (không trùng sẵn từ khách trong base): kiểm tra vị trí 3 và 7
  const cleanResult = buildBossQuestions({
    items: rawItems,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed,
  });

  const seenClean = new Set();
  for (const q of cleanResult) {
    assert.equal(seenClean.has(q.question), false, `Trùng câu hỏi: ${q.question}`);
    seenClean.add(q.question);
  }
  assert.ok(cleanResult.length >= 8, 'Đủ dài để chèn vị trí 3 và 7');
  assert.equal(cleanResult[3]?.isGuest, true, 'Câu khách thứ nhất phải ở vị trí index 3');
  assert.equal(cleanResult[7]?.isGuest, true, 'Câu khách thứ hai phải ở vị trí index 7');

  // Trường hợp dữ liệu đầu vào bị trùng lặp: vẫn không có 2 câu nào trùng question
  const dedupedResult = buildBossQuestions({
    items: itemsWithDuplicates,
    lesson: SAMPLE_LESSON,
    guestWords: SAMPLE_GUEST_WORDS,
    seed,
  });
  const seenDedup = new Set();
  for (const q of dedupedResult) {
    assert.equal(seenDedup.has(q.question), false, `Còn câu hỏi trùng sau khử trùng: ${q.question}`);
    seenDedup.add(q.question);
  }
});
