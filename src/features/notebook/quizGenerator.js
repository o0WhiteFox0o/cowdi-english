// Bộ tạo câu hỏi trắc nghiệm 3 lựa chọn (chế độ Con tự ôn) và tính thưởng kỹ năng pet (mục 2 & 5).
import { monthKeyOf, normalizeWordKey } from './notebookStore.js';

export function normalizeMeaning(meaning) {
  return String(meaning || '')
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:()]/g, '')
    .replace(/\s+/g, ' ');
}

function shuffleArray(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Chuẩn hoá kho từ fallback (chấp nhận mảng { word, meaning, pos, illustration }
 * hoặc object dạng cowdi-lexicon.json { entries: { key: { w, m, ... } } }).
 */
export function normalizeLexiconPool(lexicon) {
  if (!lexicon) return [];
  if (Array.isArray(lexicon)) {
    return lexicon
      .filter((x) => x && x.word && x.meaning)
      .map((x) => ({
        word: String(x.word).trim(),
        meaning: String(x.meaning).trim(),
        pos: x.pos || '',
        illustration: x.illustration || x.emoji || '',
      }));
  }
  if (lexicon.entries && typeof lexicon.entries === 'object') {
    return Object.values(lexicon.entries)
      .filter((x) => x && (x.w || x.word) && (x.m || x.meaning))
      .map((x) => ({
        word: String(x.w || x.word).trim(),
        meaning: String(x.m || x.meaning).trim(),
        pos: x.pos || '',
        illustration: x.illustration || '',
      }));
  }
  return [];
}

/**
 * Chọn 2 đáp án nhiễu cho targetEntry:
 * - Ưu tiên: cùng tháng & cùng pos > cùng tháng > cùng pos trong sổ > từ khác trong sổ > kho lexicon fallback.
 * - Ràng buộc cứng: không trùng từ và không trùng nghĩa tiếng Việt với đáp án đúng & lẫn nhau.
 */
export function pickDistractors(targetEntry, allNotebookEntries = [], lexiconPool = [], rng = Math.random) {
  const targetKey = normalizeWordKey(targetEntry.word);
  const targetMonth = monthKeyOf(targetEntry.firstSeenDay || targetEntry.addedAt);
  const targetPos = (targetEntry.pos || '').toLowerCase();

  const usedWords = new Set([targetKey]);
  const usedMeanings = new Set([normalizeMeaning(targetEntry.meaning)]);

  const canUse = (cand) => {
    if (!cand || !cand.word || !cand.meaning) return false;
    const wk = normalizeWordKey(cand.word);
    const mk = normalizeMeaning(cand.meaning);
    if (!wk || !mk) return false;
    if (usedWords.has(wk) || usedMeanings.has(mk)) return false;
    return true;
  };

  const chosen = [];
  const takeFrom = (pool) => {
    if (chosen.length >= 2) return;
    for (const cand of shuffleArray(pool, rng)) {
      if (chosen.length >= 2) break;
      if (canUse(cand)) {
        usedWords.add(normalizeWordKey(cand.word));
        usedMeanings.add(normalizeMeaning(cand.meaning));
        chosen.push({
          word: cand.word,
          meaning: cand.meaning,
          illustration: cand.illustration || '',
          isCorrect: false,
        });
      }
    }
  };

  const others = allNotebookEntries.filter((e) => normalizeWordKey(e.word) !== targetKey);
  const sameMonthSamePos = targetPos
    ? others.filter((e) => monthKeyOf(e.firstSeenDay || e.addedAt) === targetMonth && (e.pos || '').toLowerCase() === targetPos)
    : [];
  const sameMonth = others.filter((e) => monthKeyOf(e.firstSeenDay || e.addedAt) === targetMonth);
  const samePos = targetPos
    ? others.filter((e) => (e.pos || '').toLowerCase() === targetPos)
    : [];

  takeFrom(sameMonthSamePos);
  takeFrom(sameMonth);
  takeFrom(samePos);
  takeFrom(others);

  if (chosen.length < 2) {
    const normalizedLex = normalizeLexiconPool(lexiconPool);
    const lexSamePos = targetPos
      ? normalizedLex.filter((e) => (e.pos || '').toLowerCase() === targetPos)
      : [];
    takeFrom(lexSamePos);
    takeFrom(normalizedLex);
  }

  return chosen;
}

/**
 * Tạo danh sách câu hỏi cho chế độ Con tự ôn với pet (self).
 * Xen kẽ ngẫu nhiên 50/50 giữa 'listen_to_meaning' (Nghe → chọn nghĩa) và 'meaning_to_word' (Nghĩa → chọn từ).
 */
export function buildSelfQuizItems(targetEntries, allNotebookEntries = [], lexiconPool = [], rng = Math.random) {
  const list = shuffleArray(targetEntries || [], rng);
  const n = list.length;
  const listenCount = Math.floor(n / 2);
  const kinds = shuffleArray(
    Array.from({ length: n }, (_, i) => (i < listenCount ? 'listen_to_meaning' : 'meaning_to_word')),
    rng
  );

  return list.map((entry, idx) => {
    const distractors = pickDistractors(entry, allNotebookEntries, lexiconPool, rng);
    const correctOpt = {
      word: entry.word,
      meaning: entry.meaning,
      illustration: entry.illustration || '',
      isCorrect: true,
    };
    const options = shuffleArray([correctOpt, ...distractors], rng);
    return {
      id: `${normalizeWordKey(entry.word)}_${idx}`,
      entry,
      kind: kinds[idx],
      options,
    };
  });
}

/**
 * Tạo danh sách thẻ cho chế độ Ba mẹ ôn cùng con (parent).
 */
export function buildParentQuizItems(targetEntries, rng = Math.random) {
  return shuffleArray(targetEntries || [], rng).map((entry, idx) => ({
    id: `${normalizeWordKey(entry.word)}_${idx}`,
    entry,
  }));
}

/**
 * Tính danh sách lần gọi addSkillPoints(quizCategory, correct, total) ở cuối lượt dò (mục 5).
 * Không gọi cho lượt "Dò lại từ sai" (isRetryWrong = true).
 */
export function computeSkillAwards({ mode, parentQuestionType = 'pet_reads', isRetryWrong = false, results = [] }) {
  if (isRetryWrong || !Array.isArray(results) || results.length === 0) {
    return [];
  }

  if (mode === 'self') {
    const listen = results.filter((r) => r.kind === 'listen_to_meaning');
    const read = results.filter((r) => r.kind === 'meaning_to_word');
    const awards = [];
    if (listen.length > 0) {
      const correct = listen.filter((r) => r.correct).length;
      if (correct > 0) awards.push({ quizCategory: 'listenPick', correct, total: listen.length });
    }
    if (read.length > 0) {
      const correct = read.filter((r) => r.correct).length;
      if (correct > 0) awards.push({ quizCategory: 'vocab', correct, total: read.length });
    }
    return awards;
  }

  if (mode === 'parent') {
    const total = results.length;
    const correct = results.filter((r) => r.correct).length;
    if (correct <= 0) return [];
    const quizCategory = parentQuestionType === 'parent_reads' ? 'wordGuess' : 'listenPick';
    return [{ quizCategory, correct, total }];
  }

  return [];
}
