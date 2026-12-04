// ============================================================
// Cowdi English — Mini Games Friend Copy Service
// So tài song song với bản sao của bạn bè dựa trên điểm học tập CEFR.
// Áp dụng Luật 7 (STD-OPS-SAFE-RELEASE-SECURITY-v1.2):
// - Bucket cache cho computeCopyProfile (chống CPU DoS)
// - Transaction + SELECT ... FOR UPDATE ở finish
// - Whitelist gameId, giới hạn nhịp sự kiện & thời lượng tối thiểu
// - Không trả lessonsToEven chính xác hay thông số nội bộ về client
// ============================================================

import crypto from 'node:crypto';
import pool from '../config/database.js';
import { ARENA_CONFIG, MINIGAME_COPY } from '../../shared/game-config.js';
import { computeLearningScore, computeCopyTargetWinRate } from '../../shared/learning-score.js';
import { simulateRace } from '../../shared/minigame-race.js';
import { createRng } from '../../shared/battle-engine.js';
import {
  extractActivePetPublic,
  getFriendshipStatus,
  resolveUserDisplayName,
} from './friends-manager.js';
import { getPracticeMilkRemainingToday, loadUserPetSnapshotFromDb } from './arena-match-service.js';
import { getWallet, grantMilkLedger } from './wallet.js';

export const VALID_MINIGAME_IDS = Object.freeze(Object.keys(MINIGAME_COPY.DEFAULTS));
const VALID_MINIGAME_SET = new Set(VALID_MINIGAME_IDS);

// Bucket cache cho computeCopyProfile: key -> { profile, expiresAt }
const _profileCache = new Map();

