// shared/notebook-core.js
// Lõi thuần JS dùng chung giữa frontend (src/) và backend (server/):
// - Công thức nhớ Sổ tay từ v5.0 (seenCount >= 3, correctCount >= 2, mayForget chỉ do làm sai,
//   rememberedBy: 'seen' | 'quiz' | 'level', bỏ hẳn luật 14 ngày)
// - Mốc thành tích & chuyển dữ liệu v5 idempotent
// - Quy tắc merge đồng bộ đa thiết bị (PUT /api/progress & useUser)

export const NOTEBOOK_MILESTONES = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500];
export const SEEN_REMEMBER_THRESHOLD = 3;
export const CORRECT_REMEMBER_THRESHOLD = 2;
export const MAY_FORGET_DAYS = 14; // giữ export tương thích cũ (v5.0 không còn dùng luật 14 ngày)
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

export const NOTEBOOK_SOURCES = ['lesson', 'web', 'card', 'book'];

function cleanSource(src) {
  return NOTEBOOK_SOURCES.includes(src) ? src : null;
}

const VALID_REMEMBERED_BY = ['seen', 'quiz', 'level'];
function cleanRememberedBy(val) {
  return VALID_REMEMBERED_BY.includes(val) ? val : null;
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
 * - seenCount >= 3, HOẶC
 * - correctCount >= 2, HOẶC
 * - rememberedBy === 'level' (nhóm Trung bình / Luyện thi gặp từ bậc Cơ bản)
 */
export function isWordRemembered(entry) {
  if (!entry) return false;
  return (Number(entry.seenCount) || 0) >= SEEN_REMEMBER_THRESHOLD
    || (Number(entry.correctCount) || 0) >= CORRECT_REMEMBER_THRESHOLD
    || entry.rememberedBy === 'level';
}

/**
 * Trạng thái từ: 'remembered' (Đã nhớ) | 'seen' (Đã gặp).
 */
export function getWordStatus(entry) {
  return isWordRemembered(entry) ? 'remembered' : 'seen';
}

/**
 * v5.0: "Có thể quên" CHỈ do làm sai khi ôn (mayForget === true).
 * Bỏ hẳn luật 14 ngày; giữ tham số thứ 2 để không vỡ chỗ gọi.
 */
export function isWordMayForget(entry, _today = todayDateStr()) {
  return Boolean(entry?.mayForget);
}

/**
 * Chuẩn hoá một entry (tương thích dữ liệu cũ chưa có seenCount/correctCount/mayForget/rememberedBy/rememberedAt).
 */
export function normalizeEntry(raw, fallbackToday = todayDateStr()) {
  if (!raw || typeof raw !== 'object') return null;
  const word = String(raw.word || '').trim();
  if (!word) return null;
  const firstSeenDay = String(raw.firstSeenDay || raw.addedAt || raw.lastSeenDay || fallbackToday).slice(0, 10);
  const lastSeenDay = String(raw.lastSeenDay || raw.addedAt || firstSeenDay).slice(0, 10);
  const seenCount = Math.max(1, Number(raw.seenCount ?? (raw.remembered ? SEEN_REMEMBER_THRESHOLD : 1)) || 1);
  const correctCount = Math.max(0, Number(raw.correctCount ?? raw.correctStreak ?? 0) || 0);
  const mayForget = Boolean(raw.mayForget);
  let rememberedBy = cleanRememberedBy(raw.rememberedBy);
  let rememberedAt = raw.rememberedAt ? String(raw.rememberedAt).slice(0, 10) : null;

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
    lastResult: raw.lastResult ?? null,
    mayForget,
    rememberedBy,
    rememberedAt,
    updatedAt: raw.updatedAt || null,
  };
  entry.status = getWordStatus(entry);
  if (entry.status === 'remembered') {
    if (!entry.rememberedAt) {
      entry.rememberedAt = fallbackToday;
      if (!entry.rememberedBy) entry.rememberedBy = 'seen';
    } else if (!entry.rememberedBy) {
      entry.rememberedBy = entry.correctCount >= CORRECT_REMEMBER_THRESHOLD ? 'quiz' : 'seen';
    }
  }
  return entry;
}

