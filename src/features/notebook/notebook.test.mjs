// Kiểm thử lõi Sổ tay từ v3.3: công thức nhớ, mốc thành tích, chạm pet không lặp 10 lần,
// đáp án nhiễu không trùng nghĩa + fallback lexicon, và bảng thưởng kỹ năng pet.
// Chạy: node --test src/features/notebook/notebook.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  recordQuiz,
  isWordRemembered,
  isWordMayForget,
  crossedMilestone,
  getNotebookSummary,
  pickTapWord,
} from './notebookStore.js';
import {
  buildSelfQuizItems,
  pickDistractors,
  computeSkillAwards,
  normalizeMeaning,
} from './quizGenerator.js';

describe('Sổ tay từ — Công thức nhớ, mốc thành tích & chạm pet (P2, P5, P6)', () => {
  it('recordQuiz: đúng 2 lần liên tiếp → vừa chuyển sang Đã nhớ (justRemembered = true); sai → mất trạng thái Đã nhớ', () => {
    let state = {
      entries: {
        harvest: { word: 'harvest', meaning: 'thu hoạch', addedAt: '2026-12-01', correctStreak: 0, remembered: false },
      },
    };

    const r1 = recordQuiz(state, 'harvest', '2026-12-05', true);
    assert.equal(r1.justRemembered, false);
    assert.equal(isWordRemembered(r1.entry), false);
    state = r1.nextState;

    const r2 = recordQuiz(state, 'harvest', '2026-12-05', true);
    assert.equal(r2.justRemembered, true);
    assert.equal(isWordRemembered(r2.entry), true);
    state = r2.nextState;

    // Đã nhớ rồi, đúng thêm không kích hoạt lại justRemembered
    const r3 = recordQuiz(state, 'harvest', '2026-12-05', true);
    assert.equal(r3.justRemembered, false);
    state = r3.nextState;

    // Sai → về Cần ôn
    const r4 = recordQuiz(state, 'harvest', '2026-12-05', false);
    assert.equal(isWordRemembered(r4.entry), false);
    assert.equal(r4.entry.correctStreak, 0);
  });

  it('getNotebookSummary & crossedMilestone: tính đúng trạng thái bìa sổ và mốc vượt qua', () => {
    const entries = [
      { word: 'a', meaning: '1', remembered: true, lastQuizAt: '2026-11-01', addedAt: '2026-11-01' }, // quá 14 ngày -> mayForget
      { word: 'b', meaning: '2', remembered: true, lastQuizAt: '2026-12-04', addedAt: '2026-12-01' },
      { word: 'c', meaning: '3', remembered: false, lastQuizAt: '2026-12-04', addedAt: '2026-12-01' },
    ];
    assert.equal(isWordMayForget(entries[0], '2026-12-05'), true);
    assert.equal(isWordMayForget(entries[1], '2026-12-05'), false);

    const summary = getNotebookSummary(entries, '2026-12-05');
    assert.equal(summary.remembered, 2);
    assert.equal(summary.mayForget, 1);
    assert.equal(summary.notebookState, 'may_forget');
    assert.equal(summary.nextMilestone, 5);
    assert.equal(summary.toMilestone, 3);

    assert.equal(crossedMilestone(4, 5), 5);
    assert.equal(crossedMilestone(5, 7), null);
    assert.equal(crossedMilestone(9, 11), 10);
  });

  it('pickTapWord (P2): không lặp lại từ trong 10 lần chạm gần nhất khi có ≥ 12 từ Đã nhớ', () => {
    const remembered = Array.from({ length: 12 }, (_, i) => ({
      word: `word${i}`,
      meaning: `nghĩa ${i}`,
      remembered: true,
    }));

    let recent = [];
    const seen = [];
    for (let i = 0; i < 10; i++) {
      const { entry, nextRecent } = pickTapWord(remembered, recent, () => 0);
      assert.ok(entry);
      assert.ok(!seen.includes(entry.word), `Lặp lại ${entry.word} ở lần chạm ${i + 1}`);
      seen.push(entry.word);
      recent = nextRecent;
    }
    assert.equal(new Set(seen).size, 10);
  });
});

