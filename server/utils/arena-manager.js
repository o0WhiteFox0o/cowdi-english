// ============================================================
// Cowdi English — Arena Manager v2 (GĐ5 · D4, D15, D16, D17)
// Quản lý vé đấu, xếp hạng LP, đối thủ AI, phần thưởng và ledger.
// ============================================================

import pool from '../config/database.js';
import { ARENA_CONFIG, PET_BATTLE_DATA, PET_SKILLS, ticketsEnforced } from '../../shared/game-config.js';
import { simulateBattle, resolveSnapshot, computeStats } from '../../shared/battle-engine.js';
import { generateDuelQuiz } from '../../src/data/quiz/duel-quiz-pool.js';
import { getIsoWeekString, grantMilkLedger } from './wallet.js';
import {
  getPairStats,
  evaluatePair,
  sameDevice,
  computeFriendRoomRewards,
  vnDayStartSec,
  DOWNGRADE_MESSAGES,
} from './arena-anti-abuse.js';
import { getFriendshipStatus, resolveUserDisplayName } from './friends-manager.js';

/** Lấy bậc xếp hạng từ điểm LP */
export function getTierFromLp(lp) {
  const n = Math.max(0, Number(lp) || 0);
  const tiers = ARENA_CONFIG.TIERS;
  if (n >= tiers.master.minLp) return 'master';
  if (n >= tiers.diamond.minLp) return 'diamond';
  if (n >= tiers.platinum.minLp) return 'platinum';
  if (n >= tiers.gold.minLp) return 'gold';
  if (n >= tiers.silver.minLp) return 'silver';
  return 'bronze';
}

/** Chuẩn hoá định dạng ngày YYYY-MM-DD */
function getTodayDateString(date = new Date()) {
  return date.toISOString().split('T')[0];
}

let arenaTablesEnsured = false;

/**
 * Tự động tạo bảng arena_profiles, arena_matches, arena_clovers nếu chưa có (idempotent).
 */
