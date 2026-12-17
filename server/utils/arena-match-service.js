// ============================================================
// Cowdi English — Server-Authoritative Arena Match Lifecycle (P0-2)
// Quản lý vòng đời trận đấu: start -> answer -> finish + cleanup job.
// ============================================================

import pool from '../config/database.js';
import { ARENA_CONFIG, BATTLE, PET_BATTLE_DATA, ticketsEnforced } from '../../shared/game-config.js';
import { simulateBattle } from '../../shared/battle-engine.js';
import { generateDuelQuiz } from '../../src/data/quiz/duel-quiz-pool.js';
import { grantMilkLedger, getWallet } from './wallet.js';
import {
  ensureArenaProfile,
  getTierFromLp,
  generateBotAnswers,
  generateAiBotOpponent,
  findGhostBotOpponent,
  loadFriendDigitalTwin,
  getRewardedMatchesCountToday,
} from './arena-manager.js';
import {
  ensureChallengeBoardSchema,
  validateBoardSelection,
  markBoardNeedsAutoRefresh,
} from './arena-challenge-board.js';
import {
  ensureBossDailySchema,
  getDailyBossConfig,
  buildBossSnapshot,
  calculateBossMilestones,
  settleBossDailyReward,
} from './arena-boss.js';

const MATCH_DURATION_MS = 5 * 60 * 1000; // 5 phút cho 10 câu
const NETWORK_GRACE_MS = 300;
const PRACTICE_DAILY_CAP = ARENA_CONFIG.PRACTICE_DAILY_MILK_CAP || 120;

let arenaMatchSchemaEnsured = false;

/**
 * Đảm bảo bảng arena_matches có đủ cột/index idempotency (migrate-v2-arena-p0b.sql).
 * Idempotent, an toàn chạy lại nhiều lần trên MySQL 5.6+.
 */
