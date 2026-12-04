/**
 * Chống gian lận Đấu trường (trận 2 người thật: ghép ngẫu nhiên + mời bạn).
 *
 * Luật (ARENA_CONFIG.ANTI_ABUSE):
 *  - Cùng 1 cặp (A↔B, tính cả 2 chiều) chỉ ghép ngẫu nhiên lại sau PAIR_COOLDOWN_MS.
 *  - Tối đa PAIR_MAX_REWARDED_PER_DAY trận có thưởng/ngày và PAIR_MAX_REWARDED_PER_WEEK/tuần.
 *    Vượt mốc → vẫn đấu được nhưng thành giao hữu (0 LP, 0 Sữa, không tính rương).
 *  - Trận có thưởng thứ 2 trong ngày của cặp: LP & Sữa × SECOND_MATCH_RATIO.
 *  - Người thắng chỉ nhận thưởng thắng nếu đối thủ trả lời ≥ MIN_OPP_ANSWERED câu
 *    hoặc đúng ≥ MIN_OPP_CORRECT câu (chống "bỏ trận nhường thắng"). Người thua vẫn bị trừ LP.
 *  - Thắng tài khoản mới (< NEW_ACCOUNT_MIN_DAYS ngày hoặc < NEW_ACCOUNT_MIN_LESSONS bài):
 *    thưởng thắng tính như thắng bot (× NEW_ACCOUNT_RATIO).
 *  - 2 tài khoản cùng 1 thiết bị (deviceId) không có trận có thưởng với nhau.
 *  - KHÔNG chặn theo IP (cả lớp dùng chung wifi trường).
 *
 * Ngày/tuần tính theo giờ Việt Nam (UTC+7), so sánh bằng UNIX_TIMESTAMP nên
 * không phụ thuộc múi giờ của MySQL.
 */
import { ARENA_CONFIG } from '../../shared/game-config.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function antiAbuseConfig() {
  const c = ARENA_CONFIG.ANTI_ABUSE || {};
  return {
    PAIR_COOLDOWN_MS: Number(c.PAIR_COOLDOWN_MS ?? 600000),
    PAIR_MAX_REWARDED_PER_DAY: Number(c.PAIR_MAX_REWARDED_PER_DAY ?? ARENA_CONFIG.MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT ?? 2),
    PAIR_MAX_REWARDED_PER_WEEK: Number(c.PAIR_MAX_REWARDED_PER_WEEK ?? 6),
    SECOND_MATCH_RATIO: Number(c.SECOND_MATCH_RATIO ?? 0.5),
    MIN_OPP_ANSWERED: Number(c.MIN_OPP_ANSWERED ?? 5),
    MIN_OPP_CORRECT: Number(c.MIN_OPP_CORRECT ?? 3),
    NEW_ACCOUNT_MIN_DAYS: Number(c.NEW_ACCOUNT_MIN_DAYS ?? 3),
    NEW_ACCOUNT_MIN_LESSONS: Number(c.NEW_ACCOUNT_MIN_LESSONS ?? 3),
    NEW_ACCOUNT_RATIO: Number(c.NEW_ACCOUNT_RATIO ?? 0.5),
    SUSPICIOUS_MIN_MATCHES_PER_WEEK: Number(c.SUSPICIOUS_MIN_MATCHES_PER_WEEK ?? 10),
    SUSPICIOUS_WIN_SKEW: Number(c.SUSPICIOUS_WIN_SKEW ?? 0.8),
    ENABLED: ARENA_CONFIG.ENFORCE_DAILY_OPPONENT_LIMIT !== false,
  };
}

/** Mốc 00:00 hôm nay theo giờ VN (epoch giây). */
export function vnDayStartSec(nowMs = Date.now()) {
  const vn = nowMs + VN_OFFSET_MS;
  return Math.floor((vn - (vn % DAY_MS) - VN_OFFSET_MS) / 1000);
}

/** Mốc 00:00 thứ Hai tuần này theo giờ VN (epoch giây). */
export function vnWeekStartSec(nowMs = Date.now()) {
  const vn = nowMs + VN_OFFSET_MS;
  const dayStartVn = vn - (vn % DAY_MS);
  const dow = new Date(dayStartVn).getUTCDay(); // 0 = CN
  const sinceMonday = (dow + 6) % 7;
  return Math.floor((dayStartVn - sinceMonday * DAY_MS - VN_OFFSET_MS) / 1000);
}

