// ============================================================
// Cowdi English — Server-Side Lesson & Checkpoint Grader (P0-1)
// Chấm bài học, kiểm tra unit, và cấp Sữa/Gem/Đá/Vé trên server.
// ============================================================

import pool from '../config/database.js';
import { ALL_LESSONS, UNITS, getGroup, getGroupOfPath } from '../../src/data/lessons/index.js';
import { computeLessonResult, lessonMilk } from '../../shared/lesson-stars.js';
import { ARENA_CONFIG, ECONOMY } from '../../shared/game-config.js';
import {
  grantMilkLedger,
  grantLessonAndUnitRewards,
  getWallet,
  grantWeeklyNewLessonsGachaTicket,
  grantPathCompletionGachaTickets,
} from './wallet.js';
import { processInviteActivationReward } from './invite-rewards.js';
import { grantArenaTickets } from './arena-manager.js';

const LESSON_MAP = new Map(ALL_LESSONS.map((l) => [l.id, l]));
const UNIT_MAP = new Map(UNITS.map((u) => [u.id, u]));

function parseJSON(val, fallback) {
  if (val == null) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function normStr(s) {
  return String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildLessonLookup(lesson) {
  const quizByIndex = Array.isArray(lesson.quiz) ? lesson.quiz : [];
  const quizByQuestion = new Map();
  for (const q of quizByIndex) {
    if (q?.question) quizByQuestion.set(normStr(q.question), q);
  }

  const vocabMap = new Map();
  const vocabList = [
    ...(Array.isArray(lesson.vocab) ? lesson.vocab : []),
    ...(Array.isArray(lesson.words) ? lesson.words : []),
  ];
  for (const v of vocabList) {
    if (v?.word && v?.meaning) {
      vocabMap.set(normStr(v.word), v);
    }
  }

  const listenByIndex = Array.isArray(lesson.listenSentences) ? lesson.listenSentences : [];
  return { quizByIndex, quizByQuestion, vocabMap, listenByIndex };
}

/**
 * Chấm 1 câu trả lời dựa trên dữ liệu gốc trên server.
 * Không bao giờ tin `correct: true` từ client.
 */
function gradeSingleAnswer(ans, idx, lookup) {
  if (ans == null) return false;

  // Dạng số nguyên đơn giản: index đáp án ứng với lesson.quiz[idx]
  if (typeof ans === 'number' && Number.isInteger(ans)) {
    const q = lookup.quizByIndex[idx];
    return q != null && Number.isInteger(q.correct) && ans === q.correct;
  }

  if (typeof ans !== 'object') return false;

  // 1. Có question text khớp lesson.quiz
  if (ans.question) {
    const q = lookup.quizByQuestion.get(normStr(ans.question));
    if (q) {
      if (Number.isInteger(ans.choice) && Number.isInteger(q.correct)) {
        return ans.choice === q.correct;
      }
      if (ans.choiceText != null && Array.isArray(q.options) && Number.isInteger(q.correct)) {
        return normStr(ans.choiceText) === normStr(q.options[q.correct]);
      }
      if (ans.choiceText != null && q.answer != null) {
        return normStr(ans.choiceText) === normStr(q.answer);
      }
      return false;
    }
  }

  // 2. Có questionIndex khớp lesson.quiz
  if (Number.isInteger(ans.questionIndex) && lookup.quizByIndex[ans.questionIndex]) {
    const q = lookup.quizByIndex[ans.questionIndex];
    if (Number.isInteger(ans.choice) && Number.isInteger(q.correct)) {
      return ans.choice === q.correct;
    }
    if (ans.choiceText != null && Array.isArray(q.options) && Number.isInteger(q.correct)) {
      return normStr(ans.choiceText) === normStr(q.options[q.correct]);
    }
    return false;
  }

  // 3. Câu hỏi sinh từ vocab (quiz-gen / picture lesson): kiểm tra word + choiceText === meaning
  if (ans.word) {
    const v = lookup.vocabMap.get(normStr(ans.word));
    if (v) {
      if (ans.choiceText != null) {
        return normStr(ans.choiceText) === normStr(v.meaning) || normStr(ans.choiceText) === normStr(v.word);
      }
      return false;
    }
  }

  // 4. Listen sentence index
  if (Number.isInteger(ans.listenIndex) && lookup.listenByIndex[ans.listenIndex]) {
    const lq = lookup.listenByIndex[ans.listenIndex];
    if (Number.isInteger(ans.choice) && Number.isInteger(lq.correct)) {
      return ans.choice === lq.correct;
    }
    return false;
  }

  return false;
}

/**
 * Chấm điểm bài học trên server.
 */
export function gradeLessonSubmission(lessonId, answers = [], opts = {}) {
  const lesson = LESSON_MAP.get(lessonId);
  if (!lesson) {
    return { ok: false, status: 404, error: 'Không tìm thấy bài học.' };
  }

  const lookup = buildLessonLookup(lesson);
  const ansArr = Array.isArray(answers) ? answers : [];
  const total = ansArr.length > 0 ? ansArr.length : lookup.quizByIndex.length;

  let score = 0;
  for (let i = 0; i < ansArr.length; i++) {
    if (gradeSingleAnswer(ansArr[i], i, lookup)) {
      score += 1;
    }
  }

  const groupId = opts.groupId || 'intermediate';
  const groupRules = getGroup(groupId)?.rules || getGroup('intermediate')?.rules || { passRate: 0.7 };
  const passRate = groupRules.passRate || 0.7;
  const pctInt = total > 0 ? Math.round((score / total) * 100) : 0;

  const starRes = computeLessonResult({
    group: groupId,
    results: [{ code: 'T-07', slot: 'boss', total, firstTryCorrect: score, guestTotal: 0 }],
    bossCorrect: score,
    bossTotal: total,
    passRate,
  });

  const passed = total > 0 && starRes.passed;
  const stars = passed ? starRes.stars : 0;
  const isPerfect = total > 0 && score === total;

  return {
    ok: true,
    lesson,
    score,
    total,
    pct: pctInt,
    passed,
    stars,
    isPerfect,
  };
}

/**
 * Hoàn thành bài học qua server: chấm bài, ghi completed_lessons, cộng Sữa qua ledger,
 * cập nhật total_xp, cấp Gem/Đá/vé đấu.
 */
export async function completeLessonOnServer(userId, lessonId, body = {}, db = pool) {
  const { answers = [], kind = 'quiz', groupId } = body || {};
  const lesson = LESSON_MAP.get(lessonId);
  if (!lesson) {
    return { ok: false, status: 404, error: 'Không tìm thấy bài học.' };
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[existing]] = await conn.execute(
      `SELECT completed_lessons, lesson_scores, checkpoint_scores, lesson_stars, lesson_star_paid, learner_group, total_xp
       FROM user_progress
       WHERE user_id = ?
       FOR UPDATE`,
      [userId]
    );

    const resolvedGroup = groupId || existing?.learner_group || 'intermediate';
    const existingCompleted = parseJSON(existing?.completed_lessons, []);
    const completedSet = new Set(Array.isArray(existingCompleted) ? existingCompleted : []);
    const isFirst = !completedSet.has(lessonId);

    const existingScores = parseJSON(existing?.lesson_scores, {});
    const existingCheckpoints = parseJSON(existing?.checkpoint_scores, {});
    const existingStars = parseJSON(existing?.lesson_stars, {});
    const existingStarPaid = parseJSON(existing?.lesson_star_paid, {});

    if (kind === 'listen') {
      // Chấm phần nghe câu
      const lookup = buildLessonLookup(lesson);
      const ansArr = Array.isArray(answers) ? answers : [];
      const total = ansArr.length > 0 ? ansArr.length : lookup.listenByIndex.length;
      let score = 0;
      for (let i = 0; i < ansArr.length; i++) {
        const lq = lookup.listenByIndex[i];
        const choice = typeof ansArr[i] === 'number' ? ansArr[i] : ansArr[i]?.choice;
        if (lq && Number.isInteger(choice) && choice === lq.correct) score += 1;
      }
      const raw = score * 3 + (total > 0 && score === total ? 10 : 0);
      const milkEarned = total > 0 ? Math.max(2, Math.round(isFirst ? raw : raw / 3)) : 0;
      const refId = `${lessonId}:listen:${Date.now()}`;
      if (milkEarned > 0) {
        await grantMilkLedger(userId, milkEarned, 'lesson', refId, conn);
      }
      await conn.commit();
      const wallet = await getWallet(userId, db);
      return { ok: true, kind: 'listen', score, total, passed: true, milkEarned, wallet };
    }

    const graded = gradeLessonSubmission(lessonId, answers, { groupId: resolvedGroup });
    if (!graded.ok) {
      await conn.rollback();
      return graded;
    }

    const prevStarsPaid = Number(existingStarPaid[lessonId] || 0);
    const prevStars = Number(existingStars[lessonId] || 0);
    const milkEarned = lessonMilk({
      bossCorrect: graded.score,
      stars: graded.stars,
      isFirstPass: isFirst && graded.passed,
      prevStarsPaid,
    });

    if (graded.passed) {
      completedSet.add(lessonId);
      existingStars[lessonId] = Math.max(prevStars, graded.stars);
      existingStarPaid[lessonId] = Math.max(prevStarsPaid, graded.stars);
    }
    existingScores[lessonId] = Math.max(Number(existingScores[lessonId] || 0), graded.pct);

    const updatedCompleted = [...completedSet];
    const newlyCompleted = isFirst && graded.passed ? [lessonId] : [];

    await conn.execute(
      `INSERT INTO user_progress (user_id, completed_lessons, lesson_scores, lesson_stars, lesson_star_paid)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         completed_lessons = VALUES(completed_lessons),
         lesson_scores = VALUES(lesson_scores),
         lesson_stars = VALUES(lesson_stars),
         lesson_star_paid = VALUES(lesson_star_paid),
         updated_at = CURRENT_TIMESTAMP`,
      [
        userId,
        JSON.stringify(updatedCompleted),
        JSON.stringify(existingScores),
        JSON.stringify(existingStars),
        JSON.stringify(existingStarPaid),
      ]
    );

    const refId = isFirst && graded.passed
      ? lessonId
      : `${lessonId}:retry:${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (milkEarned > 0) {
      await grantMilkLedger(userId, milkEarned, 'lesson', refId, conn);
    }

    await grantLessonAndUnitRewards(
      userId,
      updatedCompleted,
      existingCheckpoints,
      existingScores,
      conn
    );

    await conn.commit();

    // Các thưởng phụ ngoài transaction chính (đều idempotent)
    let inviteReward = null;
    if (newlyCompleted.length > 0) {
      try {
        inviteReward = await processInviteActivationReward(userId, { newlyCompletedIds: newlyCompleted });
      } catch (err) {
        console.warn('processInviteActivationReward warning:', err.message);
      }
      try {
        await grantArenaTickets(userId, newlyCompleted.length * (ARENA_CONFIG.TICKETS.PER_NEW_LESSON || 2), db);
      } catch (err) {
        console.warn('grantArenaTickets warning:', err.message);
      }
      try {
        await grantWeeklyNewLessonsGachaTicket(userId, db);
        await grantPathCompletionGachaTickets(userId, new Set(updatedCompleted), existingCheckpoints, db);
      } catch (err) {
        console.warn('grantFreeGachaTickets warning:', err.message);
      }
    }

    const wallet = await getWallet(userId, db);
    return {
      ok: true,
      lessonId,
      score: graded.score,
      total: graded.total,
      pct: graded.pct,
      passed: graded.passed,
      stars: graded.stars,
      isPerfect: graded.isPerfect,
      isFirst,
      milkEarned,
      newlyCompleted,
      completedLessons: updatedCompleted,
      lessonScores: existingScores,
      wallet,
      inviteReward,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Chấm kiểm tra cuối unit (checkpoint) trên server.
 */
export async function completeUnitCheckpointOnServer(userId, unitId, body = {}, db = pool) {
  const unit = UNIT_MAP.get(unitId);
  if (!unit) {
    return { ok: false, status: 404, error: 'Không tìm thấy unit.' };
  }

  const { answers = [], groupId } = body || {};
  const ansArr = Array.isArray(answers) ? answers : [];

  // Gộp lookup từ tất cả bài học thuộc unit
  const mergedQuizByQuestion = new Map();
  const mergedVocabMap = new Map();
  for (const lid of unit.lessons || []) {
    const l = LESSON_MAP.get(lid);
    if (!l) continue;
    const lk = buildLessonLookup(l);
    for (const [k, v] of lk.quizByQuestion.entries()) mergedQuizByQuestion.set(k, v);
    for (const [k, v] of lk.vocabMap.entries()) mergedVocabMap.set(k, v);
  }
  const unitLookup = {
    quizByIndex: [],
    quizByQuestion: mergedQuizByQuestion,
    vocabMap: mergedVocabMap,
    listenByIndex: [],
  };

  let score = 0;
  for (let i = 0; i < ansArr.length; i++) {
    if (gradeSingleAnswer(ansArr[i], i, unitLookup)) {
      score += 1;
    }
  }
  const total = ansArr.length;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[existing]] = await conn.execute(
      `SELECT completed_lessons, lesson_scores, checkpoint_scores, learner_group
       FROM user_progress
       WHERE user_id = ?
       FOR UPDATE`,
      [userId]
    );

    const resolvedGroup = groupId || existing?.learner_group || getGroupOfPath(unit.pathId)?.id || 'intermediate';
    const cpRules = getGroup(resolvedGroup)?.rules || getGroup('intermediate')?.rules || { passRate: 0.7 };
    const passRate = cpRules.passRate || 0.7;

    const existingCompleted = parseJSON(existing?.completed_lessons, []);
    const existingScores = parseJSON(existing?.lesson_scores, {});
    const existingCheckpoints = parseJSON(existing?.checkpoint_scores, {});
    const prevCp = existingCheckpoints[unitId];
    const alreadyPassedReal = Boolean(prevCp?.passed && (prevCp.source ?? 'checkpoint') === 'checkpoint');

    const ratio = total > 0 ? score / total : 0;
    const passed = total > 0 && ratio >= passRate;

    const base = score * 10 + (passed && !alreadyPassedReal ? 80 : 0) + (ratio >= 1 && total > 0 ? 20 : 0);
    const milkEarned = alreadyPassedReal ? Math.max(5, Math.round(base / 3)) : base;

    existingCheckpoints[unitId] = {
      score,
      total,
      passed,
      source: 'checkpoint',
      passRate,
      updatedAt: new Date().toISOString(),
    };

    await conn.execute(
      `INSERT INTO user_progress (user_id, checkpoint_scores)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE
         checkpoint_scores = VALUES(checkpoint_scores),
         updated_at = CURRENT_TIMESTAMP`,
      [userId, JSON.stringify(existingCheckpoints)]
    );

    const refId = !alreadyPassedReal && passed
      ? unitId
      : `${unitId}:retry:${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (milkEarned > 0) {
      await grantMilkLedger(userId, milkEarned, 'unit_checkpoint', refId, conn);
    }

    await grantLessonAndUnitRewards(
      userId,
      Array.isArray(existingCompleted) ? existingCompleted : [],
      existingCheckpoints,
      existingScores,
      conn
    );

    await conn.commit();

    // Nếu đạt 100% unit lần đầu -> cấp thêm 3 vé Đấu trường (D4)
    if (passed && ratio >= 1 && !alreadyPassedReal) {
      try {
        const completedSet = new Set(Array.isArray(existingCompleted) ? existingCompleted : []);
        const allLessonsPerfect = Array.isArray(unit.lessons) && unit.lessons.length > 0 &&
          unit.lessons.every((lid) => completedSet.has(lid) && Number(existingScores[lid] || 0) >= 100);
        if (allLessonsPerfect) {
          await grantArenaTickets(userId, ARENA_CONFIG.TICKETS.PER_UNIT_100 || 3, db);
        }
      } catch (err) {
        console.warn('grantArenaTickets unit 100 warning:', err.message);
      }
    }

    const wallet = await getWallet(userId, db);
    return {
      ok: true,
      unitId,
      score,
      total,
      passed,
      milkEarned,
      checkpointScores: existingCheckpoints,
      wallet,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Cấp thưởng Sữa cho nhiệm vụ ngày, thành tựu, ôn tập, luyện tập có ref_id chống trùng.
 */
export async function claimServerReward(userId, { kind, refId, payload = {} }, db = pool) {
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

  if (kind === 'daily_quest') {
    const questId = String(payload.questId || refId || '').trim();
    if (!questId) return { ok: false, status: 400, error: 'Thiếu questId.' };
    const reward = Math.min(105, Math.max(10, Number(payload.reward) || 30));
    const fullRef = `dq:${today}:${questId}`;
    const res = await grantMilkLedger(userId, reward, 'daily_quest', fullRef, db);
    const wallet = await getWallet(userId, db);
    return { ok: true, granted: res.inserted, milkEarned: res.amount, wallet };
  }

  if (kind === 'achievement') {
    const achId = String(payload.achId || refId || '').trim();
    if (!achId) return { ok: false, status: 400, error: 'Thiếu achId.' };
    const fullRef = `ach:${achId}`;
    const res = await grantMilkLedger(userId, 90, 'achievement', fullRef, db);
    const wallet = await getWallet(userId, db);
    return { ok: true, granted: res.inserted, milkEarned: res.amount, wallet };
  }

  if (kind === 'practice' || kind === 'review') {
    const sessionId = String(refId || `${Date.now()}`).slice(0, 40);
    const score = Math.max(0, Math.min(50, Math.round(Number(payload.score) || 0)));
    const isPerfect = Boolean(payload.isPerfect);
    const rawMilk = Math.min(45, Math.max(2, score * 3 + (isPerfect ? 15 : 0)));
    const fullRef = `${kind}:${today}:${sessionId}`;
    const res = await grantMilkLedger(userId, rawMilk, kind, fullRef, db);
    const wallet = await getWallet(userId, db);
    return { ok: true, granted: res.inserted, milkEarned: res.amount, wallet };
  }

  return { ok: false, status: 400, error: 'Loại thưởng không hợp lệ.' };
}
