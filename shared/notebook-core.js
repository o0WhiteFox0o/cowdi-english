// shared/notebook-core.js
// Lõi thuần JS dùng chung giữa frontend (src/) và backend (server/):
// - Công thức nhớ Sổ tay từ v3.2 (seenCount, correctCount, dò sai, Có thể quên)
// - Mốc thành tích
// - Quy tắc merge đồng bộ đa thiết bị (PUT /api/progress & useUser)

export const NOTEBOOK_MILESTONES = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500];
export const SEEN_REMEMBER_THRESHOLD = 5;
export const CORRECT_REMEMBER_THRESHOLD = 2;
export const MAY_FORGET_DAYS = 14;
export const TAP_WORD_HISTORY_LIMIT = 10;

export function todayDateStr(now = Date.now()) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Đổi một mốc thời gian ISO (UTC) sang ngày local YYYY-MM-DD.
 * Tránh lỗi học lúc 0h–7h sáng (giờ VN) bị tính sang ngày hôm trước theo UTC.
 * timeZone: dùng ở server (vd 'Asia/Ho_Chi_Minh'); client bỏ trống = giờ máy.
 */
export function localDayOf(isoOrMs, timeZone) {
  if (!isoOrMs) return null;
  const t = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(t)) return typeof isoOrMs === 'string' ? isoOrMs.slice(0, 10) : null;
  if (!timeZone) return todayDateStr(t);
  try {
    // en-CA cho định dạng YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date(t));
  } catch {
    return todayDateStr(t);
  }
}

export const NOTEBOOK_SOURCES = ['lesson', 'web', 'card'];