/**
 * v5.0: Gặp từ trong bài học, tra web, quét thẻ QR hoặc quét sách.
 * - seenCount +1, mỗi ngày tối đa 1 lần (so với lastSeenDay).
 * - seenCount >= 3 -> Đã nhớ (rememberedBy = 'seen').
 * - Không đụng tới mayForget.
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
      mayForget: false,
      rememberedBy: null,
      rememberedAt: null,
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
  const justRemembered = !prevRemembered && nextRemembered;
  if (justRemembered) {
    nextEntry.rememberedBy = 'seen';
    nextEntry.rememberedAt = today;
  }

  return {
    nextState: { ...state, entries: { ...entries, [key]: nextEntry } },
    entry: nextEntry,
    prevRemembered,
    nextRemembered,
    justRemembered,
  };
}

/**
 * v5.0: Ghi nhận từ Đã nhớ ngay theo trình độ (nhóm intermediate / exam gặp lần đầu từ bậc Cơ bản).
 * CHỈ tạo mới khi entry chưa có trong sổ.
 */
export function rememberByLevel(state, word, today = todayDateStr(), meta = {}) {
  const key = normalizeWordKey(word);
  if (!key) {
    return { nextState: state, entry: null, prevRemembered: false, nextRemembered: false, justRemembered: false };
  }
  const entries = state?.entries || {};
  if (entries[key]) {
    const existing = normalizeEntry(entries[key], today);
    const rem = isWordRemembered(existing);
    return { nextState: state, entry: existing, prevRemembered: rem, nextRemembered: rem, justRemembered: false };
  }
  const nowIso = meta.nowIso || new Date().toISOString();
  const created = {
    word: String(word).trim(),
    meaning: meta.meaning || '',
    pos: meta.pos || '',
    illustration: meta.illustration || '',
    source: cleanSource(meta.source) || 'lesson',
    firstSeenDay: today,
    lastSeenDay: today,
    seenCount: 1,
    correctCount: 0,
    lastCorrectDay: null,
    lastQuizDay: null,
    lastQuizAt: null,
    lastResult: null,
    mayForget: false,
    rememberedBy: 'level',
    rememberedAt: today,
    status: 'remembered',
    updatedAt: nowIso,
  };
  return {
    nextState: { ...state, entries: { ...entries, [key]: created } },
    entry: created,
    prevRemembered: false,
    nextRemembered: true,
    justRemembered: true,
  };
}

/**
 * v5.0: Ghi nhận kết quả dò 1 từ (Đúng / Sai).
 * - Đúng: correctCount +1, mỗi ngày tối đa 1 lần, KHÔNG tính ngày gặp đầu (today === firstSeenDay);
 *   mayForget = false; correctCount >= 2 -> Đã nhớ (rememberedBy = 'quiz').
 * - Sai: về Đã gặp, seenCount = 1, correctCount = 0, mayForget = true, rememberedBy = null.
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
        mayForget: false,
        rememberedBy: null,
        rememberedAt: null,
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
      mayForget: false,
      updatedAt: nowIso,
    };
  } else {
    // Dò sai → Đã gặp, seenCount = 1, correctCount = 0, mayForget = true
    nextEntry = {
      ...existing,
      seenCount: 1,
      correctCount: 0,
      lastCorrectDay: null,
      lastSeenDay: today,
      lastQuizDay: today,
      lastQuizAt: nowIso,
      lastResult: 'wrong',
      mayForget: true,
      rememberedBy: null,
      rememberedAt: null,
      updatedAt: nowIso,
    };
  }

  nextEntry.status = getWordStatus(nextEntry);
  const nextRemembered = isWordRemembered(nextEntry);
  const justRemembered = !prevRemembered && nextRemembered;
  if (justRemembered) {
    nextEntry.rememberedBy = 'quiz';
    nextEntry.rememberedAt = today;
  }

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
 * Chuyển dữ liệu Sổ tay từ cũ lên v5.0 (§1.4) — chạy 1 lần, idempotent.
 * - Bước 1: mayForget = (lastResult === 'wrong' || lastResult === false)
 * - Bước 2: từ seenCount 3–4 tự thành Đã nhớ theo ngưỡng mới; điền rememberedAt/rememberedBy
 * - Bước 3: nhóm intermediate/exam — từ đang seen, correctCount === 0, không bị sai, tier === 1 → Đã nhớ (rememberedBy: 'level')
 * - Bước 4: đổi nhóm từ beginner sang nhóm khác -> truyền state có notebookLevelApplied: false để chạy lại Bước 3
 * - Bước 5: nhiều từ vượt mốc cùng lúc -> ghi hết vào milestonesReached, pet ăn mừng 1 lần (mốc cao nhất)
 */
