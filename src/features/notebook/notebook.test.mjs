// Kiểm thử lõi Sổ tay từ v3.2 + v3.3:
// - Đủ các ca công thức v3.2 mục 5 (seenCount, correctCount, không tính ngày đầu, tối đa 1 lần/ngày,
//   dò sai reset, Có thể quên chỉ áp dụng cho Đã gặp >= 14 ngày, Đã nhớ không bao giờ bị nhắc)
// - Merge đồng bộ 2 thiết bị (v3.2 mục 2)
// - Phân trang tải đủ từ web (không dừng ở 200)
// - Chạm pet không lặp 10 lần, trắc nghiệm 3 lựa chọn, thưởng kỹ năng pet.
// Chạy: node --test src/features/notebook/notebook.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  recordSeen,
  recordQuiz,
  isWordRemembered,
  isWordMayForget,
  mergeNotebookState,
  crossedMilestone,
  getNotebookSummary,
  pickTapWord,
  fetchAllSavedWebWords,
} from './notebookStore.js';
import {
  buildSelfQuizItems,
  pickDistractors,
  computeSkillAwards,
  normalizeMeaning,
} from './quizGenerator.js';

describe('Sổ tay từ v3.2 — Công thức nhớ (Mục 5)', () => {
  it('Ca 1: seenCount +1 mỗi ngày tối đa 1 lần; đủ 5 ngày khác nhau (seenCount >= 5) → Đã nhớ', () => {
    let state = { entries: {} };
    // Ngày 1 gặp 3 lần -> vẫn chỉ tính 1
    state = recordSeen(state, 'harvest', '2026-12-01', { meaning: 'thu hoạch' }).nextState;
    state = recordSeen(state, 'harvest', '2026-12-01', { meaning: 'thu hoạch' }).nextState;
    state = recordSeen(state, 'harvest', '2026-12-01', { meaning: 'thu hoạch' }).nextState;
    assert.equal(state.entries.harvest.seenCount, 1);
    assert.equal(isWordRemembered(state.entries.harvest), false);

    // Ngày 2, 3, 4 -> seenCount = 2, 3, 4 (chưa nhớ)
    for (const d of ['2026-12-02', '2026-12-03', '2026-12-04']) {
      const r = recordSeen(state, 'harvest', d);
      state = r.nextState;
      assert.equal(r.justRemembered, false);
      assert.equal(isWordRemembered(r.entry), false);
    }
    assert.equal(state.entries.harvest.seenCount, 4);

    // Ngày 5 -> seenCount = 5 -> vừa chuyển sang Đã nhớ
    const r5 = recordSeen(state, 'harvest', '2026-12-05');
    assert.equal(r5.entry.seenCount, 5);
    assert.equal(r5.justRemembered, true);
    assert.equal(isWordRemembered(r5.entry), true);
  });

  it('Ca 2: correctCount KHÔNG tính ngày gặp đầu; mỗi ngày khác tối đa +1; correctCount >= 2 → Đã nhớ', () => {
    let state = { entries: {} };
    state = recordSeen(state, 'ferry', '2026-12-01', { meaning: 'chiếc phà' }).nextState;

    // Dò đúng ngay ngày gặp đầu (2026-12-01) -> KHÔNG tăng correctCount
    const qSameDay = recordQuiz(state, 'ferry', '2026-12-01', true);
    assert.equal(qSameDay.entry.correctCount, 0);
    assert.equal(qSameDay.justRemembered, false);
    state = qSameDay.nextState;

    // Ngày 2 (2026-12-02): dò đúng 2 lần trong cùng ngày -> chỉ tính +1
    const qDay2a = recordQuiz(state, 'ferry', '2026-12-02', true);
    assert.equal(qDay2a.entry.correctCount, 1);
    assert.equal(isWordRemembered(qDay2a.entry), false);
    state = qDay2a.nextState;

    const qDay2b = recordQuiz(state, 'ferry', '2026-12-02', true);
    assert.equal(qDay2b.entry.correctCount, 1);
    assert.equal(isWordRemembered(qDay2b.entry), false);
    state = qDay2b.nextState;

    // Ngày 3 (2026-12-03): dò đúng -> correctCount = 2 -> Đã nhớ (justRemembered = true)
    const qDay3 = recordQuiz(state, 'ferry', '2026-12-03', true);
    assert.equal(qDay3.entry.correctCount, 2);
    assert.equal(qDay3.justRemembered, true);
    assert.equal(isWordRemembered(qDay3.entry), true);
  });

  it('Ca 3: Dò sai → về Đã gặp, seenCount = 1, correctCount = 0 (kể cả khi đang Đã nhớ)', () => {
    let state = {
      entries: {
        harvest: {
          word: 'harvest', meaning: 'thu hoạch',
          firstSeenDay: '2026-11-01', lastSeenDay: '2026-11-10',
          seenCount: 5, correctCount: 2, status: 'remembered',
        },
      },
    };
    assert.equal(isWordRemembered(state.entries.harvest), true);

    const wrong = recordQuiz(state, 'harvest', '2026-12-05', false);
    assert.equal(isWordRemembered(wrong.entry), false);
    assert.equal(wrong.entry.status, 'seen');
    assert.equal(wrong.entry.seenCount, 1);
    assert.equal(wrong.entry.correctCount, 0);
    assert.equal(wrong.entry.lastSeenDay, '2026-12-05');
  });

  it('Ca 4: "Có thể quên" CHỈ áp dụng cho từ Đã gặp có lastSeenDay >= 14 ngày; từ Đã nhớ không bao giờ bị nhắc', () => {
    const seen13d = { word: 'a', meaning: '1', firstSeenDay: '2026-11-22', lastSeenDay: '2026-11-22', seenCount: 2, correctCount: 0 };
    const seen14d = { word: 'b', meaning: '2', firstSeenDay: '2026-11-21', lastSeenDay: '2026-11-21', seenCount: 2, correctCount: 0 };
    const remembered30d = { word: 'c', meaning: '3', firstSeenDay: '2026-10-01', lastSeenDay: '2026-11-01', seenCount: 5, correctCount: 2 };

    assert.equal(isWordMayForget(seen13d, '2026-12-05'), false);
    assert.equal(isWordMayForget(seen14d, '2026-12-05'), true);
    assert.equal(isWordMayForget(remembered30d, '2026-12-05'), false);

    const summary = getNotebookSummary([seen13d, seen14d, remembered30d], '2026-12-05');
    assert.equal(summary.remembered, 1);
    assert.equal(summary.seen, 2);
    assert.equal(summary.mayForget, 1);
    assert.equal(summary.notebookState, 'may_forget');
  });

  it('Ca 5: mergeNotebookState (v3.2 mục 2) gộp đúng đa thiết bị và tôn trọng dò sai mới hơn', () => {
    const local = {
      entries: {
        apple: {
          word: 'apple', meaning: 'quả táo',
          firstSeenDay: '2026-11-10', lastSeenDay: '2026-12-01',
          seenCount: 3, correctCount: 1, updatedAt: '2026-12-01T10:00:00.000Z',
        },
        banana: {
          word: 'banana', meaning: 'quả chuối',
          firstSeenDay: '2026-11-01', lastSeenDay: '2026-12-05',
          seenCount: 1, correctCount: 0, lastQuizDay: '2026-12-05',
          lastQuizAt: '2026-12-05T15:00:00.000Z', lastResult: 'wrong',
          updatedAt: '2026-12-05T15:00:00.000Z',
        },
      },
      lastQuiz: { at: '2026-12-05T15:00:00.000Z', score: 8, total: 10, mode: 'self' },
    };
    const remote = {
      entries: {
        apple: {
          word: 'apple', meaning: 'quả táo',
          firstSeenDay: '2026-11-05', lastSeenDay: '2026-12-03',
          seenCount: 2, correctCount: 2, updatedAt: '2026-12-03T10:00:00.000Z',
        },
        banana: {
          word: 'banana', meaning: 'quả chuối',
          firstSeenDay: '2026-11-01', lastSeenDay: '2026-11-20',
          seenCount: 5, correctCount: 2, lastQuizDay: '2026-11-20',
          lastQuizAt: '2026-11-20T10:00:00.000Z', lastResult: 'correct',
          updatedAt: '2026-11-20T10:00:00.000Z',
        },
      },
      lastQuiz: { at: '2026-11-20T10:00:00.000Z', score: 5, total: 5, mode: 'parent' },
    };

    const merged = mergeNotebookState(local, remote);
    // apple: lấy firstSeenDay sớm hơn, seenCount max, correctCount max -> Đã nhớ
    assert.equal(merged.entries.apple.firstSeenDay, '2026-11-05');
    assert.equal(merged.entries.apple.seenCount, 3);
    assert.equal(merged.entries.apple.correctCount, 2);
    assert.equal(isWordRemembered(merged.entries.apple), true);

    // banana: local vừa dò sai mới hơn -> giữ reset seenCount = 1, correctCount = 0
    assert.equal(merged.entries.banana.seenCount, 1);
    assert.equal(merged.entries.banana.correctCount, 0);
    assert.equal(isWordRemembered(merged.entries.banana), false);
    assert.equal(merged.lastQuiz.mode, 'self');
  });

  it('fetchAllSavedWebWords: tải đủ qua nhiều trang, không dừng ở 200', async () => {
    const mockPages = [
      { total: 450, items: Array.from({ length: 200 }, (_, i) => ({ word: `w${i}`, meaningVi: `m${i}` })) },
      { total: 450, items: Array.from({ length: 200 }, (_, i) => ({ word: `w${200 + i}`, meaningVi: `m${200 + i}` })) },
      { total: 450, items: Array.from({ length: 50 }, (_, i) => ({ word: `w${400 + i}`, meaningVi: `m${400 + i}` })) },
    ];
    let call = 0;
    const mockFetch = async () => ({
      ok: true,
      json: async () => mockPages[call++],
    });
    const all = await fetchAllSavedWebWords(mockFetch, 200);
    assert.equal(all.length, 450);
    assert.equal(call, 3);
  });

  it('pickTapWord (P2) & crossedMilestone (P6): không lặp trong 10 lần chạm gần nhất', () => {
    const remembered = Array.from({ length: 12 }, (_, i) => ({
      word: `word${i}`, meaning: `nghĩa ${i}`, seenCount: 5, correctCount: 0,
    }));
    let recent = [];
    const seen = [];
    for (let i = 0; i < 10; i++) {
      const { entry, nextRecent } = pickTapWord(remembered, recent, () => 0);
      assert.ok(!seen.includes(entry.word));
      seen.push(entry.word);
      recent = nextRecent;
    }
    assert.equal(new Set(seen).size, 10);
    assert.equal(crossedMilestone(4, 5), 5);
    assert.equal(crossedMilestone(9, 11), 10);
  });
});