describe('Sổ tay từ — Trắc nghiệm 3 lựa chọn & Thưởng kỹ năng pet (Mục 2 & 5)', () => {
  it('buildSelfQuizItems: chia 50/50 Nghe/Đọc, mỗi câu có 3 thẻ, đáp án nhiễu không trùng nghĩa', () => {
    const notebook = [
      { word: 'harvest', meaning: 'thu hoạch', pos: 'n', addedAt: '2026-12-01' },
      { word: 'reap', meaning: 'Thu hoạch!', pos: 'v', addedAt: '2026-12-02' }, // trùng nghĩa với harvest
      { word: 'ferry', meaning: 'chiếc phà', pos: 'n', addedAt: '2026-12-03' },
      { word: 'house', meaning: 'ngôi nhà', pos: 'n', addedAt: '2026-12-04' },
      { word: 'river', meaning: 'dòng sông', pos: 'n', addedAt: '2026-11-15' },
      { word: 'cloud', meaning: 'đám mây', pos: 'n', addedAt: '2026-11-10' },
    ];

    const items = buildSelfQuizItems(notebook.slice(0, 4), notebook, [], () => 0.3);
    assert.equal(items.length, 4);
    const listenCount = items.filter((x) => x.kind === 'listen_to_meaning').length;
    const readCount = items.filter((x) => x.kind === 'meaning_to_word').length;
    assert.equal(listenCount, 2);
    assert.equal(readCount, 2);

    for (const item of items) {
      assert.equal(item.options.length, 3);
      assert.equal(item.options.filter((o) => o.isCorrect).length, 1);
      const meanings = item.options.map((o) => normalizeMeaning(o.meaning));
      assert.equal(new Set(meanings).size, 3, `Trùng nghĩa ở câu ${item.entry.word}`);
    }
  });

  it('pickDistractors: sổ có ít hơn 3 từ sẽ lấy thêm từ kho lexicon fallback', () => {
    const tinyNotebook = [
      { word: 'harvest', meaning: 'thu hoạch', pos: 'n', addedAt: '2026-12-01' },
    ];
    const lexicon = {
      entries: {
        apple: { w: 'Apple', m: 'Quả táo' },
        ferry: { w: 'Ferry', m: 'Chiếc phà' },
        dup: { w: 'Reap', m: 'thu hoạch' },
      },
    };
    const dist = pickDistractors(tinyNotebook[0], tinyNotebook, lexicon, () => 0);
    assert.equal(dist.length, 2);
    for (const d of dist) {
      assert.notEqual(normalizeMeaning(d.meaning), 'thu hoạch');
    }
  });

  it('computeSkillAwards (Mục 5): đúng bảng ánh xạ quizCategory và không cộng khi Dò lại từ sai', () => {
    // Self mode: 2 kiểu câu hỏi -> 2 lần gọi addSkillPoints
    const selfAwards = computeSkillAwards({
      mode: 'self',
      isRetryWrong: false,
      results: [
        { kind: 'listen_to_meaning', correct: true },
        { kind: 'listen_to_meaning', correct: true },
        { kind: 'meaning_to_word', correct: true },
        { kind: 'meaning_to_word', correct: false },
      ],
    });
    assert.deepEqual(selfAwards, [
      { quizCategory: 'listenPick', correct: 2, total: 2 },
      { quizCategory: 'vocab', correct: 1, total: 2 },
    ]);

    // Parent mode — pet đọc từ -> listenPick
    const parentListen = computeSkillAwards({
      mode: 'parent',
      parentQuestionType: 'pet_reads',
      isRetryWrong: false,
      results: [{ correct: true }, { correct: false }, { correct: true }],
    });
    assert.deepEqual(parentListen, [{ quizCategory: 'listenPick', correct: 2, total: 3 }]);

    // Parent mode — ba mẹ đọc nghĩa -> wordGuess
    const parentSpeak = computeSkillAwards({
      mode: 'parent',
      parentQuestionType: 'parent_reads',
      isRetryWrong: false,
      results: [{ correct: true }, { correct: true }],
    });
    assert.deepEqual(parentSpeak, [{ quizCategory: 'wordGuess', correct: 2, total: 2 }]);

    // Dò lại từ sai -> []
    const retry = computeSkillAwards({
      mode: 'self',
      isRetryWrong: true,
      results: [{ kind: 'listen_to_meaning', correct: true }],
    });
    assert.deepEqual(retry, []);
  });
});
