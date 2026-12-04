// ============================================================
// Cowdi English — Tính Điểm học tập theo CEFR (Mini Games Friend Copy)
// S(user) = Σ W[cefr(lesson)] trên các bài đã hoàn thành lần đầu.
// ============================================================

import { ALL_LESSONS, classifyLesson } from '../src/data/lessons/index.js';
import { MINIGAME_COPY } from './game-config.js';

let cachedCefrMap = null;

/**
 * Map lessonId -> CEFR level ('A1'..'C2'), cache trong bộ nhớ.
 */
export function getLessonCefrMap() {
  if (cachedCefrMap) return cachedCefrMap;
  const map = new Map();
  for (const lesson of ALL_LESSONS) {
    if (!lesson || !lesson.id) continue;
    const cefr = lesson.standards?.cefr || classifyLesson(lesson)?.cefr || 'A1';
    map.set(lesson.id, cefr);
  }
  cachedCefrMap = map;
  return cachedCefrMap;
}

/**
 * Trả về CEFR của 1 bài học (thiếu nhãn → 'A1').
 */
export function getLessonCefr(lessonId) {
  if (typeof lessonId !== 'string' || !lessonId) return 'A1';
  return getLessonCefrMap().get(lessonId) || 'A1';
}

/**
 * Tính tổng điểm học tập S(user) trên danh sách lesson_id duy nhất.
 */
export function computeLearningScore(lessonIds = [], weights = MINIGAME_COPY.CEFR_WEIGHT) {
  if (!lessonIds) return 0;
  const seen = new Set();
  let total = 0;
  for (const id of lessonIds) {
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    seen.add(id);
    const cefr = getLessonCefr(id);
    const w = Number(weights[cefr] ?? weights.A1 ?? 1);
    total += Number.isFinite(w) ? w : 1;
  }
  return Math.round(total * 100) / 100;
}

/**
 * Chuyển số bài cần học thêm thành khoảng mờ chống rò rỉ tiến độ chính xác (Rule 7).
 */
export function toLessonsBand(lessonsToEven) {
  const n = Number(lessonsToEven);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n <= 3) return '1-3';
  if (n <= 10) return '4-10';
  return '10+';
}

/**
 * Tính tỉ lệ thắng mục tiêu P_target và số bài ước lượng để ngang sức (r <= 1.1).
 * @returns {{ ratio: number, pTarget: number, lessonsToEven: number, lessonsBand: string|null }}
 */
export function computeCopyTargetWinRate(myScore, friendScore, cfg = MINIGAME_COPY, currentLessonWeight = 1.5) {
  const sMe = Math.max(0, Number(myScore) || 0);
  const sFriend = Math.max(0, Number(friendScore) || 0);
  const K = Number(cfg.SMOOTHING ?? 10);
  const gamma = Number(cfg.PRESSURE ?? 2);
  const pMin = Number(cfg.P_MIN ?? 0.05);
  const pMax = Number(cfg.P_MAX ?? 0.95);

  const ratio = (sFriend + K) / (sMe + K);
  const rawP = 1 / (1 + Math.pow(ratio, gamma));
  const pTarget = Math.min(pMax, Math.max(pMin, rawP));

  // Cần S_me_new sao cho (S_friend + K) / (S_me_new + K) <= 1.1
  let lessonsToEven = 0;
  if (ratio > 1.1) {
    const neededScore = (sFriend + K) / 1.1 - K - sMe;
    const unitWeight = Math.max(1, Number(currentLessonWeight) || 1.5);
    lessonsToEven = Math.max(1, Math.ceil(neededScore / unitWeight));
  }

  return {
    ratio: Math.round(ratio * 1000) / 1000,
    pTarget: Math.round(pTarget * 10000) / 10000,
    lessonsToEven,
    lessonsBand: toLessonsBand(lessonsToEven),
  };
}
