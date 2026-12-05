// Lõi dữ liệu & công thức nhớ của Sổ tay từ (v3.0 + v3.2 + v3.3).
// Tách thuần JS để dễ unit test độc lập với React.

export const NOTEBOOK_MILESTONES = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500];
export const MAY_FORGET_DAYS = 14;
export const TAP_WORD_HISTORY_LIMIT = 10;
export const PARENT_QUESTION_TYPE_KEY = 'cowdi_notebook_parent_qtype';

export function todayDateStr(now = Date.now()) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeWordKey(word) {
  return String(word || '').trim().toLowerCase();
}

export function monthKeyOf(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return todayDateStr().slice(0, 7);
  return dateStr.slice(0, 7);
}

export function daysBetween(fromDateStr, toDateStr) {
  if (!fromDateStr || !toDateStr) return 0;
  const a = new Date(`${fromDateStr.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${toDateStr.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.floor((b - a) / 86400000));
}

/**
 * Từ được coi là "Đã nhớ" khi trả lời đúng liên tiếp ≥ 2 lần (hoặc đã đánh dấu remembered từ SRS).
 * Khi trả lời sai, correctStreak về 0 và remembered = false.
 */
export function isWordRemembered(entry) {
  if (!entry) return false;
  if (entry.lastResult === 'wrong') return false;
  return Boolean(entry.remembered || (entry.correctStreak || 0) >= 2);
}

/**
 * Từ "Có thể quên": đang ở trạng thái Đã nhớ nhưng đã ≥ MAY_FORGET_DAYS ngày chưa ôn lại.
 */
export function isWordMayForget(entry, today = todayDateStr()) {
  if (!isWordRemembered(entry)) return false;
  const refDate = entry.lastQuizAt || entry.addedAt;
  if (!refDate) return false;
  return daysBetween(refDate, today) >= MAY_FORGET_DAYS;
}

/**
 * Công thức v3.2/v3.3: ghi nhận 1 lần dò từ (Đúng / Sai).
 * Trả về { nextState, entry, prevRemembered, nextRemembered, justRemembered }.
 */
export function recordQuiz(state, word, today = todayDateStr(), isCorrect = true) {
  const key = normalizeWordKey(word);
  if (!key) {
    return { nextState: state, entry: null, prevRemembered: false, nextRemembered: false, justRemembered: false };
  }
  const entries = state?.entries || {};
  const existing = entries[key] || {
    word: String(word).trim(),
    meaning: '',
    pos: '',
    illustration: '',
    addedAt: today,
    correctStreak: 0,
    correctDays: [],
    wrongCount: 0,
    lastQuizAt: null,
    lastResult: null,
    remembered: false,
  };

  const prevRemembered = isWordRemembered(existing);
  let nextEntry;
  if (isCorrect) {
    const nextStreak = (existing.correctStreak || 0) + 1;
    const prevDays = Array.isArray(existing.correctDays) ? existing.correctDays : [];
    const nextDays = prevDays.includes(today) ? prevDays : [...prevDays, today];
    const nextRemembered = prevRemembered || nextStreak >= 2;
    nextEntry = {
      ...existing,
      correctStreak: nextStreak,
      correctDays: nextDays,
      lastQuizAt: today,
      lastResult: 'correct',
      remembered: nextRemembered,
    };
  } else {
    nextEntry = {
      ...existing,
      correctStreak: 0,
      wrongCount: (existing.wrongCount || 0) + 1,
      lastQuizAt: today,
      lastResult: 'wrong',
      remembered: false,
    };
  }

  const nextRemembered = isWordRemembered(nextEntry);
  const justRemembered = !prevRemembered && nextRemembered;
  const nextState = {
    ...state,
    entries: {
      ...entries,
      [key]: nextEntry,
    },
  };

  return { nextState, entry: nextEntry, prevRemembered, nextRemembered, justRemembered };
}

export function getNextMilestone(rememberedCount) {
  const n = Math.max(0, Number(rememberedCount) || 0);
  for (const m of NOTEBOOK_MILESTONES) {
    if (m > n) {
      return { nextMilestone: m, toMilestone: m - n };
    }
  }
  const next = Math.ceil((n + 1) / 100) * 100;
  return { nextMilestone: next, toMilestone: next - n };
}

export function crossedMilestone(prevRememberedCount, nextRememberedCount) {
  if (nextRememberedCount <= prevRememberedCount) return null;
  let reached = null;
  for (const m of NOTEBOOK_MILESTONES) {
    if (prevRememberedCount < m && nextRememberedCount >= m) {
      reached = m;
    }
  }
  return reached;
}

/**
 * Tổng hợp tình trạng sổ cho bìa sổ và sự kiện notebook_enter (mục 4.1 & 4.2).
 */
export function getNotebookSummary(entriesList, today = todayDateStr()) {
  const list = Array.isArray(entriesList) ? entriesList : Object.values(entriesList || {});
  let remembered = 0;
  let mayForget = 0;
  let learning = 0;

  for (const e of list) {
    if (isWordRemembered(e)) {
      remembered += 1;
      if (isWordMayForget(e, today)) mayForget += 1;
    } else {
      learning += 1;
    }
  }

  const { nextMilestone, toMilestone } = getNextMilestone(remembered);
  let notebookState = 'clean';
  if (mayForget > 0) {
    notebookState = 'may_forget';
  } else if (remembered > 0 && toMilestone <= 5) {
    notebookState = 'near_milestone';
  }

  return {
    total: list.length,
    remembered,
    learning,
    mayForget,
    nextMilestone,
    toMilestone,
    notebookState,
  };
}

/**
 * Chọn 1 từ Đã nhớ ngẫu nhiên khi chạm pet trên bìa (P2).
 * Không lặp lại từ trong 10 lần chạm gần nhất (nếu đủ từ).
 */
export function pickTapWord(rememberedEntries, recentWords = [], rng = Math.random) {
  const list = Array.isArray(rememberedEntries) ? rememberedEntries : [];
  if (list.length === 0) return { entry: null, nextRecent: recentWords };
  if (list.length === 1) {
    const key = normalizeWordKey(list[0].word);
    return { entry: list[0], nextRecent: [key] };
  }

  const windowRecent = recentWords.slice(-TAP_WORD_HISTORY_LIMIT);
  const recentSet = new Set(windowRecent);
  let pool = list.filter((e) => !recentSet.has(normalizeWordKey(e.word)));

  if (pool.length === 0) {
    // Tổng số từ Đã nhớ ≤ 10: tránh lặp lại từ ngay liền trước
    const lastKey = windowRecent[windowRecent.length - 1];
    pool = list.filter((e) => normalizeWordKey(e.word) !== lastKey);
    if (pool.length === 0) pool = list;
  }

  const idx = Math.floor(rng() * pool.length) % pool.length;
  const picked = pool[idx];
  const pickedKey = normalizeWordKey(picked.word);
  const nextRecent = [...windowRecent, pickedKey].slice(-TAP_WORD_HISTORY_LIMIT);
  return { entry: picked, nextRecent };
}

/**
 * Gom danh sách từ theo tháng (mới nhất trước).
 */
export function groupEntriesByMonth(entriesList) {
  const groups = new Map();
  for (const e of entriesList) {
    const mk = monthKeyOf(e.addedAt);
    if (!groups.has(mk)) groups.set(mk, []);
    groups.get(mk).push(e);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, items]) => ({ monthKey, items }));
}

export function getNotebookStorageKey(userId) {
  return userId ? `cowdi_notebook_v3_${userId}` : 'cowdi_notebook_v3_guest';
}

export function loadNotebookState(userId, storageBackend) {
  const store = storageBackend || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return { entries: {} };
  try {
    const raw = store.getItem(getNotebookStorageKey(userId));
    if (!raw) return { entries: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object') {
      return parsed;
    }
  } catch { /* ignore */ }
  return { entries: {} };
}

export function saveNotebookState(userId, state, storageBackend) {
  const store = storageBackend || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(getNotebookStorageKey(userId), JSON.stringify(state));
  } catch { /* ignore */ }
}

/**
 * Gộp dữ liệu Sổ tay từ với wordProgress, srsData, từ lưu từ web và wordMap của Cowdi.
 */
export function hydrateNotebookEntries({ storedState, userData, savedWebWords = [], wordMap = {}, today = todayDateStr() }) {
  const entries = { ...(storedState?.entries || {}) };

  const upsert = (rawWord, patch = {}) => {
    const key = normalizeWordKey(rawWord);
    if (!key) return;
    const dictInfo = wordMap[key] || wordMap[rawWord] || null;
    const meaning = patch.meaning || entries[key]?.meaning || dictInfo?.meaning || '';
    if (!meaning) return; // Chỉ đưa vào sổ các từ có nghĩa tiếng Việt rõ ràng
    const existing = entries[key];
    entries[key] = {
      word: existing?.word || dictInfo?.word || String(rawWord).trim(),
      meaning,
      pos: existing?.pos || patch.pos || dictInfo?.pos || '',
      illustration: existing?.illustration || patch.illustration || dictInfo?.illustration || dictInfo?.emoji || '',
      addedAt: existing?.addedAt || patch.addedAt || today,
      correctStreak: existing?.correctStreak ?? patch.correctStreak ?? 0,
      correctDays: existing?.correctDays || patch.correctDays || [],
      wrongCount: existing?.wrongCount ?? 0,
      lastQuizAt: existing?.lastQuizAt || patch.lastQuizAt || null,
      lastResult: existing?.lastResult ?? null,
      remembered: existing ? Boolean(existing.remembered) : Boolean(patch.remembered),
    };
  };

  // 1. Từ wordProgress (đã học trong bài học)
  for (const [wid, prog] of Object.entries(userData?.wordProgress || {})) {
    if (!prog || typeof prog !== 'object') continue;
    const addedAt = (prog.lastSeenAt || prog.lastCorrectAt || today).slice(0, 10);
    const known = (prog.points || 0) >= 4 && !prog.wrongPending;
    upsert(wid, {
      addedAt,
      correctStreak: known ? 2 : (prog.correctTotal || 0) > 0 ? 1 : 0,
      lastQuizAt: prog.lastCorrectAt ? prog.lastCorrectAt.slice(0, 10) : null,
      remembered: known,
    });
  }

  // 2. Từ srsData
  for (const [word, card] of Object.entries(userData?.srsData || {})) {
    if (!card || typeof card !== 'object') continue;
    const known = (card.repetitions || 0) >= 3 && (card.interval || 0) >= 7;
    upsert(word, {
      addedAt: (card.lastReview || today).slice(0, 10),
      correctStreak: known ? 2 : Math.min(1, card.repetitions || 0),
      lastQuizAt: card.lastReview ? card.lastReview.slice(0, 10) : null,
      remembered: known,
    });
  }

  // 3. Từ lưu trên web (Cowdi Dict extension)
  for (const item of savedWebWords || []) {
    if (!item?.word) continue;
    upsert(item.word, {
      meaning: item.meaning || item.meaningVi || '',
      pos: item.pos || '',
      addedAt: (item.createdAt || item.savedAt || today).slice(0, 10),
    });
  }

  return { entries };
}
