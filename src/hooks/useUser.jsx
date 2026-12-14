import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { normalizeLocalWallet, reconcileMilk } from '../utils/milkSync.js';
import { ACHIEVEMENTS, ALL_LESSONS } from '../data/lessons';
import { migrateLegacyProgress } from '../data/path';
import { getAllTopicWords } from '../data/vocab-topics';
import { isAdultWord } from '../../shared/content-rating';
import {
  applyEncounter,
  applyQuestionResult,
  applySkillHit,
  getWordId,
  mergeProgressMap,
  migrateLegacyKnown,
} from '../features/vocab/wordProgress';
import { useAuth } from './useAuth';
import {
  mergeBookPages,
  mergeNotebookState,
  recordSeen as notebookRecordSeen,
  rememberByLevel as notebookRememberByLevel,
  todayDateStr as notebookToday,
  normalizeWordKey as notebookKey,
  upsertBookPage,
} from '../../shared/notebook-core.js';
import { wordTier } from '../../shared/word-tier.js';
import { getCowdiWordMap } from '../features/notebook/wordMapHelper';

const EMPTY_NOTEBOOK = { entries: {}, lastQuiz: null, milestonesReached: [] };

/**
 * Ghi "gặp từ" vào Sổ tay từ (v5.0): flashcard, màn học, học xong bài.
 * Nhóm intermediate / exam gặp lần đầu từ bậc Cơ bản (tier 1) -> rememberByLevel.
 * Mỗi từ tối đa 1 lần/ngày (recordSeen tự chặn). Trả về notebook cũ nếu không đổi gì.
 */
function applyNotebookSeen(notebook, items, source = 'lesson', { learnerGroup = null } = {}) {
  const base = notebook && typeof notebook === 'object' && notebook.entries ? notebook : EMPTY_NOTEBOOK;
  const list = Array.isArray(items) ? items : [items];
  const today = notebookToday();
  const isAdvancedGroup = learnerGroup === 'intermediate' || learnerGroup === 'exam';
  let map = null;
  let state = base;
  for (const item of list) {
    const rawWord = typeof item === 'string' ? item : item?.word;
    const key = notebookKey(rawWord);
    if (!key) continue;
    if (!map) map = getCowdiWordMap();
    const info = map[key] || null;
    const meaning = (typeof item === 'object' && (item?.meaning || item?.vi)) || info?.meaning || '';
    if (!meaning) continue;
    const meta = {
      meaning,
      pos: (typeof item === 'object' && (item?.pos || item?.type)) || info?.pos || '',
      illustration: (typeof item === 'object' && (item?.illustration || item?.emoji)) || info?.illustration || '',
      source,
    };
    const wordText = info?.word || String(rawWord).trim();
    if (source === 'lesson' && isAdvancedGroup && wordTier(key).tier === 1 && !state.entries?.[key]) {
      state = notebookRememberByLevel(state, wordText, today, meta).nextState;
    } else {
      state = notebookRecordSeen(state, wordText, today, meta).nextState;
    }
  }
  return state;
}

const STORAGE_KEY_PREFIX = 'cowdi_english_data';
const SYNC_DIRTY_KEY = 'cowdi_sync_dirty';
const WORD_PROGRESS_VERSION_KEY = 'cowdi.wordProgress.v';

function getWordProgressVersionKey(userId) {
  return userId ? `${WORD_PROGRESS_VERSION_KEY}.${userId}` : WORD_PROGRESS_VERSION_KEY;
}

/** Migration idempotent từ wordStatus cũ ('learned') → wordProgress (learning, 1 điểm). */
function migrateWordProgressOnce(data, userId) {
  const vKey = getWordProgressVersionKey(userId);
  try {
    if (localStorage.getItem(vKey) === '1') return data;
  } catch { /* bỏ qua */ }

  const legacyKnown = Object.entries(data?.wordStatus || {})
    .filter(([, st]) => st === 'learned')
    .map(([w]) => w);

  let next = data;
  if (legacyKnown.length > 0) {
    const migratedMap = migrateLegacyKnown(legacyKnown);
    const merged = mergeProgressMap(migratedMap, data?.wordProgress || {});
    next = { ...data, wordProgress: merged };
  } else if (!data?.wordProgress || typeof data.wordProgress !== 'object') {
    next = { ...data, wordProgress: {} };
  }

  try {
    localStorage.setItem(vKey, '1');
  } catch { /* bỏ qua */ }
  return next;
}

function getStorageKey(userId) {
  return userId ? `${STORAGE_KEY_PREFIX}_${userId}` : STORAGE_KEY_PREFIX;
}

// Tập hợp tất cả từ vựng hợp lệ từ ALL_LESSONS + VOCAB_TOPICS (dùng để lọc data rác)
const VALID_WORDS = new Set([
  ...ALL_LESSONS.flatMap((l) => (l.vocabulary || []).map((v) => v.word)),
  ...getAllTopicWords().map((w) => w.word),
]);
const ADULT_WORDS = new Set(getAllTopicWords().filter(isAdultWord).map((w) => w.word));

function normalizeContentPrefs(raw) {
  if (!raw || typeof raw !== 'object') return { adultVocab: false, adultVocabAt: null };
  const ts = Number(raw.adultVocabAt);
  if (!Number.isFinite(ts) || ts <= 0) return { adultVocab: false, adultVocabAt: null };
  return { adultVocab: Boolean(raw.adultVocab), adultVocabAt: ts };
}

function mergeContentPrefs(localPrefs, remotePrefs) {
  const l = normalizeContentPrefs(localPrefs);
  const r = normalizeContentPrefs(remotePrefs);
  if (!l.adultVocabAt && !r.adultVocabAt) return { adultVocab: false, adultVocabAt: null };
  return (l.adultVocabAt || 0) >= (r.adultVocabAt || 0) ? l : r;
}

function countVisibleLearned(wordStatus, adultVocab) {
  if (!wordStatus || typeof wordStatus !== 'object') return 0;
  let count = 0;
  for (const [w, st] of Object.entries(wordStatus)) {
    if (st !== 'learned') continue;
    if (!adultVocab && ADULT_WORDS.has(w)) continue;
    count++;
  }
  return count;
}

const DEFAULT_DATA = {
  totalXP: 0,        // Lifetime XP (KHÔNG bao giờ giảm) – dùng cho cấp độ user & leaderboard
  availableXP: 0,    // Ví XP có thể tiêu để nuôi/tiến hóa Pet (Sữa trong Kinh tế v2)
  wallet: { milk: 0, gem: 0, stone: 0, stone_shard: 0 }, // Ví Kinh tế v2
  streak: 0,
  lastActiveDate: null,
  lessonsCompleted: 0,
  quizzesCompleted: 0,
  perfectQuizzes: 0,
  wordsLearned: 0,
  completedLessons: [],
  wordStatus: {},
  wordProgress: {},
  notebook: { entries: {}, lastQuiz: null, milestonesReached: [] },
  lessonMixLog: [],
  lastMix: {},
  recentIntros: [],
  lessonStars: {},
  lessonStarPaid: {},
  activeDays: [],
  dailyTasks: { lessonDone: false, vocabDone: false },
  dailyDate: null,
  achievements: [],
  srsData: {},
  checkpointScores: {},
  lessonScores: {},
  learnerGroup: null,
  activePath: null,
  placement: null,
  learningGroupsMigrated: false,
  skillXP: { listening: 0, speaking: 0, reading: 0, writing: 0 },
  dailyJournal: {},   // { 'YYYY-MM-DD': { lessons, quizzes, perfectQuizzes, words, reviews, xp } }
  contentPrefs: { adultVocab: false, adultVocabAt: null },
  _lastModified: null,
};