function pairKey(a, b) {
  const x = Number(a);
  const y = Number(b);
  return x < y ? `${x}:${y}` : `${y}:${x}`;
}

function emptyStats() {
  return { rewardedToday: 0, rewardedWeek: 0, lastMatchAtMs: 0 };
}

/**
 * Tải thống kê cặp cho nhiều người cùng lúc (dùng trong vòng quét hàng đợi).
 * Trả Map<pairKey, {rewardedToday, rewardedWeek, lastMatchAtMs}>.
 */
export async function loadPairStatsForUsers(userIds, db, nowMs = Date.now()) {
  const out = new Map();
  const uids = [...new Set((userIds || []).map(Number).filter(Boolean))];
  if (uids.length < 2 || !db) return out;
  const ph = uids.map(() => '?').join(',');
  const dayStart = vnDayStartSec(nowMs);
  const weekStart = vnWeekStartSec(nowMs);
  const since = Math.min(dayStart, weekStart);
  const [rows] = await db.execute(
    `SELECT challenger_id, opponent_id,
            SUM(CASE WHEN has_ticket = 1 AND UNIX_TIMESTAMP(created_at) >= ? THEN 1 ELSE 0 END) AS rewarded_today,
            SUM(CASE WHEN is_bot = 0 AND has_ticket = 1 THEN 1 ELSE 0 END) AS rewarded_week,
            MAX(CASE WHEN is_bot = 0 THEN UNIX_TIMESTAMP(created_at) ELSE 0 END) AS last_at
     FROM arena_matches
     WHERE challenger_id IN (${ph}) AND opponent_id IN (${ph})
       AND UNIX_TIMESTAMP(created_at) >= ?
     GROUP BY challenger_id, opponent_id`,
    [dayStart, ...uids, ...uids, since]
  );
  for (const r of Array.isArray(rows) ? rows : []) {
    const k = pairKey(r.challenger_id, r.opponent_id);
    const cur = out.get(k) || emptyStats();
    cur.rewardedToday += Number(r.rewarded_today || 0);
    cur.rewardedWeek += Number(r.rewarded_week || 0);
    cur.lastMatchAtMs = Math.max(cur.lastMatchAtMs, Number(r.last_at || 0) * 1000);
    out.set(k, cur);
  }
  return out;
}

export function getPairStatsFromMap(map, a, b) {
  return map.get(pairKey(a, b)) || emptyStats();
}

/** Thống kê cho đúng 1 cặp A↔B (2 chiều). */
export async function getPairStats(a, b, db, nowMs = Date.now()) {
  const map = await loadPairStatsForUsers([a, b], db, nowMs);
  return getPairStatsFromMap(map, a, b);
}

/**
 * Quyết định trận sắp tạo giữa 2 người có được tính thưởng không.
 * @returns {{rewarded:boolean, ratio:number, reason:string|null, cooldownActive:boolean}}
 */
export function evaluatePair(stats, { sameDevice = false, nowMs = Date.now() } = {}) {
  const cfg = antiAbuseConfig();
  const s = stats || emptyStats();
  const cooldownActive = s.lastMatchAtMs > 0 && nowMs - s.lastMatchAtMs < cfg.PAIR_COOLDOWN_MS;
  if (!cfg.ENABLED) return { rewarded: true, ratio: 1, reason: null, cooldownActive: false };
  if (sameDevice) return { rewarded: false, ratio: 0, reason: 'same_device', cooldownActive };
  if (s.rewardedWeek >= cfg.PAIR_MAX_REWARDED_PER_WEEK) {
    return { rewarded: false, ratio: 0, reason: 'pair_week_limit', cooldownActive };
  }
  if (s.rewardedToday >= cfg.PAIR_MAX_REWARDED_PER_DAY) {
    return { rewarded: false, ratio: 0, reason: 'pair_day_limit', cooldownActive };
  }
  const ratio = s.rewardedToday >= 1 ? cfg.SECOND_MATCH_RATIO : 1;
  return { rewarded: true, ratio, reason: null, cooldownActive };
}

export const DOWNGRADE_MESSAGES = {
  same_device: 'Hai tài khoản đang dùng chung một thiết bị nên trận này là giao hữu (không tính LP/Sữa).',
  pair_day_limit: 'Hai bạn đã đấu đủ trận có thưởng với nhau hôm nay. Trận này là giao hữu (không tính LP/Sữa).',
  pair_week_limit: 'Hai bạn đã đấu đủ trận có thưởng với nhau tuần này. Trận này là giao hữu (không tính LP/Sữa).',
};

