// ============================================================
// Cowdi English — Bảng Thách đấu 3 Đối thủ Ngẫu nhiên (kiểu OMG3Q)
// Tài liệu: docs/02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md
// Nguyên tắc:
// - Server là nguồn sự thật: lưu bộ 3 đối thủ + số lượt làm mới/ngày VN trong DB
// - F5 tải lại trang KHÔNG đổi đối thủ; làm mới tối đa 5 lần/ngày (khoá FOR UPDATE)
// - Không dùng ORDER BY RAND() toàn bảng; chọn 3 tầng cân bằng + AI filler nếu thiếu
// - Chống rò rỉ PII (AT-11): tuyệt đối không trả users.display_name, email, wallet
// ============================================================

import pool from '../config/database.js';
import { ARENA_CONFIG, PET_BATTLE_DATA } from '../../shared/game-config.js';
import { computePowerScore, computeStats, resolveSnapshot } from '../../shared/battle-engine.js';
import { vnDayStartSec } from './arena-anti-abuse.js';
import { ensureArenaProfile, generateAiBotOpponent, getTierFromLp } from './arena-manager.js';
import { loadUserPetSnapshotFromDb } from './arena-match-service.js';
import { resolveUserDisplayName } from './friends-manager.js';

const BOARD_CFG = ARENA_CONFIG.CHALLENGE_BOARD;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getVnDateString(nowMs = Date.now()) {
  const d = new Date(Number(nowMs) + VN_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeDateStr(val) {
  if (!val) return null;
  if (typeof val === 'string') return val.slice(0, 10);
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function parseJsonSafe(raw, fallback) {
  if (raw == null) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function fisherYatesShuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function extractValidPetForBoard(rawPetData) {
  const pd = parseJsonSafe(rawPetData, null);
  if (!pd || typeof pd !== 'object') return null;
  const collection = pd.collection && typeof pd.collection === 'object' ? pd.collection : null;
  let active = null;
  if (collection) {
    if (pd.activePetId && collection[pd.activePetId]) active = collection[pd.activePetId];
    else {
      const firstKey = Object.keys(collection)[0];
      if (firstKey) active = collection[firstKey];
    }
  } else if (pd.activePet) {
    active = pd.activePet;
  }
  if (!active || !active.speciesId) return null;

  const speciesId = PET_BATTLE_DATA[active.speciesId] ? active.speciesId : 'cowdi';
  const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.cowdi;
  const sk = active.skills || {};
  const snap = resolveSnapshot({
    speciesId,
    evolution: Math.max(0, Math.min(4, Number(active.evolution) || 0)),
    skills: {
      listening: Number(sk.listening ?? sk.perception ?? 0) || 0,
      speaking: Number(sk.speaking ?? sk.speech ?? 0) || 0,
      reading: Number(sk.reading ?? sk.intelligence ?? 0) || 0,
      writing: Number(sk.writing ?? sk.creativity ?? 0) || 0,
    },
    element: reg?.element || active.element,
    group: reg?.group || active.group,
    rarity: reg?.rarity || active.rarity,
  });

  return {
    petData: pd,
    petSnapshot: snap,
    cosmetics: active.cosmetics && typeof active.cosmetics === 'object' ? active.cosmetics : {},
  };
}

let boardSchemaEnsured = false;

export async function ensureChallengeBoardSchema(db = pool) {
  if (boardSchemaEnsured && db === pool) return;
  try {
    await db.execute(
      `CREATE TABLE IF NOT EXISTS arena_challenge_boards (
         user_id           INT UNSIGNED NOT NULL PRIMARY KEY,
         refresh_date      DATE NOT NULL,
         refresh_count     TINYINT UNSIGNED NOT NULL DEFAULT 0,
         refresh_refill_at BIGINT UNSIGNED DEFAULT NULL,
         slots_json        MEDIUMTEXT NOT NULL,
         needs_refresh     TINYINT(1) NOT NULL DEFAULT 0,
         updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
         KEY idx_arena_board_date (refresh_date)
       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'arena_challenge_boards'
          AND COLUMN_NAME = 'refresh_refill_at'`
    );
    if (Array.isArray(cols) && cols.length === 0) {
      await db.execute(
        'ALTER TABLE arena_challenge_boards ADD COLUMN refresh_refill_at BIGINT UNSIGNED DEFAULT NULL'
      );
    }
    if (db === pool) boardSchemaEnsured = true;
  } catch (err) {
    if (db === pool) {
      console.warn('[arena-board] ensureChallengeBoardSchema warning:', err.message);
    }
  }
}

/**
 * Tải số trận có thưởng hôm nay (2 chiều) của userId với mọi đối thủ.
 */
async function loadDailyOpponentCountsMap(userId, nowMs, db) {
  const dayStart = vnDayStartSec(nowMs);
  const [rows] = await db.execute(
    `SELECT IF(challenger_id = ?, opponent_id, challenger_id) AS other_id, COUNT(*) AS total
       FROM arena_matches
      WHERE (challenger_id = ? OR opponent_id = ?)
        AND opponent_id IS NOT NULL
        AND has_ticket = 1
        AND status != 'abandoned'
        AND UNIX_TIMESTAMP(created_at) >= ?
      GROUP BY other_id`,
    [userId, userId, userId, dayStart]
  );
  const map = new Map();
  for (const r of rows || []) {
    const oid = Number(r.other_id);
    if (oid > 0) map.set(oid, Number(r.total || 0));
  }
  return map;
}

const DIGITAL_TWIN_POOL = [
  { speciesId: 'foxie',  title: 'Bản sao số · Cáo Lửa' },
  { speciesId: 'pingu',  title: 'Bản sao số · Cánh Cụt' },
  { speciesId: 'leafy',  title: 'Bản sao số · Rùa Lá' },
  { speciesId: 'bamboo', title: 'Bản sao số · Gấu Trúc' },
  { speciesId: 'sprout', title: 'Bản sao số · Mầm Xanh' },
  { speciesId: 'radish', title: 'Bản sao số · Củ Cải' },
  { speciesId: 'leo',    title: 'Bản sao số · Sư Tử Vàng' },
  { speciesId: 'draco',  title: 'Bản sao số · Rồng Lửa' },
  { speciesId: 'flippy', title: 'Bản sao số · Cá Heo' },
  { speciesId: 'storm',  title: 'Bản sao số · Lôi Thần' },
  { speciesId: 'shadow', title: 'Bản sao số · Hắc Ám' },
  { speciesId: 'prisma', title: 'Bản sao số · Kỳ Lân' },
];

/**
 * Sinh 3 Bản sao số AI cân bằng theo sức mạnh & LP của người chơi (không truy vấn người dùng thật từ CSDL).
 * Sắp tăng dần từ trái sang phải: Vừa sức → Ngang tài → Thử thách.
 */
function generateDigitalTwinAiSlots(myPetSnap, myLp, { excludeNames = [], slotsTarget = 3, dailyLimit = 2 } = {}) {
  const userEvo = Math.max(0, Math.min(4, Number(myPetSnap?.evolution) || 0));
  const sk = myPetSnap?.skills || {};
  const avgSkill = Math.max(
    8,
    Math.round(((Number(sk.listening) || 10) + (Number(sk.speaking) || 10) + (Number(sk.reading) || 10) + (Number(sk.writing) || 10)) / 4)
  );

  const excludeSet = new Set(excludeNames || []);
  let poolCandidates = DIGITAL_TWIN_POOL.filter((item) => !excludeSet.has(item.title));
  if (poolCandidates.length < slotsTarget) {
    poolCandidates = [...DIGITAL_TWIN_POOL];
  }
  const chosen = fisherYatesShuffle(poolCandidates).slice(0, slotsTarget);

  // 3 bậc sức mạnh: Vừa sức (0.9x) · Ngang tài (1.0x) · Thử thách (1.15x)
  const tiersDelta = [
    { skillMult: 0.90, evoDelta: 0, lpDelta: -40 },
    { skillMult: 1.00, evoDelta: 0, lpDelta: 0 },
    { skillMult: 1.15, evoDelta: userEvo < 4 ? 1 : 0, lpDelta: 60 },
  ];

  const slots = chosen.map((item, idx) => {
    const cfg = tiersDelta[idx] || tiersDelta[1];
    const speciesId = PET_BATTLE_DATA[item.speciesId] ? item.speciesId : 'foxie';
    const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.cowdi;
    const evo = Math.max(0, Math.min(4, userEvo + cfg.evoDelta));
    const skVal = Math.max(5, Math.round(avgSkill * cfg.skillMult));
    const oppLp = Math.max(0, Math.round(myLp + cfg.lpDelta));
    const snap = resolveSnapshot({
      speciesId,
      evolution: evo,
      skills: { listening: skVal, speaking: skVal, reading: skVal, writing: skVal },
      element: reg.element,
      group: reg.group,
      rarity: reg.rarity,
    });

    return {
      opponentId: null,
      isAiFiller: true,
      isDigitalTwin: true,
      isFriend: false,
      displayName: item.title,
      lp: oppLp,
      tier: getTierFromLp(oppLp),
      petSnapshot: snap,
      stats: computeStats(snap),
      powerScore: computePowerScore(snap),
      cosmetics: {},
      dailyMatchesPlayed: 0,
      dailyMatchesLimit: dailyLimit,
    };
  });

  slots.sort((a, b) => (a.powerScore - b.powerScore) || (a.lp - b.lp));
  return slots.map((s, idx) => ({ slotIndex: idx, ...s }));
}

/**
 * Chọn 3 đối thủ phân biệt.
 * - SOURCE === 'digital_twin_ai' (mặc định): 100% Bản sao số AI cân bằng, không đọc người dùng thật từ CSDL.
 * - SOURCE === 'database': chiến lược 3 tầng từ CSDL + AI filler.
 */
export async function generateChallengeBoardSlots(
  userId,
  { petInstanceId = null, excludeIds = [], excludeNames = [], nowMs = Date.now(), source = BOARD_CFG.SOURCE } = {},
  db = pool
) {
  const uid = Number(userId);
  const slotsTarget = BOARD_CFG.SLOTS || 3;
  const dailyLimit = ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT || 2;

  if (source === 'digital_twin_ai') {
    const [profile, myPetSnap] = await Promise.all([
      ensureArenaProfile(uid, db),
      loadUserPetSnapshotFromDb(uid, petInstanceId, db),
    ]);
    return generateDigitalTwinAiSlots(myPetSnap, Number(profile?.lp || 0), {
      excludeNames,
      slotsTarget,
      dailyLimit,
    });
  }

  const lpWindow = BOARD_CFG.LP_WINDOW || 150;
  const lpFallback = BOARD_CFG.LP_WINDOW_FALLBACK || 300;
  const maxStageDiff = BOARD_CFG.MAX_STAGE_DIFF ?? 1;
  const poolLimit = BOARD_CFG.CANDIDATE_POOL_LIMIT || 60;

  const [profile, myPetSnap, relRes, dailyCounts] = await Promise.all([
    ensureArenaProfile(uid, db),
    loadUserPetSnapshotFromDb(uid, petInstanceId, db),
    db.execute(
      `SELECT IF(user_low = ?, user_high, user_low) AS other_id, status
         FROM friendships
        WHERE user_low = ? OR user_high = ?`,
      [uid, uid, uid]
    ).catch(() => [[]]),
    loadDailyOpponentCountsMap(uid, nowMs, db).catch(() => new Map()),
  ]);

  const myLp = Number(profile?.lp || 0);
  const myEvo = Math.max(0, Number(myPetSnap?.evolution) || 0);

  const blockedSet = new Set();
  const friendSet = new Set();
  for (const r of (relRes?.[0] || [])) {
    const oid = Number(r.other_id);
    if (r.status === 'blocked') blockedSet.add(oid);
    else if (r.status === 'accepted') friendSet.add(oid);
  }

  // Đọc tối đa poolLimit ứng viên từ CSDL (sắp gần LP của mình, không dùng ORDER BY RAND() toàn bảng)
  // Tuyệt đối không SELECT users.display_name / email / avatar_url (AT-11)
  const [rawCandidates] = await db.execute(
    `SELECT u.id AS user_id, u.nickname,
            up.nickname AS progress_nickname, up.pet_data,
            COALESCE(ap.lp, 0) AS lp, COALESCE(ap.tier, 'bronze') AS tier
       FROM users u
       JOIN user_progress up ON up.user_id = u.id
       LEFT JOIN arena_profiles ap ON ap.user_id = u.id
      WHERE u.id != ?
        AND up.pet_data IS NOT NULL
      ORDER BY ABS(COALESCE(ap.lp, 0) - ?) ASC
      LIMIT ${poolLimit}`,
    [uid, myLp]
  );

  // Hard Filter
  const validPool = [];
  for (const row of rawCandidates || []) {
    const oppId = Number(row.user_id);
    if (!oppId || oppId === uid) continue;
    if (blockedSet.has(oppId)) continue;
    const playedToday = dailyCounts.get(oppId) || 0;
    if (playedToday >= dailyLimit) continue;

    const parsedPet = extractValidPetForBoard(row.pet_data);
    if (!parsedPet) continue;

    const oppLp = Number(row.lp || 0);
    const oppTier = row.tier || getTierFromLp(oppLp);
    const oppEvo = Math.max(0, Number(parsedPet.petSnapshot.evolution) || 0);
    const displayName = resolveUserDisplayName({
      petData: parsedPet.petData,
      userNickname: row.nickname,
      progressNickname: row.progress_nickname,
    });

    validPool.push({
      opponentId: oppId,
      isAiFiller: false,
      isFriend: friendSet.has(oppId),
      displayName,
      lp: oppLp,
      tier: oppTier,
      petSnapshot: parsedPet.petSnapshot,
      stats: computeStats(parsedPet.petSnapshot),
      powerScore: computePowerScore(parsedPet.petSnapshot),
      cosmetics: parsedPet.cosmetics,
      dailyMatchesPlayed: playedToday,
      dailyMatchesLimit: dailyLimit,
      _lpDiff: Math.abs(oppLp - myLp),
      _evoDiff: Math.abs(oppEvo - myEvo),
    });
  }

  const excludeSet = new Set((excludeIds || []).map(Number).filter((n) => n > 0));
  const picked = [];
  const pickedIds = new Set();

  const pickFromBucket = (predicate, honorExclude) => {
    if (picked.length >= slotsTarget) return;
    const matching = validPool.filter((c) => {
      if (pickedIds.has(c.opponentId)) return false;
      if (honorExclude && excludeSet.has(c.opponentId)) return false;
      return predicate(c);
    });
    for (const c of fisherYatesShuffle(matching)) {
      if (picked.length >= slotsTarget) break;
      picked.push(c);
      pickedIds.add(c.opponentId);
    }
  };

  // Tầng 1: Chuẩn cân bằng (tránh trùng 3 người bảng trước)
  pickFromBucket((c) => c._lpDiff <= lpWindow && c._evoDiff <= maxStageDiff, true);
  // Tầng 2a: Nới LP ±300 (tránh trùng)
  pickFromBucket((c) => c._lpDiff <= lpFallback, true);
  // Tầng 2b: Bỏ lọc LP/evo (tránh trùng)
  pickFromBucket(() => true, true);
  // Tầng 2c: Nếu toàn CSDL < 6 người hợp lệ, mới cho phép lặp lại ứng viên bảng trước
  pickFromBucket((c) => c._lpDiff <= lpWindow && c._evoDiff <= maxStageDiff, false);
  pickFromBucket(() => true, false);

  // Tầng 3: Bù bằng AI Filler nếu CSDL vẫn < 3 người hợp lệ
  const usedAiNames = new Set();
  while (picked.length < slotsTarget) {
    const ai = generateAiBotOpponent(myPetSnap, myLp);
    let aiName = ai.displayName || 'Đối thủ AI';
    if (usedAiNames.has(aiName)) aiName = `${aiName} #${picked.length + 1}`;
    usedAiNames.add(aiName);
    const snap = resolveSnapshot(ai.petSnapshot);
    picked.push({
      opponentId: null,
      isAiFiller: true,
      isFriend: false,
      displayName: aiName,
      lp: Number(ai.lp || myLp),
      tier: ai.tier || getTierFromLp(ai.lp || myLp),
      petSnapshot: snap,
      stats: computeStats(snap),
      powerScore: computePowerScore(snap),
      cosmetics: {},
      dailyMatchesPlayed: 0,
      dailyMatchesLimit: dailyLimit,
    });
  }

  // Sắp tăng dần theo powerScore / LP từ trái sang phải (Vừa sức → Ngang tài → Thử thách)
  picked.sort((a, b) => (a.powerScore - b.powerScore) || (a.lp - b.lp));

  return picked.map((slot, idx) => ({
    slotIndex: idx,
    opponentId: slot.opponentId,
    isAiFiller: Boolean(slot.isAiFiller),
    isFriend: Boolean(slot.isFriend),
    displayName: slot.displayName,
    lp: slot.lp,
    tier: slot.tier,
    petSnapshot: slot.petSnapshot,
    stats: slot.stats,
    powerScore: slot.powerScore,
    cosmetics: slot.cosmetics || {},
    dailyMatchesPlayed: slot.dailyMatchesPlayed || 0,
    dailyMatchesLimit: dailyLimit,
  }));
}

function computeRefreshState(row, todayVn, nowMs = Date.now()) {
  const maxCharges = BOARD_CFG.DAILY_REFRESH_LIMIT || 5;
  const regenMinutes = BOARD_CFG.REFRESH_REGEN_MINUTES || 30;
  const regenMs = regenMinutes * 60 * 1000;

  if (!row) {
    return {
      used: 0,
      remaining: maxCharges,
      refillAtMs: null,
      nextRefillAtMs: null,
      nextRefillInSec: 0,
      regenMinutes,
    };
  }

  let used = Math.max(0, Math.min(maxCharges, Number(row.refresh_count || 0)));
  const rawAnchor = row.refresh_refill_at != null ? Number(row.refresh_refill_at) : 0;
  const rowDate = normalizeDateStr(row.refresh_date);

  // Dữ liệu cũ trước khi có cột refresh_refill_at: sang ngày mới thì hồi đủ
  if (used > 0 && rawAnchor <= 0 && rowDate && rowDate !== todayVn) {
    used = 0;
  }

  if (used === 0) {
    return {
      used: 0,
      remaining: maxCharges,
      refillAtMs: null,
      nextRefillAtMs: null,
      nextRefillInSec: 0,
      regenMinutes,
    };
  }

  const anchor = rawAnchor > 0 ? rawAnchor : nowMs;
  const elapsed = Math.max(0, nowMs - anchor);
  const recovered = Math.floor(elapsed / regenMs);
  const nextUsed = Math.max(0, used - recovered);

  if (nextUsed === 0) {
    return {
      used: 0,
      remaining: maxCharges,
      refillAtMs: null,
      nextRefillAtMs: null,
      nextRefillInSec: 0,
      regenMinutes,
    };
  }

  const nextAnchor = anchor + recovered * regenMs;
  const nextRefillAtMs = nextAnchor + regenMs;
  const nextRefillInSec = Math.max(1, Math.ceil((nextRefillAtMs - nowMs) / 1000));

  return {
    used: nextUsed,
    remaining: Math.max(0, maxCharges - nextUsed),
    refillAtMs: nextAnchor,
    nextRefillAtMs,
    nextRefillInSec,
    regenMinutes,
  };
}

function formatCountdownMmSs(totalSec) {
  const s = Math.max(0, Math.ceil(Number(totalSec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatBoardResponse({ refreshDate, refreshCount, slots, nextRefillAtMs = null, nextRefillInSec = 0, regenMinutes = BOARD_CFG.REFRESH_REGEN_MINUTES || 30 }) {
  const dailyLimit = BOARD_CFG.DAILY_REFRESH_LIMIT || 5;
  const used = Math.max(0, Number(refreshCount || 0));
  return {
    refreshDate,
    refreshCount: used,
    dailyRefreshLimit: dailyLimit,
    refreshesRemaining: Math.max(0, dailyLimit - used),
    regenMinutes,
    nextRefillAt: nextRefillAtMs,
    nextRefillInSec,
    rewardMode: BOARD_CFG.REWARD_MODE || 'bot',
    slots,
  };
}

/**
 * Lấy bảng 3 đối thủ hiện tại của user (F5 không đổi).
 * Chỉ sinh mới khi: chưa có bảng, sang ngày VN mới, hoặc needs_refresh=1.
 * Lượt Làm mới tự hồi +1 mỗi 30 phút (tối đa 5 lượt).
 */
export async function getOrInitChallengeBoard(userId, { petInstanceId = null, nowMs = Date.now(), source = BOARD_CFG.SOURCE } = {}, db = pool) {
  await ensureChallengeBoardSchema(db);
  const uid = Number(userId);
  const todayVn = getVnDateString(nowMs);

  const [[existing]] = await db.execute(
    `SELECT user_id, refresh_date, refresh_count, refresh_refill_at, slots_json, needs_refresh
       FROM arena_challenge_boards
      WHERE user_id = ?`,
    [uid]
  );

  const existingDate = normalizeDateStr(existing?.refresh_date);
  const isSameDay = existingDate === todayVn;
  const existingSlots = parseJsonSafe(existing?.slots_json, null);
  const refreshState = computeRefreshState(existing, todayVn, nowMs);
  const hasLegacyDbUser = source === 'digital_twin_ai'
    && Array.isArray(existingSlots)
    && existingSlots.some((s) => s && s.opponentId != null);
  const hasOnlyAiFromPrevMode = source === 'database'
    && Array.isArray(existingSlots)
    && existingSlots.length > 0
    && existingSlots.every((s) => s && s.isAiFiller && s.isDigitalTwin);

  if (existing && isSameDay && !existing.needs_refresh && !hasLegacyDbUser && !hasOnlyAiFromPrevMode && Array.isArray(existingSlots) && existingSlots.length === (BOARD_CFG.SLOTS || 3)) {
    // Nếu có lượt vừa tự hồi thì đồng bộ lại refresh_count / refresh_refill_at trong DB
    if (refreshState.used !== Number(existing.refresh_count || 0) || (refreshState.refillAtMs !== (existing.refresh_refill_at != null ? Number(existing.refresh_refill_at) : null))) {
      await db.execute(
        'UPDATE arena_challenge_boards SET refresh_count = ?, refresh_refill_at = ? WHERE user_id = ?',
        [refreshState.used, refreshState.refillAtMs, uid]
      ).catch(() => {});
    }
    // Cập nhật lại số trận hôm nay thực tế cho 3 thẻ đang lưu
    const dailyCounts = source === 'digital_twin_ai'
      ? new Map()
      : await loadDailyOpponentCountsMap(uid, nowMs, db).catch(() => new Map());
    const enriched = existingSlots.map((s) => ({
      ...s,
      dailyMatchesPlayed: s.opponentId ? (dailyCounts.get(Number(s.opponentId)) || 0) : 0,
    }));
    return formatBoardResponse({
      refreshDate: todayVn,
      refreshCount: refreshState.used,
      nextRefillAtMs: refreshState.nextRefillAtMs,
      nextRefillInSec: refreshState.nextRefillInSec,
      regenMinutes: refreshState.regenMinutes,
      slots: enriched,
    });
  }

  const prevIds = Array.isArray(existingSlots)
    ? existingSlots.map((s) => Number(s.opponentId)).filter((n) => n > 0)
    : [];
  const prevNames = Array.isArray(existingSlots)
    ? existingSlots.map((s) => s?.displayName).filter(Boolean)
    : [];
  const freshSlots = await generateChallengeBoardSlots(uid, { petInstanceId, excludeIds: prevIds, excludeNames: prevNames, nowMs, source }, db);

  await db.execute(
    `INSERT INTO arena_challenge_boards (user_id, refresh_date, refresh_count, refresh_refill_at, slots_json, needs_refresh)
     VALUES (?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE
       refresh_date = VALUES(refresh_date),
       refresh_count = VALUES(refresh_count),
       refresh_refill_at = VALUES(refresh_refill_at),
       slots_json = VALUES(slots_json),
       needs_refresh = 0`,
    [uid, todayVn, refreshState.used, refreshState.refillAtMs, JSON.stringify(freshSlots)]
  );

  return formatBoardResponse({
    refreshDate: todayVn,
    refreshCount: refreshState.used,
    nextRefillAtMs: refreshState.nextRefillAtMs,
    nextRefillInSec: refreshState.nextRefillInSec,
    regenMinutes: refreshState.regenMinutes,
    slots: freshSlots,
  });
}

/**
 * Làm mới thủ công Bảng 3 đối thủ — tích tối đa 5 lượt, tự hồi +1 lượt mỗi 30 phút.
 * Dùng transaction + SELECT ... FOR UPDATE để chống race condition khi bấm đúp.
 */
export async function refreshChallengeBoard(userId, { petInstanceId = null, nowMs = Date.now(), source = BOARD_CFG.SOURCE } = {}, db = pool) {
  await ensureChallengeBoardSchema(db);
  const uid = Number(userId);
  const todayVn = getVnDateString(nowMs);
  const dailyLimit = BOARD_CFG.DAILY_REFRESH_LIMIT || 5;
  const regenMinutes = BOARD_CFG.REFRESH_REGEN_MINUTES || 30;
  const regenMs = regenMinutes * 60 * 1000;

  const hasTx = typeof db.getConnection === 'function';
  const conn = hasTx ? await db.getConnection() : db;

  try {
    if (hasTx) await conn.beginTransaction();

    // Đảm bảo có dòng để FOR UPDATE khoá an toàn
    await conn.execute(
      `INSERT IGNORE INTO arena_challenge_boards (user_id, refresh_date, refresh_count, refresh_refill_at, slots_json, needs_refresh)
       VALUES (?, ?, 0, NULL, '[]', 0)`,
      [uid, todayVn]
    );

    const [[locked]] = await conn.execute(
      `SELECT user_id, refresh_date, refresh_count, refresh_refill_at, slots_json
         FROM arena_challenge_boards
        WHERE user_id = ?
        FOR UPDATE`,
      [uid]
    );

    const state = computeRefreshState(locked, todayVn, nowMs);

    if (state.remaining <= 0) {
      if (hasTx) await conn.rollback();
      const err = new Error(`Hết lượt làm mới (${dailyLimit}/${dailyLimit})! Tự hồi +1 lượt sau ${formatCountdownMmSs(state.nextRefillInSec)}.`);
      err.status = 400;
      err.code = 'daily_refresh_limit';
      err.nextRefillAt = state.nextRefillAtMs;
      err.nextRefillInSec = state.nextRefillInSec;
      throw err;
    }

    const oldSlots = parseJsonSafe(locked?.slots_json, []);
    const excludeIds = Array.isArray(oldSlots)
      ? oldSlots.map((s) => Number(s.opponentId)).filter((n) => n > 0)
      : [];
    const excludeNames = Array.isArray(oldSlots)
      ? oldSlots.map((s) => s?.displayName).filter(Boolean)
      : [];

    const freshSlots = await generateChallengeBoardSlots(uid, { petInstanceId, excludeIds, excludeNames, nowMs, source }, conn);
    const nextCount = state.used + 1;
    const nextAnchor = state.used === 0 ? nowMs : (state.refillAtMs || nowMs);
    const nextRefillAtMs = nextAnchor + regenMs;
    const nextRefillInSec = Math.max(1, Math.ceil((nextRefillAtMs - nowMs) / 1000));

    await conn.execute(
      `UPDATE arena_challenge_boards
          SET refresh_date = ?, refresh_count = ?, refresh_refill_at = ?, slots_json = ?, needs_refresh = 0
        WHERE user_id = ?`,
      [todayVn, nextCount, nextAnchor, JSON.stringify(freshSlots), uid]
    );

    if (hasTx) await conn.commit();

    return formatBoardResponse({
      refreshDate: todayVn,
      refreshCount: nextCount,
      nextRefillAtMs,
      nextRefillInSec,
      regenMinutes,
      slots: freshSlots,
    });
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

/**
 * Xác minh slot & opponentId mà client gửi lên có nằm đúng trong 3 thẻ đang lưu của userId không (chống IDOR).
 */
export async function validateBoardSelection(userId, { slotIndex, opponentId, nowMs = Date.now() } = {}, db = pool) {
  await ensureChallengeBoardSchema(db);
  const uid = Number(userId);
  const todayVn = getVnDateString(nowMs);

  const [[row]] = await db.execute(
    `SELECT refresh_date, slots_json, needs_refresh
       FROM arena_challenge_boards
      WHERE user_id = ?`,
    [uid]
  );

  const slots = parseJsonSafe(row?.slots_json, null);
  const isSameDay = normalizeDateStr(row?.refresh_date) === todayVn;

  if (!row || !isSameDay || row.needs_refresh || !Array.isArray(slots) || slots.length === 0) {
    const err = new Error('Bảng đối thủ đã thay đổi hoặc hết hạn. Vui lòng tải lại bảng!');
    err.status = 409;
    err.code = 'board_stale';
    throw err;
  }

  const idx = Number(slotIndex);
  const hasValidSlotIdx = Number.isInteger(idx) && idx >= 0 && idx < slots.length;
  const reqOppId = opponentId != null && opponentId !== '' ? Number(opponentId) : null;

  let matched = null;
  if (hasValidSlotIdx) {
    const cand = slots[idx];
    if (cand.isAiFiller) {
      if (reqOppId == null) matched = cand;
    } else if (reqOppId != null && Number(cand.opponentId) === reqOppId) {
      matched = cand;
    }
  } else if (reqOppId != null) {
    matched = slots.find((s) => !s.isAiFiller && Number(s.opponentId) === reqOppId) || null;
  }

  if (!matched) {
    const err = new Error('Đối thủ này không nằm trong 3 thẻ thách đấu hiện tại của bạn.');
    err.status = 403;
    err.code = 'invalid_board_opponent';
    throw err;
  }

  return matched;
}

/**
 * Đánh dấu bảng cần tự làm mới miễn phí sau khi hoàn tất 1 trận từ Bảng 3 đối thủ (Q2).
 * Không trừ vào 5 lượt làm mới/ngày.
 */
export async function markBoardNeedsAutoRefresh(userId, db = pool) {
  if (!BOARD_CFG.AUTO_REFRESH_AFTER_MATCH) return;
  await db.execute(
    'UPDATE arena_challenge_boards SET needs_refresh = 1 WHERE user_id = ?',
    [Number(userId)]
  ).catch(() => {});
}