// ── Daily Journal helpers ──────────────────────────────────
const JOURNAL_KEYS = ['lessons', 'quizzes', 'perfectQuizzes', 'words', 'reviews', 'xp', 'gameXp'];
const EMPTY_JOURNAL_ENTRY = { lessons: 0, quizzes: 0, perfectQuizzes: 0, words: 0, reviews: 0, xp: 0, gameXp: 0 };

// XP từ mini-game bị giới hạn mỗi ngày để học (lesson/practice/review) luôn
// "có giá" hơn chơi. Vượt trần → chỉ nhận 20% (vẫn có phản hồi, không farm được).
export const GAME_XP_DAILY_CAP = 120;
const GAME_XP_OVERFLOW_RATE = 0.2;

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Trả về dailyJournal mới sau khi cộng `amount` vào key cho ngày hôm nay.
 * Pure function — không mutate.
 */
function bumpJournal(prev, key, amount = 1) {
  if (!JOURNAL_KEYS.includes(key) || !amount) return prev?.dailyJournal || {};
  const today = todayKey();
  const cur = prev?.dailyJournal?.[today] || { ...EMPTY_JOURNAL_ENTRY };
  return {
    ...(prev?.dailyJournal || {}),
    [today]: { ...EMPTY_JOURNAL_ENTRY, ...cur, [key]: (cur[key] || 0) + amount },
  };
}

// ── SRS SM-2 algorithm helpers ──────────────────────────────
const SRS_DEFAULT = { interval: 1, easeFactor: 2.5, repetitions: 0, nextReview: null };

function srsGrade(card, quality) {
  // quality: 0-5 (0-2 = fail, 3 = hard, 4 = good, 5 = easy)
  // SM-2 chuẩn + Easy bonus để các nút hiển thị khác nhau và khớp
  // với ví dụ: Khó→1 → Nhớ→3 → Dễ→8 → Dễ→21.
  let { interval, easeFactor, repetitions } = card;
  const lapses = (card.lapses || 0) + (quality < 3 ? 1 : 0);
  if (quality >= 3) {
    if (repetitions === 0) {
      interval = quality >= 5 ? 2 : 1;
    } else if (repetitions === 1) {
      if (quality >= 5) interval = 5;
      else if (quality >= 4) interval = 3;
      else interval = 2;
    } else {
      if (quality === 3) interval = Math.max(2, Math.round(interval * 1.2));
      else if (quality === 4) interval = Math.round(interval * easeFactor);
      else interval = Math.round(interval * easeFactor * 1.15); // Easy bonus
    }
    repetitions += 1;
  } else {
    repetitions = 0;
    interval = 1;
  }
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const nextReview = new Date(Date.now() + interval * 86400000).toISOString();
  return {
    interval,
    easeFactor,
    repetitions,
    nextReview,
    lapses,
    lastReviewedAt: new Date().toISOString(),
    lastQuality: quality,
  };
}

// Điểm "khả năng quên" — càng cao càng nên ưu tiên ôn trước.
// Dùng để chọn 20 từ thông minh thay vì lấy 20 từ đầu danh sách due.
function forgettingScore(card, now = Date.now()) {
  const interval = Math.max(0.5, card.interval || 1);
  const ef = card.easeFactor || 2.5;
  const reps = card.repetitions || 0;
  const lapses = card.lapses || 0;
  const last = card.lastReviewedAt ? new Date(card.lastReviewedAt).getTime() : 0;
  const next = card.nextReview ? new Date(card.nextReview).getTime() : now;

  // Tỉ lệ overdue: thời gian trôi kể từ kế hoạch ôn / khoảng cách dự kiến
  // = 0 nếu chưa đến hạn, > 1 khi vượt quá khoảng giãn cách
  const overdueDays = Math.max(0, (now - next) / 86400000);
  const overdueRatio = overdueDays / interval;

  // Khoảng thời gian từ lần ôn cuối (dùng cho từ chưa từng ôn → ưu tiên cao)
  const sinceLastDays = last ? (now - last) / 86400000 : interval + 1;

  let score = 0;
  // 1) Từ mới chưa được luyện kỹ → ưu tiên cao
  if (reps < 2) score += 60;
  // 2) Từ khó (EF thấp) → ưu tiên
  if (ef < 2.5) score += (2.5 - ef) * 40;
  // 3) Đã quên nhiều lần → ưu tiên (memory leech)
  score += Math.min(60, lapses * 15);
  // 4) Vượt hạn càng lâu so với chu kỳ → ưu tiên
  score += Math.min(80, overdueRatio * 50);
  // 5) Bỏ lâu chưa ôn → ưu tiên nhẹ
  score += Math.min(20, sinceLastDays / 7 * 4);
  // 6) GIẢM ưu tiên với từ đã ghi nhớ tốt (interval & repetitions cao, EF cao)
  if (reps >= 4 && interval >= 14) score -= 25;
  if (reps >= 6 && interval >= 30) score -= 25;
  if (ef >= 2.6 && reps >= 3) score -= 10;
  // 7) Vừa ôn rất gần đây (< 6h) → đẩy xuống cuối để xoay vòng phiên
  if (last && now - last < 6 * 3600 * 1000) score -= 80;

  return score;
}

function loadUserData(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = { ...DEFAULT_DATA, ...JSON.parse(raw) };
      return sanitizeData(parsed);
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_DATA };
}

// Lọc bỏ dữ liệu rác – chỉ giữ từ vựng có trong LESSONS
function sanitizeData(data) {
  const sanitized = { ...data };

  // ── Ví Kinh tế v2 ──────────────────────────────────────
  // KHÔNG ép totalXP >= wallet.milk: Sữa từ ledger (gacha, mời bạn, đấu trường…) không nằm trong
  // totalXP. Ép như cũ khiến mỗi lần F5 phần ledger bị gộp vào total_xp và cộng thêm 1 lần nữa.
  Object.assign(sanitized, normalizeLocalWallet(sanitized));

  sanitized.contentPrefs = normalizeContentPrefs(sanitized.contentPrefs);

  // Lọc wordStatus: chỉ giữ từ hợp lệ với giá trị hợp lệ
  if (sanitized.wordStatus && typeof sanitized.wordStatus === 'object') {
    const clean = {};
    const validStatuses = ['new', 'learning', 'learned'];
    for (const [word, status] of Object.entries(sanitized.wordStatus)) {
      if (VALID_WORDS.has(word) && validStatuses.includes(status)) {
        clean[word] = status;
      }
    }
    sanitized.wordStatus = clean;
    sanitized.wordsLearned = countVisibleLearned(clean, sanitized.contentPrefs.adultVocab);
  }

  // Lọc srsData: chỉ giữ từ hợp lệ
  if (sanitized.srsData && typeof sanitized.srsData === 'object') {
    const clean = {};
    for (const [word, card] of Object.entries(sanitized.srsData)) {
      if (VALID_WORDS.has(word) && card && typeof card === 'object') {
        clean[word] = card;
      }
    }
    sanitized.srsData = clean;
  }

  // Giới hạn activeDays
  if (Array.isArray(sanitized.activeDays) && sanitized.activeDays.length > 365) {
    sanitized.activeDays = sanitized.activeDays.slice(-365);
  }

  // Giới hạn dailyJournal: chỉ giữ 180 ngày gần nhất
  if (sanitized.dailyJournal && typeof sanitized.dailyJournal === 'object') {
    const keys = Object.keys(sanitized.dailyJournal).sort();
    if (keys.length > 180) {
      const keep = keys.slice(-180);
      const next = {};
      for (const k of keep) next[k] = sanitized.dailyJournal[k];
      sanitized.dailyJournal = next;
    }
  } else {
    sanitized.dailyJournal = {};
  }

  return sanitized;
}