export function migrateNotebookV5(state, { learnerGroup = null, wordTierFn = null, today = todayDateStr() } = {}) {
  const base = state && typeof state === 'object' ? state : { entries: {}, lastQuiz: null, milestonesReached: [] };
  const isAdvancedGroup = learnerGroup === 'intermediate' || learnerGroup === 'exam';
  const needBaseMigration = !base.notebookV5Migrated;
  const needLevelPass = isAdvancedGroup && !base.notebookLevelApplied && typeof wordTierFn === 'function';

  if (!needBaseMigration && !needLevelPass) {
    return base;
  }

  const rawEntries = base.entries && typeof base.entries === 'object' ? base.entries : {};
  const nextEntries = {};
  let prevRememberedCount = 0;
  let nextRememberedCount = 0;

  for (const [key, raw] of Object.entries(rawEntries)) {
    if (!raw || typeof raw !== 'object') continue;
    // Đếm trạng thái Đã nhớ trước chuyển đổi (theo ngưỡng cũ 5 nếu chưa migrate, hoặc hiện tại nếu chỉ chạy level pass)
    const wasRemembered = needBaseMigration
      ? ((Number(raw.seenCount) || 0) >= 5 || (Number(raw.correctCount) || 0) >= CORRECT_REMEMBER_THRESHOLD || raw.rememberedBy === 'level')
      : isWordRemembered(normalizeEntry(raw, today));
    if (wasRemembered) prevRememberedCount += 1;

    const e = normalizeEntry(raw, today);
    if (!e) continue;

    // Bước 1: mayForget theo lastResult
    if (needBaseMigration && (raw.lastResult === 'wrong' || raw.lastResult === false)) {
      e.mayForget = true;
    }

    // Bước 2: từ seenCount 3–4 đã thành Đã nhớ qua normalizeEntry với SEEN_REMEMBER_THRESHOLD = 3
    if (e.status === 'remembered' && !e.rememberedAt) {
      e.rememberedAt = today;
      e.rememberedBy = e.rememberedBy || 'seen';
    }

    // Bước 3: intermediate / exam + bậc Cơ bản (tier === 1)
    if (needLevelPass
      && e.status === 'seen'
      && (e.correctCount || 0) === 0
      && e.lastResult !== 'wrong'
      && e.lastResult !== false
      && !e.mayForget) {
      const tierInfo = wordTierFn(key);
      if (tierInfo?.tier === 1) {
        e.status = 'remembered';
        e.rememberedBy = 'level';
        e.rememberedAt = today;
      }
    }

    if (isWordRemembered(e)) nextRememberedCount += 1;
    nextEntries[key] = e;
  }

  // Bước 5: ghi nhận mọi mốc vừa vượt qua, chỉ giữ 1 mốc cao nhất để ăn mừng 1 lần
  const prevMiles = new Set(Array.isArray(base.milestonesReached) ? base.milestonesReached : []);
  let highestNewMilestone = null;
  for (const m of NOTEBOOK_MILESTONES) {
    if (nextRememberedCount >= m && !prevMiles.has(m)) {
      prevMiles.add(m);
      if (nextRememberedCount > prevRememberedCount) {
        highestNewMilestone = m;
      }
    }
  }

  return {
    ...base,
    entries: nextEntries,
    milestonesReached: [...prevMiles].sort((x, y) => x - y),
    notebookV5Migrated: true,
    notebookLevelApplied: isAdvancedGroup ? (typeof wordTierFn === 'function' ? true : Boolean(base.notebookLevelApplied)) : Boolean(base.notebookLevelApplied),
    pendingMilestoneCelebration: highestNewMilestone ?? base.pendingMilestoneCelebration ?? null,
  };
}