export async function ensureArenaTables(db = pool) {
  if (arenaTablesEnsured || db !== pool) return;
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS arena_profiles (
        user_id                INT UNSIGNED NOT NULL PRIMARY KEY,
        tickets                INT NOT NULL DEFAULT 3,
        lp                     INT NOT NULL DEFAULT 0,
        tier                   VARCHAR(32) NOT NULL DEFAULT 'bronze',
        wins_this_week         INT NOT NULL DEFAULT 0,
        claimed_weekly_chests  VARCHAR(255) NOT NULL DEFAULT '[]',
        last_ticket_refill     DATE DEFAULT NULL,
        last_weekly_reset      DATE DEFAULT NULL,
        season_id              VARCHAR(32) NOT NULL DEFAULT 'season_1',
        created_at             DATETIME DEFAULT NULL,
        updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS arena_matches (
        id                   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        challenger_id        INT UNSIGNED NOT NULL,
        opponent_id          INT UNSIGNED NULL,
        is_bot               TINYINT(1) NOT NULL DEFAULT 0,
        has_ticket           TINYINT(1) NOT NULL DEFAULT 1,
        winner               VARCHAR(32) NOT NULL,
        challenger_score     INT NOT NULL DEFAULT 0,
        opponent_score       INT NOT NULL DEFAULT 0,
        challenger_lp_delta  INT NOT NULL DEFAULT 0,
        opponent_lp_delta    INT NOT NULL DEFAULT 0,
        reward_milk          INT NOT NULL DEFAULT 0,
        season_id            VARCHAR(32) NOT NULL DEFAULT 'season_1',
        battle_log           MEDIUMTEXT NULL,
        created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_challenger_date (challenger_id, created_at),
        INDEX idx_opponent_date (opponent_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS arena_clovers (
        id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sender_id   INT UNSIGNED NOT NULL,
        receiver_id INT UNSIGNED NOT NULL,
        sent_date   DATE NOT NULL,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_sender_receiver_date (sender_id, receiver_id, sent_date),
        INDEX idx_receiver_date (receiver_id, sent_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    arenaTablesEnsured = true;
  } catch (err) {
    console.warn('[arena] ensureArenaTables warning:', err.message);
  }
}

/**
 * Đảm bảo người dùng có hồ sơ Đấu trường.
 * Tự động cấp 3 vé miễn phí/ngày (max 15) và reset rương tuần vào thứ Hai.
 */
export async function ensureArenaProfile(userId, db = pool) {
  await ensureArenaTables(db);
  const today = getTodayDateString();
  const currentWeek = getIsoWeekString();

  const [[row]] = await db.execute(
    'SELECT * FROM arena_profiles WHERE user_id = ?',
    [userId]
  );

  if (!row) {
    const initialTickets = ARENA_CONFIG.TICKETS.DAILY_FREE;
    await db.execute(
      `INSERT INTO arena_profiles
         (user_id, tickets, lp, tier, wins_this_week, claimed_weekly_chests, last_ticket_refill, last_weekly_reset, season_id)
       VALUES (?, ?, 0, 'bronze', 0, '[]', ?, ?, 'season_1')`,
      [userId, initialTickets, today, today]
    );
    return {
      userId,
      tickets: initialTickets,
      lp: 0,
      tier: 'bronze',
      tierInfo: ARENA_CONFIG.TIERS.bronze,
      winsThisWeek: 0,
      claimedWeeklyChests: [],
      seasonId: 'season_1',
    };
  }

  let tickets = Number(row.tickets || 0);
  let lp = Number(row.lp || 0);
  let winsThisWeek = Number(row.wins_this_week || 0);
  let claimedChests = [];
  try {
    claimedChests = JSON.parse(row.claimed_weekly_chests || '[]');
  } catch {
    claimedChests = [];
  }

  let needsUpdate = false;
  const updateFields = [];
  const updateValues = [];

  // 1. Cấp 3 vé miễn phí mỗi ngày (tối đa 15 vé theo D4)
  const lastRefill = row.last_ticket_refill ? getTodayDateString(new Date(row.last_ticket_refill)) : null;
  if (lastRefill !== today) {
    tickets = Math.min(ARENA_CONFIG.TICKETS.MAX_CAP, tickets + ARENA_CONFIG.TICKETS.DAILY_FREE);
    updateFields.push('tickets = ?', 'last_ticket_refill = ?');
    updateValues.push(tickets, today);
    needsUpdate = true;
  }

  // 2. Reset rương tuần nếu sang tuần mới
  const lastReset = row.last_weekly_reset ? getIsoWeekString(new Date(row.last_weekly_reset)) : null;
  if (lastReset !== currentWeek) {
    winsThisWeek = 0;
    claimedChests = [];
    updateFields.push('wins_this_week = 0', "claimed_weekly_chests = '[]'", 'last_weekly_reset = ?');
    updateValues.push(today);
    needsUpdate = true;
  }

  // Cập nhật tier chuẩn xác theo LP
  const tier = getTierFromLp(lp);
  if (tier !== row.tier) {
    updateFields.push('tier = ?');
    updateValues.push(tier);
    needsUpdate = true;
  }

  if (needsUpdate) {
    updateValues.push(userId);
    await db.execute(
      `UPDATE arena_profiles SET ${updateFields.join(', ')} WHERE user_id = ?`,
      updateValues
    );
  }

  return {
    userId,
    tickets,
    lp,
    tier,
    tierInfo: ARENA_CONFIG.TIERS[tier],
    winsThisWeek,
    claimedWeeklyChests: claimedChests,
    seasonId: row.season_id || 'season_1',
  };
}

/**
 * Thêm vé đấu khi hoàn thành bài mới (+2) hoặc 100% unit (+3).
 * Kẹp trần tối đa 15 vé theo Quyết định D4.
 */
export async function grantArenaTickets(userId, amount, db = pool) {
  const add = Math.max(0, Math.floor(Number(amount) || 0));
  if (add <= 0) return;
  await ensureArenaProfile(userId, db);
  await db.execute(
    `UPDATE arena_profiles
     SET tickets = LEAST(?, tickets + ?)
     WHERE user_id = ?`,
    [ARENA_CONFIG.TICKETS.MAX_CAP, add, userId]
  );
}

/**
 * Tạo đối thủ AI luyện tập với pet cùng cấp tiến hoá và kỹ năng cân bằng.
 */
export function generateAiBotOpponent(userSnapshot, lpOrOpts = 0) {
  const userLp = typeof lpOrOpts === 'object' && lpOrOpts !== null
    ? Math.max(0, Number(lpOrOpts.lp) || 0)
    : Math.max(0, Number(lpOrOpts) || 0);
  const speciesList = ['mushroom', 'foxie', 'pingu', 'leafy', 'bamboo', 'sprout', 'radish', 'leo'];
  const userSpecies = userSnapshot?.speciesId || 'cowdi';
  const available = speciesList.filter(s => s !== userSpecies);
  const botSpecies = available[Math.floor(Math.random() * available.length)] || 'mushroom';
  // AR-03: evolution tính từ 0 (C1 = 0) → bot cùng cấp, không ép lên C2
  const botEvo = Math.max(0, Math.min(4, Number(userSnapshot?.evolution) || 0));

  // Tên bot thân thiện, gợi cảm giác đấu tập
  const botNames = {
    mushroom: 'Nấm Rơm Luyện Tập',
    foxie: 'Bé Cáo AI',
    pingu: 'Chim Cánh Cụt AI',
    leafy: 'Rùa Lá Kiên Trì',
    bamboo: 'Gấu Trúc Tập Đấu',
    sprout: 'Mầm Xanh Thử Thách',
    radish: 'Củ Cải Chăm Học',
    leo: 'Sư Tử AI',
  };

  const userSkills = userSnapshot?.skills || {};
  const avgSkill = Math.round(((userSkills.listening || 10) + (userSkills.speaking || 10) + (userSkills.reading || 10) + (userSkills.writing || 10)) / 4);

  const botSnapshot = resolveSnapshot({
    speciesId: botSpecies,
    evolution: botEvo,
    skills: {
      listening: Math.max(5, avgSkill + Math.floor(Math.random() * 10 - 5)),
      speaking:  Math.max(5, avgSkill + Math.floor(Math.random() * 10 - 5)),
      reading:   Math.max(5, avgSkill + Math.floor(Math.random() * 10 - 5)),
      writing:   Math.max(5, avgSkill + Math.floor(Math.random() * 10 - 5)),
    },
    element: PET_BATTLE_DATA[botSpecies]?.element || 'earth',
    group: PET_BATTLE_DATA[botSpecies]?.group || 'herb',
    rarity: PET_BATTLE_DATA[botSpecies]?.rarity || 'common',
  });

  return {
    isBot: true,
    botId: 0,
    displayName: botNames[botSpecies] || 'Đối thủ AI',
    lp: Math.max(0, userLp + Math.floor(Math.random() * 60 - 30)),
    tier: getTierFromLp(userLp),
    petSnapshot: botSnapshot,
  };
}

/**
 * Sinh đáp án cho bot AI theo bậc xếp hạng của người chơi (AR-02: Đồng 60% -> Cao thủ 85%),
 * thời gian trả lời từ 2.5s đến 5.5s do server sinh.
 */
export function generateBotAnswers(count = 10, tierOrRate = 0.75) {
  const correctRate = typeof tierOrRate === 'string'
    ? (ARENA_CONFIG.BOT_ACCURACY_BY_TIER?.[tierOrRate] ?? 0.72)
    : (Number.isFinite(Number(tierOrRate)) ? Number(tierOrRate) : 0.72);
  const answers = [];
  for (let i = 0; i < count; i++) {
    const isCorrect = Math.random() < correctRate;
    const timeMs = Math.floor(2500 + Math.random() * 3000); // 2.5s - 5.5s
    answers.push({ correct: isCorrect, timeMs });
  }
  return answers;
}

/** Hàng đợi ghép cặp in-memory (TTL 20s) để ghép người chơi đang cùng tìm trận */
const arenaMatchQueue = new Map(); // userId -> { userId, displayName, lp, tier, petSnapshot, matchedWith, joinedAt }
const QUEUE_TTL_MS = 20000;

function cleanupMatchQueue(now = Date.now()) {
  for (const [uid, entry] of arenaMatchQueue.entries()) {
    if (now - entry.joinedAt > QUEUE_TTL_MS) {
      arenaMatchQueue.delete(uid);
    }
  }
}

export function leaveArenaQueue(userId) {
  arenaMatchQueue.delete(userId);
}

function formatDigitalTwinName(friendName) {
  const clean = String(friendName || '').trim();
  if (clean.startsWith('Bản sao số')) return clean;
  return `Bản sao số · ${clean || 'Bạn bè Cowdi'}`;
}

function parsePetSnapshotFromProgress(rawPetData, { requirePet = true } = {}) {
  let petData = null;
  try {
    petData = typeof rawPetData === 'string' ? JSON.parse(rawPetData) : rawPetData;
  } catch {
    petData = null;
  }
  const collection = petData?.collection && typeof petData.collection === 'object'
    ? petData.collection
    : {};
  const activeId = petData?.activePetId && collection[petData.activePetId]
    ? petData.activePetId
    : Object.keys(collection)[0];
  const oppPet = (activeId ? collection[activeId] : null) || petData?.activePet || null;
  if (!oppPet && requirePet) return null;

  const src = oppPet || {};
  const speciesId = src.speciesId || 'cowdi';
  const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.cowdi || {};
  const evolution = Math.max(0, Math.min(4, Number(src.evolution) || 0));
  const snap = resolveSnapshot({
    speciesId,
    evolution,
    skills: src.skills || {},
    element: reg.element || src.element,
    group: reg.group || src.group,
    rarity: reg.rarity || src.rarity,
  });
  const cosmetics = src.cosmetics && typeof src.cosmetics === 'object' ? src.cosmetics : {};
  return { petData, petSnapshot: snap, cosmetics };
}

/**
 * Đếm số trận có vé đã đấu giữa 2 người chơi trong ngày hôm nay (giờ VN, 2 chiều).
 * Dùng chung cho Ghép cặp, Bản sao số bạn bè và Mời bạn có vé.
 */
export async function getRewardedMatchesCountToday(userA, userB, db = pool, nowMs = Date.now()) {
  const a = Number(userA);
  const b = Number(userB);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return 0;
  const dayStart = vnDayStartSec(nowMs);
  const res = await db.execute(
    `SELECT COUNT(*) AS total
     FROM arena_matches
     WHERE ((challenger_id = ? AND opponent_id = ?) OR (challenger_id = ? AND opponent_id = ?))
       AND has_ticket = 1
       AND UNIX_TIMESTAMP(created_at) >= ?`,
    [a, b, b, a, dayStart]
  );
  const row = res?.[0]?.[0];
  return Number(row?.total || 0);
}

/**
 * Tầng 1 Fallback Ghép cặp: tìm Bản sao số từ danh sách bạn bè đã kết bạn ('accepted')
 * thoả mãn điều kiện cân bằng: cấp tiến hoá ±1, LP ±150, < 2 trận có thưởng/ngày (2 chiều).
 * Trả về null nếu không có bạn bè phù hợp.
 */
export async function findFriendDigitalTwinOpponent(userId, userSnapshot, userLp = 0, db = pool) {
  const uid = Number(userId);
  const userEvo = Math.max(0, Number(userSnapshot?.evolution) || 0);
  const dayStart = vnDayStartSec();
  const dailyLimit = ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT || 2;

  const execRes = await db.execute(
    `SELECT u.id AS user_id, u.nickname, u.display_name,
            COALESCE(ap.lp, 0) AS lp, COALESCE(ap.tier, 'bronze') AS tier,
            up.nickname AS progress_nickname, up.pet_data
     FROM friendships f
     JOIN users u ON u.id = IF(f.user_low = ?, f.user_high, f.user_low)
     LEFT JOIN arena_profiles ap ON ap.user_id = u.id
     LEFT JOIN user_progress up ON up.user_id = u.id
     WHERE f.status = 'accepted'
       AND (f.user_low = ? OR f.user_high = ?)
       AND u.id != ?
       AND ABS(COALESCE(ap.lp, 0) - ?) <= 150
       AND (
         SELECT COUNT(*)
         FROM arena_matches am
         WHERE ((am.challenger_id = ? AND am.opponent_id = u.id)
             OR (am.challenger_id = u.id AND am.opponent_id = ?))
           AND am.has_ticket = 1
           AND UNIX_TIMESTAMP(am.created_at) >= ?
       ) < ?
     ORDER BY ABS(COALESCE(ap.lp, 0) - ?) ASC
     LIMIT 20`,
    [uid, uid, uid, uid, userLp, uid, uid, dayStart, dailyLimit, userLp]
  );
  const candidates = Array.isArray(execRes?.[0]) ? execRes[0] : [];

  for (const cand of candidates) {
    const parsed = parsePetSnapshotFromProgress(cand.pet_data, { requirePet: true });
    if (!parsed) continue;
    const oppEvo = Math.max(0, Number(parsed.petSnapshot.evolution) || 0);
    if (Math.abs(userEvo - oppEvo) > 1) continue;

    const friendName = resolveUserDisplayName({
      petData: parsed.petData,
      userNickname: cand.nickname,
      progressNickname: cand.progress_nickname,
      displayName: cand.display_name,
    });
    const lp = Number(cand.lp || 0);
    return {
      isBot: true,
      isDigitalTwin: true,
      isGhostBot: false,
      opponentId: Number(cand.user_id),
      friendName,
      displayName: formatDigitalTwinName(friendName),
      lp,
      tier: cand.tier || getTierFromLp(lp),
      petSnapshot: parsed.petSnapshot,
      cosmetics: parsed.cosmetics,
    };
  }

  return null;
}

/**
 * Đọc dữ liệu Bản sao số của một người bạn cụ thể (mode = 'friend_twin'):
 * - Xác minh quan hệ friendships.status = 'accepted' (chống IDOR).
 * - Không lọc bỏ chênh lệch tiến hoá hay LP; giữ nguyên chỉ số thật từ DB.
 * - Trả kèm số trận có thưởng 2 chiều trong ngày (giờ VN).
 */
export async function loadFriendDigitalTwin(userId, friendId, db = pool) {
  const uid = Number(userId);
  const fid = Number(friendId);
  if (!Number.isInteger(fid) || fid <= 0 || fid === uid) {
    const err = new Error('Người bạn được chọn không hợp lệ.');
    err.status = 400;
    err.code = 'invalid_friend';
    throw err;
  }

  const rel = await getFriendshipStatus(uid, fid, db);
  if (!rel || rel.status !== 'accepted') {
    const err = new Error('Chỉ có thể đấu Bản sao số với bạn bè đã kết bạn.');
    err.status = 403;
    err.code = 'not_friends';
    throw err;
  }

  const res = await db.execute(
    `SELECT u.id AS user_id, u.nickname, u.display_name,
            COALESCE(ap.lp, 0) AS lp, COALESCE(ap.tier, 'bronze') AS tier,
            up.nickname AS progress_nickname, up.pet_data
     FROM users u
     LEFT JOIN arena_profiles ap ON ap.user_id = u.id
     LEFT JOIN user_progress up ON up.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [fid]
  );
  const friendRow = res?.[0]?.[0];
  if (!friendRow) {
    const err = new Error('Không tìm thấy thông tin bạn bè.');
    err.status = 404;
    err.code = 'friend_not_found';
    throw err;
  }

  const parsed = parsePetSnapshotFromProgress(friendRow.pet_data, { requirePet: false });
  const friendName = resolveUserDisplayName({
    petData: parsed.petData,
    userNickname: friendRow.nickname,
    progressNickname: friendRow.progress_nickname,
    displayName: friendRow.display_name,
  });
  const lp = Number(friendRow.lp || 0);
  const tier = friendRow.tier || getTierFromLp(lp);
  const dailyRewardedCount = await getRewardedMatchesCountToday(uid, fid, db);
  const dailyLimit = ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT || 2;

  return {
    isBot: true,
    isDigitalTwin: true,
    isGhostBot: false,
    opponentId: fid,
    friendName,
    displayName: formatDigitalTwinName(friendName),
    lp,
    tier,
    petSnapshot: parsed.petSnapshot,
    cosmetics: parsed.cosmetics,
    dailyRewardedCount,
    dailyLimit,
  };
}

/**
 * Tìm đối thủ Fallback khi hết giờ ghép cặp:
 * - Tầng 1: ưu tiên Bản sao số bạn bè (accepted, ±1 cấp, ±150 LP, < 2 trận/ngày).
 * - Tầng 2: Ghost Bot hệ thống (người chơi thật trong DB) rồi mới tới AI Bot.
 */
export async function findGhostBotOpponent(userId, userSnapshot, userLp = 0, db = pool, options = {}) {
  if (!options.skipFriendTwin) {
    try {
      const twin = await findFriendDigitalTwinOpponent(userId, userSnapshot, userLp, db);
      if (twin) return twin;
    } catch (err) {
      console.warn('[arena] findFriendDigitalTwinOpponent warning:', err?.message || err);
    }
  }

  const uid = Number(userId);
  const userEvo = Math.max(0, Number(userSnapshot?.evolution) || 0);
  const dayStart = vnDayStartSec();
  const dailyLimit = ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT || 2;

  const execRes = await db.execute(
    `SELECT ap.user_id, ap.lp, ap.tier, u.nickname,
            up.nickname AS progress_nickname, up.pet_data
     FROM arena_profiles ap
     JOIN users u ON u.id = ap.user_id
     LEFT JOIN user_progress up ON up.user_id = ap.user_id
     WHERE ap.user_id != ?
       AND ABS(ap.lp - ?) <= 150
       AND (
         SELECT COUNT(*)
         FROM arena_matches am
         WHERE ((am.challenger_id = ? AND am.opponent_id = ap.user_id)
             OR (am.challenger_id = ap.user_id AND am.opponent_id = ?))
           AND am.has_ticket = 1
           AND UNIX_TIMESTAMP(am.created_at) >= ?
       ) < ?
     ORDER BY ABS(ap.lp - ?) ASC
     LIMIT 10`,
    [uid, userLp, uid, uid, dayStart, dailyLimit, userLp]
  );
  const candidates = Array.isArray(execRes?.[0]) ? execRes[0] : [];

  for (const cand of candidates) {
    const parsed = parsePetSnapshotFromProgress(cand.pet_data, { requirePet: true });
    if (!parsed) continue;
    const oppEvo = Math.max(0, Number(parsed.petSnapshot.evolution) || 0);
    if (Math.abs(userEvo - oppEvo) <= 1) {
      const resolvedName = resolveUserDisplayName({
        petData: parsed.petData,
        userNickname: cand.nickname,
        progressNickname: cand.progress_nickname,
      });
      return {
        isBot: true,
        isDigitalTwin: false,
        isGhostBot: true,
        opponentId: Number(cand.user_id),
        displayName: resolvedName || 'Người chơi Cowdi',
        lp: Number(cand.lp || 0),
        tier: cand.tier || 'bronze',
        petSnapshot: parsed.petSnapshot,
      };
    }
  }

  return generateAiBotOpponent(userSnapshot, userLp);
}

/**
 * Tìm trận Đấu trường (hỗ trợ hàng đợi 10-15s):
 * - Ưu tiên ghép với người chơi thực đang cùng tìm trận trong hàng đợi (tiến hoá ±1, LP ±150, < 2 trận/ngày).
 * - Nếu chưa có người và allowBotFallback = false -> trả về { status: 'waiting', waitMs }.
 * - Nếu quá 10-15s (allowBotFallback = true) -> ghép với Ghost Bot mang tên & pet người chơi thật (50% thưởng).
 */
export async function findArenaMatch(userId, userSnapshot, optionsOrDb = {}, maybeDb = pool) {
  const isDbObj = optionsOrDb && typeof optionsOrDb.execute === 'function';
  const options = isDbObj ? {} : (optionsOrDb || {});
  const db = isDbObj ? optionsOrDb : maybeDb;
  const allowBotFallback = options.allowBotFallback !== undefined ? Boolean(options.allowBotFallback) : true;
  const friendId = options.friendId ? Number(options.friendId) : null;

  const profile = await ensureArenaProfile(userId, db);
  const userEvo = Math.max(0, Number(userSnapshot?.evolution) || 0);
  const today = getTodayDateString();

  // Trường hợp 1: Mời bạn đấu trực tiếp
  if (friendId && friendId !== userId) {
    const [[friendRow]] = await db.execute(
      `SELECT u.id AS user_id, u.nickname, COALESCE(ap.lp, 0) AS lp, COALESCE(ap.tier, 'bronze') AS tier,
              up.nickname AS progress_nickname, up.pet_data
       FROM users u
       LEFT JOIN arena_profiles ap ON ap.user_id = u.id
       LEFT JOIN user_progress up ON up.user_id = u.id
       WHERE u.id = ?`,
      [friendId]
    );
    if (!friendRow) {
      throw new Error('Không tìm thấy người bạn này.');
    }
    const [[dailyRow]] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM arena_matches
       WHERE challenger_id = ? AND opponent_id = ? AND has_ticket = 1 AND DATE(created_at) = ?`,
      [userId, friendId, today]
    );
    const dailyRewardedCount = Number(dailyRow?.total || 0);

    let petData = null;
    try {
      petData = typeof friendRow.pet_data === 'string' ? JSON.parse(friendRow.pet_data) : friendRow.pet_data;
    } catch {
      petData = null;
    }
    const oppPet = petData?.activePet || (petData?.collection ? Object.values(petData.collection)[0] : null) || {};
    const snap = resolveSnapshot({
      speciesId: oppPet.speciesId || 'cowdi',
      evolution: Math.max(0, Math.min(4, Number(oppPet.evolution) || 0)),
      skills: oppPet.skills || {},
      element: oppPet.element,
      group: oppPet.group,
      rarity: oppPet.rarity,
    });

    const friendDisplayName = resolveUserDisplayName({
      petData,
      userNickname: friendRow.nickname,
      progressNickname: friendRow.progress_nickname,
    });

    return {
      status: 'matched',
      dailyLimitReached: dailyRewardedCount >= ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT,
      match: {
        isBot: false,
        isFriendMatch: true,
        opponentId: friendRow.user_id,
        displayName: friendDisplayName,
        lp: friendRow.lp || 0,
        tier: friendRow.tier || 'bronze',
        petSnapshot: snap,
      },
    };
  }

  // Trường hợp 2: Ghép cặp ngẫu nhiên qua hàng đợi in-memory (10-15s)
  cleanupMatchQueue();

  // Nếu người chơi này đã được ghép bởi một người khác vừa vào trước đó
  const selfEntry = arenaMatchQueue.get(userId);
  if (selfEntry?.matchedWith) {
    const matched = selfEntry.matchedWith;
    const matchedRoomId = selfEntry.matchedRoomId;
    arenaMatchQueue.delete(userId);
    if (matchedRoomId && arenaFriendRooms.has(matchedRoomId)) {
      return { status: 'matched', match: matched, room: getFriendRoomState(matchedRoomId, userId) };
    }
    return { status: 'matched', match: matched };
  }

  // Lấy thông tin hiển thị của người tìm trận và số trận đã đấu trong ngày (1 query thay vì N+1 trong vòng lặp)
  const [[userRow]] = await db.execute(
    `SELECT u.nickname, up.nickname AS progress_nickname, up.pet_data
       FROM users u
       LEFT JOIN user_progress up ON up.user_id = u.id
      WHERE u.id = ?`,
    [userId]
  );
  const selfDisplayName = resolveUserDisplayName({
    petData: userRow?.pet_data,
    userNickname: userRow?.nickname,
    progressNickname: userRow?.progress_nickname,
  });
  const [dailyOppRows] = await db.execute(
    `SELECT opponent_id, COUNT(*) AS total
     FROM arena_matches
     WHERE challenger_id = ? AND DATE(created_at) = ?
     GROUP BY opponent_id`,
    [userId, today]
  );
  const dailyOppCountMap = new Map(dailyOppRows.map((r) => [Number(r.opponent_id), Number(r.total || 0)]));

  // Quét hàng đợi xem có người chơi thực nào đang chờ phù hợp không
  for (const [otherId, cand] of arenaMatchQueue.entries()) {
    if (otherId === userId || cand.matchedWith || cand.matching) continue;
    const oppEvo = Math.max(0, Number(cand.petSnapshot?.evolution) || 0);
    if (Math.abs(userEvo - oppEvo) > 1) continue;
    if (Math.abs(profile.lp - (cand.lp || 0)) > 150) continue;

    if (ARENA_CONFIG.ENFORCE_DAILY_OPPONENT_LIMIT === true &&
        (dailyOppCountMap.get(Number(otherId)) || 0) >= ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT) {
      continue;
    }

    // Khóa ứng viên đồng bộ trước khi await để tránh 2 người cùng ghép trúng 1 người khi đông người chơi
    cand.matching = true;
    try {
      // Khớp cặp thành công! Tạo luôn phòng đồng bộ 2 người (100% thưởng, ai rời trận xử thua)
      const selfSnap = resolveSnapshot(userSnapshot);
      // Server tự generate quiz khi ghép 2 người thật (không phụ thuộc client gửi lên)
      const sharedQuiz = (Array.isArray(cand.quizData) && cand.quizData.length >= 5)
        ? cand.quizData
        : (Array.isArray(options.quizData) && options.quizData.length >= 5)
          ? options.quizData
          : generateDuelQuiz(10, 'all');

      let matchedRoomId = null;
      if (sharedQuiz.length >= 5) {
        cleanupFriendRooms();
        matchedRoomId = `fr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const now = Date.now();
        const candFull = await loadPlayerArenaSnap(otherId, cand.petSnapshot, db);
        const selfFull = await loadPlayerArenaSnap(userId, selfSnap, db);
        arenaFriendRooms.set(matchedRoomId, {
          roomId: matchedRoomId,
          hasTicket: true,
          status: 'accepted',
          quizData: sharedQuiz,
          challenger: { ...candFull, answers: [], times: [], answeredCount: 0, submitted: false },
          opponent: { ...selfFull, answers: [], times: [], answeredCount: 0, submitted: false },
          liveBattle: {
            settledCount: 0,
            challengerHpPct: 100,
            opponentHpPct: 100,
            challengerAnswered: 0,
            opponentAnswered: 0,
          },
          result: null,
          version: 1,
          createdAt: now,
          updatedAt: now,
        });
      }

      cand.matchedRoomId = matchedRoomId;
      cand.matchedWith = {
        isBot: false,
        opponentId: userId,
        displayName: selfDisplayName,
        lp: profile.lp,
        tier: profile.tier,
        petSnapshot: selfSnap,
      };
      cand.matching = false;
      arenaMatchQueue.delete(userId);

      const matchPayload = {
        isBot: false,
        opponentId: otherId,
        displayName: cand.displayName,
        lp: cand.lp,
        tier: cand.tier,
        petSnapshot: cand.petSnapshot,
      };

      if (matchedRoomId && arenaFriendRooms.has(matchedRoomId)) {
        return {
          status: 'matched',
          match: matchPayload,
          room: getFriendRoomState(matchedRoomId, userId),
        };
      }

      return {
        status: 'matched',
        match: matchPayload,
      };
    } catch (pairErr) {
      cand.matching = false;
      throw pairErr;
    }
  }

  // Chưa có ai phù hợp trong hàng đợi
  if (!allowBotFallback) {
    if (!selfEntry) {
      arenaMatchQueue.set(userId, {
        userId,
        displayName: selfDisplayName,
        lp: profile.lp,
        tier: profile.tier,
        petSnapshot: resolveSnapshot(userSnapshot),
        quizData: Array.isArray(options.quizData) ? options.quizData : null,
        matchedWith: null,
        matchedRoomId: null,
        joinedAt: Date.now(),
      });
    }
    return {
      status: 'waiting',
      waitMs: ARENA_CONFIG.MATCHMAKING_WAIT_MS,
    };
  }

  // Đã hết 10-15s chờ -> rời hàng đợi và ghép với Ghost Bot mang tên & pet người chơi thật
  arenaMatchQueue.delete(userId);
  const ghostMatch = await findGhostBotOpponent(userId, userSnapshot, profile.lp, db);
  if (isDbObj) {
    // Tương thích ngược nếu caller cũ nhận trực tiếp object match
    return ghostMatch;
  }
  return {
    status: 'matched',
    match: ghostMatch,
  };
}

/**
 * Xử lý kết quả trận đấu Đấu trường v2:
 * 1. Chạy simulateBattle (v0.2 trigger system).
 * 2. Trừ 1 vé nếu đấu xếp hạng.
 * 3. Tính điểm xếp hạng LP (thắng +20, hoà +5, thua -12; AI: 50% LP; Đồng không trừ).
 * 4. Thưởng Sữa qua ledger (thắng 8, hoà 5, thua 2 Sữa).
 * 5. Cập nhật số trận thắng tuần & lưu arena_matches.
 */
export async function submitArenaMatch(params, db = pool) {
  const {
    userId,
    opponentId,
    isBot,
    hasTicket,
    quizData,
    challengerAnswers,
    challengerTimes,
    challengerPetSnap,
    opponentPetSnap,
  } = params;

  const profile = await ensureArenaProfile(userId, db);

  // Kiểm tra vé
  const useTicket = Boolean(hasTicket && profile.tickets > 0);

  // Chuẩn bị danh sách câu trả lời hai bên
  const count = Array.isArray(quizData) ? quizData.length : 10;
  const answersA = [];
  for (let i = 0; i < count; i++) {
    const isCor = Boolean(challengerAnswers?.[i]);
    const t = Number(challengerTimes?.[i]) || 3500;
    const cat = quizData?.[i]?.category || quizData?.[i]?.skill || null;
    answersA.push({ correct: isCor, timeMs: t, category: cat });
  }

  // Đáp án đối thủ (nếu là bot thì sinh theo bậc của người chơi trên server)
  const answersB = isBot ? generateBotAnswers(count, profile.tier || 'bronze') : generateBotAnswers(count, 0.70);

  // Chạy engine mô phỏng chiến đấu với trigger kỹ năng v0.2
  const seed = `arena:${userId}:${opponentId || 'bot'}:${Date.now()}`;
  const battleResult = simulateBattle(challengerPetSnap, opponentPetSnap, answersA, answersB, seed);

  const winner = battleResult.winner; // 'challenger' | 'opponent' | 'draw'
  const chScore = answersA.filter(a => a.correct).length;
  const oppScore = answersB.filter(a => a.correct).length;

  let chLpDelta = 0;
  let oppLpDelta = 0;
  let rewardMilk = 0;

  if (useTicket) {
    const isWin = winner === 'challenger';
    const isDraw = winner === 'draw';

    // Thưởng Sữa: +2 Sữa / câu đúng, thắng cộng thêm bonus (thua không cộng thêm)
    const milkTable = isBot ? ARENA_CONFIG.REWARD_MILK_BOT : ARENA_CONFIG.REWARD_MILK;
    const perCorrect = milkTable.PER_CORRECT ?? ARENA_CONFIG.REWARD_MILK.PER_CORRECT ?? 2;
    rewardMilk = chScore * perCorrect + (isWin ? milkTable.WIN : 0);

    // Tính LP (Máy tính 50% theo D15)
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

    // Bậc Đồng không bị trừ điểm LP (D15)
    if (profile.tier === 'bronze' && chLpDelta < 0) {
      chLpDelta = 0;
    }
  }

  // Thực hiện ghi nhận DB trong Transaction (AR-01: đọc & khoá dòng trong transaction + cập nhật tương đối)
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const lockRes = await conn.execute(
      'SELECT tickets, lp, tier, wins_this_week, claimed_weekly_chests, season_id FROM arena_profiles WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const lockedRow = Array.isArray(lockRes?.[0]) ? lockRes[0][0] : null;
    const curTickets = Number(lockedRow?.tickets ?? profile.tickets ?? 0);
    const curLp = Number(lockedRow?.lp ?? profile.lp ?? 0);
    const curWins = Number(lockedRow?.wins_this_week ?? profile.winsThisWeek ?? 0);

    const ticketCost = (useTicket && ticketsEnforced()) ? 1 : 0;
    const winInc = (winner === 'challenger' && useTicket) ? 1 : 0;
    const newLp = Math.max(0, curLp + chLpDelta);
    const newTier = getTierFromLp(newLp);
    const newTickets = Math.max(0, curTickets - ticketCost);
    const newWinsThisWeek = curWins + winInc;

    // 1. Cập nhật arena_profiles bằng phép toán tương đối
    await conn.execute(
      `UPDATE arena_profiles
       SET tickets = GREATEST(0, tickets - ?),
           lp = GREATEST(0, lp + ?),
           tier = ?,
           wins_this_week = wins_this_week + ?
       WHERE user_id = ?`,
      [ticketCost, chLpDelta, newTier, winInc, userId]
    );

    // 2. Ghi nhận Sữa vào wallet_ledger (nếu có thưởng)
    if (rewardMilk > 0) {
      // Sữa ghi qua grantMilkLedger: ledger (chống trùng) + total_xp, khớp getWallet (P0)
      await grantMilkLedger(userId, rewardMilk, 'arena_match', seed, conn);
    }

    // 3. Ghi nhận lịch sử trận đấu vào arena_matches
    const [matchInsert] = await conn.execute(
      `INSERT INTO arena_matches
         (challenger_id, opponent_id, is_bot, has_ticket, winner, challenger_score, opponent_score,
          challenger_lp_delta, opponent_lp_delta, reward_milk, season_id, battle_log)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        opponentId || null,
        isBot ? 1 : 0,
        useTicket ? 1 : 0,
        winner,
        chScore,
        oppScore,
        chLpDelta,
        oppLpDelta,
        rewardMilk,
        profile.seasonId || 'season_1',
        JSON.stringify(battleResult.log),
      ]
    );

    await conn.commit();

    return {
      matchId: matchInsert.insertId,
      winner,
      challengerScore: chScore,
      opponentScore: oppScore,
      challengerLpDelta: chLpDelta,
      rewardMilk,
      hasTicket: useTicket,
      battleResult,
      updatedProfile: {
        userId,
        tickets: newTickets,
        lp: newLp,
        tier: newTier,
        tierInfo: ARENA_CONFIG.TIERS[newTier],
        winsThisWeek: newWinsThisWeek,
        claimedWeeklyChests: profile.claimedWeeklyChests,
        seasonId: profile.seasonId,
      },
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Nhận thưởng rương tuần Đấu trường (D4 & D15):
 * Đồng (5 trận thắng): 30 Sữa.
 * Bạc (15 trận thắng): 60 Sữa + 1 Gem.
 * Vàng (30 trận thắng): 100 Sữa + 2 Gem + 2 Mảnh đá (stone_shard).
 */
export async function claimWeeklyChest(userId, chestId, db = pool) {
  const profile = await ensureArenaProfile(userId, db);
  const chestConfig = ARENA_CONFIG.WEEKLY_CHESTS[chestId];
  if (!chestConfig) {
    throw new Error('Rương tuần không hợp lệ.');
  }

  if (profile.winsThisWeek < chestConfig.winsRequired) {
    throw new Error(`Cần thắng ít nhất ${chestConfig.winsRequired} trận tuần này để mở ${chestConfig.labelVi}.`);
  }

  if (profile.claimedWeeklyChests.includes(chestId)) {
    throw new Error('Bạn đã nhận rương này trong tuần rồi.');
  }

  const currentWeek = getIsoWeekString();
  const refId = `${currentWeek}:${chestId}`;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Thưởng Sữa qua ledger
    if (chestConfig.rewardMilk > 0) {
      // Sữa ghi qua grantMilkLedger: ledger (chống trùng) + total_xp, khớp getWallet (P0)
      await grantMilkLedger(userId, chestConfig.rewardMilk, 'arena_weekly_chest', refId, conn);
    }

    // 2. Thưởng Gem qua ledger
    if (chestConfig.rewardGem > 0) {
      await conn.execute(
        `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'gem', ?, 'arena_weekly_chest', ?)`,
        [userId, chestConfig.rewardGem, refId]
      );
    }

    // 3. Thưởng Mảnh đá qua ledger
    if (chestConfig.rewardStoneShards > 0) {
      await conn.execute(
        `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'stone_shard', ?, 'arena_weekly_chest', ?)`,
        [userId, chestConfig.rewardStoneShards, refId]
      );
    }

    // 4. Cập nhật danh sách rương đã nhận trong tuần
    const updatedChests = [...profile.claimedWeeklyChests, chestId];
    await conn.execute(
      'UPDATE arena_profiles SET claimed_weekly_chests = ? WHERE user_id = ?',
      [JSON.stringify(updatedChests), userId]
    );

    await conn.commit();

    return {
      success: true,
      chestId,
      rewards: {
        milk: chestConfig.rewardMilk,
        gem: chestConfig.rewardGem,
        stoneShards: chestConfig.rewardStoneShards,
      },
      claimedWeeklyChests: updatedChests,
    };
  } catch (err) {
    await conn.rollback();
    // AR-08: bấm nhận 2 lần cùng lúc → khoá uq_grant chặn lần 2; trả lỗi dễ hiểu thay vì 500
    if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) {
      throw new Error('Bạn đã nhận rương này trong tuần rồi.');
    }
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Tặng cỏ ba lá 🍀 sau trận (D4):
 * Người tặng không tốn gì (tối đa 5 lần/ngày).
 * Người nhận được +5 Sữa qua ledger (tối đa 50 Sữa/ngày từ cỏ ba lá).
 */
export async function sendArenaClover(senderId, receiverId, db = pool) {
  if (senderId === receiverId) {
    throw new Error('Không thể tự tặng cỏ ba lá cho mình.');
  }

  const today = getTodayDateString();

  // Kiểm tra người gửi đã gửi đủ 5 lần hôm nay chưa
  const [[sendCountRow]] = await db.execute(
    'SELECT COUNT(*) AS total FROM arena_clovers WHERE sender_id = ? AND sent_date = ?',
    [senderId, today]
  );
  if (Number(sendCountRow?.total || 0) >= ARENA_CONFIG.CLOVER.MAX_DAILY_GIVE) {
    throw new Error('Bạn đã tặng tối đa 5 cỏ ba lá trong ngày hôm nay.');
  }

  // Kiểm tra đã tặng người này hôm nay chưa
  const [[alreadySentRow]] = await db.execute(
    'SELECT id FROM arena_clovers WHERE sender_id = ? AND receiver_id = ? AND sent_date = ?',
    [senderId, receiverId, today]
  );
  if (alreadySentRow) {
    throw new Error('Hôm nay bạn đã tặng cỏ ba lá cho người chơi này rồi.');
  }

  // Kiểm tra người nhận đã nhận đủ 50 Sữa từ cỏ ba lá hôm nay chưa
  const [[receiveCountRow]] = await db.execute(
    'SELECT COUNT(*) AS total FROM arena_clovers WHERE receiver_id = ? AND sent_date = ?',
    [receiverId, today]
  );
  const currentReceivedMilk = Number(receiveCountRow?.total || 0) * ARENA_CONFIG.CLOVER.MILK_PER_CLOVER;
  const canGrantMilk = currentReceivedMilk < ARENA_CONFIG.CLOVER.MAX_DAILY_RECEIVE_MILK;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      'INSERT INTO arena_clovers (sender_id, receiver_id, sent_date) VALUES (?, ?, ?)',
      [senderId, receiverId, today]
    );

    if (canGrantMilk) {
      const cloverRef = `clover:${senderId}:${receiverId}:${today}`;
      // Sữa ghi qua grantMilkLedger: ledger (chống trùng) + total_xp, khớp getWallet (P0)
      await grantMilkLedger(receiverId, ARENA_CONFIG.CLOVER.MILK_PER_CLOVER, 'arena_clover', cloverRef, conn);
    }

    await conn.commit();
    return { success: true, grantedMilk: canGrantMilk ? ARENA_CONFIG.CLOVER.MILK_PER_CLOVER : 0 };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Bảng xếp hạng Đấu trường v2 theo LP.
 */
export async function getArenaLeaderboard(limit = 50, db = pool) {
  const [rows] = await db.execute(
    `SELECT ap.user_id, ap.lp, ap.tier, ap.wins_this_week, u.nickname,
            up.nickname AS progress_nickname, up.pet_data
     FROM arena_profiles ap
     JOIN users u ON u.id = ap.user_id
     LEFT JOIN user_progress up ON up.user_id = ap.user_id
     ORDER BY ap.lp DESC, ap.wins_this_week DESC
     LIMIT ?`,
    [Math.min(100, Math.max(10, limit))]
  );

  return rows.map((r, index) => {
    let pet = null;
    let pd = null;
    try {
      pd = typeof r.pet_data === 'string' ? JSON.parse(r.pet_data) : r.pet_data;
      pet = pd?.activePet || (pd?.collection ? Object.values(pd.collection)[0] : null);
    } catch {
      pet = null;
    }
    const displayName = resolveUserDisplayName({
      petData: pd,
      userNickname: r.nickname,
      progressNickname: r.progress_nickname,
    });
    return {
      rank: index + 1,
      userId: r.user_id,
      displayName,
      lp: r.lp || 0,
      tier: r.tier || 'bronze',
      tierInfo: ARENA_CONFIG.TIERS[r.tier] || ARENA_CONFIG.TIERS.bronze,
      winsThisWeek: r.wins_this_week || 0,
      pet,
    };
  });
}

// ============================================================
// Phòng mời bạn đồng bộ 2 người (Live Friend Arena Room)
// ============================================================

const arenaFriendRooms = new Map(); // roomId -> room state
const FRIEND_ROOM_TTL_MS = 10 * 60 * 1000; // 10 phút

const _realtimeHooks = {
  onInviteCreated: null,
  onInviteClosed: null,
};

/**
 * Đăng ký callback realtime (tránh circular import giữa arena-manager và server/realtime).
 */
export function registerArenaRealtimeHooks(hooks = {}) {
  if (typeof hooks.onInviteCreated === 'function') _realtimeHooks.onInviteCreated = hooks.onInviteCreated;
  if (typeof hooks.onInviteClosed === 'function') _realtimeHooks.onInviteClosed = hooks.onInviteClosed;
}

function bumpRoom(room, nowMs = Date.now()) {
  room.updatedAt = nowMs;
  room.version = (room.version || 1) + 1;
}

function cleanupFriendRooms(now = Date.now()) {
  for (const [id, r] of arenaFriendRooms.entries()) {
    if (now - r.updatedAt > FRIEND_ROOM_TTL_MS) {
      arenaFriendRooms.delete(id);
      if (r.status === 'pending' && _realtimeHooks.onInviteClosed) {
        try {
          _realtimeHooks.onInviteClosed({
            roomId: id,
            opponentId: r.opponent?.userId,
            challengerId: r.challenger?.userId,
            reason: 'expired',
          });
        } catch { /* ignore */ }
      }
    }
  }
}

async function loadPlayerArenaSnap(userId, fallbackSnap = null, db = pool) {
  const profile = await ensureArenaProfile(userId, db);
  const [[row]] = await db.execute(
    `SELECT u.nickname, u.created_at AS account_created_at, up.nickname AS progress_nickname, up.pet_data, up.lessons_completed
     FROM users u
     LEFT JOIN user_progress up ON up.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );
  if (!row) throw new Error('Không tìm thấy người chơi.');

  // AM-06: KHÔNG tin chỉ số pet do client gửi. Luôn đọc pet thật trong DB;
  // client chỉ được chọn pet nào (instanceId) trong bộ sưu tập của chính mình.
  let petData = null;
  try {
    petData = typeof row.pet_data === 'string' ? JSON.parse(row.pet_data) : row.pet_data;
  } catch {
    petData = null;
  }
  const collection = petData?.collection || {};
  const wantedId = fallbackSnap?.instanceId || fallbackSnap?.petInstanceId || null;
  const pickedId = (wantedId && collection[wantedId])
    ? wantedId
    : (petData?.activePetId && collection[petData.activePetId] ? petData.activePetId : Object.keys(collection)[0]);
  const active = (pickedId ? collection[pickedId] : null) || petData?.activePet || {};
  const speciesId = active.speciesId || 'cowdi';
  const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.cowdi || {};
  const snap = {
    speciesId,
    evolution: Math.max(0, Math.min(4, Number(active.evolution) || 0)),
    skills: active.skills || {},
    element: reg.element || active.element,
    group: reg.group || active.group,
    rarity: reg.rarity || active.rarity,
  };

  return {
    userId,
    displayName: resolveUserDisplayName({
      petData,
      userNickname: row.nickname,
      progressNickname: row.progress_nickname,
    }),
    lp: profile.lp,
    tier: profile.tier,
    tickets: profile.tickets,
    winsThisWeek: profile.winsThisWeek,
    claimedWeeklyChests: profile.claimedWeeklyChests,
    seasonId: profile.seasonId,
    accountCreatedAt: row.account_created_at || null,
    lessonsCompleted: row.lessons_completed === undefined || row.lessons_completed === null
      ? null
      : Number(row.lessons_completed),
    petSnapshot: resolveSnapshot(snap),
  };
}

/**
 * Áp luật chống gian lận cặp đấu vào phòng: hạ thành giao hữu khi vượt mốc / cùng thiết bị,
 * hoặc đặt hệ số thưởng 50% cho trận có thưởng thứ 2 trong ngày.
 */
async function applyPairRulesToRoom(room, db) {
  if (!room.hasTicket) return room;
  const dev = sameDevice(room.challenger.deviceId, room.opponent.deviceId);
  let evaluation;
  try {
    const stats = await getPairStats(room.challenger.userId, room.opponent.userId, db);
    evaluation = evaluatePair(stats, { sameDevice: dev });
  } catch (err) {
    console.warn('[arena] pair rules check failed:', err.message);
    evaluation = evaluatePair(null, { sameDevice: dev });
  }
  if (!evaluation.rewarded) {
    room.hasTicket = false;
    room.rewardRatio = 0;
    room.downgradeReason = evaluation.reason;
  } else {
    room.rewardRatio = evaluation.ratio;
  }
  return room;
}

/**
 * Trừ 1 vé ngay khi phòng đấu 2 người bắt đầu (cả hai bên, idempotent qua wallet_ledger).
 * Ghi ledger 'arena_ticket' -1 với ref_id = `${roomId}:${userId}` (INSERT IGNORE, không trừ 2 lần).
 */
export async function chargeFriendRoomTickets(room, db = pool, { forceEnforce = false } = {}) {
  if (!room?.hasTicket || (!forceEnforce && !ticketsEnforced())) return;
  if (typeof db?.getConnection !== 'function') return;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const userIds = [room.challenger?.userId, room.opponent?.userId]
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0);

    for (const uid of userIds) {
      await ensureArenaProfile(uid, conn);
      await conn.execute(
        'SELECT tickets FROM arena_profiles WHERE user_id = ? FOR UPDATE',
        [uid]
      );
      const refId = `${room.roomId}:${uid}`;
      const [ins] = await conn.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'arena_ticket', -1, 'arena_friend_room_start', ?)`,
        [uid, refId]
      );
      if (ins?.affectedRows > 0) {
        await conn.execute(
          'UPDATE arena_profiles SET tickets = GREATEST(0, tickets - 1) WHERE user_id = ?',
          [uid]
        );
      }
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Tạo phòng đấu đồng bộ 2 người ngay khi ghép cặp hàng đợi thành công.
 */
export async function createMatchedFriendRoom(challengerEntry, opponentEntry, db = pool) {
  cleanupFriendRooms();
  const sharedQuiz = generateDuelQuiz(10, 'all');
  const matchedRoomId = `fr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const candFull = await loadPlayerArenaSnap(challengerEntry.userId, challengerEntry.petSnapshot, db);
  const selfFull = await loadPlayerArenaSnap(opponentEntry.userId, opponentEntry.petSnapshot, db);

  const room = {
    roomId: matchedRoomId,
    hasTicket: true,
    rewardRatio: 1,
    downgradeReason: null,
    status: 'accepted',
    quizData: sharedQuiz,
    challenger: {
      ...candFull, deviceId: challengerEntry.deviceId || null,
      answers: [], choices: [], times: [], servedAt: [now], answeredCount: 0, submitted: false,
    },
    opponent: {
      ...selfFull, deviceId: opponentEntry.deviceId || null,
      answers: [], choices: [], times: [], servedAt: [now], answeredCount: 0, submitted: false,
    },
    liveBattle: {
      settledCount: 0,
      challengerHpPct: 100,
      opponentHpPct: 100,
      challengerAnswered: 0,
      opponentAnswered: 0,
    },
    result: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  await applyPairRulesToRoom(room, db);
  arenaFriendRooms.set(matchedRoomId, room);
  await chargeFriendRoomTickets(room, db);

  return {
    roomId: matchedRoomId,
    challengerRoom: getFriendRoomState(matchedRoomId, challengerEntry.userId),
    opponentRoom: getFriendRoomState(matchedRoomId, opponentEntry.userId),
  };
}

/**
 * Tạo phòng mời bạn đấu trực tiếp (2 người cùng vào phòng khi người kia đồng ý).
 */
export async function createFriendRoom({ userId, friendId, hasTicket, quizData, petSnapshot, deviceId = null }, db = pool) {
  cleanupFriendRooms();
  const oppId = Number(friendId);
  if (!oppId || oppId === userId) {
    throw new Error('Người bạn được mời không hợp lệ.');
  }

  const challenger = await loadPlayerArenaSnap(userId, petSnapshot, db);
  const opponent = await loadPlayerArenaSnap(oppId, null, db);

  let useTicket = Boolean(hasTicket);
  let rewardRatio = useTicket ? 1 : 0;
  let downgradeReason = null;
  if (useTicket) {
    // Luật cặp đấu 2 chiều (ngày/tuần theo giờ VN). Vượt mốc → tự hạ thành giao hữu, không báo lỗi.
    // Cùng thiết bị chỉ biết được khi bạn kia bấm nhận (respondFriendRoom).
    const stats = await getPairStats(userId, oppId, db);
    const evaluation = evaluatePair(stats);
    if (!evaluation.rewarded) {
      useTicket = false;
      rewardRatio = 0;
      downgradeReason = evaluation.reason;
    } else {
      rewardRatio = evaluation.ratio;
    }
  }
  if (useTicket && ticketsEnforced() && challenger.tickets <= 0) {
    throw new Error('Bạn không đủ vé đấu để tạo trận có thưởng.');
  }

  const serverQuiz = (Array.isArray(quizData) && quizData.length >= 5 && Number.isInteger(quizData[0]?.correct))
    ? quizData
    : generateDuelQuiz(10, 'all');

  const roomId = `fr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const room = {
    roomId,
    hasTicket: useTicket,
    rewardRatio,
    downgradeReason,
    status: 'pending', // 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed'
    quizData: serverQuiz,
    challenger: {
      ...challenger, deviceId: deviceId || null,
      answers: [], choices: [], times: [], servedAt: [], answeredCount: 0, submitted: false,
    },
    opponent: { ...opponent, answers: [], choices: [], times: [], servedAt: [], answeredCount: 0, submitted: false },
    liveBattle: {
      settledCount: 0,
      challengerHpPct: 100,
      opponentHpPct: 100,
      challengerAnswered: 0,
      opponentAnswered: 0,
    },
    result: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  arenaFriendRooms.set(roomId, room);
  if (_realtimeHooks.onInviteCreated) {
    try { _realtimeHooks.onInviteCreated(room); } catch { /* ignore */ }
  }
  return getFriendRoomState(roomId, userId);
}

/**
 * Lấy danh sách lời mời thách đấu đang chờ gửi tới userId.
 */
export function getIncomingFriendRooms(userId) {
  cleanupFriendRooms();
  const uid = Number(userId);
  const list = [];
  for (const room of arenaFriendRooms.values()) {
    if (Number(room.opponent.userId) === uid && room.status === 'pending') {
      list.push({
        roomId: room.roomId,
        hasTicket: room.hasTicket,
        challenger: {
          userId: room.challenger.userId,
          displayName: room.challenger.displayName,
          lp: room.challenger.lp,
          tier: room.challenger.tier,
          petSnapshot: room.challenger.petSnapshot,
        },
        createdAt: room.createdAt,
      });
    }
  }
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Xem trạng thái phòng mời bạn theo góc nhìn của userId.
 */
export function getFriendRoomState(roomId, userId) {
  cleanupFriendRooms();
  const room = arenaFriendRooms.get(roomId);
  if (!room) throw new Error('Phòng đấu không tồn tại hoặc đã hết hạn.');

  const uid = Number(userId);
  const isChallenger = Number(room.challenger.userId) === uid;
  const isOpponent = Number(room.opponent.userId) === uid;
  if (!isChallenger && !isOpponent) {
    throw new Error('Bạn không thuộc phòng đấu này.');
  }

  return {
    roomId: room.roomId,
    version: room.version || 1,
    status: room.status,
    hasTicket: room.hasTicket,
    rewardRatio: room.hasTicket ? (room.rewardRatio ?? 1) : 0,
    downgradeReason: room.downgradeReason || null,
    downgradeMessage: room.downgradeReason ? (DOWNGRADE_MESSAGES[room.downgradeReason] || null) : null,
    mySide: isChallenger ? 'challenger' : 'opponent',
    // P0-4: Không gửi đáp án (correct/explanation) xuống client
    quizData: (room.quizData || []).map((q, i) => ({
      questionIndex: i,
      question: q.question,
      options: q.options,
      category: q.category || 'vocabulary',
      word: q.word || null,
      audioText: q.audioText || null,
    })),
    challenger: {
      userId: room.challenger.userId,
      displayName: room.challenger.displayName,
      lp: room.challenger.lp,
      tier: room.challenger.tier,
      petSnapshot: room.challenger.petSnapshot,
      answeredCount: room.challenger.answeredCount || 0,
      submitted: room.challenger.submitted,
    },
    opponent: {
      userId: room.opponent.userId,
      displayName: room.opponent.displayName,
      lp: room.opponent.lp,
      tier: room.opponent.tier,
      petSnapshot: room.opponent.petSnapshot,
      answeredCount: room.opponent.answeredCount || 0,
      submitted: room.opponent.submitted,
    },
    liveBattle: room.liveBattle || null,
    result: room.result,
  };
}

/**
 * Lưu đáp án từng câu và tính ngay % HP real-time khi cả 2 bên đã qua cùng câu đó.
 */
export function submitFriendRoomStep(roomId, userId, { questionIndex, choice, socketMode = false }) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) throw new Error('Phòng đấu không tồn tại hoặc đã hết hạn.');
  if (room.status !== 'accepted' && room.status !== 'completed') {
    throw new Error('Phòng đấu chưa sẵn sàng.');
  }

  const uid = Number(userId);
  const isChallenger = Number(room.challenger.userId) === uid;
  const isOpponent = Number(room.opponent.userId) === uid;
  if (!isChallenger && !isOpponent) {
    throw new Error('Bạn không thuộc phòng đấu này.');
  }

  const target = isChallenger ? room.challenger : room.opponent;
  const idx = Math.max(0, Math.min(room.quizData.length - 1, Number(questionIndex) || 0));
  if (!Array.isArray(target.answers)) target.answers = [];
  if (!Array.isArray(target.times)) target.times = [];
  if (!Array.isArray(target.servedAt)) target.servedAt = [];

  // P0-4 (FR-01): Server chấm đáp án từ room.quizData[idx].correct và đo thời gian từ servedAt
  const q = room.quizData[idx];
  const parsedChoice = Number.isInteger(choice) ? choice : -1;
  const isCorrect = Number.isInteger(q?.correct) && parsedChoice === q.correct;

  const nowMs = Date.now();
  const servedMs = Number(target.servedAt[idx] || nowMs);
  const rawElapsed = Math.max(0, nowMs - servedMs);
  const grace = Math.min(300, Math.max(0, rawElapsed - 200));
  const computedTimeMs = target.servedAt[idx] ? Math.max(200, rawElapsed - grace) : 3500;
  // Chỉ đặt sẵn servedAt câu sau cho luồng REST fallback; phòng Socket.IO do startRound ghi đè
  if (!socketMode && idx + 1 < room.quizData.length && !target.servedAt[idx + 1]) {
    target.servedAt[idx + 1] = nowMs;
  }

  if (!Array.isArray(target.choices)) target.choices = [];
  target.answers[idx] = isCorrect;
  target.choices[idx] = parsedChoice; // -1 = hết giờ/không chọn (không tính là "đã trả lời")
  target.times[idx] = computedTimeMs;
  target.answeredCount = Math.max(target.answeredCount || 0, idx + 1);
  bumpRoom(room, nowMs);

  // Tính số câu mà CẢ HAI bên đều đã trả lời xong
  let settledCount = 0;
  for (let i = 0; i < room.quizData.length; i++) {
    if (room.challenger.answers?.[i] !== undefined && room.opponent.answers?.[i] !== undefined) {
      settledCount = i + 1;
    } else {
      break;
    }
  }

  if (settledCount > 0) {
    const buildSlice = (sideObj) => {
      const out = [];
      for (let i = 0; i < settledCount; i++) {
        out.push({
          correct: Boolean(sideObj.answers[i]),
          timeMs: Number(sideObj.times[i]) || 3500,
          category: room.quizData?.[i]?.category || room.quizData?.[i]?.skill || null,
        });
      }
      return out;
    };

    const br = simulateBattle(
      room.challenger.petSnapshot,
      room.opponent.petSnapshot,
      buildSlice(room.challenger),
      buildSlice(room.opponent),
      room.roomId
    );
    room.liveBattle = {
      settledCount,
      challengerHpPct: Math.round((br.challenger?.hpPct ?? 1) * 100),
      opponentHpPct: Math.round((br.opponent?.hpPct ?? 1) * 100),
      challengerAnswered: room.challenger.answeredCount || 0,
      opponentAnswered: room.opponent.answeredCount || 0,
      lastRound: {
        q: settledCount,
        challengerCorrect: Boolean(room.challenger.answers[settledCount - 1]),
        opponentCorrect: Boolean(room.opponent.answers[settledCount - 1]),
      },
    };
  } else {
    room.liveBattle = {
      settledCount: 0,
      challengerHpPct: 100,
      opponentHpPct: 100,
      challengerAnswered: room.challenger.answeredCount || 0,
      opponentAnswered: room.opponent.answeredCount || 0,
    };
  }

  return getFriendRoomState(roomId, userId);
}

/**
 * Bên được mời phản hồi Chấp nhận / Từ chối vào phòng.
 */
export async function respondFriendRoom(roomId, userId, { accept, petSnapshot, deviceId = null }, db = pool) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) throw new Error('Phòng đấu không tồn tại hoặc đã hết hạn.');
  if (Number(room.opponent.userId) !== Number(userId)) {
    throw new Error('Chỉ người được mời mới có thể phản hồi.');
  }
  if (room.status !== 'pending') {
    throw new Error('Lời mời này đã được xử lý hoặc đã huỷ.');
  }

  if (!accept) {
    room.status = 'declined';
    bumpRoom(room);
    if (_realtimeHooks.onInviteClosed) {
      try {
        _realtimeHooks.onInviteClosed({
          roomId,
          opponentId: room.opponent?.userId,
          challengerId: room.challenger?.userId,
          reason: 'declined',
        });
      } catch { /* ignore */ }
    }
    return getFriendRoomState(roomId, userId);
  }

  const oppSnap = await loadPlayerArenaSnap(userId, petSnapshot, db);
  // Kiểm tra lại luật cặp lúc nhận (chống gửi dồn nhiều lời mời rồi nhận hết) + cùng thiết bị
  room.opponent = { ...room.opponent, deviceId: deviceId || null };
  await applyPairRulesToRoom(room, db);
  if (room.hasTicket && ticketsEnforced() && oppSnap.tickets <= 0) {
    throw new Error('Bạn không đủ vé để tham gia trận đấu 1 vé.');
  }
  const nowMs = Date.now();
  room.challenger.servedAt = [nowMs];
  room.opponent = {
    ...oppSnap, deviceId: deviceId || null,
    answers: [], choices: [], times: [], servedAt: [nowMs], answeredCount: 0, submitted: false,
  };
  room.status = 'accepted';
  bumpRoom(room, nowMs);
  await chargeFriendRoomTickets(room, db);
  if (_realtimeHooks.onInviteClosed) {
    try {
      _realtimeHooks.onInviteClosed({
        roomId,
        opponentId: room.opponent?.userId,
        challengerId: room.challenger?.userId,
        reason: 'accepted',
        roomForChallenger: getFriendRoomState(roomId, room.challenger.userId),
      });
    } catch { /* ignore */ }
  }
  return getFriendRoomState(roomId, userId);
}

/**
 * Bên mời huỷ lời mời khi đối thủ chưa vào phòng.
 */
export function cancelFriendRoom(roomId, userId) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) return { ok: true };
  if (room.challenger.userId !== userId) {
    throw new Error('Chỉ chủ phòng mới có thể huỷ.');
  }
  if (room.status === 'pending') {
    room.status = 'cancelled';
    bumpRoom(room);
    if (_realtimeHooks.onInviteClosed) {
      try {
        _realtimeHooks.onInviteClosed({
          roomId,
          opponentId: room.opponent?.userId,
          challengerId: room.challenger?.userId,
          reason: 'cancelled',
        });
      } catch { /* ignore */ }
    }
  }
  return { ok: true };
}

/**
 * Xử thua ngay lập tức khi một người rời khỏi trận đấu bạn bè giữa chừng.
 */
/**
 * Xử thua người rời phòng.
 * reason: 'left' (bấm rời / đóng trận chủ động) | 'disconnect_timeout' (mất kết nối quá thời gian giữ chỗ).
 */
export async function forfeitFriendRoom(roomId, userId, db = pool, { reason = 'left' } = {}) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) return { ok: true };
  if (room.status === 'completed' && room.result) {
    return getFriendRoomState(roomId, userId);
  }
  if (room.status !== 'accepted') {
    return cancelFriendRoom(roomId, userId);
  }

  const uid = Number(userId);
  const isChallenger = Number(room.challenger.userId) === uid;
  const isOpponent = Number(room.opponent.userId) === uid;
  if (!isChallenger && !isOpponent) {
    throw new Error('Bạn không thuộc phòng đấu này.');
  }

  const winner = isChallenger ? 'opponent' : 'challenger';
  // Thưởng tính qua luật chống gian lận: người bỏ trận sớm (<5 câu trả lời, <3 đúng)
  // thì người thắng không nhận thưởng thắng; người bỏ vẫn bị trừ LP.
  const rw = computeFriendRoomRewards(room, winner);
  const { chScore, oppScore, chLpDelta, oppLpDelta, chMilk, oppMilk } = rw;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const applyForfeitUpdate = async (player, lpDelta, milk, winCounts) => {
      const p = await ensureArenaProfile(player.userId, conn);
      await conn.execute(
        'SELECT tickets, lp, wins_this_week FROM arena_profiles WHERE user_id = ? FOR UPDATE',
        [player.userId]
      );
      // Vé đã trừ ngay khi phòng bắt đầu; lúc forfeit không trừ lại và không hoàn vé
      const ticketCost = 0;
      const winInc = (winCounts && room.hasTicket) ? 1 : 0;
      const newLp = Math.max(0, p.lp + lpDelta);
      const newTier = getTierFromLp(newLp);
      const newTickets = Math.max(0, p.tickets - ticketCost);
      const newWins = p.winsThisWeek + winInc;

      await conn.execute(
        `UPDATE arena_profiles
         SET tickets = GREATEST(0, tickets - ?),
             lp = GREATEST(0, lp + ?),
             tier = ?,
             wins_this_week = wins_this_week + ?
         WHERE user_id = ?`,
        [ticketCost, lpDelta, newTier, winInc, player.userId]
      );
      if (milk > 0) {
        // Sữa ghi qua grantMilkLedger: ledger (chống trùng) + total_xp, khớp getWallet (P0)
        await grantMilkLedger(player.userId, milk, 'arena_match', `${room.roomId}:${player.userId}`, conn);
      }
      return {
        userId: player.userId,
        tickets: newTickets,
        lp: newLp,
        tier: newTier,
        tierInfo: ARENA_CONFIG.TIERS[newTier],
        winsThisWeek: newWins,
        claimedWeeklyChests: p.claimedWeeklyChests,
        seasonId: p.seasonId,
      };
    };

    const chProfile = await applyForfeitUpdate(room.challenger, chLpDelta, chMilk, rw.chWinCounts);
    const oppProfile = await applyForfeitUpdate(room.opponent, oppLpDelta, oppMilk, rw.oppWinCounts);

    const [matchInsert] = await conn.execute(
      `INSERT INTO arena_matches
         (challenger_id, opponent_id, is_bot, has_ticket, winner, challenger_score, opponent_score,
          challenger_lp_delta, opponent_lp_delta, reward_milk, season_id, friend_room_id, battle_log)
       VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        room.challenger.userId,
        room.opponent.userId,
        room.hasTicket ? 1 : 0,
        winner,
        chScore,
        oppScore,
        chLpDelta,
        oppLpDelta,
        chMilk,
        chProfile.seasonId || 'season_1',
        room.roomId,
        JSON.stringify([{ type: 'forfeit', forfeitedBy: uid, reason }]),
      ]
    );

    await conn.commit();

    room.status = 'completed';
    bumpRoom(room);
    room.result = {
      matchId: matchInsert.insertId,
      winner,
      forfeitedBy: uid,
      forfeitReason: reason,
      challengerScore: chScore,
      opponentScore: oppScore,
      challengerLpDelta: chLpDelta,
      opponentLpDelta: oppLpDelta,
      challengerRewardMilk: chMilk,
      opponentRewardMilk: oppMilk,
      hasTicket: room.hasTicket,
      rewardRatio: room.hasTicket ? (room.rewardRatio ?? 1) : 0,
      rewardNotes: rw.notes,
      battleResult: { challenger: { hpPct: isChallenger ? 0 : 1 }, opponent: { hpPct: isOpponent ? 0 : 1 }, log: [] },
      challengerProfile: chProfile,
      opponentProfile: oppProfile,
    };

    return getFriendRoomState(roomId, userId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Nộp đáp án trong phòng mời bạn. Khi cả 2 bên đã nộp, server chạy simulateBattle bằng đáp án thật của cả hai.
 */
export async function submitFriendRoomAnswers(roomId, userId, { answers, times }, db = pool) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) throw new Error('Phòng đấu không tồn tại hoặc đã hết hạn.');
  if (room.status === 'completed' && room.result) {
    return { waitingOpponent: false, ...getFriendRoomState(roomId, userId) };
  }
  if (room.status !== 'accepted') {
    throw new Error('Phòng đấu chưa sẵn sàng để nộp bài.');
  }

  const isChallenger = room.challenger.userId === userId;
  const isOpponent = room.opponent.userId === userId;
  if (!isChallenger && !isOpponent) {
    throw new Error('Bạn không thuộc phòng đấu này.');
  }

  const target = isChallenger ? room.challenger : room.opponent;
  target.answers = Array.isArray(answers) ? answers : [];
  target.times = Array.isArray(times) ? times : [];
  target.submitted = true;
  bumpRoom(room);

  if (!room.challenger.submitted || !room.opponent.submitted) {
    return {
      waitingOpponent: true,
      ...getFriendRoomState(roomId, userId),
    };
  }

  // Cả 2 bên đã hoàn thành -> chạy simulateBattle bằng đáp án thật của cả hai!
  const count = room.quizData.length;
  const buildAnswers = (sideObj) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        correct: Boolean(sideObj.answers?.[i]),
        timeMs: Number(sideObj.times?.[i]) || 3500,
        category: room.quizData?.[i]?.category || room.quizData?.[i]?.skill || null,
      });
    }
    return out;
  };

  const answersA = buildAnswers(room.challenger);
  const answersB = buildAnswers(room.opponent);
  const battleResult = simulateBattle(
    room.challenger.petSnapshot,
    room.opponent.petSnapshot,
    answersA,
    answersB,
    room.roomId
  );

  const winner = battleResult.winner; // 'challenger' | 'opponent' | 'draw'
  const chScore = answersA.filter((a) => a.correct).length;
  const oppScore = answersB.filter((a) => a.correct).length;
  // Luật chống gian lận: hệ số trận thứ 2 của cặp, đối thủ không chơi, tài khoản mới
  const rw = computeFriendRoomRewards(room, winner);
  const { chLpDelta, oppLpDelta, chMilk, oppMilk } = rw;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const applyPlayerUpdate = async (player, lpDelta, milk, winCounts) => {
      const p = await ensureArenaProfile(player.userId, conn);
      await conn.execute(
        'SELECT tickets, lp, wins_this_week FROM arena_profiles WHERE user_id = ? FOR UPDATE',
        [player.userId]
      );
      // Vé đã trừ ngay khi phòng bắt đầu; lúc forfeit không trừ lại và không hoàn vé
      const ticketCost = 0;
      const winInc = (winCounts && room.hasTicket) ? 1 : 0;
      const newLp = Math.max(0, p.lp + lpDelta);
      const newTier = getTierFromLp(newLp);
      const newTickets = Math.max(0, p.tickets - ticketCost);
      const newWins = p.winsThisWeek + winInc;

      await conn.execute(
        `UPDATE arena_profiles
         SET tickets = GREATEST(0, tickets - ?),
             lp = GREATEST(0, lp + ?),
             tier = ?,
             wins_this_week = wins_this_week + ?
         WHERE user_id = ?`,
        [ticketCost, lpDelta, newTier, winInc, player.userId]
      );

      if (milk > 0) {
        // Sữa ghi qua grantMilkLedger: ledger (chống trùng) + total_xp, khớp getWallet (P0)
        await grantMilkLedger(player.userId, milk, 'arena_match', `${room.roomId}:${player.userId}`, conn);
      }

      return {
        userId: player.userId,
        tickets: newTickets,
        lp: newLp,
        tier: newTier,
        tierInfo: ARENA_CONFIG.TIERS[newTier],
        winsThisWeek: newWins,
        claimedWeeklyChests: p.claimedWeeklyChests,
        seasonId: p.seasonId,
      };
    };

    const chProfile = await applyPlayerUpdate(room.challenger, chLpDelta, chMilk, rw.chWinCounts);
    const oppProfile = await applyPlayerUpdate(room.opponent, oppLpDelta, oppMilk, rw.oppWinCounts);

    const [matchInsert] = await conn.execute(
      `INSERT INTO arena_matches
         (challenger_id, opponent_id, is_bot, has_ticket, winner, challenger_score, opponent_score,
          challenger_lp_delta, opponent_lp_delta, reward_milk, season_id, friend_room_id, battle_log)
       VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        room.challenger.userId,
        room.opponent.userId,
        room.hasTicket ? 1 : 0,
        winner,
        chScore,
        oppScore,
        chLpDelta,
        oppLpDelta,
        chMilk,
        chProfile.seasonId || 'season_1',
        room.roomId,
        JSON.stringify(battleResult.log),
      ]
    );

    await conn.commit();

    room.status = 'completed';
    bumpRoom(room);
    room.result = {
      matchId: matchInsert.insertId,
      winner,
      challengerScore: chScore,
      opponentScore: oppScore,
      challengerLpDelta: chLpDelta,
      opponentLpDelta: oppLpDelta,
      challengerRewardMilk: chMilk,
      opponentRewardMilk: oppMilk,
      hasTicket: room.hasTicket,
      rewardRatio: room.hasTicket ? (room.rewardRatio ?? 1) : 0,
      rewardNotes: rw.notes,
      battleResult,
      challengerProfile: chProfile,
      opponentProfile: oppProfile,
    };

    return {
      waitingOpponent: false,
      ...getFriendRoomState(roomId, userId),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Truy cập raw room trong RAM (chỉ dùng cho server/realtime/friend-room.js).
 */
export function getFriendRoomRaw(roomId) {
  return arenaFriendRooms.get(roomId) || null;
}

/**
 * Kiểm tra userId đã trả lời câu `questionIndex` trong phòng chưa (chống chấm 2 lần).
 */
export function hasAnsweredFriendRoomQuestion(roomId, userId, questionIndex) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) return false;
  const uid = Number(userId);
  const sideObj = Number(room.challenger.userId) === uid
    ? room.challenger
    : Number(room.opponent.userId) === uid
      ? room.opponent
      : null;
  if (!sideObj) return false;
  const idx = Number(questionIndex);
  return Array.isArray(sideObj.answers) && sideObj.answers[idx] !== undefined;
}

