/**
 * Bộ trộn 6 màn thuần JS dùng chung cho cả Client và Server (U3 §3.3).
 * Không import React, không đọc localStorage, không dùng Math.random().
 */

import { mulberry32, seededShuffle } from './seededRandom.js';

const SKILL_SLOTS = ['listen', 'speak', 'read', 'write'];

const FALLBACK_WEIGHTS = {
  beginner:     { friendly: 1.0,  focus: 0.0  },
  intermediate: { friendly: 0.5,  focus: 0.5  },
  exam:         { friendly: 0.25, focus: 0.75 },
};

function defaultIsPictureLesson(lesson) {
  return Boolean(lesson && (lesson.format === 'picture' || lesson.variant === 'picture'));
}

/**
 * Xáo thứ tự 4 kỹ năng giữa ổn định theo `seed` (đảm bảo vị trí đầu !== 'speak').
 * Nếu truyền `avoidOrder` (thứ tự 4 màn giữa của ải liền trước) và bị trùng → xoay ổn định sang thứ tự khác.
 */
export function computeMiddleOrder(seed, avoidOrder = null) {
  const rng = mulberry32(seed);
  const middle = seededShuffle(SKILL_SLOTS, rng);
  if (middle[0] === 'speak') {
    const swapIdx = 1 + Math.floor(rng() * 3);
    [middle[0], middle[swapIdx]] = [middle[swapIdx], middle[0]];
  }
  if (Array.isArray(avoidOrder) && avoidOrder.length === middle.length && avoidOrder.join(',') === middle.join(',')) {
    [middle[1], middle[2], middle[3]] = [middle[2], middle[3], middle[1]];
    if (avoidOrder.join(',') === middle.join(',')) {
      [middle[1], middle[2]] = [middle[2], middle[1]];
    }
  }
  return middle;
}

/**
 * Chọn ứng viên theo trọng số mức (D5):
 * KHÔNG BAO GIỜ chọn mức có trọng số <= 0 (trả null nếu không có ứng viên nào trọng số > 0).
 */
export function pickWeighted(candidates, weightsForGroup, rng) {
  const positive = [];
  const weights = [];
  for (const c of candidates || []) {
    const w = weightsForGroup?.[c.level];
    if (typeof w === 'number' && w > 0) {
      positive.push(c);
      weights.push(w);
    }
  }
  if (positive.length === 0) return null;
  if (positive.length === 1) return positive[0];
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < positive.length; i++) {
    r -= weights[i];
    if (r < 0) return positive[i];
  }
  return positive[positive.length - 1];
}

function getEligible(registry, slot, lesson, statusMap, isTester, weightsForGroup) {
  const allowedStatuses = isTester ? new Set(['on', 'test']) : new Set(['on']);
  const out = [];
  const reasons = [];
  for (const s of registry) {
    if (s.slot !== slot) continue;
    const st = statusMap?.[s.code] ?? 'off';
    if (!allowedStatuses.has(st)) {
      reasons.push(`${s.code}: status=${st}`);
      continue;
    }
    const lvlWeight = weightsForGroup?.[s.level];
    if (typeof lvlWeight === 'number' && lvlWeight <= 0) {
      reasons.push(`${s.code}: weight(${s.level})=0`);
      continue;
    }
    const check = typeof s.canRun === 'function' ? s.canRun(lesson) : { ok: true, missing: [] };
    if (!check?.ok) {
      reasons.push(`${s.code}: thiếu ${(check?.missing || []).join(', ')}`);
      continue;
    }
    out.push(s);
  }
  return { eligible: out, reasons };
}

/**
 * Trộn 6 màn cho 1 bài học.
 * @returns {{ screens: Array<{ slot: string, code: string, level: string }>, order: string[], skipped: string[], log: string[] }}
 */