export const BOOK_PAGES_LIMIT = 50;

function normPageTitle(title) {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugifyPageTitle(title) {
  const s = normPageTitle(title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `book-${s || 'page'}`;
}

/**
 * Gộp 2 danh sách trang sách đã quét (§4.3):
 * - Cùng id hoặc cùng tên trang (không dấu, không hoa thường) -> gộp words theo hợp, updatedAt muộn hơn thắng title.
 * - Tối đa 50 trang (giữ các trang cập nhật gần nhất).
 */
export function mergeBookPages(localPages, remotePages) {
  const all = [
    ...(Array.isArray(localPages) ? localPages : []),
    ...(Array.isArray(remotePages) ? remotePages : []),
  ];
  const byNorm = new Map();

  for (const raw of all) {
    if (!raw || typeof raw !== 'object') continue;
    const title = String(raw.title || '').trim();
    if (!title) continue;
    const normKey = normPageTitle(title);
    const words = Array.isArray(raw.words)
      ? raw.words.map((w) => normalizeWordKey(w)).filter(Boolean)
      : [];
    const createdAt = raw.createdAt || raw.updatedAt || new Date().toISOString();
    const updatedAt = raw.updatedAt || createdAt;
    const id = String(raw.id || slugifyPageTitle(title));

    const existing = byNorm.get(normKey);
    if (!existing) {
      byNorm.set(normKey, {
        id,
        title,
        createdAt,
        updatedAt,
        words: [...new Set(words)],
      });
    } else {
      const incomingNewer = String(updatedAt) >= String(existing.updatedAt);
      const wordSet = new Set([...existing.words, ...words]);
      byNorm.set(normKey, {
        id: existing.id,
        title: incomingNewer ? title : existing.title,
        createdAt: minDateStr(existing.createdAt, createdAt),
        updatedAt: maxDateStr(existing.updatedAt, updatedAt),
        words: [...wordSet],
      });
    }
  }

  return [...byNorm.values()]
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, BOOK_PAGES_LIMIT);
}

/**
 * Thêm hoặc gộp 1 trang sách mới vào danh sách bookPages (§4.3).
 */
export function upsertBookPage(bookPages, { title, words = [], nowIso = new Date().toISOString() } = {}) {
  const cleanTitle = String(title || '').trim() || 'Trang sách';
  const cleanWords = [...new Set((Array.isArray(words) ? words : []).map((w) => normalizeWordKey(w)).filter(Boolean))];
  if (!cleanWords.length) return { bookPages: Array.isArray(bookPages) ? bookPages : [], page: null };
  const incoming = {
    id: slugifyPageTitle(cleanTitle),
    title: cleanTitle,
    createdAt: nowIso,
    updatedAt: nowIso,
    words: cleanWords,
  };
  const merged = mergeBookPages(bookPages, [incoming]);
  const norm = normPageTitle(cleanTitle);
  const page = merged.find((p) => normPageTitle(p.title) === norm) || merged[0] || null;
  return { bookPages: merged, page };
}

/**
 * Quy tắc merge 2 trạng thái Sổ tay từ (client ↔ server) theo v5.0:
 * - Gộp tập từ theo word key.
 * - mayForget lấy theo bản có lastQuizAt muộn hơn.
 * - rememberedBy / rememberedAt lấy theo bản thắng status.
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
  const quizTsOf = (e) => {
    const t = Date.parse(e?.lastQuizAt || '');
    if (Number.isFinite(t)) return t;
    if (e?.lastQuizDay) {
      const d = Date.parse(`${e.lastQuizDay}T00:00:00Z`);
      if (Number.isFinite(d)) return d;
    }
    return 0;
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

    const qta = quizTsOf(ea);
    const qtb = quizTsOf(eb);
    const quizNewer = qtb > qta ? eb : (qta > qtb ? ea : newer);

    // Nếu bản mới hơn vừa dò sai sau thời điểm bản cũ cập nhật → giữ trạng thái reset của bản mới
    const newerIsRecentWrong = (newer.lastResult === 'wrong' || newer.lastResult === false)
      && tsOf(newer) > tsOf(older)
      && (newer.lastQuizDay || '') >= (older.lastQuizDay || '');

    const remA = isWordRemembered(ea);
    const remB = isWordRemembered(eb);

    let rememberedBy = null;
    let rememberedAt = null;
    if (!newerIsRecentWrong) {
      if (remA && remB) {
        rememberedBy = tb >= ta ? (eb.rememberedBy || ea.rememberedBy) : (ea.rememberedBy || eb.rememberedBy);
        rememberedAt = minDateStr(ea.rememberedAt, eb.rememberedAt);
      } else if (remA) {
        rememberedBy = ea.rememberedBy;
        rememberedAt = ea.rememberedAt;
      } else if (remB) {
        rememberedBy = eb.rememberedBy;
        rememberedAt = eb.rememberedAt;
      }
    }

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
      mayForget: newerIsRecentWrong ? true : Boolean(quizNewer.mayForget),
      rememberedBy,
      rememberedAt,
      updatedAt: maxDateStr(ea.updatedAt, eb.updatedAt),
    };
    merged.status = getWordStatus(merged);
    if (merged.status === 'remembered' && !merged.rememberedBy) {
      merged.rememberedBy = merged.correctCount >= CORRECT_REMEMBER_THRESHOLD ? 'quiz' : 'seen';
    }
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
    bookPages: mergeBookPages(a.bookPages, b.bookPages),
    notebookV5Migrated: Boolean(a.notebookV5Migrated || b.notebookV5Migrated),
    notebookLevelApplied: Boolean(a.notebookLevelApplied || b.notebookLevelApplied),
    pendingMilestoneCelebration: a.pendingMilestoneCelebration ?? b.pendingMilestoneCelebration ?? null,
  };
}

/**
 * §1.6: Chọn tối đa `limit` từ cho nút "Ôn cùng {pet}":
 * - Ưu tiên: Có thể quên → không nhãn có lastSeenDay cũ nhất.
 * - Nếu không có từ nào: chọn ngẫu nhiên tối đa `limit` từ Đã nhớ (isRememberedReview = true).
 */
export function selectReviewBatch(entriesList, limit = 10, rng = Math.random) {
  const list = (Array.isArray(entriesList) ? entriesList : Object.values(entriesList || {}))
    .map((raw) => normalizeEntry(raw))
    .filter(Boolean);

  const mayForget = list
    .filter((e) => isWordMayForget(e))
    .sort((a, b) => String(a.lastSeenDay || '').localeCompare(String(b.lastSeenDay || '')));

  const unlabeled = list
    .filter((e) => !isWordMayForget(e) && !isWordRemembered(e))
    .sort((a, b) => String(a.lastSeenDay || '').localeCompare(String(b.lastSeenDay || '')));

  const active = [...mayForget, ...unlabeled];
  if (active.length > 0) {
    return { items: active.slice(0, limit), isRememberedReview: false };
  }

  const remembered = list.filter((e) => isWordRemembered(e));
  const shuffled = [...remembered];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { items: shuffled.slice(0, limit), isRememberedReview: true };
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