export function sameDevice(a, b) {
  const x = typeof a === 'string' ? a.trim() : '';
  const y = typeof b === 'string' ? b.trim() : '';
  return Boolean(x && y && x === y);
}

/** Làm sạch deviceId client gửi (uuid trong localStorage). */
export function sanitizeDeviceId(raw) {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(v) ? v : null;
}

/**
 * Số câu thực sự trả lời (bỏ câu hết giờ) và số câu đúng của 1 bên trong phòng.
 */
export function sideEngagement(side) {
  const answers = Array.isArray(side?.answers) ? side.answers : [];
  const choices = Array.isArray(side?.choices) ? side.choices : null;
  let answered = 0;
  let correct = 0;
  for (let i = 0; i < answers.length; i += 1) {
    if (answers[i] === undefined) continue;
    if (answers[i]) correct += 1;
    // choices[i] === -1: hết giờ / không chọn → không tính. Không có choices (nộp REST cũ) → tính.
    if (!(choices && Number.isInteger(choices[i]) && choices[i] < 0)) answered += 1;
  }
  return { answered, correct };
}

export function isEngagedOpponent(side) {
  const cfg = antiAbuseConfig();
  const { answered, correct } = sideEngagement(side);
  return answered >= cfg.MIN_OPP_ANSWERED || correct >= cfg.MIN_OPP_CORRECT;
}

/** Tài khoản mới: tạo < N ngày hoặc học < M bài. */
export function isNewAccount(player, nowMs = Date.now()) {
  const cfg = antiAbuseConfig();
  if (!player) return false;
  const createdMs = player.accountCreatedAt ? new Date(player.accountCreatedAt).getTime() : NaN;
  const young = Number.isFinite(createdMs) && nowMs - createdMs < cfg.NEW_ACCOUNT_MIN_DAYS * DAY_MS;
  const raw = player.lessonsCompleted;
  const lessons = raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
  const fewLessons = Number.isFinite(lessons) && lessons < cfg.NEW_ACCOUNT_MIN_LESSONS;
  return young || fewLessons;
}

/**
 * Tính LP / Sữa / có tính trận thắng (rương) cho phòng 2 người.
 * winner: 'challenger' | 'opponent' | 'draw'. Không bao giờ trả số âm cho Sữa.
 */
export function computeFriendRoomRewards(room, winner, { nowMs = Date.now() } = {}) {
  const res = {
    chLpDelta: 0, oppLpDelta: 0, chMilk: 0, oppMilk: 0,
    chWinCounts: false, oppWinCounts: false, notes: [],
  };
  const chScore = (room.challenger.answers || []).filter(Boolean).length;
  const oppScore = (room.opponent.answers || []).filter(Boolean).length;
  res.chScore = chScore;
  res.oppScore = oppScore;
  if (!room.hasTicket) return res;

  const cfg = antiAbuseConfig();
  const ratio = Number.isFinite(Number(room.rewardRatio)) ? Number(room.rewardRatio) : 1;
  const perCorrect = ARENA_CONFIG.REWARD_MILK.PER_CORRECT ?? 2;
  const LP = ARENA_CONFIG.LP;

  const sideReward = (selfScore, isWin, isDraw, loserSide) => {
    let lp = isWin ? LP.WIN : isDraw ? LP.DRAW : LP.LOSS;
    let milk = selfScore * perCorrect;
    let winCounts = false;
    if (isWin) {
      if (!isEngagedOpponent(loserSide)) {
        // Đối thủ gần như không chơi → không thưởng thắng (chỉ giữ Sữa câu đúng)
        lp = 0;
        res.notes.push('opponent_not_engaged');
      } else if (isNewAccount(loserSide, nowMs)) {
        lp = Math.round(LP.WIN * cfg.NEW_ACCOUNT_RATIO);
        milk += ARENA_CONFIG.REWARD_MILK_BOT?.WIN ?? 4;
        winCounts = true;
        res.notes.push('opponent_new_account');
      } else {
        milk += ARENA_CONFIG.REWARD_MILK.WIN;
        winCounts = true;
      }
    }
    if (ratio !== 1) {
      lp = Math.round(lp * ratio);
      milk = Math.floor(milk * ratio);
    }
    return { lp, milk: Math.max(0, milk), winCounts };
  };

  const ch = sideReward(chScore, winner === 'challenger', winner === 'draw', room.opponent);
  const opp = sideReward(oppScore, winner === 'opponent', winner === 'draw', room.challenger);
  res.chLpDelta = ch.lp;
  res.oppLpDelta = opp.lp;
  res.chMilk = ch.milk;
  res.oppMilk = opp.milk;
  res.chWinCounts = ch.winCounts;
  res.oppWinCounts = opp.winCounts;
  if (room.challenger.tier === 'bronze' && res.chLpDelta < 0) res.chLpDelta = 0;
  if (room.opponent.tier === 'bronze' && res.oppLpDelta < 0) res.oppLpDelta = 0;
  if (ratio !== 1) res.notes.push('second_pair_match');
  return res;
}