export async function ensureArenaMatchSchema(db = pool) {
  if (arenaMatchSchemaEnsured && db === pool) return;
  try {
    const neededCols = [
      ['client_request_id', 'VARCHAR(64) DEFAULT NULL'],
      ['is_digital_twin', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['opponent_display_name', 'VARCHAR(120) DEFAULT NULL'],
      ['boss_tier', 'VARCHAR(16) DEFAULT NULL'],
      ['boss_damage_pct', 'TINYINT UNSIGNED DEFAULT NULL'],
    ];
    for (const [colName, colDef] of neededCols) {
      const [cols] = await db.execute(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'arena_matches'
           AND COLUMN_NAME = ?`,
        [colName]
      );
      if (Array.isArray(cols) && cols.length === 0) {
        await db.execute(
          `ALTER TABLE arena_matches ADD COLUMN ${colName} ${colDef}`
        );
      }
    }
    const [idxs] = await db.execute(
      `SELECT INDEX_NAME FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'arena_matches'
         AND INDEX_NAME = 'uq_arena_match_client_req'`
    );
    if (Array.isArray(idxs) && idxs.length === 0) {
      await db.execute(
        'ALTER TABLE arena_matches ADD UNIQUE KEY uq_arena_match_client_req (challenger_id, client_request_id)'
      );
    }
    await ensureChallengeBoardSchema(db);
    await ensureBossDailySchema(db);
    if (db === pool) arenaMatchSchemaEnsured = true;
  } catch (err) {
    // Bỏ qua trên mock DB trong test; log cảnh báo nếu chạy trên pool thật
    if (db === pool) {
      console.warn('[arena] ensureArenaMatchSchema warning:', err.message);
    }
  }
}

function parseJSON(val, fallback) {
  if (val == null) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

/**
 * Đọc snapshot pet thật của user từ user_progress.pet_data trong DB.
 * Tuyệt đối không tin evolution/skills từ client (DP-01, AM-08).
 */
export async function loadUserPetSnapshotFromDb(userId, petInstanceId = null, db = pool) {
  const [[row]] = await db.execute(
    'SELECT pet_data FROM user_progress WHERE user_id = ?',
    [userId]
  );
  const petData = parseJSON(row?.pet_data, {});
  const collection = petData?.collection || {};
  const targetId = (petInstanceId && collection[petInstanceId])
    ? petInstanceId
    : (petData?.activePetId && collection[petData.activePetId] ? petData.activePetId : Object.keys(collection)[0]);

  const pet = targetId ? collection[targetId] : null;
  const speciesId = pet?.speciesId || 'cowdi';
  const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.cowdi;
  const evolution = Math.max(0, Math.min(4, Number(pet?.evolution ?? 0) || 0));

  return {
    instanceId: targetId || 'cowdi_1',
    speciesId,
    evolution,
    element: reg.element || 'earth',
    group: reg.group || 'herb',
    rarity: reg.rarity || 'starter',
    skills: {
      listening: Number(pet?.skills?.listening) || 0,
      speaking: Number(pet?.skills?.speaking) || 0,
      reading: Number(pet?.skills?.reading) || 0,
      writing: Number(pet?.skills?.writing) || 0,
    },
  };
}

function sanitizeQuestionForClient(q, index) {
  return {
    questionIndex: index,
    question: q.question,
    options: q.options,
    category: q.category || 'vocabulary',
    word: q.word || null,
    audioText: q.audioText || null,
  };
}

function getTodayVnBoundsUtc() {
  const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
  const dateStr = vnNow.toISOString().slice(0, 10);
  const startUtc = new Date(`${dateStr}T00:00:00+07:00`);
  const endUtc = new Date(startUtc.getTime() + 24 * 3600 * 1000);
  return { dateStr, startUtc, endUtc };
}

export async function getPracticeMilkRemainingToday(userId, db = pool) {
  const { startUtc, endUtc } = getTodayVnBoundsUtc();
  const [[row]] = await db.execute(
    `SELECT COALESCE(SUM(amount), 0) AS earned
     FROM wallet_ledger
     WHERE user_id = ? AND currency = 'milk' AND reason = 'practice'
       AND created_at >= ? AND created_at < ?`,
    [userId, startUtc, endUtc]
  );
  const earned = Math.max(0, Number(row?.earned || 0));
  return Math.max(0, PRACTICE_DAILY_CAP - earned);
}

async function buildExistingMatchResponse(matchRow, db) {
  const [qRows] = await db.execute(
    'SELECT question_index, question_json, answered_at_ms FROM arena_match_questions WHERE match_id = ? ORDER BY question_index ASC',
    [matchRow.id]
  );
  const nextRow = qRows.find((r) => r.answered_at_ms == null) || qRows[0] || null;
  const firstQuestion = nextRow ? parseJSON(nextRow.question_json, null) : null;
  const myPetSnap = parseJSON(matchRow.challenger_pet_json, { speciesId: 'cowdi', evolution: 0, skills: {} });
  const oppPetSnap = parseJSON(matchRow.opponent_pet_json, { speciesId: 'mushroom', evolution: 0, skills: {} });
  const deadlineIso = matchRow.deadline_at instanceof Date
    ? matchRow.deadline_at.toISOString()
    : (matchRow.deadline_at ? new Date(matchRow.deadline_at).toISOString() : null);

  const isDigitalTwin = Boolean(matchRow.is_digital_twin || matchRow.mode === 'friend_twin');
  let oppDisplayName = matchRow.opponent_display_name || null;
  if (!oppDisplayName && isDigitalTwin && matchRow.opponent_id) {
    try {
      const twin = await loadFriendDigitalTwin(matchRow.challenger_id, matchRow.opponent_id, db);
      oppDisplayName = twin.displayName;
    } catch { /* fallback bên dưới */ }
  }
  if (!oppDisplayName) {
    oppDisplayName = isDigitalTwin
      ? 'Bản sao số'
      : (matchRow.is_bot ? 'Đối thủ Cowdi' : 'Bạn bè');
  }

  return {
    matchId: Number(matchRow.id),
    mode: matchRow.mode || 'ranked',
    hasTicket: Boolean(matchRow.has_ticket),
    isBot: Boolean(matchRow.is_bot),
    isDigitalTwin,
    totalQuestions: qRows.length || BATTLE.DUEL_QUESTIONS,
    myPetSnapshot: myPetSnap,
    opponent: {
      userId: matchRow.opponent_id ? Number(matchRow.opponent_id) : null,
      displayName: oppDisplayName,
      isBot: Boolean(matchRow.is_bot),
      isDigitalTwin,
      petSnapshot: oppPetSnap,
    },
    question: firstQuestion,
    deadlineAt: deadlineIso,
    idempotent: true,
  };
}

/**
 * POST /api/arena/match/start
 */
export async function startArenaMatch(userId, params = {}, db = pool) {
  if (!arenaMatchSchemaEnsured && db === pool) {
    await ensureArenaMatchSchema(db);
  }
  const mode = ['ranked', 'friend', 'practice', 'friend_twin', 'challenge_board', 'boss'].includes(params.mode)
    ? params.mode
    : 'ranked';
  const isTicketMode = mode === 'ranked' || mode === 'friend_twin' || mode === 'challenge_board';
  const enforceTickets = params.enforceTickets !== undefined
    ? Boolean(params.enforceTickets)
    : ticketsEnforced();
  const petInstanceId = params.petInstanceId || null;
  const friendRoomId = params.friendRoomId || null;
  const category = params.category || 'all';
  const clientRequestId = (typeof params.clientRequestId === 'string' && params.clientRequestId.trim())
    ? params.clientRequestId.trim().slice(0, 64)
    : null;
  // Luật Đấu trường / Bản sao số / Boss đấu trường: tối đa 15 câu, KO ngay khi 1 bên hết máu
  const questionCount = BATTLE.DUEL_QUESTIONS || 15;

  if (clientRequestId) {
    const [[existing]] = await db.execute(
      'SELECT * FROM arena_matches WHERE challenger_id = ? AND client_request_id = ? LIMIT 1',
      [userId, clientRequestId]
    );
    if (existing) {
      return buildExistingMatchResponse(existing, db);
    }
  }

  const myPetSnap = await loadUserPetSnapshotFromDb(userId, petInstanceId, db);
  const profile = await ensureArenaProfile(userId, db);

  let isBot = true;
  let isDigitalTwin = false;
  let hasTicket = false;
  let opponent = null;
  let opponentId = null;
  let botAccuracyTier = profile.tier;
  let botAccuracyOverride = null;
  let bossTier = null;
  let bossMeta = null;
  const dailyLimit = ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT || 2;

  if (mode === 'ranked') {
    hasTicket = true;
    // Tầng 1: Bản sao số bạn bè -> Tầng 2: Ghost Bot hệ thống / AI Bot
    const bot = await findGhostBotOpponent(userId, myPetSnap, profile.lp, db);
    isDigitalTwin = Boolean(bot.isDigitalTwin);
    opponentId = bot.opponentId ? Number(bot.opponentId) : null;
    botAccuracyTier = bot.tier ?? profile.tier;
    opponent = {
      userId: opponentId,
      displayName: bot.displayName,
      lp: bot.lp ?? profile.lp,
      tier: bot.tier ?? profile.tier,
      isBot: true,
      isDigitalTwin,
      petSnapshot: bot.petSnapshot,
      cosmetics: bot.cosmetics || {},
    };
  } else if (mode === 'challenge_board') {
    const slot = await validateBoardSelection(
      userId,
      { slotIndex: params.slotIndex, opponentId: params.opponentId, nowMs: params.nowMs },
      db
    );
    hasTicket = true;
    isBot = (ARENA_CONFIG.CHALLENGE_BOARD?.REWARD_MODE || 'bot') !== 'ranked';
    isDigitalTwin = Boolean(slot.isFriend);
    opponentId = slot.isAiFiller ? null : Number(slot.opponentId);
    botAccuracyTier = slot.tier || profile.tier;

    if (opponentId) {
      const countToday = await getRewardedMatchesCountToday(userId, opponentId, db);
      if (countToday >= dailyLimit) {
        const err = new Error(`Bạn đã đấu đủ ${dailyLimit} trận có thưởng với đối thủ này hôm nay.`);
        err.status = 409;
        err.code = 'daily_opponent_limit';
        throw err;
      }
    }

    // Luôn đọc lại pet thật của đối thủ từ DB nếu không phải AI filler
    const freshOppSnap = opponentId
      ? await loadUserPetSnapshotFromDb(opponentId, null, db)
      : slot.petSnapshot;

    opponent = {
      userId: opponentId,
      displayName: slot.displayName,
      lp: Number(slot.lp || 0),
      tier: slot.tier || 'bronze',
      isBot,
      isDigitalTwin,
      isAiFiller: Boolean(slot.isAiFiller),
      isFriend: Boolean(slot.isFriend),
      petSnapshot: freshOppSnap,
      cosmetics: slot.cosmetics || {},
    };
  } else if (mode === 'boss') {
    const rawTier = typeof params.bossTier === 'string' ? params.bossTier : 'normal';
    const tierCfg = ARENA_CONFIG.BOSS?.TIERS?.[rawTier];
    if (!tierCfg) {
      const err = new Error('Cấp độ Boss không hợp lệ.');
      err.status = 400;
      err.code = 'invalid_boss_tier';
      throw err;
    }
    bossTier = rawTier;
    const bossConfig = getDailyBossConfig(params.nowMs || Date.now());
    const bossSnap = buildBossSnapshot(bossConfig, bossTier);
    isBot = true;
    hasTicket = false;
    opponentId = null;
    botAccuracyOverride = tierCfg.accuracy;
    bossMeta = {
      ...bossConfig,
      tier: bossTier,
      tierInfo: tierCfg,
      maxHp: tierCfg.maxHp,
    };
    opponent = {
      userId: null,
      displayName: `${bossConfig.nameVi} (${tierCfg.labelVi})`,
      lp: 0,
      tier: bossTier,
      isBot: true,
      isBoss: true,
      isDigitalTwin: false,
      petSnapshot: bossSnap,
      cosmetics: {},
    };
  } else if (mode === 'friend_twin') {
    const friendId = params.friendId ? Number(params.friendId) : null;
    const twin = await loadFriendDigitalTwin(userId, friendId, db);
    if (twin.dailyRewardedCount >= twin.dailyLimit) {
      const err = new Error(`Bạn đã đấu đủ ${twin.dailyLimit} trận có thưởng với ${twin.friendName} hôm nay. Quay lại vào ngày mai nhé!`);
      err.status = 409;
      err.code = 'daily_friend_limit';
      throw err;
    }
    isBot = true;
    isDigitalTwin = true;
    hasTicket = true;
    opponentId = twin.opponentId;
    botAccuracyTier = twin.tier || profile.tier;
    opponent = {
      userId: twin.opponentId,
      displayName: twin.displayName,
      lp: twin.lp,
      tier: twin.tier,
      isBot: true,
      isDigitalTwin: true,
      petSnapshot: twin.petSnapshot,
      cosmetics: twin.cosmetics || {},
    };
  } else if (mode === 'practice') {
    isBot = true;
    hasTicket = false;
    const bot = generateAiBotOpponent(myPetSnap, { tier: profile.tier });
    opponent = {
      userId: null,
      displayName: bot.displayName,
      lp: 0,
      tier: profile.tier,
      isBot: true,
      isDigitalTwin: false,
      petSnapshot: bot.petSnapshot,
    };
  } else if (mode === 'friend') {
    isBot = false;
    hasTicket = false;
    opponentId = params.opponentId ? Number(params.opponentId) : null;
    const oppSnap = opponentId
      ? await loadUserPetSnapshotFromDb(opponentId, null, db)
      : generateAiBotOpponent(myPetSnap, { tier: profile.tier }).petSnapshot;
    opponent = {
      userId: opponentId,
      displayName: params.opponentName || 'Bạn bè',
      lp: 0,
      tier: profile.tier,
      isBot: false,
      isDigitalTwin: false,
      petSnapshot: oppSnap,
    };
  }

  const rawQuestions = generateDuelQuiz(questionCount, category);
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    throw new Error('Không thể tạo bộ câu hỏi cho trận đấu.');
  }

  const botAccuracy = botAccuracyOverride != null
    ? botAccuracyOverride
    : (ARENA_CONFIG.BOT_ACCURACY_BY_TIER?.[botAccuracyTier] ?? 0.72);
  const botAnswers = (isBot || mode === 'challenge_board' || mode === 'boss')
    ? generateBotAnswers(rawQuestions.length, botAccuracy)
    : [];

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    if (isTicketMode && enforceTickets) {
      const [[lockedProfile]] = await conn.execute(
        'SELECT tickets, lp, tier FROM arena_profiles WHERE user_id = ? FOR UPDATE',
        [userId]
      );
      if (!lockedProfile || Number(lockedProfile.tickets) <= 0) {
        await conn.rollback();
        const err = new Error('Bạn đã hết vé Đấu trường. Hãy học bài mới để nhận thêm vé!');
        err.status = 400;
        throw err;
      }

      if ((mode === 'friend_twin' || mode === 'challenge_board') && opponentId) {
        const countToday = await getRewardedMatchesCountToday(userId, opponentId, conn);
        if (countToday >= dailyLimit) {
          await conn.rollback();
          const err = new Error(`Bạn đã đấu đủ ${dailyLimit} trận có thưởng với đối thủ này hôm nay.`);
          err.status = 409;
          err.code = mode === 'friend_twin' ? 'daily_friend_limit' : 'daily_opponent_limit';
          throw err;
        }
      }

      const [upd] = await conn.execute(
        'UPDATE arena_profiles SET tickets = tickets - 1 WHERE user_id = ? AND tickets > 0',
        [userId]
      );
      if (!upd || upd.affectedRows === 0) {
        await conn.rollback();
        const err = new Error('Không thể trừ vé Đấu trường.');
        err.status = 400;
        throw err;
      }
    }

    const nowMs = Date.now();
    const deadlineAt = new Date(nowMs + MATCH_DURATION_MS);

    const [matchIns] = await conn.execute(
      `INSERT INTO arena_matches
         (challenger_id, opponent_id, is_bot, has_ticket, winner,
          challenger_score, opponent_score, challenger_lp_delta, opponent_lp_delta, reward_milk,
          season_id, mode, status, deadline_at, challenger_pet_json, opponent_pet_json, bot_answers_json, friend_room_id, client_request_id,
          is_digital_twin, opponent_display_name, boss_tier)
       VALUES (?, ?, ?, ?, 'pending', 0, 0, 0, 0, 0, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        opponentId,
        isBot ? 1 : 0,
        hasTicket ? 1 : 0,
        profile.seasonId || 'season_1',
        mode,
        deadlineAt,
        JSON.stringify(myPetSnap),
        JSON.stringify(opponent.petSnapshot),
        JSON.stringify(botAnswers),
        friendRoomId,
        clientRequestId,
        isDigitalTwin ? 1 : 0,
        opponent?.displayName ? String(opponent.displayName).slice(0, 120) : null,
        bossTier,
      ]
    );

    const matchId = matchIns.insertId;

    if (isTicketMode && enforceTickets) {
      await conn.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'arena_ticket', -1, 'arena_match_start', ?)`,
        [userId, String(matchId)]
      );
    }

    // Gộp 10-15 câu thành 1 câu INSERT nhiều dòng để transaction ngắn lại
    const qPlaceholders = [];
    const qValues = [];
    for (let i = 0; i < rawQuestions.length; i++) {
      const q = rawQuestions[i];
      const sanitized = sanitizeQuestionForClient(q, i);
      qPlaceholders.push('(?, ?, ?, ?, ?, ?)');
      qValues.push(
        matchId,
        i,
        JSON.stringify(sanitized),
        Number(q.correct ?? 0),
        q.category || 'vocabulary',
        i === 0 ? nowMs : null
      );
    }
    if (qPlaceholders.length > 0) {
      await conn.execute(
        `INSERT INTO arena_match_questions
           (match_id, question_index, question_json, correct_index, category, served_at_ms)
         VALUES ${qPlaceholders.join(', ')}`,
        qValues
      );
    }

    await conn.commit();

    const firstQuestion = sanitizeQuestionForClient(rawQuestions[0], 0);
    return {
      matchId,
      mode,
      hasTicket,
      isBot,
      isDigitalTwin,
      totalQuestions: rawQuestions.length,
      myPetSnapshot: myPetSnap,
      opponent,
      boss: bossMeta,
      question: firstQuestion,
      deadlineAt: deadlineAt.toISOString(),
    };
  } catch (err) {
    await conn.rollback();
    if (clientRequestId && (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062)) {
      const [[existing]] = await db.execute(
        'SELECT * FROM arena_matches WHERE challenger_id = ? AND client_request_id = ? LIMIT 1',
        [userId, clientRequestId]
      );
      if (existing) {
        return buildExistingMatchResponse(existing, db);
      }
    }
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * POST /api/arena/match/:id/answer
 */
export async function answerArenaMatch(userId, matchId, { questionIndex, choice }, db = pool) {
  const mId = Number(matchId);
  const qIdx = Number(questionIndex);
  if (!Number.isInteger(mId) || mId <= 0 || !Number.isInteger(qIdx) || qIdx < 0) {
    const err = new Error('Tham số trận đấu không hợp lệ.');
    err.status = 400;
    throw err;
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[matchRow]] = await conn.execute(
      'SELECT * FROM arena_matches WHERE id = ? FOR UPDATE',
      [mId]
    );
    if (!matchRow || Number(matchRow.challenger_id) !== Number(userId)) {
      await conn.rollback();
      const err = new Error('Không tìm thấy trận đấu.');
      err.status = 404;
      throw err;
    }
    if (matchRow.status !== 'pending') {
      await conn.rollback();
      const err = new Error('Trận đấu đã kết thúc.');
      err.status = 400;
      throw err;
    }

    const [qRows] = await conn.execute(
      'SELECT * FROM arena_match_questions WHERE match_id = ? ORDER BY question_index ASC',
      [mId]
    );
    const curQ = qRows.find((r) => Number(r.question_index) === qIdx);
    if (!curQ) {
      await conn.rollback();
      const err = new Error('Không tìm thấy câu hỏi.');
      err.status = 404;
      throw err;
    }

    const nowMs = Date.now();
    let isCorrect;
    let timeMs;

    // Chỉ nhận đúng câu đang chạy: câu đầu tiên chưa trả lời, đã được phát (served_at_ms) và còn hạn trận.
    // Chặn trả lời trước câu chưa phát (served_at_ms = null → thời gian 200 ms → chắc chắn crit).
    if (curQ.answered_at_ms == null) {
      const firstUnanswered = qRows.find((r) => r.answered_at_ms == null);
      const deadlineMs = matchRow.deadline_at ? new Date(matchRow.deadline_at).getTime() : null;
      if (
        !firstUnanswered ||
        Number(firstUnanswered.question_index) !== qIdx ||
        curQ.served_at_ms == null ||
        (deadlineMs && nowMs > deadlineMs + NETWORK_GRACE_MS)
      ) {
        await conn.rollback();
        const err = new Error('Câu hỏi không còn hiệu lực hoặc chưa tới lượt.');
        err.status = 409;
        err.code = 'not_current_question';
        throw err;
      }
    }

    if (curQ.answered_at_ms != null) {
      // Idempotent nếu client gửi trùng
      isCorrect = Boolean(curQ.is_correct);
      timeMs = Number(curQ.time_ms || 3500);
    } else {
      const servedMs = Number(curQ.served_at_ms || nowMs);
      const rawElapsed = Math.max(0, nowMs - servedMs);
      const grace = Math.min(NETWORK_GRACE_MS, Math.max(0, rawElapsed - 200));
      timeMs = Math.max(200, rawElapsed - grace);

      const parsedChoice = Number.isInteger(choice) ? choice : -1;
      isCorrect = parsedChoice === Number(curQ.correct_index);

      await conn.execute(
        `UPDATE arena_match_questions
         SET user_choice = ?, is_correct = ?, answered_at_ms = ?, time_ms = ?
         WHERE id = ?`,
        [parsedChoice, isCorrect ? 1 : 0, nowMs, timeMs, curQ.id]
      );

      curQ.user_choice = parsedChoice;
      curQ.is_correct = isCorrect ? 1 : 0;
      curQ.answered_at_ms = nowMs;
      curQ.time_ms = timeMs;
    }

    // Chuẩn bị mảng câu trả lời tới lượt hiện tại để chạy battle-engine
    const myPetSnap = parseJSON(matchRow.challenger_pet_json, { speciesId: 'cowdi', evolution: 0, skills: {} });
    const oppPetSnap = parseJSON(matchRow.opponent_pet_json, { speciesId: 'mushroom', evolution: 0, skills: {} });
    const botAnswers = parseJSON(matchRow.bot_answers_json, []);

    const isBossMode = matchRow.mode === 'boss';
    const answeredRows = qRows.filter((r) => r.answered_at_ms != null);
    const answersA = answeredRows.map((r) => ({
      correct: Boolean(r.is_correct),
      timeMs: Number(r.time_ms || 3500),
      category: r.category || 'vocabulary',
    }));
    const answersB = answeredRows.map((r) => {
      const ba = botAnswers[Number(r.question_index)] || { correct: false, timeMs: 3500 };
      if (isBossMode) {
        // Đánh Boss: trả lời ĐÚNG thì Boss không đánh lại; chỉ khi trả lời SAI Boss mới phản công
        return {
          correct: !Boolean(r.is_correct),
          timeMs: Number(ba.timeMs || 3500),
          category: r.category || 'vocabulary',
        };
      }
      return {
        correct: Boolean(ba.correct),
        timeMs: Number(ba.timeMs || 3500),
        category: r.category || 'vocabulary',
      };
    });

    const bossTier = matchRow.boss_tier || oppPetSnap.bossTier || 'normal';
    const stopOnPlayerDefeat = ARENA_CONFIG.BOSS?.STOP_ON_PLAYER_DEFEAT !== false;
    const bossOpts = isBossMode
      ? {
          opponentMaxHp: oppPetSnap.bossMaxHp || ARENA_CONFIG.BOSS?.TIERS?.[bossTier]?.maxHp,
          exhaustedDamageMult: stopOnPlayerDefeat ? null : (ARENA_CONFIG.BOSS?.EXHAUSTED_DAMAGE_MULT ?? 0.70),
          stopAtZero: stopOnPlayerDefeat,
          stopOnOpponentZero: ARENA_CONFIG.BOSS?.STOP_ON_BOSS_DEFEAT !== false,
        }
      : {};

    const battleResult = simulateBattle(myPetSnap, oppPetSnap, answersA, answersB, `match:${mId}`, bossOpts);
    const turnNum = answeredRows.length;
    const myHit = (battleResult.log || []).find(
      (e) => e.q === turnNum && e.side === 'challenger' && (e.type === 'attack' || e.type === 'miss')
    ) || null;
    const oppHit = (battleResult.log || []).find(
      (e) => e.q === turnNum && e.side === 'opponent' && (e.type === 'attack' || e.type === 'miss')
    ) || null;
    const meHpPct = Math.round((battleResult.challenger?.hpPct ?? 1) * 100);
    const oppHpPct = Math.round((battleResult.opponent?.hpPct ?? 1) * 100);

    const nextQRow = qRows.find((r) => Number(r.question_index) === qIdx + 1);
    const koEnded = !isBossMode && (meHpPct <= 0 || oppHpPct <= 0);
    const bossDefeated = isBossMode && Boolean(battleResult.bossDefeated) && (ARENA_CONFIG.BOSS?.STOP_ON_BOSS_DEFEAT !== false);
    const playerDefeated = isBossMode && stopOnPlayerDefeat && (battleResult.challenger?.hp ?? 0) <= 0;
    const finished = !nextQRow || koEnded || bossDefeated || playerDefeated;

    if (!finished && nextQRow && nextQRow.served_at_ms == null) {
      await conn.execute(
        'UPDATE arena_match_questions SET served_at_ms = ? WHERE id = ?',
        [nowMs, nextQRow.id]
      );
    }

    await conn.commit();

    const bossPayload = isBossMode
      ? {
          bossTier,
          bossHp: battleResult.opponent?.hp ?? 0,
          bossMaxHp: battleResult.opponent?.maxHp ?? 160,
          totalDamageToBoss: battleResult.totalDamageToOpponent ?? 0,
          bossDamagePct: battleResult.bossDamagePct ?? 0,
          isExhausted: Boolean(battleResult.challenger?.isExhausted),
          bossDefeated,
          playerDefeated,
          reachedMilestones: calculateBossMilestones(bossTier, battleResult.bossDamagePct ?? 0).reachedMilestones,
        }
      : undefined;

    return {
      matchId: mId,
      questionIndex: qIdx,
      correct: isCorrect,
      correctChoice: Number(curQ.correct_index),
      timeMs,
      crit: Boolean(myHit?.crit),
      oppCorrect: Boolean(answersB[answersB.length - 1]?.correct),
      oppCrit: Boolean(oppHit?.crit),
      myHit,
      oppHit,
      hp: {
        me: meHpPct,
        opp: oppHpPct,
      },
      boss: bossPayload,
      nextQuestion: (!finished && nextQRow) ? parseJSON(nextQRow.question_json, null) : null,
      finished,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * POST /api/arena/match/:id/finish (idempotent)
 */
export async function finishArenaMatch(userId, matchId, db = pool, opts = {}) {
  const mId = Number(matchId);
  if (!Number.isInteger(mId) || mId <= 0) {
    const err = new Error('matchId không hợp lệ.');
    err.status = 400;
    throw err;
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[matchRow]] = await conn.execute(
      'SELECT * FROM arena_matches WHERE id = ? FOR UPDATE',
      [mId]
    );
    if (!matchRow || Number(matchRow.challenger_id) !== Number(userId)) {
      await conn.rollback();
      const err = new Error('Không tìm thấy trận đấu.');
      err.status = 404;
      throw err;
    }

    // Idempotent: đã chốt rồi -> trả về kết quả đã lưu, KHÔNG cộng thưởng lại
    if (matchRow.status !== 'pending') {
      const profile = await ensureArenaProfile(userId, conn);
      const wallet = await getWallet(userId, conn);
      await conn.commit();
      return {
        matchId: mId,
        alreadyFinished: true,
        mode: matchRow.mode,
        isDigitalTwin: Boolean(matchRow.is_digital_twin || matchRow.mode === 'friend_twin'),
        opponentDisplayName: matchRow.opponent_display_name || null,
        winner: matchRow.winner,
        challengerScore: Number(matchRow.challenger_score || 0),
        opponentScore: Number(matchRow.opponent_score || 0),
        challengerLpDelta: Number(matchRow.challenger_lp_delta || 0),
        rewardMilk: Number(matchRow.reward_milk || 0),
        hasTicket: Boolean(matchRow.has_ticket),
        battleLog: parseJSON(matchRow.battle_log, []),
        updatedProfile: profile,
        wallet,
      };
    }

    const [qRows] = await conn.execute(
      'SELECT * FROM arena_match_questions WHERE match_id = ? ORDER BY question_index ASC',
      [mId]
    );

    const myPetSnap = parseJSON(matchRow.challenger_pet_json, { speciesId: 'cowdi', evolution: 0, skills: {} });
    const oppPetSnap = parseJSON(matchRow.opponent_pet_json, { speciesId: 'mushroom', evolution: 0, skills: {} });
    const botAnswers = parseJSON(matchRow.bot_answers_json, []);

    const isBossMode = matchRow.mode === 'boss';
    const answersA = qRows.map((r) => ({
      correct: r.answered_at_ms != null ? Boolean(r.is_correct) : false,
      timeMs: r.answered_at_ms != null ? Number(r.time_ms || 3500) : 30000,
      category: r.category || 'vocabulary',
    }));
    const answersB = qRows.map((r, i) => {
      const ba = botAnswers[i] || { correct: false, timeMs: 3500 };
      if (isBossMode) {
        const playerWrong = r.answered_at_ms != null ? !Boolean(r.is_correct) : true;
        return {
          correct: playerWrong,
          timeMs: Number(ba.timeMs || 3500),
          category: r.category || 'vocabulary',
        };
      }
      return {
        correct: Boolean(ba.correct),
        timeMs: Number(ba.timeMs || 3500),
        category: r.category || 'vocabulary',
      };
    });

    const bossTier = matchRow.boss_tier || oppPetSnap.bossTier || 'normal';
    const stopOnPlayerDefeat = ARENA_CONFIG.BOSS?.STOP_ON_PLAYER_DEFEAT !== false;
    const bossOpts = isBossMode
      ? {
          opponentMaxHp: oppPetSnap.bossMaxHp || ARENA_CONFIG.BOSS?.TIERS?.[bossTier]?.maxHp,
          exhaustedDamageMult: stopOnPlayerDefeat ? null : (ARENA_CONFIG.BOSS?.EXHAUSTED_DAMAGE_MULT ?? 0.70),
          stopAtZero: stopOnPlayerDefeat,
          stopOnOpponentZero: ARENA_CONFIG.BOSS?.STOP_ON_BOSS_DEFEAT !== false,
        }
      : {};

    const battleResult = simulateBattle(myPetSnap, oppPetSnap, answersA, answersB, `match:${mId}`, bossOpts);
    const isExpired = Boolean(opts.expired);
    const hasAnyAnswer = qRows.some((r) => r.answered_at_ms != null);
    const winner = isBossMode
      ? (battleResult.bossDefeated ? 'challenger' : 'opponent')
      : ((isExpired && !hasAnyAnswer) ? 'opponent' : battleResult.winner);

    const chScore = answersA.filter((a) => a.correct).length;
    const oppScore = answersB.filter((b) => b.correct).length;

    let chLpDelta = 0;
    let oppLpDelta = 0;
    let rewardMilk = 0;
    let bossResult = null;
    let updatedProfile = null;

    const isBot = Boolean(matchRow.is_bot);
    const hasTicket = Boolean(matchRow.has_ticket);
    const isDigitalTwin = Boolean(matchRow.is_digital_twin || matchRow.mode === 'friend_twin');

    if ((matchRow.mode === 'ranked' || matchRow.mode === 'friend_twin' || matchRow.mode === 'challenge_board') && hasTicket) {
      const [[lockedProfile]] = await conn.execute(
        'SELECT * FROM arena_profiles WHERE user_id = ? FOR UPDATE',
        [userId]
      );
      const curLp = Number(lockedProfile?.lp || 0);
      const curTier = lockedProfile?.tier || 'bronze';

      const isWin = winner === 'challenger';
      const isDraw = winner === 'draw';
      const milkTable = isBot ? ARENA_CONFIG.REWARD_MILK_BOT : ARENA_CONFIG.REWARD_MILK;
      const perCorrect = milkTable.PER_CORRECT ?? ARENA_CONFIG.REWARD_MILK.PER_CORRECT ?? 2;
      const winBonus = isWin ? milkTable.WIN : 0;
      rewardMilk = (isExpired && !hasAnyAnswer)
        ? 0
        : (chScore * perCorrect + winBonus);

      const ratio = isBot ? ARENA_CONFIG.LP.BOT_RATIO : 1.0;
      if (isWin) {
        chLpDelta = Math.round(ARENA_CONFIG.LP.WIN * ratio);
        oppLpDelta = -Math.round(ARENA_CONFIG.LP.LOSS * ratio);
      } else if (isDraw) {
        chLpDelta = Math.round(ARENA_CONFIG.LP.DRAW * ratio);
        oppLpDelta = Math.round(ARENA_CONFIG.LP.DRAW * ratio);
      } else {
        chLpDelta = Math.round(ARENA_CONFIG.LP.LOSS * ratio);
        oppLpDelta = Math.round(ARENA_CONFIG.LP.WIN * ratio);
      }
      if (curTier === 'bronze' && chLpDelta < 0) chLpDelta = 0;

      const newLp = Math.max(0, curLp + chLpDelta);
      const newTier = getTierFromLp(newLp);
      const winInc = isWin ? 1 : 0;

      // AR-01: cập nhật tương đối trong transaction sau khi đã khoá dòng FOR UPDATE
      await conn.execute(
        `UPDATE arena_profiles
         SET lp = GREATEST(0, lp + ?),
             tier = ?,
             wins_this_week = wins_this_week + ?
         WHERE user_id = ?`,
        [chLpDelta, newTier, winInc, userId]
      );

      if (rewardMilk > 0) {
        await grantMilkLedger(userId, rewardMilk, 'arena_match', `match:${mId}`, conn);
      }

      updatedProfile = {
        userId,
        tickets: Number(lockedProfile?.tickets || 0),
        lp: newLp,
        tier: newTier,
        tierInfo: ARENA_CONFIG.TIERS[newTier],
        winsThisWeek: Number(lockedProfile?.wins_this_week || 0) + winInc,
        claimedWeeklyChests: parseJSON(lockedProfile?.claimed_weekly_chests, []),
        seasonId: lockedProfile?.season_id || 'season_1',
      };
    } else if (matchRow.mode === 'practice') {
      const remaining = await getPracticeMilkRemainingToday(userId, conn);
      const isWin = winner === 'challenger';
      // Không trả lời câu nào (bỏ trận / hết hạn) thì không có Sữa luyện tập
      const rawPractice = !hasAnyAnswer
        ? 0
        : (isWin ? Math.max(15, chScore * 6) : Math.max(5, chScore * 3));
      rewardMilk = Math.min(remaining, rawPractice);
      if (rewardMilk > 0) {
        await grantMilkLedger(userId, rewardMilk, 'practice', `practice:${mId}`, conn);
      }
    } else if (isBossMode) {
      bossResult = await settleBossDailyReward(
        userId,
        {
          bossId: oppPetSnap.bossId,
          bossTier,
          damageRaw: hasAnyAnswer ? (battleResult.totalDamageToOpponent ?? 0) : 0,
          damagePct: hasAnyAnswer ? (battleResult.bossDamagePct ?? 0) : 0,
          matchId: mId,
          nowMs: opts.nowMs,
        },
        conn
      );
      rewardMilk = bossResult.deltaMilk;
    }

    const nextStatus = isExpired ? 'expired' : 'finished';
    await conn.execute(
      `UPDATE arena_matches
       SET status = ?, winner = ?, challenger_score = ?, opponent_score = ?,
           challenger_lp_delta = ?, opponent_lp_delta = ?, reward_milk = ?,
           boss_tier = COALESCE(boss_tier, ?),
           boss_damage_pct = ?,
           battle_log = ?, finished_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [
        nextStatus,
        winner,
        chScore,
        oppScore,
        chLpDelta,
        oppLpDelta,
        rewardMilk,
        isBossMode ? bossTier : null,
        isBossMode ? (battleResult.bossDamagePct ?? 0) : null,
        JSON.stringify(battleResult.log || []),
        mId,
      ]
    );

    await conn.commit();

    if (matchRow.mode === 'challenge_board') {
      await markBoardNeedsAutoRefresh(userId, db);
    }

    if (!updatedProfile) {
      updatedProfile = await ensureArenaProfile(userId, db);
    }
    const wallet = await getWallet(userId, db);
    const practiceDailyRemaining = matchRow.mode === 'practice'
      ? await getPracticeMilkRemainingToday(userId, db)
      : undefined;

    return {
      matchId: mId,
      mode: matchRow.mode,
      isDigitalTwin,
      opponentDisplayName: matchRow.opponent_display_name || null,
      winner,
      challengerScore: chScore,
      opponentScore: oppScore,
      challengerLpDelta: chLpDelta,
      rewardMilk,
      hasTicket,
      bossResult,
      battleResult,
      updatedProfile,
      wallet,
      practiceDailyRemaining,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Job dọn trận pending quá deadline_at + 60s.
 */
export async function cleanupExpiredArenaMatches(db = pool) {
  const [rows] = await db.execute(
    `SELECT id, challenger_id
     FROM arena_matches
     WHERE status = 'pending'
       AND deadline_at IS NOT NULL
       AND deadline_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 SECOND)
     LIMIT 50`
  );
  let settled = 0;
  for (const row of rows) {
    try {
      await finishArenaMatch(row.challenger_id, row.id, db, { expired: true });
      settled += 1;
    } catch (err) {
      console.warn(`cleanupExpiredArenaMatches(${row.id}) warning:`, err.message);
    }
  }
  return settled;
}