describe('Sổ tay từ v3.3 — Trắc nghiệm 3 lựa chọn & Thưởng kỹ năng pet', () => {
  it('buildSelfQuizItems: chia 50/50 Nghe/Đọc, 3 thẻ, đáp án nhiễu không trùng nghĩa', () => {
    const notebook = [
      { word: 'harvest', meaning: 'thu hoạch', pos: 'n', firstSeenDay: '2026-12-01' },
      { word: 'reap', meaning: 'Thu hoạch!', pos: 'v', firstSeenDay: '2026-12-02' },
      { word: 'ferry', meaning: 'chiếc phà', pos: 'n', firstSeenDay: '2026-12-03' },
      { word: 'house', meaning: 'ngôi nhà', pos: 'n', firstSeenDay: '2026-12-04' },
    ];
    const items = buildSelfQuizItems(notebook, notebook, [], () => 0.3);
    assert.equal(items.length, 4);
    assert.equal(items.filter((x) => x.kind === 'listen_to_meaning').length, 2);
    for (const item of items) {
      assert.equal(item.options.length, 3);
      const meanings = item.options.map((o) => normalizeMeaning(o.meaning));
      assert.equal(new Set(meanings).size, 3);
    }
  });

  it('pickDistractors: fallback lexicon khi sổ < 3 từ', () => {
    const tiny = [{ word: 'harvest', meaning: 'thu hoạch', pos: 'n', firstSeenDay: '2026-12-01' }];
    const lexicon = { entries: { apple: { w: 'Apple', m: 'Quả táo' }, ferry: { w: 'Ferry', m: 'Chiếc phà' } } };
    const dist = pickDistractors(tiny[0], tiny, lexicon, () => 0);
    assert.equal(dist.length, 2);
  });

  it('computeSkillAwards: đúng bảng mục 5 và không cộng khi Dò lại từ sai', () => {
    assert.deepEqual(
      computeSkillAwards({
        mode: 'self',
        isRetryWrong: false,
        results: [
          { kind: 'listen_to_meaning', correct: true },
          { kind: 'meaning_to_word', correct: true },
        ],
      }),
      [
        { quizCategory: 'listenPick', correct: 1, total: 1 },
        { quizCategory: 'vocab', correct: 1, total: 1 },
      ]
    );
    assert.deepEqual(
      computeSkillAwards({ mode: 'parent', parentQuestionType: 'parent_reads', isRetryWrong: false, results: [{ correct: true }] }),
      [{ quizCategory: 'wordGuess', correct: 1, total: 1 }]
    );
    assert.deepEqual(
      computeSkillAwards({ mode: 'self', isRetryWrong: true, results: [{ kind: 'listen_to_meaning', correct: true }] }),
      []
    );
  });
});

