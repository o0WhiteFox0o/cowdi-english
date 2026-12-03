/**
 * Pure logic dùng chung cho 5 màn Thân thiện (không import React/JSX — chạy trực tiếp trong node --test).
 * - Hàng đợi item (P1): sai quay lại sau 2–4 slot, tối đa 1 lần.
 * - F-09 Đò chở câu (P3): chấm từng thẻ, sai 1 thẻ → firstTry = false, vẫn hoàn thành.
 * - F-06 Boss sương mù (P4): pet HP tối thiểu 10%, đạt/chưa đạt theo lessonPassRate, chốt đề bất biến theo seed.
 */

import { getWordId } from '../../../vocab/wordProgress.js';
import { createRng } from '../seededRandom.js';
import { bossItems } from '../items.js';

export function createQueueState(items = []) {
  return {
    queue: items.map((item, idx) => ({
      entryId: `${idx}:0`,
      originIndex: idx,
      item,
      isGuest: Boolean(item?.isGuest),
      retried: false,
    })),
    cursor: 0,
    firstTryByOrigin: {},
    guestCorrectByOrigin: {},
    done: items.length === 0,
  };
}

export function advanceQueueState(state, { correct, rng = Math.random }) {
  if (state.done || state.cursor >= state.queue.length) {
    return { ...state, done: true };
  }
  const cur = state.queue[state.cursor];
  const nextQueue = [...state.queue];
  const firstTryByOrigin = { ...state.firstTryByOrigin };
  const guestCorrectByOrigin = { ...state.guestCorrectByOrigin };

  if (firstTryByOrigin[cur.originIndex] === undefined) {
    firstTryByOrigin[cur.originIndex] = Boolean(correct);
  }
  if (cur.isGuest && guestCorrectByOrigin[cur.originIndex] === undefined) {
    guestCorrectByOrigin[cur.originIndex] = Boolean(correct);
  }

  if (!correct && !cur.retried) {
    const offset = 2 + Math.floor(rng() * 3); // 2..4
    const insertAt = Math.min(nextQueue.length, state.cursor + 1 + offset);
    nextQueue.splice(insertAt, 0, {
      ...cur,
      entryId: `${cur.originIndex}:1`,
      retried: true,
    });
  }

  const nextCursor = state.cursor + 1;
  return {
    queue: nextQueue,
    cursor: nextCursor,
    firstTryByOrigin,
    guestCorrectByOrigin,
    done: nextCursor >= nextQueue.length,
  };
}

export function summarizeQueueState(state) {
  const uniqueOrigins = new Map();
  for (const entry of state.queue) {
    if (!uniqueOrigins.has(entry.originIndex)) {
      uniqueOrigins.set(entry.originIndex, entry);
    }
  }
  let total = 0;
  let firstTryCorrect = 0;
  let guestTotal = 0;
  let guestCorrect = 0;

  for (const [originIdx, entry] of uniqueOrigins.entries()) {
    const okFirst = Boolean(state.firstTryByOrigin[originIdx]);
    if (entry.isGuest) {
      guestTotal += 1;
      if (okFirst) guestCorrect += 1;
    } else {
      total += 1;
      if (okFirst) firstTryCorrect += 1;
    }
  }
  return { total, firstTryCorrect, guestTotal, guestCorrect };
}

/** F-09: chấm từng thẻ đặt lên đò (test P3). */
export function evaluateBoatTile({ expectedWords, filledCount, tileWord, hadWrong }) {
  const expected = String(expectedWords[filledCount] || '').trim().toLowerCase();
  const actual = String(tileWord || '').trim().toLowerCase();
  const isRight = expected === actual;
  const nextHadWrong = Boolean(hadWrong) || !isRight;
  const completed = isRight && filledCount + 1 >= expectedWords.length;
  return {
    isRight,
    hadWrong: nextHadWrong,
    firstTry: completed ? !nextHadWrong : null,
    completed,
  };
}

