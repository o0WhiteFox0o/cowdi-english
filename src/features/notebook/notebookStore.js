// Lõi lưu trữ & hydrate Sổ tay từ phía client (dùng chung công thức v5.0 từ shared/notebook-core.js).
import {
  NOTEBOOK_MILESTONES,
  SEEN_REMEMBER_THRESHOLD,
  CORRECT_REMEMBER_THRESHOLD,
  MAY_FORGET_DAYS,
  TAP_WORD_HISTORY_LIMIT,
  todayDateStr,
  localDayOf,
  normalizeWordKey,
  monthKeyOf,
  daysBetween,
  isWordRemembered,
  getWordStatus,
  isWordMayForget,
  normalizeEntry,
  recordSeen,
  rememberByLevel,
  recordQuiz,
  migrateNotebookV5,
  mergeNotebookState,
  selectReviewBatch,
  getNextMilestone,
  crossedMilestone,
  countMayForgetWords,
  getNotebookSummary,
} from '../../../shared/notebook-core.js';
import { wordTier } from '../../../shared/word-tier.js';

export {
  NOTEBOOK_MILESTONES,
  SEEN_REMEMBER_THRESHOLD,
  CORRECT_REMEMBER_THRESHOLD,
  MAY_FORGET_DAYS,
  TAP_WORD_HISTORY_LIMIT,
  todayDateStr,
  localDayOf,
  normalizeWordKey,
  monthKeyOf,
  daysBetween,
  isWordRemembered,
  getWordStatus,
  isWordMayForget,
  normalizeEntry,
  recordSeen,
  rememberByLevel,
  recordQuiz,
  migrateNotebookV5,
  mergeNotebookState,
  selectReviewBatch,
  getNextMilestone,
  crossedMilestone,
  countMayForgetWords,
  getNotebookSummary,
};

export const PARENT_QUESTION_TYPE_KEY = 'cowdi_notebook_parent_qtype';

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
 * Gom danh sách từ theo tháng của firstSeenDay (mới nhất trước).
 */
export function groupEntriesByMonth(entriesList) {
  const groups = new Map();
  for (const e of entriesList) {
    const mk = monthKeyOf(e.firstSeenDay || e.addedAt);
    if (!groups.has(mk)) groups.set(mk, []);
    groups.get(mk).push(e);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, items]) => ({ monthKey, items }));
}

export function getNotebookCacheKey(userId) {
  return userId ? `cowdi_notebook_v3_${userId}` : 'cowdi_notebook_v3_guest';
}

export function loadNotebookCache(userId, storageBackend) {
  const store = storageBackend || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return { entries: {}, lastQuiz: null, milestonesReached: [] };
  try {
    const raw = store.getItem(getNotebookCacheKey(userId));
    if (!raw) return { entries: {}, lastQuiz: null, milestonesReached: [] };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object') {
      return {
        entries: parsed.entries,
        lastQuiz: parsed.lastQuiz || null,
        milestonesReached: Array.isArray(parsed.milestonesReached) ? parsed.milestonesReached : [],
        notebookV5Migrated: Boolean(parsed.notebookV5Migrated),
        notebookLevelApplied: Boolean(parsed.notebookLevelApplied),
        pendingMilestoneCelebration: parsed.pendingMilestoneCelebration ?? null,
      };
    }
  } catch { /* ignore */ }
  return { entries: {}, lastQuiz: null, milestonesReached: [] };
}

export function saveNotebookCache(userId, state, storageBackend) {
  const store = storageBackend || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(getNotebookCacheKey(userId), JSON.stringify(state));
  } catch { /* ignore */ }
}

/**
 * Tải đủ toàn bộ từ lưu trên web (phân trang, không dừng ở 200).
 */
export async function fetchAllSavedWebWords(authFetch, pageSize = 200) {
  const all = [];
  let offset = 0;
  let total = Infinity;
  let guard = 0;

  while (offset < total && guard < 100) {
    guard += 1;
    const res = await authFetch(`/api/dict/saved?limit=${pageSize}&offset=${offset}`);
    if (!res.ok) break;
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    total = Number.isFinite(Number(data?.total)) ? Number(data.total) : offset + items.length;
    all.push(...items);
    if (items.length < pageSize) break;
    offset += items.length;
  }
  return all;
}

/**
 * Gộp nguồn từ sẵn có (userData.notebook + cache + wordProgress + srsData + savedWebWords)
 * theo công thức v3.2 (recordSeen khi gặp mới / ngày mới).
 */