// ── Hồi quy 08/12/2026: liên kết Flashcard / Cowdi Dict / dữ liệu cũ ──────────
import { hydrateNotebookState, notebookSignature } from './notebookStore.js';
import { localDayOf } from '../../../shared/notebook-core.js';

describe('Sổ tay từ — hồi quy liên kết (08/12/2026)', () => {
  const wordMap = { harvest: { word: 'harvest', meaning: 'thu hoạch' }, ferry: { word: 'ferry', meaning: 'phà' } };

  it('Thẻ SRS chưa có ngày ôn KHÔNG được +1 lần gặp mỗi ngày mở sổ', () => {
    const userData = { srsData: { harvest: { repetitions: 0, interval: 0, nextReview: '2026-12-01T00:00:00Z' } } };
    let nb = hydrateNotebookState({ baseNotebook: null, cachedNotebook: null, userData, wordMap, today: '2026-12-01' });
    for (const day of ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) {
      nb = hydrateNotebookState({ baseNotebook: nb, cachedNotebook: nb, userData, wordMap, today: day });
    }
    assert.equal(nb.entries.harvest.seenCount, 1);
    assert.equal(isWordRemembered(nb.entries.harvest), false);
  });

  it('Bộ đếm cũ (encounterTotal, lookupCount) không đẩy thẳng lên Đã nhớ', () => {
    const userData = { wordProgress: { harvest: { encounterTotal: 9, lastSeenAt: '2026-12-01T03:00:00Z' } } };
    const savedWebWords = [{ word: 'ferry', meaningVi: 'phà', lookupCount: 7, updatedAt: '2026-12-01T03:00:00Z' }];
    const nb = hydrateNotebookState({ baseNotebook: null, cachedNotebook: null, userData, savedWebWords, wordMap, today: '2026-12-01' });
    assert.equal(nb.entries.harvest.seenCount, 4);
    assert.equal(nb.entries.ferry.seenCount, 1);
    assert.equal(nb.entries.ferry.source, 'web');
    assert.equal(nb.entries.harvest.source, 'lesson');
  });

  it('Thẻ SRS "nhớ lâu" chuyển sang Đã nhớ (v3.2 mục 2.3)', () => {
    const userData = { srsData: { harvest: { repetitions: 4, interval: 10, lastReview: '2026-11-20T03:00:00Z' } } };
    const nb = hydrateNotebookState({ baseNotebook: null, cachedNotebook: null, userData, wordMap, today: '2026-12-01' });
    assert.equal(isWordRemembered(nb.entries.harvest), true);
  });

  it('recordSeen với ngày cũ hơn lần gặp gần nhất không cộng thêm', () => {
    let s = { entries: {} };
    s = recordSeen(s, 'harvest', '2026-12-05', { meaning: 'thu hoạch' }).nextState;
    s = recordSeen(s, 'harvest', '2026-12-03', { meaning: 'thu hoạch' }).nextState;
    assert.equal(s.entries.harvest.seenCount, 1);
  });

  it('Học lúc 6h30 sáng giờ VN được tính đúng ngày (không lùi về hôm trước theo UTC)', () => {
    assert.equal(localDayOf('2026-12-07T23:30:00Z', 'Asia/Ho_Chi_Minh'), '2026-12-08');
  });

  it('Chữ ký sổ đổi khi seenCount đổi (để đồng bộ lần gặp mới lên server)', () => {
    const a = recordSeen({ entries: {} }, 'ferry', '2026-12-01', { meaning: 'phà' }).nextState;
    const b = recordSeen(a, 'ferry', '2026-12-02', { meaning: 'phà' }).nextState;
    assert.notEqual(notebookSignature(a), notebookSignature(b));
    assert.equal(Object.keys(a.entries).length, Object.keys(b.entries).length);
  });
});