/** F-06: tính HP Pet và Boss sau mỗi lượt trả lời (test P4: pet HP không bao giờ < 10%). */
export function applyBossDamage({ petHp = 100, bossHp = 100, isCorrect, totalQuestions = 10 }) {
  const step = totalQuestions > 0 ? 100 / totalQuestions : 10;
  if (isCorrect) {
    return {
      petHp: Math.max(10, Math.min(100, petHp)),
      bossHp: Math.max(0, Math.round((bossHp - step) * 10) / 10),
    };
  }
  return {
    petHp: Math.max(10, Math.round((petHp - 10) * 10) / 10),
    bossHp: Math.max(0, Math.min(100, bossHp)),
  };
}

/** F-06: kết cục Boss theo lessonPassRate (test P4). */
export function evaluateBossOutcome({ score, total, passRate = 0.7 }) {
  const pct = total > 0 ? score / total : 1;
  const passed = pct >= passRate;
  const perfect = total > 0 && score === total;
  const bossState = !passed ? 'remain' : (perfect ? 'dissolve' : 'flee');
  return { passed, perfect, pct, bossState };
}

/** Sinh tối đa 2 câu khách quen cho F-06 Boss (thuần JS để test độc lập). */
export function buildGuestQuizQuestions(guestWords = [], lessonVocab = [], rng = Math.random) {
  const allMeanings = [...lessonVocab, ...guestWords].map((w) => w?.meaning).filter(Boolean);
  const out = [];
  for (const g of guestWords.slice(0, 2)) {
    if (!g?.word || !g?.meaning) continue;
    const pool = [...new Set(allMeanings.filter((m) => m !== g.meaning))];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const distractors = pool.slice(0, 3);
    if (distractors.length < 3) continue;
    const options = [g.meaning, ...distractors];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    out.push({
      question: `"${g.word}" nghĩa là:`,
      options,
      correct: options.indexOf(g.meaning),
      explanation: `${g.word} = ${g.meaning}`,
      audioText: g.word,
      targetWords: [getWordId(g)],
      skill: 'read',
      isGuest: true,
    });
  }
  return out;
}

/**
 * F-06: xây bộ câu hỏi Boss bất biến cho 1 lượt đánh (A2, L1, L3).
 * - Khử trùng `question` để không bao giờ lặp câu hỏi giống hệt.
 * - Chèn câu khách quen vào đúng vị trí 3 và 7 khi danh sách đủ dài.
 * - Khi `isRetry = true` (bấm Đánh lại), sinh đề mới từ `bossItems(lesson, rng)`.
 */
export function buildBossQuestions({
  items = [],
  lesson = null,
  guestWords = [],
  seed = 0,
  isRetry = false,
} = {}) {
  const rng = createRng((Number(seed) || 0) + 606);
  const rawSource =
    !isRetry && Array.isArray(items) && items.length > 0
      ? items
      : bossItems(lesson, rng);

  const seenQuestions = new Set();
  const base = [];
  for (const q of rawSource) {
    if (!q || !q.question) continue;
    if (seenQuestions.has(q.question)) continue;
    seenQuestions.add(q.question);
    base.push(q);
    if (base.length >= 10) break;
  }

  const guestQs = buildGuestQuizQuestions(guestWords || [], lesson?.vocabulary || [], rng).filter(
    (gq) => {
      if (seenQuestions.has(gq.question)) return false;
      seenQuestions.add(gq.question);
      return true;
    },
  );

  const combined = [
    ...base.map((q, i) => ({ ...q, _key: `b-${i}`, isGuest: false })),
    ...guestQs.map((q, i) => ({ ...q, _key: `g-${i}`, isGuest: true })),
  ];

  if (guestQs.length > 0 && combined.length > 4) {
    const moved = combined.splice(base.length, guestQs.length);
    combined.splice(Math.min(3, combined.length), 0, moved[0]);
    if (moved[1]) combined.splice(Math.min(7, combined.length), 0, moved[1]);
  }
  return combined;
}