export function clearCopyProfileCache() {
  _profileCache.clear();
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function parseJsonSafe(raw, fallback) {
  if (raw == null) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Gắn nhãn sức và câu gợi ý dựa trên P_target + khoảng bài mờ (lessonsBand).
 */
export function describeCopyStrength(pTarget, lessonsBand) {
  const bandLabel = lessonsBand === '10+' ? 'hơn 10' : (lessonsBand || '1-3');
  if (pTarget >= 0.65) {
    return {
      tier: 'easier',
      label: 'Dễ hơn bạn',
      hint: 'Bạn đang học nhiều hơn. Giữ phong độ nhé!',
    };
  }
  if (pTarget >= 0.40) {
    return {
      tier: 'even',
      label: 'Ngang sức',
      hint: 'Hai bạn học ngang nhau. Ván này 50/50!',
    };
  }
  if (pTarget >= 0.20) {
    return {
      tier: 'stronger',
      label: 'Giỏi hơn bạn',
      hint: `Học thêm khoảng ${bandLabel} bài để ngang sức.`,
    };
  }
  return {
    tier: 'much_stronger',
    label: 'Giỏi hơn nhiều',
    hint: `Học thêm khoảng ${bandLabel} bài rồi quay lại nhé!`,
  };
}

/**
 * Sinh chuỗi sự kiện mô phỏng cho 1 bên với xác suất đúng p và khoảng cách trung bình t (ms).
 */
export function generateTimedEvents({ p, t, maxDurationMs = MINIGAME_COPY.MAX_MATCH_DURATION_MS, rng, noise = MINIGAME_COPY.NOISE, maxCount = 60 }) {
  const events = [];
  let atMs = 0;
  for (let i = 0; i < maxCount; i++) {
    const jitter = 1 + (rng() * 2 - 1) * noise;
    const step = Math.max(300, Math.round(t * jitter));
    atMs += step;
    if (atMs > maxDurationMs) break;
    events.push({
      atMs,
      correct: rng() < p,
    });
  }
  return events;
}

/**
 * Dò tham số sức mạnh x ∈ [0, 1] bằng tìm kiếm nhị phân để tỉ lệ thắng mô phỏng ≈ pTarget.
 * Dùng bucket cache TTL 10 phút cho phần dò x; lịch sự kiện thật luôn sinh riêng theo seed trận.
 */
export function computeCopyProfile({ pMe, tMe, pTarget, gameId = 'word-catch', seed = 'copy' } = {}) {
  const safePMe = clamp(Number(pMe) || 0.7, 0.30, 0.98);
  const safeTMe = clamp(Number(tMe) || 4500, 800, 20000);
  const safePTarget = clamp(Number(pTarget) || 0.5, MINIGAME_COPY.P_MIN, MINIGAME_COPY.P_MAX);
  const speedCoupling = Number(MINIGAME_COPY.SPEED_COUPLING ?? 1);
  const noise = Number(MINIGAME_COPY.NOISE ?? 0.3);
  const simRuns = Number(MINIGAME_COPY.SIM_RUNS ?? 300);
  const maxDurationMs = Number(MINIGAME_COPY.MAX_MATCH_DURATION_MS ?? 180000);

  const bucketKey = `${gameId}:${Math.round(safePTarget * 50)}:${Math.round(safePMe * 25)}:${Math.round(safeTMe / 400)}`;
  const now = Date.now();
  const cached = _profileCache.get(bucketKey);

  let calibrated;
  if (cached && cached.expiresAt > now) {
    calibrated = cached.profile;
  } else {
    const evalX = (x, iterIdx) => {
      const pCopy = 0.30 + (0.97 - 0.30) * x;
      const tCopy = clamp(
        safeTMe * Math.pow(safePMe / pCopy, speedCoupling),
        0.35 * safeTMe,
        3.0 * safeTMe
      );
      let wins = 0;
      for (let i = 0; i < simRuns; i++) {
        const subSeed = `${bucketKey}:b${iterIdx}:r${i}`;
        const pRng = createRng(`${subSeed}:p`);
        const cRng = createRng(`${subSeed}:c`);
        const playerEvents = generateTimedEvents({ p: safePMe, t: safeTMe, maxDurationMs, rng: pRng, noise, maxCount: 28 });
        const copyEvents = generateTimedEvents({ p: pCopy, t: tCopy, maxDurationMs, rng: cRng, noise, maxCount: 28 });
        const res = simulateRace({ playerEvents, copyEvents, seed: `${subSeed}:race` });
        if (res.winner === 'player') wins += 1;
        else if (res.winner === 'draw') wins += 0.5;
      }
      return {
        x,
        pCopy: Math.round(pCopy * 10000) / 10000,
        tCopy: Math.round(tCopy),
        winRate: wins / simRuns,
      };
    };

    let lo = 0;
    let hi = 1;
    let best = null;
    for (let iter = 0; iter < 8; iter++) {
      const mid = (lo + hi) / 2;
      const probe = evalX(mid, iter);
      const miss = Math.abs(probe.winRate - safePTarget);
      if (!best || miss < best.calibrationMiss) {
        best = {
          x: Math.round(mid * 10000) / 10000,
          pCopy: probe.pCopy,
          tCopy: probe.tCopy,
          estimatedWinRate: Math.round(probe.winRate * 10000) / 10000,
          calibrationMiss: Math.round(miss * 10000) / 10000,
        };
      }
      // x tăng → bản sao giỏi hơn → tỉ lệ thắng của người chơi giảm
      if (probe.winRate > safePTarget) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    calibrated = best;
    if (_profileCache.size > 500) {
      for (const [k, v] of _profileCache.entries()) {
        if (v.expiresAt <= now) _profileCache.delete(k);
      }
    }
    _profileCache.set(bucketKey, {
      profile: calibrated,
      expiresAt: now + (MINIGAME_COPY.PROFILE_CACHE_TTL_MS || 600000),
    });
  }

  const matchRng = createRng(`${seed}:copy_events`);
  const copyEvents = generateTimedEvents({
    p: calibrated.pCopy,
    t: calibrated.tCopy,
    maxDurationMs,
    rng: matchRng,
    noise,
    maxCount: 80,
  });

  return {
    ...calibrated,
    copyEvents,
  };
}

/**
 * Tải điểm học tập CEFR hàng loạt cho danh sách userIds.
 * Ưu tiên bảng user_lesson_first_completions; nếu bảng chưa tồn tại thì fallback sang user_progress.completed_lessons.
 */
export async function loadLearningScoresBatch(userIds, db = pool) {
  const uniqueIds = [...new Set((userIds || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  const scoreMap = new Map();
  for (const id of uniqueIds) scoreMap.set(id, 0);
  if (uniqueIds.length === 0) return scoreMap;

  const placeholders = uniqueIds.map(() => '?').join(',');
  try {
    const [rows] = await db.execute(
      `SELECT user_id, lesson_id
         FROM user_lesson_first_completions
        WHERE user_id IN (${placeholders})`,
      uniqueIds
    );
    const byUser = new Map();
    for (const r of rows || []) {
      const uid = Number(r.user_id);
      if (!byUser.has(uid)) byUser.set(uid, []);
      byUser.get(uid).push(r.lesson_id);
    }
    for (const [uid, lessons] of byUser.entries()) {
      scoreMap.set(uid, computeLearningScore(lessons));
    }
    return scoreMap;
  } catch {
    // Fallback an toàn cho DB/test chưa có bảng user_lesson_first_completions
    const [rows] = await db.execute(
      `SELECT user_id, completed_lessons
         FROM user_progress
        WHERE user_id IN (${placeholders})`,
      uniqueIds
    );
    for (const r of rows || []) {
      const lessons = parseJsonSafe(r.completed_lessons, []);
      scoreMap.set(Number(r.user_id), computeLearningScore(Array.isArray(lessons) ? lessons : []));
    }
    return scoreMap;
  }
}

/**
 * Tải mốc tốc độ & tỉ lệ đúng của người chơi từ 5 lần chơi gần nhất của đúng game đó.
 */
export async function loadPlayerGameStats(userId, gameId, db = pool) {
  const fallback = MINIGAME_COPY.DEFAULTS[gameId] || { p: 0.7, t: 4500 };
  const limit = Number(MINIGAME_COPY.RECENT_RUNS || 5);
  try {
    const [rows] = await db.execute(
      `SELECT events_count, correct_count, duration_ms
         FROM minigame_runs
        WHERE user_id = ? AND game_id = ?
        ORDER BY created_at DESC
        LIMIT ${limit}`,
      [userId, gameId]
    );
    if (!rows || rows.length === 0) {
      return { pMe: fallback.p, tMe: fallback.t, sampleCount: 0 };
    }
    let totalEvents = 0;
    let totalCorrect = 0;
    let totalDuration = 0;
    for (const r of rows) {
      const ev = Math.max(0, Number(r.events_count) || 0);
      const cor = Math.max(0, Math.min(ev, Number(r.correct_count) || 0));
      const dur = Math.max(0, Number(r.duration_ms) || 0);
      totalEvents += ev;
      totalCorrect += cor;
      totalDuration += dur;
    }
    if (totalEvents <= 0 || totalDuration <= 0) {
      return { pMe: fallback.p, tMe: fallback.t, sampleCount: 0 };
    }
    return {
      pMe: clamp(totalCorrect / totalEvents, 0.30, 0.98),
      tMe: clamp(Math.round(totalDuration / totalEvents), 800, 20000),
      sampleCount: rows.length,
    };
  } catch {
    return { pMe: fallback.p, tMe: fallback.t, sampleCount: 0 };
  }
}

/**
 * Danh sách đối thủ bạn bè cho tấm chọn đối thủ Mini Games.
 * Chỉ trả biệt danh + pet + nhãn sức + khoảng bài mờ (KHÔNG lộ display_name, avatar_url, điểm học, số bài).
 */
export async function getMinigameOpponents(userId, gameId, db = pool) {
  const safeGameId = VALID_MINIGAME_SET.has(gameId) ? gameId : 'word-catch';
  const maxFriends = Number(MINIGAME_COPY.FRIEND_LIST_MAX || 100);

  const [relRows] = await db.execute(
    `SELECT IF(user_low = ?, user_high, user_low) AS friend_id
       FROM friendships
      WHERE status = 'accepted' AND (user_low = ? OR user_high = ?)
      LIMIT ${maxFriends}`,
    [userId, userId, userId]
  );

  const friendIds = (relRows || [])
    .map((r) => Number(r.friend_id))
    .filter((id) => Number.isInteger(id) && id > 0 && id !== Number(userId));

  if (friendIds.length === 0) {
    return { gameId: safeGameId, opponents: [] };
  }

  const placeholders = friendIds.map(() => '?').join(',');
  const [[userRows], scoreMap] = await Promise.all([
    db.execute(
      `SELECT u.id, u.nickname, up.nickname AS progress_nickname, up.pet_data
         FROM users u
         LEFT JOIN user_progress up ON up.user_id = u.id
        WHERE u.id IN (${placeholders})`,
      friendIds
    ),
    loadLearningScoresBatch([userId, ...friendIds], db),
  ]);

  const myScore = scoreMap.get(Number(userId)) || 0;
  const opponents = (userRows || []).map((row) => {
    const fid = Number(row.id);
    const friendScore = scoreMap.get(fid) || 0;
    const pet = extractActivePetPublic(row.pet_data);
    const nickname = resolveUserDisplayName({
      petData: row.pet_data,
      userNickname: row.nickname,
      progressNickname: row.progress_nickname,
    });
    const target = computeCopyTargetWinRate(myScore, friendScore);
    const strength = describeCopyStrength(target.pTarget, target.lessonsBand);

    return {
      friendId: fid,
      nickname: nickname === 'Người dùng Cowdi' ? 'Ẩn danh' : nickname,
      speciesId: pet.petId,
      evolution: pet.petEvolution,
      cosmetics: pet.cosmetics || {},
      tier: strength.tier,
      label: strength.label,
      hint: strength.hint,
      lessonsBand: target.lessonsBand,
    };
  });

  return { gameId: safeGameId, opponents };
}

/**
 * Lọc sự kiện người chơi chống gian lận (Luật 7):
 * - Bỏ atMs giảm dần hoặc dày hơn MIN_EVENT_GAP_MS
 * - Bỏ atMs vượt quá thời gian thực trên server + 2s
 * - Chặn số lượng sự kiện tối đa MAX_EVENTS_PER_MATCH
 */
export function filterIncomingPlayerEvents(existingEvents, incomingRaw, elapsedServerMs) {
  const list = Array.isArray(existingEvents) ? [...existingEvents] : [];
  const incoming = Array.isArray(incomingRaw) ? incomingRaw : (incomingRaw ? [incomingRaw] : []);
  const minGap = Number(MINIGAME_COPY.MIN_EVENT_GAP_MS || 300);
  const maxEvents = Number(MINIGAME_COPY.MAX_EVENTS_PER_MATCH || 200);
  const maxAtMs = Math.min(
    Number(MINIGAME_COPY.MAX_MATCH_DURATION_MS || 180000),
    Math.max(2000, Math.round(Number(elapsedServerMs) || 0) + 2000)
  );

  let lastAtMs = list.length > 0 ? Number(list[list.length - 1].atMs || 0) : -minGap;
  let accepted = 0;

  for (const raw of incoming) {
    if (list.length >= maxEvents) break;
    const atMs = Math.round(Number(raw?.atMs));
    if (!Number.isFinite(atMs) || atMs < 0) continue;
    if (atMs < lastAtMs) continue;
    if (list.length > 0 && atMs - lastAtMs < minGap) continue;
    if (atMs > maxAtMs) continue;

    list.push({ atMs, correct: Boolean(raw?.correct) });
    lastAtMs = atMs;
    accepted += 1;
  }

  return { events: list, accepted };
}

/**
 * Tạo ván chơi Mini Games trên server (chỉ chấp nhận mode 'practice' | 'friend_copy').
 */
export async function startMinigameMatch(userId, { mode = 'practice', gameId = 'word-catch', friendId = null, petInstanceId = null } = {}, db = pool) {
  const safeMode = mode === 'friend_copy' ? 'friend_copy' : (mode === 'practice' ? 'practice' : null);
  if (!safeMode) {
    const err = new Error('Chế độ chơi không hợp lệ.');
    err.status = 400;
    err.code = 'invalid_mode';
    throw err;
  }
  if (!VALID_MINIGAME_SET.has(gameId)) {
    const err = new Error('Mini game không hợp lệ.');
    err.status = 400;
    err.code = 'invalid_game';
    throw err;
  }

  // Đóng ván in_progress cũ của user (đảm bảo tối đa 1 trận đang mở / user)
  await db.execute(
    `UPDATE arena_matches
        SET status = 'abandoned', finished_at = UTC_TIMESTAMP()
      WHERE challenger_id = ?
        AND mode IN ('practice', 'friend_copy')
        AND status = 'in_progress'`,
    [userId]
  ).catch(() => {});

  const myPetSnap = await loadUserPetSnapshotFromDb(userId, petInstanceId, db);
  const seed = crypto.randomBytes(12).toString('hex');

  if (safeMode === 'practice') {
    const [ins] = await db.execute(
      `INSERT INTO arena_matches
         (challenger_id, opponent_id, is_bot, has_ticket, winner, mode, status,
          seed, challenger_pet_snapshot, bot_answers_json, challenger_answers_json,
          game_id, started_at)
       VALUES (?, NULL, 1, 0, 'pending', 'practice', 'in_progress',
               ?, ?, '[]', '[]', ?, UTC_TIMESTAMP())`,
      [userId, seed, JSON.stringify(myPetSnap), gameId]
    );
    return {
      matchId: ins.insertId,
      mode: 'practice',
      gameId,
      seed,
      copyEvents: [],
      copy: null,
    };
  }

  // mode === 'friend_copy'
  const targetFriendId = Number(friendId);
  if (!Number.isInteger(targetFriendId) || targetFriendId <= 0 || targetFriendId === Number(userId)) {
    const err = new Error('Bạn bè không hợp lệ.');
    err.status = 400;
    err.code = 'invalid_friend';
    throw err;
  }

  const rel = await getFriendshipStatus(userId, targetFriendId, db);
  if (!rel || rel.status !== 'accepted') {
    const err = new Error('Bạn chỉ có thể so tài với bản sao của người đã là bạn bè.');
    err.status = 403;
    err.code = 'not_friends';
    throw err;
  }

  const [[[friendRow]], scoreMap, playerStats] = await Promise.all([
    db.execute(
      `SELECT u.id, u.nickname, up.nickname AS progress_nickname, up.pet_data
         FROM users u
         LEFT JOIN user_progress up ON up.user_id = u.id
        WHERE u.id = ?`,
      [targetFriendId]
    ),
    loadLearningScoresBatch([userId, targetFriendId], db),
    loadPlayerGameStats(userId, gameId, db),
  ]);

  if (!friendRow) {
    const err = new Error('Không tìm thấy tài khoản bạn bè.');
    err.status = 404;
    err.code = 'friend_not_found';
    throw err;
  }

  const friendPet = extractActivePetPublic(friendRow.pet_data);
  const rawNick = resolveUserDisplayName({
    petData: friendRow.pet_data,
    userNickname: friendRow.nickname,
    progressNickname: friendRow.progress_nickname,
  });
  const friendNickname = rawNick === 'Người dùng Cowdi' ? 'Ẩn danh' : rawNick;

  const myScore = scoreMap.get(Number(userId)) || 0;
  const friendScore = scoreMap.get(targetFriendId) || 0;
  const target = computeCopyTargetWinRate(myScore, friendScore);
  const strength = describeCopyStrength(target.pTarget, target.lessonsBand);

  const profile = computeCopyProfile({
    pMe: playerStats.pMe,
    tMe: playerStats.tMe,
    pTarget: target.pTarget,
    gameId,
    seed,
  });

  const [ins] = await db.execute(
    `INSERT INTO arena_matches
       (challenger_id, opponent_id, is_bot, has_ticket, winner, mode, status,
        seed, challenger_pet_snapshot, opponent_pet_snapshot,
        bot_answers_json, challenger_answers_json, opponent_display_name,
        copy_of_user_id, copy_p_target, copy_accuracy, copy_interval_ms,
        copy_ratio, copy_calibration_miss, game_id, started_at)
     VALUES (?, NULL, 1, 0, 'pending', 'friend_copy', 'in_progress',
             ?, ?, ?, ?, '[]', ?,
             ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [
      userId,
      seed,
      JSON.stringify(myPetSnap),
      JSON.stringify(friendPet),
      JSON.stringify(profile.copyEvents),
      friendNickname,
      targetFriendId,
      target.pTarget,
      profile.pCopy,
      profile.tCopy,
      target.ratio,
      profile.calibrationMiss,
      gameId,
    ]
  );

  return {
    matchId: ins.insertId,
    mode: 'friend_copy',
    gameId,
    seed,
    copyEvents: profile.copyEvents,
    copy: {
      friendId: targetFriendId,
      nickname: friendNickname,
      speciesId: friendPet.petId,
      evolution: friendPet.petEvolution,
      cosmetics: friendPet.cosmetics || {},
      tier: strength.tier,
      label: strength.label,
      hint: strength.hint,
      lessonsBand: target.lessonsBand,
    },
  };
}

/**
 * Ghi nhận sự kiện (1 hoặc nhiều) người chơi trả lời trong ván Mini Games.
 */
export async function recordMinigameEvents(userId, matchId, rawEvents, db = pool) {
  const mId = Number(matchId);
  if (!Number.isInteger(mId) || mId <= 0) {
    const err = new Error('Mã trận không hợp lệ.');
    err.status = 400;
    throw err;
  }

  const [[matchRow]] = await db.execute(
    `SELECT id, challenger_id, mode, status, challenger_answers_json, started_at
       FROM arena_matches
      WHERE id = ? AND challenger_id = ? AND mode IN ('practice', 'friend_copy')`,
    [mId, userId]
  );

  if (!matchRow) {
    const err = new Error('Không tìm thấy ván chơi.');
    err.status = 404;
    throw err;
  }
  if (matchRow.status !== 'in_progress') {
    const err = new Error('Ván chơi đã kết thúc.');
    err.status = 409;
    throw err;
  }

  const startedMs = matchRow.started_at ? new Date(matchRow.started_at).getTime() : Date.now();
  const elapsedServerMs = Math.max(0, Date.now() - startedMs);
  const existing = parseJsonSafe(matchRow.challenger_answers_json, []);
  const { events, accepted } = filterIncomingPlayerEvents(existing, rawEvents, elapsedServerMs);

  await db.execute(
    `UPDATE arena_matches SET challenger_answers_json = ? WHERE id = ?`,
    [JSON.stringify(events), mId]
  );

  return { ok: true, accepted, totalEvents: events.length };
}

/**
 * Chốt ván chơi Mini Games trong transaction (FOR UPDATE), mô phỏng lại bằng simulateRace
 * và cấp Sữa Luyện tập theo trần chung PRACTICE_DAILY_MILK_CAP.
 */
export async function finishMinigameMatch(userId, matchId, { endAtMs = null, events: finalEvents = null } = {}, db = pool) {
  const mId = Number(matchId);
  if (!Number.isInteger(mId) || mId <= 0) {
    const err = new Error('Mã trận không hợp lệ.');
    err.status = 400;
    throw err;
  }

  const hasTx = typeof db.getConnection === 'function';
  const conn = hasTx ? await db.getConnection() : db;

  try {
    if (hasTx) await conn.beginTransaction();

    const [[matchRow]] = await conn.execute(
      `SELECT id, challenger_id, mode, status, seed, game_id,
              bot_answers_json, challenger_answers_json, started_at,
              winner, reward_milk, challenger_score, opponent_score
         FROM arena_matches
        WHERE id = ? AND challenger_id = ? AND mode IN ('practice', 'friend_copy')
        FOR UPDATE`,
      [mId, userId]
    );

    if (!matchRow) {
      if (hasTx) await conn.rollback();
      const err = new Error('Không tìm thấy ván chơi.');
      err.status = 404;
      throw err;
    }

    // Idempotent: đã chốt rồi thì trả lại kết quả cũ, tuyệt đối không cộng Sữa lần 2
    if (matchRow.status !== 'in_progress') {
      if (hasTx) await conn.commit();
      const [wallet, practiceDailyRemaining] = await Promise.all([
        getWallet(userId, db),
        getPracticeMilkRemainingToday(userId, db),
      ]);
      return {
        alreadyFinished: true,
        matchId: mId,
        mode: matchRow.mode,
        gameId: matchRow.game_id,
        winner: matchRow.winner === 'challenger' ? 'player' : (matchRow.winner === 'opponent' ? 'copy' : 'draw'),
        rewardMilk: Number(matchRow.reward_milk || 0),
        playerCorrect: Number(matchRow.challenger_score || 0),
        copyCorrect: Number(matchRow.opponent_score || 0),
        wallet,
        practiceDailyRemaining,
      };
    }

    const startedMs = matchRow.started_at ? new Date(matchRow.started_at).getTime() : Date.now();
    const elapsedServerMs = Math.max(0, Date.now() - startedMs);

    const storedPlayerEvents = parseJsonSafe(matchRow.challenger_answers_json, []);
    const { events: playerEvents } = finalEvents
      ? filterIncomingPlayerEvents(storedPlayerEvents, finalEvents, elapsedServerMs)
      : { events: Array.isArray(storedPlayerEvents) ? storedPlayerEvents : [] };

    const copyEvents = matchRow.mode === 'friend_copy'
      ? parseJsonSafe(matchRow.bot_answers_json, [])
      : [];

    const maxDurationMs = Number(MINIGAME_COPY.MAX_MATCH_DURATION_MS || 180000);
    const safeEndAtMs = endAtMs != null && Number.isFinite(Number(endAtMs))
      ? Math.min(Math.max(0, Math.round(Number(endAtMs))), elapsedServerMs + 1000, maxDurationMs)
      : Math.min(elapsedServerMs + 1000, maxDurationMs);

    const race = simulateRace({
      playerEvents,
      copyEvents,
      seed: matchRow.seed || String(mId),
      endAtMs: safeEndAtMs,
    });

    const hasAnyAnswer = playerEvents.length > 0;
    const minWinMs = Number(MINIGAME_COPY.MIN_WIN_DURATION_MS || 3000);
    const lastPlayerAtMs = playerEvents.length > 0 ? playerEvents[playerEvents.length - 1].atMs : 0;
    const effectiveDurationMs = Math.max(lastPlayerAtMs, safeEndAtMs);
    const isTooFastWin = race.winner === 'player' && effectiveDurationMs < minWinMs;

    const remaining = await getPracticeMilkRemainingToday(userId, conn);
    const rawPractice = (!hasAnyAnswer || isTooFastWin)
      ? 0
      : (race.winner === 'player'
        ? Math.max(15, race.playerCorrect * 6)
        : Math.max(5, race.playerCorrect * 3));
    const rewardMilk = Math.min(remaining, rawPractice);

    if (rewardMilk > 0) {
      await grantMilkLedger(userId, rewardMilk, 'practice', `practice:${mId}`, conn);
    }

    const dbWinner = race.winner === 'player' ? 'challenger' : (race.winner === 'copy' ? 'opponent' : 'draw');
    await conn.execute(
      `UPDATE arena_matches
          SET status = 'finished',
              winner = ?,
              challenger_score = ?,
              opponent_score = ?,
              reward_milk = ?,
              challenger_answers_json = ?,
              finished_at = UTC_TIMESTAMP()
        WHERE id = ?`,
      [
        dbWinner,
        race.playerCorrect,
        race.copyCorrect,
        rewardMilk,
        JSON.stringify(playerEvents),
        mId,
      ]
    );

    if (hasAnyAnswer) {
      const durationToStore = Math.max(1000, Math.min(maxDurationMs, lastPlayerAtMs || safeEndAtMs));
      await conn.execute(
        `INSERT INTO minigame_runs (user_id, game_id, mode, events_count, correct_count, duration_ms)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          matchRow.game_id || 'word-catch',
          matchRow.mode,
          playerEvents.length,
          race.playerCorrect,
          durationToStore,
        ]
      ).catch(() => {});
    }

    if (hasTx) await conn.commit();

    const [wallet, practiceDailyRemaining] = await Promise.all([
      getWallet(userId, db),
      getPracticeMilkRemainingToday(userId, db),
    ]);

    return {
      matchId: mId,
      mode: matchRow.mode,
      gameId: matchRow.game_id,
      winner: race.winner,
      playerHp: race.playerHp,
      copyHp: race.copyHp,
      playerCorrect: race.playerCorrect,
      copyCorrect: race.copyCorrect,
      rewardMilk,
      wallet,
      practiceDailyRemaining,
    };
  } catch (err) {
    if (hasTx) {
      try { await conn.rollback(); } catch { /* ignore */ }
    }
    throw err;
  } finally {
    if (hasTx && conn && typeof conn.release === 'function') {
      conn.release();
    }
  }
}