function cleanSource(src) {
  return NOTEBOOK_SOURCES.includes(src) ? src : null;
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
  const a = new Date(`${String(fromDateStr).slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${String(toDateStr).slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.floor((b - a) / 86400000));
}

function minDateStr(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return String(a) <= String(b) ? a : b;
}

function maxDateStr(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return String(a) >= String(b) ? a : b;
}

/**
 * Từ ở trạng thái "Đã nhớ" khi:
 * - seenCount >= 5, HOẶC
 * - correctCount >= 2
 */
export function isWordRemembered(entry) {
  if (!entry) return false;
  return (Number(entry.seenCount) || 0) >= SEEN_REMEMBER_THRESHOLD
    || (Number(entry.correctCount) || 0) >= CORRECT_REMEMBER_THRESHOLD;
}

/**
 * Trạng thái từ: 'remembered' (Đã nhớ) | 'seen' (Đã gặp).
 */
export function getWordStatus(entry) {
  return isWordRemembered(entry) ? 'remembered' : 'seen';
}

/**
 * v3.2: "Có thể quên" CHỈ áp dụng cho từ Đã gặp (!isWordRemembered)
 * có lastSeenDay cách hiện tại >= 14 ngày.
 * Từ Đã nhớ KHÔNG BAO GIỜ bị nhắc "Có thể quên".
 */
export function isWordMayForget(entry, today = todayDateStr()) {
  if (!entry) return false;
  if (isWordRemembered(entry)) return false;
  const refDay = entry.lastSeenDay || entry.firstSeenDay || entry.addedAt;
  if (!refDay) return false;
  return daysBetween(refDay, today) >= MAY_FORGET_DAYS;
}

/**
 * Chuẩn hoá một entry (tương thích dữ liệu cũ chưa có seenCount/correctCount/firstSeenDay).
 */
export function normalizeEntry(raw, fallbackToday = todayDateStr()) {
  if (!raw || typeof raw !== 'object') return null;
  const word = String(raw.word || '').trim();
  if (!word) return null;
  const firstSeenDay = String(raw.firstSeenDay || raw.addedAt || raw.lastSeenDay || fallbackToday).slice(0, 10);
  const lastSeenDay = String(raw.lastSeenDay || raw.addedAt || firstSeenDay).slice(0, 10);
  const seenCount = Math.max(1, Number(raw.seenCount ?? (raw.remembered ? SEEN_REMEMBER_THRESHOLD : 1)) || 1);
  const correctCount = Math.max(0, Number(raw.correctCount ?? raw.correctStreak ?? 0) || 0);
  const entry = {
    word,
    meaning: String(raw.meaning || '').trim(),
    pos: String(raw.pos || '').trim(),
    illustration: raw.illustration || '',
    source: cleanSource(raw.source),
    firstSeenDay,
    lastSeenDay,
    seenCount,
    correctCount,
    lastCorrectDay: raw.lastCorrectDay ? String(raw.lastCorrectDay).slice(0, 10) : null,
    lastQuizDay: raw.lastQuizDay ? String(raw.lastQuizDay).slice(0, 10) : (raw.lastQuizAt ? String(raw.lastQuizAt).slice(0, 10) : null),
    lastQuizAt: raw.lastQuizAt || null,
    lastResult: raw.lastResult || null,
    updatedAt: raw.updatedAt || null,
  };
  entry.status = getWordStatus(entry);
  return entry;
}

/**
 * v3.2: Gặp từ trong bài học hoặc tra/lưu trên web.
 * - seenCount +1, mỗi ngày tối đa 1 lần (so với lastSeenDay).
 * - seenCount >= 5 -> Đã nhớ.
 */
export function recordSeen(state, word, today = todayDateStr(), meta = {}) {
  const key = normalizeWordKey(word);
  if (!key) {
    return { nextState: state, entry: null, prevRemembered: false, nextRemembered: false, justRemembered: false };
  }
  const entries = state?.entries || {};
  const rawExisting = entries[key];
  const existing = rawExisting ? normalizeEntry(rawExisting, today) : null;
  const nowIso = meta.nowIso || new Date().toISOString();

  if (!existing) {
    const created = {
      word: String(word).trim(),
      meaning: meta.meaning || '',
      pos: meta.pos || '',
      illustration: meta.illustration || '',
      source: cleanSource(meta.source),
      firstSeenDay: today,
      lastSeenDay: today,
      seenCount: 1,
      correctCount: 0,
      lastCorrectDay: null,
      lastQuizDay: null,
      lastQuizAt: null,
      lastResult: null,
      status: 'seen',
      updatedAt: nowIso,
    };
    return {
      nextState: { ...state, entries: { ...entries, [key]: created } },
      entry: created,
      prevRemembered: false,
      nextRemembered: false,
      justRemembered: false,
    };
  }

  const prevRemembered = isWordRemembered(existing);
  // Mỗi ngày tối đa 1 lần. Ngày cũ hơn lần gặp gần nhất (dữ liệu đồng bộ trễ) không tính thêm.
  const alreadyCounted = String(today) <= String(existing.lastSeenDay || '');
  if (alreadyCounted && (existing.source || !meta.source) && (existing.meaning || !meta.meaning)) {
    return { nextState: state, entry: existing, prevRemembered, nextRemembered: prevRemembered, justRemembered: false };
  }
  const nextSeenCount = alreadyCounted ? existing.seenCount : existing.seenCount + 1;
  const nextLastSeenDay = maxDateStr(existing.lastSeenDay, today);
  const nextEntry = {
    ...existing,
    meaning: existing.meaning || meta.meaning || '',
    pos: existing.pos || meta.pos || '',
    illustration: existing.illustration || meta.illustration || '',
    source: existing.source || cleanSource(meta.source),
    seenCount: nextSeenCount,
    lastSeenDay: nextLastSeenDay,
    updatedAt: nowIso,
  };
  nextEntry.status = getWordStatus(nextEntry);

  const nextRemembered = isWordRemembered(nextEntry);
  return {
    nextState: { ...state, entries: { ...entries, [key]: nextEntry } },
    entry: nextEntry,
    prevRemembered,
    nextRemembered,
    justRemembered: !prevRemembered && nextRemembered,
  };
}

/**
 * v3.2: Ghi nhận kết quả dò 1 từ (Đúng / Sai).
 * - Đúng: correctCount +1, mỗi ngày tối đa 1 lần, KHÔNG tính ngày gặp đầu (today === firstSeenDay);
 *   correctCount >= 2 -> Đã nhớ.
 * - Sai: về Đã gặp, seenCount = 1, correctCount = 0.
 */
export function recordQuiz(state, word, today = todayDateStr(), isCorrect = true, meta = {}) {
  const key = normalizeWordKey(word);
  if (!key) {
    return { nextState: state, entry: null, prevRemembered: false, nextRemembered: false, justRemembered: false };
  }
  const entries = state?.entries || {};
  const existing = entries[key]
    ? normalizeEntry(entries[key], today)
    : {
        word: String(word).trim(),
        meaning: meta.meaning || '',
        pos: meta.pos || '',
        illustration: meta.illustration || '',
        source: cleanSource(meta.source),
        firstSeenDay: today,
        lastSeenDay: today,
        seenCount: 1,
        correctCount: 0,
        lastCorrectDay: null,
        lastQuizDay: null,
        lastQuizAt: null,
        lastResult: null,
        status: 'seen',
        updatedAt: null,
      };

  const prevRemembered = isWordRemembered(existing);
  const nowIso = meta.nowIso || new Date().toISOString();
  let nextEntry;

  if (isCorrect) {
    const isFirstDay = today === existing.firstSeenDay;
    const alreadyCorrectToday = existing.lastCorrectDay === today;
    const canIncrementCorrect = !isFirstDay && !alreadyCorrectToday;
    const nextCorrectCount = canIncrementCorrect
      ? existing.correctCount + 1
      : existing.correctCount;
    const nextLastCorrectDay = canIncrementCorrect ? today : existing.lastCorrectDay;

    nextEntry = {
      ...existing,
      correctCount: nextCorrectCount,
      lastCorrectDay: nextLastCorrectDay,
      lastSeenDay: maxDateStr(existing.lastSeenDay, today),
      lastQuizDay: today,
      lastQuizAt: nowIso,
      lastResult: 'correct',
      updatedAt: nowIso,
    };
  } else {
    // Dò sai → Đã gặp, seenCount = 1, correctCount = 0
    nextEntry = {
      ...existing,
      seenCount: 1,
      correctCount: 0,
      lastCorrectDay: null,
      lastSeenDay: today,
      lastQuizDay: today,
      lastQuizAt: nowIso,
      lastResult: 'wrong',
      updatedAt: nowIso,
    };
  }

  nextEntry.status = getWordStatus(nextEntry);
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

/**
 * Quy tắc merge 2 trạng thái Sổ tay từ (client ↔ server) theo v3.2 mục 2:
 * - Gộp tập từ theo word key.
 * - Nếu 1 bên có lượt dò sai mới hơn rõ ràng (updatedAt / lastQuizAt lớn hơn) → tôn trọng kết quả mới hơn.
 * - Ngược lại: firstSeenDay = min, lastSeenDay/lastQuizDay/lastCorrectDay = max,
 *   seenCount = max, correctCount = max.
 * - Metadata cấp sổ (lastQuiz) lấy bản có lastQuiz.at mới hơn.
 */
export function mergeNotebookState(local, remote) {
  const a = local && typeof local === 'object' ? local : { entries: {} };
  const b = remote && typeof remote === 'object' ? remote : { entries: {} };

  const aEntries = a.entries && typeof a.entries === 'object' ? a.entries : {};
  const bEntries = b.entries && typeof b.entries === 'object' ? b.entries : {};
  const allKeys = new Set([...Object.keys(aEntries), ...Object.keys(bEntries)]);
  const mergedEntries = {};

  const tsOf = (e) => {
    const t = Date.parse(e?.updatedAt || e?.lastQuizAt || '');
    return Number.isFinite(t) ? t : 0;
  };

  for (const key of allKeys) {
    const ea = normalizeEntry(aEntries[key]);
    const eb = normalizeEntry(bEntries[key]);
    if (!ea && !eb) continue;
    if (!ea) { mergedEntries[key] = eb; continue; }
    if (!eb) { mergedEntries[key] = ea; continue; }

    const ta = tsOf(ea);
    const tb = tsOf(eb);
    const newer = tb > ta ? eb : ea;
    const older = tb > ta ? ea : eb;

    // Nếu bản mới hơn vừa dò sai sau thời điểm bản cũ cập nhật → giữ trạng thái reset của bản mới
    const newerIsRecentWrong = newer.lastResult === 'wrong'
      && tsOf(newer) > tsOf(older)
      && (newer.lastQuizDay || '') >= (older.lastQuizDay || '');

    const merged = {
      word: newer.word || older.word,
      meaning: newer.meaning || older.meaning,
      pos: newer.pos || older.pos,
      illustration: newer.illustration || older.illustration,
      // Nguồn = nguồn của lần gặp đầu tiên
      source: (String(ea.firstSeenDay) <= String(eb.firstSeenDay) ? (ea.source || eb.source) : (eb.source || ea.source)) || null,
      firstSeenDay: minDateStr(ea.firstSeenDay, eb.firstSeenDay),
      lastSeenDay: maxDateStr(ea.lastSeenDay, eb.lastSeenDay),
      seenCount: newerIsRecentWrong ? newer.seenCount : Math.max(ea.seenCount, eb.seenCount),
      correctCount: newerIsRecentWrong ? newer.correctCount : Math.max(ea.correctCount, eb.correctCount),
      lastCorrectDay: newerIsRecentWrong ? null : maxDateStr(ea.lastCorrectDay, eb.lastCorrectDay),
      lastQuizDay: maxDateStr(ea.lastQuizDay, eb.lastQuizDay),
      lastQuizAt: maxDateStr(ea.lastQuizAt, eb.lastQuizAt),
      lastResult: tb >= ta ? eb.lastResult : ea.lastResult,
      updatedAt: maxDateStr(ea.updatedAt, eb.updatedAt),
    };
    merged.status = getWordStatus(merged);
    mergedEntries[key] = merged;
  }

  // Merge lastQuiz (lần dò gần nhất)
  const lqA = a.lastQuiz && typeof a.lastQuiz === 'object' ? a.lastQuiz : null;
  const lqB = b.lastQuiz && typeof b.lastQuiz === 'object' ? b.lastQuiz : null;
  let lastQuiz = lqA || lqB || null;
  if (lqA && lqB) {
    const tA = Date.parse(lqA.at || '') || 0;
    const tB = Date.parse(lqB.at || '') || 0;
    lastQuiz = tB > tA ? lqB : lqA;
  }

  // Merge danh sách mốc đã đạt
  const miles = new Set([
    ...(Array.isArray(a.milestonesReached) ? a.milestonesReached : []),
    ...(Array.isArray(b.milestonesReached) ? b.milestonesReached : []),
  ]);

  return {
    entries: mergedEntries,
    lastQuiz,
    milestonesReached: [...miles].sort((x, y) => x - y),
  };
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

export function countMayForgetWords(notebookState, today = todayDateStr()) {
  const entries = notebookState?.entries;
  if (!entries || typeof entries !== 'object') return 0;
  let count = 0;
  for (const raw of Object.values(entries)) {
    const e = normalizeEntry(raw, today);
    if (e && isWordMayForget(e, today)) count += 1;
  }
  return count;
}

export function getNotebookSummary(entriesList, today = todayDateStr()) {
  const list = Array.isArray(entriesList) ? entriesList : Object.values(entriesList || {});
  let remembered = 0;
  let mayForget = 0;
  let seen = 0;

  for (const raw of list) {
    const e = normalizeEntry(raw, today);
    if (!e) continue;
    if (isWordRemembered(e)) {
      remembered += 1;
    } else {
      seen += 1;
      if (isWordMayForget(e, today)) mayForget += 1;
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
    seen,
    learning: seen, // alias tương thích UI
    mayForget,
    nextMilestone,
    toMilestone,
    notebookState,
  };
}