/**
 * Chốt trận đấu 2 người bằng toàn bộ đáp án thật đã chấm trên server (chỉ thưởng 1 lần).
 */
export async function finalizeFriendRoomMatch(roomId, db = pool) {
  const room = arenaFriendRooms.get(roomId);
  if (!room) throw new Error('Phòng đấu không tồn tại hoặc đã hết hạn.');
  if (room.status === 'completed' && room.result) {
    return room.result;
  }
  const chId = Number(room.challenger.userId);
  const oppId = Number(room.opponent.userId);
  const chAnswers = Array.isArray(room.challenger.answers) ? room.challenger.answers : [];
  const chTimes = Array.isArray(room.challenger.times) ? room.challenger.times : [];
  const oppAnswers = Array.isArray(room.opponent.answers) ? room.opponent.answers : [];
  const oppTimes = Array.isArray(room.opponent.times) ? room.opponent.times : [];

  await submitFriendRoomAnswers(roomId, chId, { answers: chAnswers, times: chTimes }, db);
  const finalState = await submitFriendRoomAnswers(roomId, oppId, { answers: oppAnswers, times: oppTimes }, db);
  return finalState.result;
}

/**
 * Job lúc khởi động server:
 * Hoàn vé cho các dòng ledger 'arena_friend_room_start' trong 30 phút gần nhất
 * nhưng chưa có bản ghi arena_matches tương ứng (do server restart giữa trận).
 */
