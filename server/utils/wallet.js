// ============================================================
// Cowdi English — Server Wallet & Ledger Service (Kinh tế v2)
// Quản lý Sữa, Gem, Đá, Mảnh đá nguyên tố qua wallet_ledger.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../config/database.js';
import { ECONOMY, GACHA_CONFIG } from '../../shared/game-config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedDir = path.resolve(__dirname, '../../shared');

// Tải danh sách bài học và unit hợp lệ để chống gian lận
let validLessonIdsSet = new Set();
let validUnitsList = [];
let validPathIdsSet = new Set();
const VALID_LEARNER_GROUPS = new Set(['beginner', 'intermediate', 'exam']);

try {
  const lessonIdsRaw = fs.readFileSync(path.join(sharedDir, 'lesson-ids.json'), 'utf8');
  validLessonIdsSet = new Set(JSON.parse(lessonIdsRaw));
  const unitsRaw = fs.readFileSync(path.join(sharedDir, 'units.json'), 'utf8');
  validUnitsList = JSON.parse(unitsRaw);
  for (const u of validUnitsList) {
    if (u.pathId) validPathIdsSet.add(u.pathId);
    if (Array.isArray(u.pathIds)) {
      for (const pid of u.pathIds) validPathIdsSet.add(pid);
    }
  }
} catch (err) {
  console.warn('[wallet] Could not load lesson-ids.json or units.json:', err.message);
}

export function isValidLessonId(lessonId) {
  if (typeof lessonId !== 'string') return false;
  return validLessonIdsSet.size === 0 || validLessonIdsSet.has(lessonId);
}

export function sanitizeLearnerGroup(val) {
  return typeof val === 'string' && VALID_LEARNER_GROUPS.has(val) ? val : null;
}

export function sanitizeActivePath(val) {
  return typeof val === 'string' && validPathIdsSet.has(val) ? val : null;
}

/**
 * Gộp lessonScores mới với lessonScores cũ trong DB:
 * - Chỉ giữ lessonId hợp lệ trong lesson-ids.json
 * - Giá trị làm tròn nguyên và kẹp [0, 100]
 * - Lấy MAX theo từng khoá để client cũ không bao giờ làm tụt điểm.
 */
export function mergeLessonScores(existingScores = {}, incomingScores = {}, validIds = validLessonIdsSet) {
  const merged = {};
  const apply = (src) => {
    if (!src || typeof src !== 'object') return;
    for (const [k, raw] of Object.entries(src)) {
      if (validIds && validIds.size > 0 && !validIds.has(k)) continue;
      const n = Number(raw);
      if (!Number.isFinite(n)) continue;
      const clamped = Math.max(0, Math.min(100, Math.round(n)));
      if (merged[k] === undefined || clamped > merged[k]) {
        merged[k] = clamped;
      }
    }
  };
  apply(existingScores);
  apply(incomingScores);
  return merged;
}

/**
 * Trả về chuỗi định danh tuần ISO (YYYY-Www) để tính hạn mức theo tuần (reset 00:00 thứ Hai).
 */