function compactData(data) {
  const compacted = sanitizeData(data);
  // Loại bỏ internal fields khi gửi lên server
  delete compacted._lastModified;
  return compacted;
}

// Tính streak từ activeDays: đếm ngày liên tiếp kết thúc hôm nay
function calculateStreak(activeDays) {
  const set = new Set(activeDays || []);
  let streak = 0;
  const d = new Date();
  while (set.has(d.toDateString())) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

// Tính "trọng số tiến trình" để so sánh local vs remote
function progressWeight(data) {
  return (data.totalXP || 0)
    + (data.wordsLearned || 0) * 10
    + (data.lessonsCompleted || 0) * 20
    + Object.keys(data.wordStatus || {}).length;
}

// Merge: giữ lại nhiều từ vựng hơn giữa local và remote
function mergeProgress(local, remote, { dirty = false } = {}) {
  // So sánh _lastModified nếu có
  const localTime = local._lastModified ? new Date(local._lastModified).getTime() : 0;
  const remoteTime = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;

  // Luôn merge (mọi field đều dùng max/union) — không "return local" sớm để
  // không mất dữ liệu từ thiết bị khác. Bên mới hơn chỉ quyết định các field
  // không thể merge (dailyTasks, streak...).
  const base = localTime > remoteTime ? local : remote;

  // Merge wordStatus (giữ "learned" > "learning" > "new")
  const mergedWordStatus = { ...(local.wordStatus || {}) };
  const remoteWordStatus = remote.wordStatus || {};
  const statusPriority = { learned: 3, learning: 2, new: 1 };

  for (const [word, rStatus] of Object.entries(remoteWordStatus)) {
    const lStatus = mergedWordStatus[word] || 'new';
    if ((statusPriority[rStatus] || 0) >= (statusPriority[lStatus] || 0)) {
      mergedWordStatus[word] = rStatus;
    }
  }

  // Dùng bên mới hơn làm base nhưng với merged wordStatus
  const cleaned = Object.fromEntries(
    Object.entries(base).filter(([, v]) => v != null)
  );
  const merged = { ...DEFAULT_DATA, ...cleaned };
  merged.wordStatus = mergedWordStatus;
  merged.wordProgress = mergeProgressMap(local.wordProgress || {}, remote.wordProgress || {});
  merged.notebook = mergeNotebookState(local.notebook, remote.notebook);
  // Gộp lessonMixLog (Screen System P1: dedup theo lessonId+at, giữ 30 bản gần nhất) & lastMix
  const mixMap = new Map();
  for (const item of [...(local.lessonMixLog || []), ...(remote.lessonMixLog || [])]) {
    if (item && item.lessonId && item.at) mixMap.set(`${item.lessonId}::${item.at}`, item);
  }
  merged.lessonMixLog = [...mixMap.values()]
    .sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0))
    .slice(-30);
  const localLastAt = local.lessonMixLog?.length ? (Date.parse(local.lessonMixLog[local.lessonMixLog.length - 1]?.at) || 0) : 0;
  const remoteLastAt = remote.lessonMixLog?.length ? (Date.parse(remote.lessonMixLog[remote.lessonMixLog.length - 1]?.at) || 0) : 0;
  merged.lastMix = localLastAt >= remoteLastAt
    ? (local.lastMix && Object.keys(local.lastMix).length ? local.lastMix : (remote.lastMix || {}))
    : (remote.lastMix && Object.keys(remote.lastMix).length ? remote.lastMix : (local.lastMix || {}));
  merged.contentPrefs = mergeContentPrefs(local.contentPrefs, remote.contentPrefs);
  merged.wordsLearned = countVisibleLearned(mergedWordStatus, merged.contentPrefs.adultVocab);
  // Các bộ đếm chỉ tăng → lấy max
  merged.quizzesCompleted = Math.max(local.quizzesCompleted || 0, remote.quizzesCompleted || 0);
  merged.perfectQuizzes = Math.max(local.perfectQuizzes || 0, remote.perfectQuizzes || 0);

  // Giữ completedLessons nhiều hơn
  const localLessons = new Set(local.completedLessons || []);
  const remoteLessons = new Set(remote.completedLessons || []);
  const allLessons = [...new Set([...localLessons, ...remoteLessons])];
  merged.completedLessons = allLessons;
  merged.lessonsCompleted = allLessons.length;

  // Giữ achievements nhiều hơn
  merged.achievements = [...new Set([...(local.achievements || []), ...(remote.achievements || [])])];

  // totalXP + ví: server là nguồn sự thật; chỉ cộng XP chưa đồng bộ khi máy còn dirty
  Object.assign(merged, reconcileMilk(local, remote, { dirty }));

  // Merge srsData – giữ version có repetitions cao hơn cho mỗi từ
  const mergedSrs = { ...(local.srsData || {}) };
  for (const [word, rCard] of Object.entries(remote.srsData || {})) {
    const lCard = mergedSrs[word];
    if (!lCard || (rCard.repetitions || 0) > (lCard.repetitions || 0)) {
      mergedSrs[word] = rCard;
    }
  }
  merged.srsData = mergedSrs;

  // Merge checkpointScores – ưu tiên source: 'checkpoint' thật > 'placement'/'legacy', rồi tới % cao hơn
  const mergedCheckpoints = { ...(local.checkpointScores || {}) };
  const cpPct = (r) => (r && r.total > 0 ? r.score / r.total : (r?.passed ? 0 : -1));
  const isRealCp = (r) => Boolean(r) && (r.source ?? 'checkpoint') === 'checkpoint';
  for (const [uid, rScore] of Object.entries(remote.checkpointScores || {})) {
    const lScore = mergedCheckpoints[uid];
    if (!lScore) {
      mergedCheckpoints[uid] = rScore;
    } else if (isRealCp(rScore) && !isRealCp(lScore)) {
      mergedCheckpoints[uid] = rScore;
    } else if (isRealCp(lScore) && !isRealCp(rScore)) {
      // giữ bản checkpoint thật ở local
    } else if (cpPct(rScore) > cpPct(lScore)) {
      mergedCheckpoints[uid] = rScore;
    }
  }
  merged.checkpointScores = mergedCheckpoints;

  // Merge lessonScores – lấy max theo từng lessonId
  const mergedLessonScores = { ...(local.lessonScores || {}) };
  for (const [lid, rSc] of Object.entries(remote.lessonScores || {})) {
    const num = Number(rSc);
    if (Number.isFinite(num) && (mergedLessonScores[lid] == null || num > mergedLessonScores[lid])) {
      mergedLessonScores[lid] = Math.max(0, Math.min(100, Math.round(num)));
    }
  }
  merged.lessonScores = mergedLessonScores;

  // Merge lessonStars & lessonStarPaid – lấy max (0..3) theo từng lessonId (Screen System Đợt 3 §7b)
  const mergeStarMap = (aMap = {}, bMap = {}) => {
    const out = {};
    const keys = new Set([...Object.keys(aMap || {}), ...Object.keys(bMap || {})]);
    for (const k of keys) {
      const v = Math.max(Number(aMap?.[k] || 0), Number(bMap?.[k] || 0));
      if (Number.isFinite(v) && v >= 0) out[k] = Math.max(0, Math.min(3, Math.round(v)));
    }
    return out;
  };
  merged.lessonStars = mergeStarMap(local.lessonStars, remote.lessonStars);
  merged.lessonStarPaid = mergeStarMap(local.lessonStarPaid, remote.lessonStarPaid);

  // Merge recentIntros – giữ 10 ải gần nhất, dedup theo lessonAttemptAt
  const introMap = new Map();
  for (const item of [...(local.recentIntros || []), ...(remote.recentIntros || [])]) {
    if (item && item.lessonAttemptAt && Array.isArray(item.ids)) {
      introMap.set(item.lessonAttemptAt, item);
    }
  }
  merged.recentIntros = [...introMap.values()]
    .sort((a, b) => (Date.parse(a.lessonAttemptAt) || 0) - (Date.parse(b.lessonAttemptAt) || 0))
    .slice(-10);

  // Giữ learnerGroup / activePath / placement (ưu tiên bên mới hơn có giá trị)
  merged.learnerGroup = base.learnerGroup ?? local.learnerGroup ?? remote.learnerGroup ?? null;
  merged.activePath = base.activePath ?? local.activePath ?? remote.activePath ?? null;
  merged.placement = base.placement ?? local.placement ?? remote.placement ?? null;

  // Merge skillXP – keep highest per skill
  const localSkill = local.skillXP || { listening: 0, speaking: 0, reading: 0, writing: 0 };
  const remoteSkill = remote.skillXP || { listening: 0, speaking: 0, reading: 0, writing: 0 };
  merged.skillXP = {
    listening: Math.max(localSkill.listening || 0, remoteSkill.listening || 0),
    speaking: Math.max(localSkill.speaking || 0, remoteSkill.speaking || 0),
    reading: Math.max(localSkill.reading || 0, remoteSkill.reading || 0),
    writing: Math.max(localSkill.writing || 0, remoteSkill.writing || 0),
  };

  // Merge activeDays – union of both sets
  const localDays = new Set(local.activeDays || []);
  const remoteDays = new Set(remote.activeDays || []);
  merged.activeDays = [...new Set([...localDays, ...remoteDays])];

  // Merge dailyJournal – mỗi ngày giữ counters CỘNG max(local, remote) per key
  // (an toàn nhất khi conflict: dùng max để không mất số đếm)
  const lj = local.dailyJournal || {};
  const rj = remote.dailyJournal || {};
  const journalKeys = new Set([...Object.keys(lj), ...Object.keys(rj)]);
  const mergedJournal = {};
  for (const day of journalKeys) {
    const a = lj[day] || {};
    const b = rj[day] || {};
    const out = { ...EMPTY_JOURNAL_ENTRY };
    for (const k of JOURNAL_KEYS) out[k] = Math.max(a[k] || 0, b[k] || 0);
    mergedJournal[day] = out;
  }
  merged.dailyJournal = mergedJournal;

  // Keep streak & lastActiveDate from the more recent source
  if ((local.lastActiveDate || '') > (remote.lastActiveDate || '')) {
    merged.streak = local.streak || 0;
    merged.lastActiveDate = local.lastActiveDate;
  }

  return sanitizeData(merged);
}