export function hydrateNotebookState({
  baseNotebook,
  cachedNotebook,
  userData,
  savedWebWords = [],
  wordMap = {},
  today = todayDateStr(),
}) {
  let state = mergeNotebookState(cachedNotebook, baseNotebook);

  const upsertSeen = (rawWord, seenDay, meta = {}) => {
    const key = normalizeWordKey(rawWord);
    if (!key) return;
    const dictInfo = wordMap[key] || wordMap[rawWord] || null;
    const meaning = meta.meaning || state.entries?.[key]?.meaning || dictInfo?.meaning || '';
    if (!meaning) return;
    // Nguồn không có ngày gặp thật (vd thẻ SRS chưa ôn lần nào) → chỉ dùng để TẠO từ,
    // không được cộng lần gặp mỗi khi mở sổ (lỗi cũ: mở sổ 5 ngày là mọi từ thành Đã nhớ).
    const hasRealDay = Boolean(seenDay);
    // Không nhận ngày trong tương lai (đồng hồ máy lệch)
    const rawDay = String(seenDay || today).slice(0, 10);
    const day = rawDay > today ? today : rawDay;

    if (!state.entries[key]) {
      const res = recordSeen(state, dictInfo?.word || String(rawWord).trim(), day, {
        meaning,
        pos: meta.pos || dictInfo?.pos || '',
        illustration: meta.illustration || dictInfo?.illustration || '',
        source: meta.source,
      });
      state = res.nextState;
      // Chuyển dữ liệu cũ: chỉ thẻ SRS "nhớ lâu" (rememberedLegacy) mới vào thẳng Đã nhớ.
      // Bộ đếm cũ (encounterTotal, lookup_count) tăng nhiều lần trong 1 ngày nên chỉ nâng tối đa SEEN_REMEMBER_THRESHOLD - 1.
      const legacySeen = meta.rememberedLegacy
        ? SEEN_REMEMBER_THRESHOLD
        : Math.min(SEEN_REMEMBER_THRESHOLD - 1, Number(meta.initialSeenCount) || 1);
      if (legacySeen > 1) {
        const cur = state.entries[key];
        const boosted = Math.max(cur.seenCount, legacySeen);
        state = {
          ...state,
          entries: {
            ...state.entries,
            [key]: {
              ...cur,
              seenCount: boosted,
              status: boosted >= SEEN_REMEMBER_THRESHOLD || cur.correctCount >= CORRECT_REMEMBER_THRESHOLD ? 'remembered' : 'seen',
            },
          },
        };
      }
    } else {
      // Nếu ngày gặp từ nguồn mới hơn lastSeenDay trong sổ -> +1 seenCount (tối đa 1 lần/ngày)
      const cur = normalizeEntry(state.entries[key], today);
      if (hasRealDay && !meta.createOnly && day > cur.lastSeenDay) {
        const res = recordSeen(state, cur.word, day, {
          meaning,
          pos: meta.pos || dictInfo?.pos || '',
          illustration: meta.illustration || dictInfo?.illustration || '',
          source: meta.source,
        });
        state = res.nextState;
      } else if ((!cur.meaning && meaning) || (!cur.source && meta.source)) {
        state = {
          ...state,
          entries: {
            ...state.entries,
            [key]: { ...cur, meaning: cur.meaning || meaning, source: cur.source || meta.source || null },
          },
        };
      }
    }
  };

  // 1. Từ wordProgress (đã học trong bài học)
  for (const [wid, prog] of Object.entries(userData?.wordProgress || {})) {
    if (!prog || typeof prog !== 'object') continue;
    const day = localDayOf(prog.lastSeenAt || prog.lastCorrectAt);
    upsertSeen(wid, day, {
      source: 'lesson',
      initialSeenCount: Math.max(1, Number(prog.encounterTotal || 1)),
    });
  }

  // 2. Từ srsData
  for (const [word, card] of Object.entries(userData?.srsData || {})) {
    if (!card || typeof card !== 'object') continue;
    const day = localDayOf(card.lastReview || card.lastReviewedAt);
    upsertSeen(word, day, {
      source: 'lesson',
      rememberedLegacy: (card.repetitions || 0) >= 3 && (card.interval || 0) >= 7,
      initialSeenCount: Math.max(1, Number(card.repetitions || 1)),
    });
  }

  // 3. Từ lưu trên web (Cowdi Dict extension — đã phân trang đủ)
  for (const item of savedWebWords || []) {
    if (!item?.word) continue;
    const day = localDayOf(item.updatedAt || item.savedAt || item.createdAt);
    // Tra nhiều lần trong 1 ngày chỉ tính 1 lần gặp → từ web mới luôn bắt đầu 1/SEEN_REMEMBER_THRESHOLD.
    upsertSeen(item.word, day, {
      meaning: item.meaningVi || item.meaning || '',
      pos: item.pos || '',
      source: 'web',
      // Lần gặp sau đó do server ghi ngay lúc đồng bộ Cowdi Dict (theo ngày tra thật) → ở đây chỉ tạo từ còn thiếu.
      createOnly: true,
    });
  }

  state = migrateNotebookV5(state, {
    learnerGroup: userData?.learnerGroup || null,
    wordTierFn: wordTier,
    today,
  });

  return state;
}


/**
 * Chữ ký gọn của sổ để biết có cần đồng bộ lên server không
 * (bỏ qua updatedAt vì recordSeen luôn đổi giá trị này).
 */
export function notebookSignature(state) {
  const entries = state?.entries || {};
  const parts = [
    `v5:${state?.notebookV5Migrated ? 1 : 0}|lv:${state?.notebookLevelApplied ? 1 : 0}`,
  ];
  for (const k of Object.keys(entries).sort()) {
    const e = entries[k] || {};
    parts.push(`${k}|${e.seenCount || 0}|${e.correctCount || 0}|${e.lastSeenDay || ''}|${e.source || ''}|${e.mayForget ? 1 : 0}|${e.rememberedBy || ''}|${e.meaning ? 1 : 0}`);
  }
  return parts.join(';');
}