export function getIsoWeekString(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Lấy số dư ví hiện tại của người dùng: { milk, gem, stone, stone_shard }.
 * - milk = total_xp - (tổng số Sữa đã tiêu trong ledger)
 * - gem, stone, stone_shard = SUM(amount) trong wallet_ledger
 */
export async function getWallet(userId, db = pool) {
  const [[progressRow]] = await db.execute(
    'SELECT total_xp FROM user_progress WHERE user_id = ?',
    [userId]
  );
  const totalXp = progressRow ? Number(progressRow.total_xp || 0) : 0;

  const [ledgerRows] = await db.execute(
    `SELECT currency,
            SUM(CASE WHEN currency = 'milk' AND amount >= 0 THEN 0 ELSE amount END) AS total
     FROM wallet_ledger
     WHERE user_id = ?
     GROUP BY currency`,
    [userId]
  );

  const balances = {
    milk: 0,
    gem: 0,
    stone: 0,
    stone_shard: 0,
    gacha_ticket: 0,
  };

  let milkDelta = 0;
  for (const row of ledgerRows) {
    const curr = row.currency;
    const total = Number(row.total || 0);
    if (curr === 'milk') {
      milkDelta = total; // thường là số âm (các khoản tiêu và legacy_spent)
    } else if (curr in balances) {
      balances[curr] = Math.max(0, total);
    }
  }

  balances.milk = Math.max(0, totalXp + milkDelta);

  return balances;
}

/**
 * Cộng Sữa dương qua wallet_ledger (chống trùng theo uq_grant) và đồng bộ user_progress.total_xp
 * trong cùng transaction/connection.
 */
export async function grantMilkLedger(userId, amount, reason, refId, db = pool) {
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { inserted: false, amount: 0 };

  const [ins] = await db.execute(
    `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
     VALUES (?, 'milk', ?, ?, ?)`,
    [userId, amt, reason, refId]
  );
  const inserted = ins?.affectedRows === 1;
  if (inserted) {
    await db.execute(
      `INSERT INTO user_progress (user_id, total_xp, available_xp)
       VALUES (?, ?, 0)
       ON DUPLICATE KEY UPDATE total_xp = COALESCE(total_xp, 0) + VALUES(total_xp)`,
      [userId, amt]
    );
  }
  return { inserted, amount: inserted ? amt : 0 };
}

/**
 * Cấp Gem và Đá nguyên tố khi hoàn thành bài mới và theo unit (D2).
 * Chống cấp trùng lặp nhờ ràng buộc UNIQUE KEY uq_grant (user_id, currency, reason, ref_id).
 */
export async function grantLessonAndUnitRewards(userId, completedLessons = [], checkpointScores = {}, lessonScores = {}, db = pool) {
  if (!Array.isArray(completedLessons) || completedLessons.length === 0) {
    return getWallet(userId, db);
  }

  // 1. Lọc các bài học hợp lệ trong danh mục chính thức
  const validCompleted = completedLessons.filter((id) => validLessonIdsSet.has(id));
  const validCount = validCompleted.length;
  const completedSet = new Set(validCompleted);

  const gemMilestones = Math.floor(validCount / (ECONOMY.GEM_PER_NEW_LESSONS || 2));
  const stoneMilestones = Math.floor(validCount / (ECONOMY.STONE_PER_NEW_LESSONS || 10));

  // Ghi mốc Gem bài học
  for (let k = 1; k <= gemMilestones; k++) {
    await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gem', 1, 'lesson_milestone', ?)`,
      [userId, `gem:${k}`]
    );
  }

  // Ghi mốc Đá nguyên tố bài học
  for (let k = 1; k <= stoneMilestones; k++) {
    await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone', 1, 'lesson_milestone', ?)`,
      [userId, `stone:${k}`]
    );
  }

  // 2. Thưởng Gem theo unit (D2, D11, L6 — sửa H6 & H7)
  // Chỉ cấp khi: xong hết bài + qua kiểm tra unit thật (source === 'checkpoint' hoặc bản ghi cũ chưa có source).
  // Unit vượt qua nhờ placement / legacy KHÔNG được Gem.
  for (const unit of validUnitsList) {
    const allLessonsDone = Array.isArray(unit.lessons) &&
      unit.lessons.length > 0 &&
      unit.lessons.every((id) => completedSet.has(id));

    if (!allLessonsDone) continue;

    const cp = checkpointScores?.[unit.unitId];
    const cpReal = Boolean(cp && cp.passed && (cp.source ?? 'checkpoint') === 'checkpoint');
    if (unit.hasCheckpoint && !cpReal) continue;

    // a) Hoàn thành unit -> +1 Gem
    await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gem', ?, 'unit_complete', ?)`,
      [userId, ECONOMY.GEM_PER_UNIT || 1, unit.unitId]
    );

    // b) Hoàn thành 100% unit -> thêm +2 Gem
    // Điều kiện: mọi bài học trong unit có lessonScores[id] >= 100
    // và (không có checkpoint hoặc cp.total > 0 && cp.score === cp.total)
    let isPerfect = true;
    for (const lessonId of unit.lessons) {
      const score = Number(lessonScores?.[lessonId]);
      if (!Number.isFinite(score) || score < 100) {
        isPerfect = false;
        break;
      }
    }

    if (isPerfect && unit.hasCheckpoint) {
      const cpTotal = Number(cp?.total);
      const cpScore = Number(cp?.score);
      if (!Number.isFinite(cpTotal) || cpTotal <= 0 || cpScore !== cpTotal) {
        isPerfect = false;
      }
    }

    if (isPerfect) {
      await db.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'gem', ?, 'unit_perfect', ?)`,
        [userId, ECONOMY.GEM_PER_UNIT_PERFECT || 2, unit.unitId]
      );
    }
  }

  // 3. Nguồn vé Gacha miễn phí: hoàn thành trọn 1 lộ trình (+3 vé, idempotent)
  await grantPathCompletionGachaTickets(userId, completedSet, checkpointScores, db);

  return getWallet(userId, db);
}

/**
 * Cấp +3 vé Gacha khi hoàn thành 100% các unit trong 1 lộ trình (idempotent).
 */
export async function grantPathCompletionGachaTickets(userId, completedSet, checkpointScores = {}, db = pool) {
  const tickets = Number(GACHA_CONFIG.PATH_COMPLETE_GACHA_TICKET || 3);
  if (tickets <= 0 || validPathIdsSet.size === 0) return [];
  const grantedPaths = [];
  for (const pathId of validPathIdsSet) {
    const unitsInPath = validUnitsList.filter(
      (u) => (u.pathId === pathId || (Array.isArray(u.pathIds) && u.pathIds.includes(pathId)))
        && Array.isArray(u.lessons) && u.lessons.length > 0
    );
    if (unitsInPath.length === 0) continue;
    const allUnitsDone = unitsInPath.every((u) => {
      if (!u.lessons.every((id) => completedSet.has(id))) return false;
      if (!u.hasCheckpoint) return true;
      const cp = checkpointScores?.[u.unitId];
      return Boolean(cp && cp.passed && (cp.source ?? 'checkpoint') === 'checkpoint');
    });
    if (!allUnitsDone) continue;
    const [res] = await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gacha_ticket', ?, 'path_complete', ?)`,
      [userId, tickets, `path:${pathId}`]
    );
    if (res?.affectedRows > 0) grantedPaths.push(pathId);
  }
  return grantedPaths;
}