/**
 * Admin: các cặp đấu thật nghi vấn trong tuần này (giờ VN):
 * > SUSPICIOUS_MIN_MATCHES_PER_WEEK trận và 1 bên thắng ≥ SUSPICIOUS_WIN_SKEW số trận có kết quả.
 * Trả thêm các cặp gần ngưỡng (≥ 1/2 số trận) để admin theo dõi, đánh dấu `suspicious`.
 */
export async function listSuspiciousPairs(db, { nowMs = Date.now(), limit = 50 } = {}) {
  const cfg = antiAbuseConfig();
  const weekStart = vnWeekStartSec(nowMs);
  const [rows] = await db.execute(
    `SELECT LEAST(m.challenger_id, m.opponent_id) AS user_a,
            GREATEST(m.challenger_id, m.opponent_id) AS user_b,
            COUNT(*) AS total,
            SUM(CASE WHEN m.has_ticket = 1 THEN 1 ELSE 0 END) AS rewarded,
            SUM(CASE WHEN (m.winner = 'challenger' AND m.challenger_id = LEAST(m.challenger_id, m.opponent_id))
                       OR (m.winner = 'opponent' AND m.opponent_id = LEAST(m.challenger_id, m.opponent_id))
                     THEN 1 ELSE 0 END) AS wins_a,
            SUM(CASE WHEN (m.winner = 'challenger' AND m.challenger_id = GREATEST(m.challenger_id, m.opponent_id))
                       OR (m.winner = 'opponent' AND m.opponent_id = GREATEST(m.challenger_id, m.opponent_id))
                     THEN 1 ELSE 0 END) AS wins_b,
            SUM(CASE WHEN m.battle_log LIKE '%"forfeit"%' THEN 1 ELSE 0 END) AS forfeits,
            MAX(m.created_at) AS last_match_at
     FROM arena_matches m
     WHERE m.is_bot = 0 AND m.opponent_id IS NOT NULL
       AND UNIX_TIMESTAMP(m.created_at) >= ?
     GROUP BY user_a, user_b
     HAVING total >= ?
     ORDER BY total DESC
     LIMIT ${Math.max(1, Math.min(200, Number(limit) || 50))}`,
    [weekStart, Math.max(2, Math.ceil(cfg.SUSPICIOUS_MIN_MATCHES_PER_WEEK / 2))]
  );
  const ids = [...new Set((rows || []).flatMap((r) => [Number(r.user_a), Number(r.user_b)]))];
  const names = new Map();
  if (ids.length) {
    const [users] = await db.execute(
      `SELECT id, display_name, email FROM users WHERE id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    for (const u of users || []) names.set(Number(u.id), u.display_name || u.email || `#${u.id}`);
  }
  return (rows || []).map((r) => {
    const total = Number(r.total || 0);
    const winsA = Number(r.wins_a || 0);
    const winsB = Number(r.wins_b || 0);
    const decided = winsA + winsB;
    const skew = decided > 0 ? Math.max(winsA, winsB) / decided : 0;
    return {
      userA: { id: Number(r.user_a), name: names.get(Number(r.user_a)) || `#${r.user_a}` },
      userB: { id: Number(r.user_b), name: names.get(Number(r.user_b)) || `#${r.user_b}` },
      total,
      rewarded: Number(r.rewarded || 0),
      winsA,
      winsB,
      forfeits: Number(r.forfeits || 0),
      winSkew: Math.round(skew * 100) / 100,
      lastMatchAt: r.last_match_at,
      suspicious: total > cfg.SUSPICIOUS_MIN_MATCHES_PER_WEEK && skew >= cfg.SUSPICIOUS_WIN_SKEW,
    };
  });
}