export function mixLessonCore({
  lesson,
  group = 'intermediate',
  lastMix = {},
  config = null,
  isTester = false,
  registry = [],
  seed = 1,
  avoidOrder = null,
  isPictureLessonFn = defaultIsPictureLesson,
}) {
  const rng = mulberry32(seed);
  const log = [];
  const statusMap = config?.status || {};
  const weightsForGroup = config?.weights?.[group] || FALLBACK_WEIGHTS[group] || { friendly: 0.5, focus: 0.5 };

  const middle = computeMiddleOrder(seed, avoidOrder);
  rng();
  if (Array.isArray(avoidOrder) && avoidOrder.length === 4) {
    log.push(`order: xáo ổn định theo seed (tránh trùng [${avoidOrder.join(',')}]) → [${middle.join(',')}]`);
  }
  const initialOrder = ['intro', ...middle, 'boss'];

  const chosenBySlot = new Map();
  const candidatesBySlot = new Map();
  const skipped = [];

  for (const slot of initialOrder) {
    const { eligible, reasons } = getEligible(registry, slot, lesson, statusMap, isTester, weightsForGroup);
    let pool = eligible;
    if (pool.length > 1 && lastMix?.[slot]) {
      const filtered = pool.filter((c) => c.code !== lastMix[slot]);
      if (filtered.length > 0) {
        pool = filtered;
        log.push(`${slot}: tránh lặp lastMix[${slot}]=${lastMix[slot]}`);
      }
    }

    if (pool.length === 0) {
      const canBossF06 = slot === 'boss' && (statusMap?.['F-06'] ?? 'on') === 'on';
      const canFocusFallback =
        !isPictureLessonFn(lesson) &&
        (weightsForGroup?.focus ?? 0) > 0 &&
        slot === 'intro';
      if (canBossF06) {
        const fb = registry.find((s) => s.code === 'F-06') || { code: 'F-06', level: 'friendly', slot: 'boss' };
        chosenBySlot.set(slot, fb);
        candidatesBySlot.set(slot, [fb]);
        log.push(`boss: fallback F-06 (${reasons.join('; ') || 'dùng màn Đấu Boss mới'})`);
      } else if (canFocusFallback) {
        const fallbackCode = 'T-01';
        const fb = registry.find((s) => s.code === fallbackCode) || { code: fallbackCode, level: 'focus', slot };
        chosenBySlot.set(slot, fb);
        candidatesBySlot.set(slot, [fb]);
        log.push(`${slot}: fallback ${fallbackCode} (${reasons.join('; ') || 'không có ứng viên'})`);
      } else {
        skipped.push(slot);
        log.push(`${slot}: skip: ${reasons.join('; ') || 'không còn ứng viên'}`);
      }
      continue;
    }

    candidatesBySlot.set(slot, pool);
    const picked = pickWeighted(pool, weightsForGroup, rng);
    if (!picked) {
      skipped.push(slot);
      log.push(`${slot}: skip: không có ứng viên trọng số > 0`);
      continue;
    }
    chosenBySlot.set(slot, picked);
    log.push(`${slot}: chọn ${picked.code} (${picked.level}) từ [${pool.map((p) => p.code).join(', ')}]`);
  }

  const activeMiddleSlots = middle.filter((sl) => chosenBySlot.has(sl));
  if (group === 'intermediate' && activeMiddleSlots.length >= 2) {
    for (const requiredLevel of ['friendly', 'focus']) {
      const hasLevel = activeMiddleSlots.some((sl) => chosenBySlot.get(sl)?.level === requiredLevel);
      if (hasLevel) continue;

      const eligibleSlots = activeMiddleSlots
        .map((sl) => {
          const allPool = candidatesBySlot.get(sl) || [];
          const levelPool = allPool.filter((c) => c.level === requiredLevel);
          return { sl, totalCount: allPool.length, levelPool };
        })
        .filter((x) => x.levelPool.length > 0)
        .sort((a, b) => b.totalCount - a.totalCount);

      if (eligibleSlots.length > 0) {
        const target = eligibleSlots[0];
        const forced = target.levelPool[Math.floor(rng() * target.levelPool.length)];
        const prev = chosenBySlot.get(target.sl);
        chosenBySlot.set(target.sl, forced);
        log.push(`intermediate: ép ${target.sl} từ ${prev?.code} → ${forced.code} để đủ ≥1 ${requiredLevel}`);
      } else {
        log.push(`intermediate: bỏ qua ràng buộc ≥1 ${requiredLevel} (chưa có ứng viên ${requiredLevel} ở màn giữa)`);
      }
    }
  }

  const finalMiddle = [...activeMiddleSlots];
  if (finalMiddle.length >= 2 && finalMiddle[0] === 'speak') {
    [finalMiddle[0], finalMiddle[1]] = [finalMiddle[1], finalMiddle[0]];
    log.push(`order: sau khi skip, đổi chỗ speak từ vị trí 2 sang vị trí 3 (${finalMiddle[0]})`);
  }

  const finalOrder = [
    ...(chosenBySlot.has('intro') ? ['intro'] : []),
    ...finalMiddle,
    ...(chosenBySlot.has('boss') ? ['boss'] : []),
  ];
  const screens = finalOrder.map((slot) => {
    const picked = chosenBySlot.get(slot);
    return { slot, code: picked.code, level: picked.level };
  });

  return { screens, order: finalOrder, skipped, log };
}