/**
 * Cấp +1 vé Gacha khi hoàn thành 5 bài học mới trong tuần hiện tại (idempotent).
 */
export async function grantWeeklyNewLessonsGachaTicket(userId, db = pool, now = new Date()) {
  const threshold = Number(GACHA_CONFIG.WEEKLY_QUEST_NEW_LESSONS || 5);
  const tickets = Number(GACHA_CONFIG.WEEKLY_QUEST_GACHA_TICKET || 1);
  const weekRef = getIsoWeekString(now);

  const [rows] = await db.execute(
    `SELECT created_at FROM wallet_ledger
     WHERE user_id = ? AND currency = 'milk' AND reason = 'lesson_first'
       AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 8 DAY)`,
    [userId]
  );
  const countThisWeek = (rows || []).filter((r) => {
    const dt = r?.created_at ? new Date(r.created_at) : now;
    return getIsoWeekString(dt) === weekRef;
  }).length;

  if (countThisWeek < threshold) {
    return { granted: false, countThisWeek, threshold, weekRef };
  }

  const [res] = await db.execute(
    `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
     VALUES (?, 'gacha_ticket', ?, 'weekly_quest', ?)`,
    [userId, tickets, `weekly_5_lessons:${weekRef}`]
  );
  return {
    granted: Number(res?.affectedRows || 0) > 0,
    countThisWeek,
    threshold,
    weekRef,
    tickets: Number(res?.affectedRows || 0) > 0 ? tickets : 0,
  };
}

/**
 * Lấy lịch sử giao dịch ví (luôn lọc bỏ dòng amount = 0 dùng làm khoá chặn guard-unit-gems).
 */
export async function getWalletHistory(userId, limit = 50, db = pool) {
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const [rows] = await db.execute(
    `SELECT id, currency, amount, reason, ref_id, created_at
     FROM wallet_ledger
     WHERE user_id = ? AND amount <> 0
     ORDER BY id DESC
     LIMIT ?`,
    [userId, safeLimit]
  );
  return rows;
}