export async function refundOrphanedFriendRoomTickets(db = pool) {
  let refunded = 0;
  try {
    const [rows] = await db.execute(
      `SELECT user_id, ref_id
       FROM wallet_ledger
       WHERE currency = 'arena_ticket'
         AND amount = -1
         AND reason = 'arena_friend_room_start'
         AND created_at >= DATE_SUB(NOW(), INTERVAL 30 MINUTE)`
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      console.log('[arena-startup] Hoàn vé phòng treo: 0 vé');
      return 0;
    }

    for (const row of rows) {
      const refId = String(row.ref_id || '');
      const sepIdx = refId.lastIndexOf(':');
      if (sepIdx <= 0) continue;
      const roomId = refId.slice(0, sepIdx);
      const userId = Number(row.user_id);
      if (!roomId || !Number.isInteger(userId) || userId <= 0) continue;
      if (arenaFriendRooms.has(roomId)) continue;

      const [[matchRow]] = await db.execute(
        'SELECT id FROM arena_matches WHERE friend_room_id = ? LIMIT 1',
        [roomId]
      );
      if (matchRow) continue;

      const refundRef = `refund:${roomId}:${userId}`;
      const [ins] = await db.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'arena_ticket', 1, 'arena_room_refund', ?)`,
        [userId, refundRef]
      );
      if (ins?.affectedRows > 0) {
        await db.execute(
          'UPDATE arena_profiles SET tickets = tickets + 1 WHERE user_id = ?',
          [userId]
        );
        refunded += 1;
      }
    }
    console.log(`[arena-startup] Hoàn vé phòng treo: ${refunded} vé`);
    return refunded;
  } catch (err) {
    console.warn('[arena-startup] refundOrphanedFriendRoomTickets warning:', err?.message || err);
    return refunded;
  }
}