// Đánh dấu rằng local có data chưa sync lên server
function markSyncDirty(userId) {
  try { localStorage.setItem(`${SYNC_DIRTY_KEY}_${userId || ''}`, '1'); } catch { /* ignore */ }
}
function clearSyncDirty(userId) {
  try { localStorage.removeItem(`${SYNC_DIRTY_KEY}_${userId || ''}`); } catch { /* ignore */ }
}
function isSyncDirty(userId) {
  try { return localStorage.getItem(`${SYNC_DIRTY_KEY}_${userId || ''}`) === '1'; } catch { return false; }
}

function saveUserData(data, userId) {
  try {
    // Giữ _lastModified trong localStorage để mergeProgress so được local vs remote
    const compacted = { ...compactData(data), _lastModified: data._lastModified || new Date().toISOString() };
    localStorage.setItem(getStorageKey(userId), JSON.stringify(compacted));
  } catch (e) {
    if (e?.name === 'QuotaExceededError' || e?.code === 22) {
      // localStorage đầy – thử xoá bớt dữ liệu cũ rồi lưu lại
      try {
        const minimal = compactData(data);
        // Trim activeDays xuống 90 ngày
        if (Array.isArray(minimal.activeDays)) {
          minimal.activeDays = minimal.activeDays.slice(-90);
        }
        localStorage.setItem(getStorageKey(userId), JSON.stringify(minimal));
      } catch {
        console.warn('localStorage quota exceeded – không thể lưu offline.');
      }
    } else {
      console.warn('Lỗi lưu localStorage:', e);
    }
  }
}

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const { user, authFetch } = useAuth();
  const [userData, setUserData] = useState(() => migrateWordProgressOnce(loadUserData(user?.id || null), user?.id || null));
  const syncTimerRef = useRef(null);
  const currentUserIdRef = useRef(null);
  // Guard: chỉ persist sau khi đã load đúng dữ liệu cho user hiện tại
  const readyRef = useRef(!user);
  // Bản sao state mới nhất cho các hàm cần đọc đồng bộ (spendXP) & flush khi rời trang
  const userDataRef = useRef(userData);
  userDataRef.current = userData;
  const pendingSyncRef = useRef(false);
  // Guard: khi cập nhật state từ phản hồi server (pushProgress/refreshWallet/syncWallet),
  // KHÔNG kích hoạt lại vòng lặp PUT /api/progress mỗi 3 giây.
  const skipNextSyncRef = useRef(false);

  const pushProgress = useCallback((data, { keepalive = false } = {}) => {
    if (!user) return Promise.resolve();
    const payload = compactData(data);
    return authFetch('/api/progress', {
      method: 'PUT',
      body: JSON.stringify(payload),
      keepalive,
    })
      .then(async (r) => {
        if (r.ok) {
          clearSyncDirty(user.id);
          pendingSyncRef.current = false;
          try {
            const res = await r.json();
            if (res.wallet || res.streak != null || res.streakState) {
              let updatedWallet = null;
              skipNextSyncRef.current = true;
              setUserData((prev) => {
                const hasValidWallet = res.wallet && typeof res.wallet.milk === 'number';
                const nextWallet = hasValidWallet
                  ? {
                      milk: Math.max(0, Number(res.wallet.milk) || 0),
                      gem: Number(res.wallet.gem) || 0,
                      stone: Number(res.wallet.stone) || 0,
                      stone_shard: Number(res.wallet.stone_shard) || 0,
                    }
                  : null;
                updatedWallet = nextWallet;
                const next = {
                  ...prev,
                  ...(nextWallet ? { wallet: nextWallet, availableXP: nextWallet.milk } : {}),
                  ...(res.streak != null ? { streak: res.streak } : {}),
                  ...(res.streakState ? { streakState: res.streakState } : {}),
                };
                userDataRef.current = next;
                return next;
              });
              if (updatedWallet) {
                window.dispatchEvent(new CustomEvent('wallet-updated', { detail: updatedWallet }));
              }
              return updatedWallet;
            }
          } catch {}
          return;
        }
        // 413 = payload quá lớn → gửi chỉ wordStatus (nhẹ, <50KB)
        if (r.status === 413) {
          return authFetch('/api/word-status', {
            method: 'PUT',
            keepalive,
            body: JSON.stringify({ wordStatus: data.wordStatus, wordsLearned: data.wordsLearned }),
          }).then((r2) => { if (r2.ok) clearSyncDirty(user.id); });
        }
      })
      .catch(() => {/* silent fail – localStorage là fallback */});
  }, [user, authFetch]);

  // ── Khi user thay đổi (login/logout) – load đúng dữ liệu ───────────────────
  useEffect(() => {
    const uid = user?.id || null;
    if (uid === currentUserIdRef.current) return; // không thay đổi
    currentUserIdRef.current = uid;
    readyRef.current = false; // Block persist cho đến khi load xong

    if (!uid) {
      // Logout – reset về data không đăng nhập (anonymous) + di trú dữ liệu cũ nếu có
      const anon = loadUserData(null);
      const mig = migrateLegacyProgress(anon);
      const nextAnon = migrateWordProgressOnce(mig.changed ? mig.userData : anon, null);
      setUserData(nextAnon);
      readyRef.current = true;
      return;
    }

    // Reset về defaults ngay lập tức để không hiển thị data cũ của anonymous
    // persist bị block bởi readyRef nên KHÔNG ghi đè lên localStorage/server
    setUserData({ ...DEFAULT_DATA });

    // Login – merge backend + localStorage, không mất dữ liệu
    authFetch('/api/progress')
      .then((r) => r.ok ? r.json() : null)
      .then((remote) => {
        const localForUser = loadUserData(uid);
        let final;

        if (!remote) {
          // Server không có data → dùng local
          final = localForUser;
        } else {
          // dirty: local có XP chưa đẩy lên → giữ phần chênh; sạch: ví theo đúng server
          final = mergeProgress(localForUser, remote, { dirty: isSyncDirty(uid) });
        }
        final._lastModified = new Date().toISOString();
        // Re-apply streak logic after merge so server data doesn't overwrite today
        const today = new Date().toDateString();
        if (!final.activeDays.includes(today)) final.activeDays.push(today);
        if (final.lastActiveDate !== today) {
          final.lastActiveDate = today;
          if (final.dailyDate !== today) {
            final.dailyTasks = { lessonDone: false, vocabDone: false };
            final.dailyDate = today;
          }
        }
        // Server streak ưu tiên nếu đăng nhập (GĐ3)
        if (remote?.streak != null) {
          final.streak = remote.streak;
          if (remote.streakState) final.streakState = remote.streakState;
        } else {
          final.streak = calculateStreak(final.activeDays);
        }
        // Di trú tiến độ người dùng cũ 1 lần (SDD-LEARNING-GROUPS §6.1 — idempotent)
        const migrated = migrateLegacyProgress(final);
        if (migrated.changed) final = migrated.userData;
        final = migrateWordProgressOnce(final, uid);

        setUserData(checkAchievements(final));
        readyRef.current = true;
      })
      .catch(() => {
        setUserData(migrateWordProgressOnce(loadUserData(uid), uid));
        readyRef.current = true;
      });
  }, [user?.id]);

  // ── Persist to localStorage (debounce 1s per R7, flush khi rời trang) ───
  const localSaveTimerRef = useRef(null);
  useEffect(() => {
    if (!readyRef.current) return; // Chưa load xong – không ghi đè
    clearTimeout(localSaveTimerRef.current);
    const uid = user?.id || null;
    localSaveTimerRef.current = setTimeout(() => {
      const dataToSave = { ...userDataRef.current, _lastModified: new Date().toISOString() };
      saveUserData(dataToSave, uid);
    }, 1000);

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    // Debounce sync lên backend 3 giây sau lần thay đổi cuối
    if (user) {
      markSyncDirty(user.id); // Đánh dấu có thay đổi chưa sync
      pendingSyncRef.current = true;
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => pushProgress(userDataRef.current), 3000);
    }
  }, [userData]);

  // ── Flush ngay khi rời trang / ẩn tab để không mất thay đổi trong debounce ──
  useEffect(() => {
    const flush = () => {
      if (!readyRef.current) return;
      clearTimeout(localSaveTimerRef.current);
      saveUserData({ ...userDataRef.current, _lastModified: new Date().toISOString() }, user?.id || null);
      if (user && pendingSyncRef.current) {
        clearTimeout(syncTimerRef.current);
        pushProgress(userDataRef.current, { keepalive: true });
      }
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user, pushProgress]);

  // ── Update streak on mount ───────────────────────────────────────────────
  useEffect(() => {
    setUserData((prev) => {
      const today = new Date().toDateString();
      const activeDays = [...prev.activeDays];
      if (!activeDays.includes(today)) activeDays.push(today);

      let dailyTasks = prev.dailyTasks;
      let dailyDate  = prev.dailyDate;
      if (dailyDate !== today) {
        dailyTasks = { lessonDone: false, vocabDone: false };
        dailyDate  = today;
      }

      return checkAchievements({
        ...prev,
        streak: calculateStreak(activeDays),
        lastActiveDate: today,
        activeDays,
        dailyTasks,
        dailyDate,
      });
    });
  }, []);

  /**
   * Cộng XP. `source`:
   *  - 'learn' (mặc định): lesson / practice / review / checkpoint / duel — không giới hạn
   *  - 'game': mini-game — bị trần GAME_XP_DAILY_CAP mỗi ngày, vượt trần chỉ nhận 20%
   * Trả về số XP thực nhận để UI hiển thị.
   */
  const addXP = useCallback((amount, source = 'learn') => {
    if (!amount || amount <= 0) return 0;
    let granted = Math.round(amount);
    if (source === 'game') {
      const usedToday = userDataRef.current?.dailyJournal?.[todayKey()]?.gameXp || 0;
      const room = Math.max(0, GAME_XP_DAILY_CAP - usedToday);
      const full = Math.min(granted, room);
      const overflow = Math.round((granted - full) * GAME_XP_OVERFLOW_RATE);
      granted = full + overflow;
    }
    if (granted <= 0) return 0;

    // Cập nhật userDataRef.current ĐỒNG BỘ NGAY LẬP TỨC để các lệnh gọi sau (refreshWallet, pushProgress) không bị stale
    const prev = userDataRef.current || {};
    let dailyJournal = bumpJournal(prev, 'xp', granted);
    if (source === 'game') dailyJournal = bumpJournal({ ...prev, dailyJournal }, 'gameXp', granted);
    const currentMilk = prev.wallet?.milk != null ? prev.wallet.milk : (prev.availableXP || 0);
    const nextMilk = currentMilk + granted;
    const nextTotalXp = (prev.totalXP || 0) + granted;
    const next = {
      ...prev,
      totalXP: nextTotalXp,
      availableXP: nextMilk,
      wallet: {
        ...(prev.wallet || { gem: 0, stone: 0, stone_shard: 0 }),
        milk: nextMilk,
      },
      dailyJournal,
    };
    userDataRef.current = next;
    pendingSyncRef.current = true;
    if (user) markSyncDirty(user.id);

    setUserData(checkAchievements(next));
    return granted;
  }, [user]);

  // XP mini-game còn có thể nhận đủ 100% hôm nay (để UI hiển thị)
  const gameXpRemainingToday = Math.max(0, GAME_XP_DAILY_CAP - (userData.dailyJournal?.[todayKey()]?.gameXp || 0));

  // Tiêu XP từ ví. Trả về true nếu thành công, false nếu không đủ.
  // Lifetime totalXP KHÔNG bị giảm (giữ thành tích cho leaderboard).
  // Kiểm tra qua ref (đồng bộ) thay vì dựa vào side-effect trong updater của React.
  const spendXP = useCallback((amount) => {
    if (!amount || amount <= 0) return false;
    const currentMilk = userDataRef.current?.wallet?.milk != null
      ? userDataRef.current.wallet.milk
      : (userDataRef.current?.availableXP || 0);
    if (currentMilk < amount) return false;

    setUserData((prev) => {
      const have = prev.wallet?.milk != null ? prev.wallet.milk : (prev.availableXP || 0);
      if (have < amount) return prev;
      const nextMilk = have - amount;
      const next = {
        ...prev,
        availableXP: nextMilk,
        wallet: {
          ...(prev.wallet || { gem: 0, stone: 0, stone_shard: 0 }),
          milk: nextMilk,
        },
      };
      userDataRef.current = next;
      return next;
    });
    return true;
  }, []);

  const addSkillXP = useCallback((skill, amount) => {
    setUserData((prev) => {
      const skillXP = { ...(prev.skillXP || { listening: 0, speaking: 0, reading: 0, writing: 0 }) };
      if (skill && skillXP[skill] !== undefined) {
        skillXP[skill] += amount;
      } else {
        // mixed or unknown → distribute evenly
        const each = Math.max(1, Math.floor(amount / 4));
        skillXP.listening += each;
        skillXP.speaking += each;
        skillXP.reading += each;
        skillXP.writing += each;
      }
      return { ...prev, skillXP };
    });
  }, []);

  const markLessonCompleted = useCallback((lessonId) => {
    setUserData((prev) => {
      // Sổ tay v5.0 §1.3: học xong bài → nhớ ngay từ bậc Cơ bản nếu nhóm intermediate/exam, còn lại recordSeen
      const lessonForNotebook = ALL_LESSONS.find((l) => l.id === lessonId);
      const nextNotebook = lessonForNotebook?.vocabulary?.length
        ? applyNotebookSeen(prev.notebook, lessonForNotebook.vocabulary, 'lesson', { learnerGroup: prev.learnerGroup })
        : prev.notebook;
      if (prev.completedLessons.includes(lessonId)) {
        if (nextNotebook === prev.notebook) return prev;
        const replay = { ...prev, notebook: nextNotebook };
        userDataRef.current = replay;
        return replay;
      }
      const dailyJournal = bumpJournal(prev, 'lessons', 1);

      // 🔄 Tự động nạp toàn bộ từ vựng của bài vào kho ôn tập SRS (tìm trên ALL_LESSONS)
      const lesson = ALL_LESSONS.find((l) => l.id === lessonId);
      const srsData = { ...prev.srsData };
      if (lesson?.vocabulary) {
        for (const v of lesson.vocabulary) {
          if (!srsData[v.word]) {
            srsData[v.word] = { ...SRS_DEFAULT, nextReview: new Date().toISOString() };
          }
        }
      }

      const next = {
        ...prev,
        completedLessons: [...prev.completedLessons, lessonId],
        lessonsCompleted: prev.lessonsCompleted + 1,
        dailyTasks: { ...prev.dailyTasks, lessonDone: true },
        dailyJournal,
        srsData,
        notebook: nextNotebook,
      };
      userDataRef.current = next;
      return checkAchievements(next);
    });
  }, []);

  const incrementQuizzes = useCallback((isPerfect) => {
    setUserData((prev) => {
      let dailyJournal = bumpJournal(prev, 'quizzes', 1);
      if (isPerfect) {
        dailyJournal = bumpJournal({ ...prev, dailyJournal }, 'perfectQuizzes', 1);
      }
      const next = {
        ...prev,
        quizzesCompleted: prev.quizzesCompleted + 1,
        perfectQuizzes: isPerfect ? prev.perfectQuizzes + 1 : prev.perfectQuizzes,
        dailyJournal,
      };
      userDataRef.current = next;
      return checkAchievements(next);
    });
  }, []);

  const setWordStatus = useCallback((word, status) => {
    setUserData((prev) => {
      const prevStatus = prev.wordStatus?.[word];
      const wordStatus = { ...prev.wordStatus, [word]: status };
      const wordsLearned = countVisibleLearned(wordStatus, prev.contentPrefs?.adultVocab);
      const dailyTasks = { ...prev.dailyTasks, vocabDone: true };
      // Chỉ bơm journal khi từ chuyển SANG 'learned' (lần đầu)
      const dailyJournal =
        status === 'learned' && prevStatus !== 'learned'
          ? bumpJournal(prev, 'words', 1)
          : prev.dailyJournal || {};

      // 🔄 Tự động thêm vào kho SRS khi từ được đánh dấu "đã thuộc"
      // hoặc đang học → không cần nút "Thêm từ vào kho" thủ công nữa.
      const srsData = { ...prev.srsData };
      if ((status === 'learned' || status === 'learning') && !srsData[word]) {
        srsData[word] = { ...SRS_DEFAULT, nextReview: new Date().toISOString() };
      }

      const next = {
        ...prev,
        wordStatus,
        wordsLearned,
        dailyTasks,
        dailyJournal,
        srsData,
        _lastModified: new Date().toISOString(),
      };
      return checkAchievements(next);
    });
  }, []);

  const getWordStatus = useCallback(
    (word) => userData.wordStatus[word] || 'new',
    [userData.wordStatus]
  );

  // ── SRS functions ──────────────────────────────────────────
  const reviewWord = useCallback((word, quality) => {
    // quality: 0-5
    setUserData((prev) => {
      const srsData = { ...prev.srsData };
      const card = srsData[word] || { ...SRS_DEFAULT };
      srsData[word] = srsGrade(card, quality);
      const dailyJournal = bumpJournal(prev, 'reviews', 1);
      return { ...prev, srsData, dailyJournal };
    });
  }, []);

  const getWordsForReview = useCallback(() => {
    const now = Date.now();
    const due = [];
    for (const [word, card] of Object.entries(userData.srsData || {})) {
      if (!card.nextReview || new Date(card.nextReview).getTime() <= now) {
        due.push({ word, ...card, _score: forgettingScore(card, now) });
      }
    }
    // 🧠 Sắp xếp theo "khả năng quên" thay vì tuyến tính theo ngày.
    // Từ user đã nhớ kỹ (ef cao, interval dài) sẽ tụt xuống cuối,
    // nhường chỗ cho từ thực sự cần ôn. Từ vừa ôn xong (< 6h) bị
    // đẩy xuống cuối → phiên kế tiếp sẽ là 20 từ KHÁC.
    due.sort((a, b) => b._score - a._score);
    return due;
  }, [userData.srsData]);

  // Add a word to SRS if not already tracked
  const addWordToSRS = useCallback((word) => {
    setUserData((prev) => {
      if (prev.srsData[word]) return prev;
      const srsData = { ...prev.srsData, [word]: { ...SRS_DEFAULT, nextReview: new Date().toISOString() } };
      return { ...prev, srsData };
    });
  }, []);

  // Ghi nhận điểm % cao nhất cho một bài học (0-100)
  const recordLessonScore = useCallback((lessonId, pctInt) => {
    const score = Math.max(0, Math.min(100, Math.round(Number(pctInt) || 0)));
    setUserData((prev) => {
      const cur = prev.lessonScores?.[lessonId];
      if (cur != null && cur >= score) return prev;
      const next = {
        ...prev,
        lessonScores: { ...(prev.lessonScores || {}), [lessonId]: score },
      };
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Chọn / đổi nhóm học và lộ trình (không xoá tiến độ — L1)
  const setLearningGroup = useCallback((learnerGroup, activePath) => {
    setUserData((prev) => {
      const upgradedFromBeginner = prev.learnerGroup === 'beginner'
        && (learnerGroup === 'intermediate' || learnerGroup === 'exam');
      const nextNotebook = upgradedFromBeginner && prev.notebook
        ? { ...prev.notebook, notebookLevelApplied: false }
        : prev.notebook;
      return {
        ...prev,
        learnerGroup,
        activePath,
        notebook: nextNotebook,
        _lastModified: new Date().toISOString(),
      };
    });
  }, []);

  // Lưu kết quả kiểm tra đầu vào (/placement — SDD §5.2)
  const savePlacementResult = useCallback((placement, placedUnitIds = [], learnerGroup, activePath) => {
    setUserData((prev) => {
      const nextCp = { ...(prev.checkpointScores || {}) };
      const now = new Date().toISOString();
      for (const uid of placedUnitIds) {
        const existing = nextCp[uid];
        // placement KHÔNG BAO GIỜ ghi đè checkpoint thật
        if (existing && (existing.source ?? 'checkpoint') === 'checkpoint') continue;
        nextCp[uid] = { passed: true, source: 'placement', score: 0, total: 0, date: now };
      }
      const upgradedFromBeginner = prev.learnerGroup === 'beginner'
        && (learnerGroup === 'intermediate' || learnerGroup === 'exam');
      const nextNotebook = upgradedFromBeginner && prev.notebook
        ? { ...prev.notebook, notebookLevelApplied: false }
        : prev.notebook;
      return {
        ...prev,
        placement,
        checkpointScores: nextCp,
        learnerGroup,
        activePath,
        notebook: nextNotebook,
        _lastModified: now,
      };
    });
  }, []);

  // Learning Path – save checkpoint score theo quy tắc SDD §2.2
  const saveCheckpointScore = useCallback((unitId, score, total, { source = 'checkpoint', passRate = 0.7 } = {}) => {
    setUserData((prev) => {
      const existing = prev.checkpointScores?.[unitId];
      const existingIsReal = Boolean(existing) && (existing.source ?? 'checkpoint') === 'checkpoint';
      const pct = total > 0 ? score / total : 0;

      if (source !== 'checkpoint') {
        if (existingIsReal) return prev;
        return {
          ...prev,
          checkpointScores: {
            ...prev.checkpointScores,
            [unitId]: { score: 0, total: 0, passed: true, source, date: new Date().toISOString() },
          },
        };
      }

      // source === 'checkpoint': luôn ghi đè placement/legacy; nếu cũ cũng là checkpoint thì giữ % cao hơn
      if (existingIsReal && existing.total > 0 && existing.score / existing.total >= pct) {
        return prev;
      }
      return {
        ...prev,
        checkpointScores: {
          ...prev.checkpointScores,
          [unitId]: { score, total, passed: pct >= passRate, source: 'checkpoint', date: new Date().toISOString() },
        },
      };
    });
  }, []);

  // Refresh wallet từ server
  // Đồng bộ ví từ kết quả server API (ví dụ Đấu trường, Cửa hàng mua đồ)
  const syncWallet = useCallback((newWallet) => {
    if (!newWallet) return;
    const milk = Math.max(0, Number(newWallet.milk) || 0);
    const nextWallet = {
      milk,
      gem: Number(newWallet.gem) || 0,
      stone: Number(newWallet.stone) || 0,
      stone_shard: Number(newWallet.stone_shard) || 0,
    };
    skipNextSyncRef.current = true;
    setUserData((prev) => {
      const next = {
        ...prev,
        wallet: nextWallet,
        availableXP: milk,
      };
      userDataRef.current = next;
      return next;
    });
    window.dispatchEvent(new CustomEvent('wallet-updated', { detail: nextWallet }));
  }, []);

  // Refresh wallet từ server
  const refreshWallet = useCallback(async () => {
    if (!user) return null;
    try {
      // Nếu có tiến độ chưa sync lên server, đẩy lên ngay để server cập nhật totalXP/bài học trước khi tính ví
      if (pendingSyncRef.current) {
        clearTimeout(syncTimerRef.current);
        const w = await pushProgress(userDataRef.current);
        if (w) return w;
      }
      const res = await authFetch('/api/wallet');
      if (res.ok) {
        const w = await res.json();
        const milk = Math.max(0, Number(w.milk) || 0);
        const nextWallet = {
          milk,
          gem: Number(w.gem) || 0,
          stone: Number(w.stone) || 0,
          stone_shard: Number(w.stone_shard) || 0,
        };
        skipNextSyncRef.current = true;
        setUserData((prev) => {
          const next = { ...prev, wallet: nextWallet, availableXP: milk };
          userDataRef.current = next;
          return next;
        });
        window.dispatchEvent(new CustomEvent('wallet-updated', { detail: nextWallet }));
        return nextWallet;
      }
    } catch {}
    return null;
  }, [user, authFetch, pushProgress]);

  // P0-1: Cấp thưởng Sữa qua server (/api/rewards/claim) cho nhiệm vụ ngày, thành tựu, ôn tập, luyện tập
  const claimServerReward = useCallback(async (kind, refId, payload = {}) => {
    if (!user) return null;
    try {
      const res = await authFetch('/api/rewards/claim', {
        method: 'POST',
        body: JSON.stringify({ kind, refId, payload }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) syncWallet(data.wallet);
        return data;
      }
    } catch {}
    return null;
  }, [user, authFetch, syncWallet]);

  // P0-1: Chấm bài học & cấp Sữa/Gem/Đá/Vé trên server
  const completeLessonServer = useCallback(async (lessonId, body = {}) => {
    if (!user) return null;
    try {
      const res = await authFetch(`/api/lessons/${encodeURIComponent(lessonId)}/complete`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) syncWallet(data.wallet);
        return data;
      }
    } catch {}
    return null;
  }, [user, authFetch, syncWallet]);

  // P0-1: Chấm kiểm tra unit & cấp Sữa/Gem/Vé trên server
  const completeCheckpointServer = useCallback(async (unitId, body = {}) => {
    if (!user) return null;
    try {
      const res = await authFetch(`/api/units/${encodeURIComponent(unitId)}/checkpoint`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) syncWallet(data.wallet);
        return data;
      }
    } catch {}
    return null;
  }, [user, authFetch, syncWallet]);

  // Cập nhật trực tiếp userData (dùng bởi ShopPage khi tải streakState & ví mới nhất từ server)
  const updateUserData = useCallback((updater) => {
    setUserData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Flashcard v1.4 (F3): Ghi lượt gặp từ trên flashcard (lật thẻ / bấm loa)
  const recordWordEncounter = useCallback((wordOrObj, runSet, rules) => {
    const id = getWordId(wordOrObj);
    if (!id || !runSet || !rules) return;
    setUserData((prev) => {
      const curMap = prev.wordProgress || {};
      const nextEntry = applyEncounter(curMap[id], runSet, id, rules);
      // Flashcard v1.0 mục 2.2: lật thẻ / nghe từ = gặp từ trong sổ tay (tối đa 1 lần/ngày)
      const notebook = applyNotebookSeen(prev.notebook, wordOrObj, 'lesson');
      const next = { ...prev, wordProgress: { ...curMap, [id]: nextEntry }, notebook };
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Flashcard v1.4 (F3.6): Ghi kết quả câu hỏi có targetWords vào wordProgress
  const recordQuestionResult = useCallback((question, correct, runSet, rules) => {
    if (!question?.targetWords?.length || !runSet || !rules) return;
    setUserData((prev) => {
      const curMap = prev.wordProgress || {};
      const nextMap = applyQuestionResult(curMap, question, correct, runSet, rules);
      if (nextMap === curMap) return prev;
      const next = { ...prev, wordProgress: nextMap };
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Screen System P1: Ghi lần học đã trộn (giữ 30 lần gần nhất) + lastMix theo slot
  const recordLessonMix = useCallback((logEntry, nextLastMix) => {
    if (!logEntry?.lessonId) return;
    setUserData((prev) => {
      const prevLog = Array.isArray(prev.lessonMixLog) ? prev.lessonMixLog : [];
      const nextLog = [...prevLog, logEntry].slice(-30);
      const next = {
        ...prev,
        lessonMixLog: nextLog,
        lastMix: nextLastMix && typeof nextLastMix === 'object' ? nextLastMix : (prev.lastMix || {}),
      };
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Screen System P3 (§7b): Ghi số sao cao nhất & mức sao đã trả thưởng cho một bài (chỉ tăng)
  // Lưu localStorage ngay lập tức để quay lại bản đồ hoặc tải lại trang luôn thấy đúng số sao mới.
  const recordLessonStars = useCallback((lessonId, stars, paidStars = stars) => {
    if (!lessonId) return;
    const s = Math.max(0, Math.min(3, Math.round(Number(stars) || 0)));
    const p = Math.max(0, Math.min(3, Math.round(Number(paidStars) || 0)));
    setUserData((prev) => {
      const prevS = Number(prev.lessonStars?.[lessonId] || 0);
      const prevP = Number(prev.lessonStarPaid?.[lessonId] || 0);
      const nextS = Math.max(prevS, s);
      const nextP = Math.max(prevP, p);
      if (nextS === prevS && nextP === prevP) return prev;
      const next = {
        ...prev,
        lessonStars: { ...(prev.lessonStars || {}), [lessonId]: nextS },
        lessonStarPaid: { ...(prev.lessonStarPaid || {}), [lessonId]: nextP },
      };
      userDataRef.current = next;
      if (readyRef.current) {
        saveUserData({ ...next, _lastModified: new Date().toISOString() }, currentUserIdRef.current);
      }
      return next;
    });
  }, []);

  // Screen System P3 (§4.2): Ghi danh sách ID câu dẫn vừa dùng trong ải này (giữ 10 ải gần nhất)
  const recordRecentIntros = useCallback((ids, lessonAttemptAt = new Date().toISOString()) => {
    const cleanIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
    if (cleanIds.length === 0) return;
    setUserData((prev) => {
      const cur = Array.isArray(prev.recentIntros) ? prev.recentIntros : [];
      const nextList = [...cur, { lessonAttemptAt, ids: cleanIds }].slice(-10);
      const next = { ...prev, recentIntros: nextList };
      userDataRef.current = next;
      return next;
    });
  }, []);

  // Screen System P3 (§6): Ghi chấm kỹ năng (listen|read|write|speak) cho danh sách từ
  const recordWordSkillHit = useCallback((wordIds, skill, rules) => {
    const ids = Array.isArray(wordIds) ? wordIds.map((w) => getWordId(w)).filter(Boolean) : [];
    if (ids.length === 0 || !skill) return;
    const nowIso = new Date().toISOString();
    setUserData((prev) => {
      const curMap = prev.wordProgress || {};
      const nextMap = { ...curMap };
      for (const wid of ids) {
        nextMap[wid] = applySkillHit(curMap[wid], skill, rules, nowIso);
      }
      const next = { ...prev, wordProgress: nextMap };
      userDataRef.current = next;
      return next;
    });
  }, []);

  const updateNotebook = useCallback((nextOrUpdater) => {
    updateUserData((prev) => {
      const current = prev.notebook || { entries: {}, lastQuiz: null, milestonesReached: [], bookPages: [] };
      const nextNotebook = typeof nextOrUpdater === 'function' ? nextOrUpdater(current) : nextOrUpdater;
      return {
        ...prev,
        notebook: nextNotebook,
        bookPages: Array.isArray(nextNotebook?.bookPages) ? nextNotebook.bookPages : (prev.bookPages || []),
      };
    });
  }, [updateUserData]);

  // §4.3: Lưu danh sách từ quét từ sách vào sổ tay (nguồn 'book') và trang bookPages
  const saveScannedBookPage = useCallback(({ title, items = [] }) => {
    const today = notebookToday();
    const nowIso = new Date().toISOString();
    let savedPage = null;
    updateUserData((prev) => {
      const baseNb = prev.notebook && typeof prev.notebook === 'object'
        ? prev.notebook
        : { entries: {}, lastQuiz: null, milestonesReached: [], bookPages: [] };
      let nextNb = baseNb;
      const wordKeys = [];
      for (const item of items) {
        const rawWord = typeof item === 'string' ? item : item?.word;
        const key = notebookKey(rawWord);
        if (!key) continue;
        wordKeys.push(key);
        const res = notebookRecordSeen(nextNb, String(rawWord).trim(), today, {
          meaning: (typeof item === 'object' && item?.meaning) || '',
          source: 'book',
          nowIso,
        });
        nextNb = res.nextState;
      }
      const existingPages = mergeBookPages(prev.bookPages, nextNb.bookPages);
      const { bookPages, page } = upsertBookPage(existingPages, { title, words: wordKeys, nowIso });
      savedPage = page;
      return {
        ...prev,
        notebook: { ...nextNb, bookPages },
        bookPages,
      };
    });
    return savedPage;
  }, [updateUserData]);

  const setAdultVocab = useCallback((on) => {
    const enabled = Boolean(on);
    const nextPrefs = { adultVocab: enabled, adultVocabAt: Date.now() };
    updateUserData((prev) => ({
      ...prev,
      contentPrefs: nextPrefs,
      wordsLearned: countVisibleLearned(prev.wordStatus, enabled),
    }));
  }, [updateUserData]);

  const value = {
    userData,
    setUserData: updateUserData,
    updateNotebook,
    saveScannedBookPage,
    setAdultVocab,
    addXP,
    spendXP,
    syncWallet,
    refreshWallet,
    claimServerReward,
    completeLessonServer,
    completeCheckpointServer,
    gameXpRemainingToday,
    addSkillXP,
    markLessonCompleted,
    recordLessonScore,
    recordLessonStars,
    recordRecentIntros,
    recordWordSkillHit,
    setLearningGroup,
    savePlacementResult,
    incrementQuizzes,
    setWordStatus,
    getWordStatus,
    recordWordEncounter,
    recordQuestionResult,
    recordLessonMix,
    reviewWord,
    getWordsForReview,
    addWordToSRS,
    saveCheckpointScore,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

function checkAchievements(data) {
  const newAch = [...data.achievements];
  let changed = false;
  for (const ach of ACHIEVEMENTS) {
    if (!newAch.includes(ach.id) && ach.check(data)) {
      newAch.push(ach.id);
      changed = true;
    }
  }
  return changed ? { ...data, achievements: newAch } : data;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}

/** Như useUser nhưng không lỗi khi nằm ngoài UserProvider (component dùng chung như Flashcard). */
export function useUserOptional() {
  return useContext(UserContext);
}

export function useAdultVocab() {
  const { userData } = useUser();
  return Boolean(userData?.contentPrefs?.adultVocab);
}