/**
 * Đổi 15 Gem lấy 1 Đá nguyên tố (D3), tối đa 1 lần / tuần (reset thứ Hai).
 */
export async function exchangeStone(userId, db = pool) {
  const weekRef = getIsoWeekString();

  // Kiểm tra đã đổi tuần này chưa
  const [[existing]] = await db.execute(
    `SELECT id FROM wallet_ledger
     WHERE user_id = ? AND reason = 'stone_exchange' AND ref_id = ?`,
    [userId, weekRef]
  );
  if (existing) {
    return { ok: false, error: 'Bạn đã đạt giới hạn đổi 1 đá / tuần. Vui lòng quay lại vào tuần sau!' };
  }

  const wallet = await getWallet(userId, db);
  const gemCost = ECONOMY.GEM_PER_STONE || 15;
  if (wallet.gem < gemCost) {
    return { ok: false, error: `Bạn cần ${gemCost} Gem để đổi 1 Đá nguyên tố (hiện có: ${wallet.gem} Gem).` };
  }

  // Thực hiện giao dịch đổi đá
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Trừ Gem
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gem', ?, 'stone_exchange', ?)`,
      [userId, -gemCost, weekRef]
    );

    // Cộng Đá
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone', 1, 'stone_exchange', ?)`,
      [userId, 1, weekRef]
    );

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const updatedWallet = await getWallet(userId, db);
  return { ok: true, wallet: updatedWallet };
}

/**
 * Ghép 10 Mảnh đá nguyên tố thành 1 Đá nguyên tố.
 */
export async function combineShards(userId, db = pool) {
  const shardCost = ECONOMY.SHARDS_PER_STONE || 10;
  const wallet = await getWallet(userId, db);
  if (wallet.stone_shard < shardCost) {
    return { ok: false, error: `Bạn cần ${shardCost} Mảnh đá để ghép thành 1 Đá nguyên tố (hiện có: ${wallet.stone_shard} mảnh).` };
  }

  const timestampRef = Date.now().toString();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Trừ mảnh
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone_shard', ?, 'shard_combine', ?)`,
      [userId, -shardCost, timestampRef]
    );

    // Cộng Đá
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone', 1, 'shard_combine', ?)`,
      [userId, 1, timestampRef]
    );

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const updatedWallet = await getWallet(userId, db);
  return { ok: true, wallet: updatedWallet };
}

/**
 * Cộng Mảnh đá nguyên tố (stone_shard) qua wallet_ledger trong cùng transaction/connection,
 * và tự động gộp 10 Mảnh đá = 1 Đá nguyên tố (reason = 'shard_combine') nếu đủ.
 */
export async function grantStoneShardsAndAutoCombine(userId, amount, reason, refId, db = pool) {
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { inserted: false, shardsAdded: 0, autoCombinedStones: 0 };

  const [ins] = await db.execute(
    `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
     VALUES (?, 'stone_shard', ?, ?, ?)`,
    [userId, amt, reason, refId]
  );
  const inserted = ins?.affectedRows === 1;
  if (!inserted) {
    return { inserted: false, shardsAdded: 0, autoCombinedStones: 0 };
  }

  const shardCost = ECONOMY.SHARDS_PER_STONE || 10;
  const [[balRow]] = await db.execute(
    `SELECT COALESCE(SUM(amount), 0) AS total
       FROM wallet_ledger
      WHERE user_id = ? AND currency = 'stone_shard'`,
    [userId]
  );
  const totalShards = Math.max(0, Number(balRow?.total || 0));
  const stonesGained = Math.floor(totalShards / shardCost);

  if (stonesGained > 0) {
    const combineRef = `${refId}:auto`.slice(0, 64);
    await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone_shard', ?, 'shard_combine', ?)`,
      [userId, -(stonesGained * shardCost), combineRef]
    );
    await db.execute(
      `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'stone', ?, 'shard_combine', ?)`,
      [userId, stonesGained, combineRef]
    );
  }

  return {
    inserted: true,
    shardsAdded: amt,
    autoCombinedStones: stonesGained,
  };
}
