// ============================================================
// Cowdi English — Đánh Boss Nguyên tố theo Mốc Sát thương (Cách B)
// Tài liệu: docs/02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md
// Nguyên tắc:
// - 0 vé · 0 LP · xoay vòng 7 Boss hệ theo 7 ngày trong tuần (giờ VN)
// - 3 cấp độ: normal (Thường) · elite (Tinh Anh) · legendary (Huyền Thoại)
// - 3 mốc sát thương: 30% · 60% · 100%, nhận thưởng PHẦN BÙ theo ngày (High-Water Mark)
// - Trần cứng tuyệt đối: 40 Sữa + 2 Mảnh đá / ngày (tự gộp 10 mảnh = 1 Đá)
// ============================================================

import pool from '../config/database.js';
import { ARENA_CONFIG, ELEMENTS, PET_BATTLE_DATA } from '../../shared/game-config.js';
import { resolveSnapshot } from '../../shared/battle-engine.js';
import { grantMilkLedger, grantStoneShardsAndAutoCombine } from './wallet.js';

const BOSS_CFG = ARENA_CONFIG.BOSS;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const TIER_RANK = { normal: 1, elite: 2, legendary: 3 };

export function getVnDateAndWeekday(nowMs = Date.now()) {
  const d = new Date(Number(nowMs) + VN_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return {
    dateStr: `${y}-${m}-${day}`,
    dayOfWeek: d.getUTCDay(), // 0 = CN, 1 = T2 .. 6 = T7
  };
}

/**
 * Lấy cấu hình Boss hệ của ngày hôm nay theo giờ Việt Nam.
 */
export function getDailyBossConfig(nowMs = Date.now()) {
  const { dateStr, dayOfWeek } = getVnDateAndWeekday(nowMs);
  const schedule = BOSS_CFG.DAILY_SCHEDULE || [];
  const entry = schedule.find((s) => Number(s.dayOfWeek) === dayOfWeek) || schedule[0];
  const elInfo = ELEMENTS[entry.element] || {};
  const counterInfo = ELEMENTS[entry.counterElement] || {};

  return {
    dateStr,
    dayOfWeek,
    bossId: entry.bossId,
    speciesId: entry.speciesId,
    nameVi: entry.nameVi,
    element: entry.element,
    elementLabelVi: elInfo.labelVi || entry.element,
    counterElement: entry.counterElement,
    counterElementLabelVi: counterInfo.labelVi || entry.counterElement,
  };
}

/**
 * Dựng petSnapshot cho Boss theo cấp độ (normal / elite / legendary).
 */
export function buildBossSnapshot(bossConfig, bossTier = 'normal') {
  const tierCfg = BOSS_CFG.TIERS?.[bossTier];
  if (!tierCfg) {
    const err = new Error('Cấp độ Boss không hợp lệ.');
    err.status = 400;
    err.code = 'invalid_boss_tier';
    throw err;
  }

  const speciesId = bossConfig?.speciesId || 'draco';
  const reg = PET_BATTLE_DATA[speciesId] || PET_BATTLE_DATA.draco || PET_BATTLE_DATA.cowdi;
  const skillBaseByTier = { normal: 12, elite: 35, legendary: 65 };
  const baseSk = skillBaseByTier[bossTier] || 15;

  const snap = resolveSnapshot({
    speciesId,
    evolution: tierCfg.evolution,
    skills: {
      listening: baseSk,
      speaking: baseSk,
      reading: baseSk,
      writing: baseSk,
    },
    element: bossConfig?.element || reg.element,
    group: reg.group,
    rarity: reg.rarity,
  });

  return {
    ...snap,
    bossMaxHp: tierCfg.maxHp,
    bossTier,
    bossId: bossConfig?.bossId,
  };
}

/**
 * Tính các mốc sát thương đã đạt (30% / 60% / 100%) và tổng quà mục tiêu của cấp Boss đó.
 */
export function calculateBossMilestones(bossTier, damagePct) {
  const tierCfg = BOSS_CFG.TIERS?.[bossTier];
  if (!tierCfg) {
    return { highestMilestonePct: 0, reachedMilestones: [], targetMilk: 0, targetShards: 0 };
  }
  const pct = Math.max(0, Math.min(100, Math.floor(Number(damagePct) || 0)));
  const reached = (tierCfg.milestones || []).filter((m) => pct >= m.pct);
  if (reached.length === 0) {
    return { highestMilestonePct: 0, reachedMilestones: [], targetMilk: 0, targetShards: 0 };
  }
  const highest = reached[reached.length - 1];
  return {
    highestMilestonePct: highest.pct,
    reachedMilestones: reached.map((m) => m.pct),
    targetMilk: Number(highest.milk || 0),
    targetShards: Number(highest.shards || 0),
  };
}

let bossSchemaEnsured = false;

export async function ensureBossDailySchema(db = pool) {
  if (bossSchemaEnsured && db === pool) return;
  try {
    await db.execute(
      `CREATE TABLE IF NOT EXISTS arena_boss_daily (
         user_id         INT UNSIGNED NOT NULL,
         boss_date       DATE NOT NULL,
         boss_id         VARCHAR(40) NOT NULL,
         claimed_milk    INT UNSIGNED NOT NULL DEFAULT 0,
         claimed_shards  INT UNSIGNED NOT NULL DEFAULT 0,
         best_tier       VARCHAR(16) DEFAULT NULL,
         best_damage_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
         best_damage_raw INT UNSIGNED NOT NULL DEFAULT 0,
         attempts        INT UNSIGNED NOT NULL DEFAULT 0,
         updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
         PRIMARY KEY (user_id, boss_date)
       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );
    if (db === pool) bossSchemaEnsured = true;
  } catch (err) {
    if (db === pool) {
      console.warn('[arena-boss] ensureBossDailySchema warning:', err.message);
    }
  }
}

/**
 * Lấy trạng thái Boss hôm nay và tiến độ nhận quà của người dùng.
 */
export async function getBossDailyStatus(userId, { nowMs = Date.now() } = {}, db = pool) {
  await ensureBossDailySchema(db);
  const uid = Number(userId);
  const boss = getDailyBossConfig(nowMs);

  const [[row]] = await db.execute(
    `SELECT claimed_milk, claimed_shards, best_tier, best_damage_pct, best_damage_raw, attempts
       FROM arena_boss_daily
      WHERE user_id = ? AND boss_date = ?`,
    [uid, boss.dateStr]
  );

  const claimedMilk = Number(row?.claimed_milk || 0);
  const claimedShards = Number(row?.claimed_shards || 0);
  const maxDailyMilk = BOSS_CFG.MAX_DAILY_MILK || 40;
  const maxDailyShards = BOSS_CFG.MAX_DAILY_SHARDS || 2;

  return {
    boss,
    tiers: Object.values(BOSS_CFG.TIERS),
    daily: {
      bossDate: boss.dateStr,
      claimedMilk,
      claimedShards,
      maxDailyMilk,
      maxDailyShards,
      bestTier: row?.best_tier || null,
      bestDamagePct: Number(row?.best_damage_pct || 0),
      bestDamageRaw: Number(row?.best_damage_raw || 0),
      attempts: Number(row?.attempts || 0),
      isDailyCapReached: claimedMilk >= maxDailyMilk && claimedShards >= maxDailyShards,
    },
  };
}

/**
 * Chốt thưởng phần bù Boss theo ngày (High-Water Mark) trong cùng transaction với finishArenaMatch.
 * Khóa dòng (user_id, boss_date) bằng FOR UPDATE để chống cộng trùng.
 */
export async function settleBossDailyReward(
  userId,
  { bossId, bossTier, damageRaw = 0, damagePct = 0, matchId, nowMs = Date.now() },
  conn = pool
) {
  const uid = Number(userId);
  const boss = getDailyBossConfig(nowMs);
  const effectiveBossId = bossId || boss.bossId;
  const bossDate = boss.dateStr;
  const maxDailyMilk = BOSS_CFG.MAX_DAILY_MILK || 40;
  const maxDailyShards = BOSS_CFG.MAX_DAILY_SHARDS || 2;

  await conn.execute(
    `INSERT IGNORE INTO arena_boss_daily (user_id, boss_date, boss_id)
     VALUES (?, ?, ?)`,
    [uid, bossDate, effectiveBossId]
  );

  const [[locked]] = await conn.execute(
    `SELECT claimed_milk, claimed_shards, best_tier, best_damage_pct, best_damage_raw, attempts
       FROM arena_boss_daily
      WHERE user_id = ? AND boss_date = ?
      FOR UPDATE`,
    [uid, bossDate]
  );

  const prevMilk = Number(locked?.claimed_milk || 0);
  const prevShards = Number(locked?.claimed_shards || 0);
  const prevBestPct = Number(locked?.best_damage_pct || 0);
  const prevBestRaw = Number(locked?.best_damage_raw || 0);
  const prevBestTier = locked?.best_tier || null;

  const { highestMilestonePct, reachedMilestones, targetMilk, targetShards } =
    calculateBossMilestones(bossTier, damagePct);

  const cappedMilk = Math.min(maxDailyMilk, targetMilk);
  const cappedShards = Math.min(maxDailyShards, targetShards);

  const deltaMilk = Math.max(0, cappedMilk - prevMilk);
  const deltaShards = Math.max(0, cappedShards - prevShards);

  let grantedMilk = 0;
  if (deltaMilk > 0) {
    const resMilk = await grantMilkLedger(uid, deltaMilk, 'arena_boss', `boss_milk:${matchId}`, conn);
    grantedMilk = resMilk.amount;
  }

  let grantedShards = 0;
  let autoCombinedStones = 0;
  if (deltaShards > 0) {
    const resShard = await grantStoneShardsAndAutoCombine(
      uid,
      deltaShards,
      'arena_boss',
      `boss_shard:${matchId}`,
      conn
    );
    grantedShards = resShard.shardsAdded;
    autoCombinedStones = resShard.autoCombinedStones;
  }

  const nextClaimedMilk = prevMilk + grantedMilk;
  const nextClaimedShards = prevShards + grantedShards;
  const safeDamagePct = Math.max(0, Math.min(100, Math.floor(Number(damagePct) || 0)));
  const safeDamageRaw = Math.max(0, Math.round(Number(damageRaw) || 0));

  // Cập nhật kỷ lục cao nhất theo (cấp Boss cao hơn, hoặc cùng cấp nhưng % sát thương cao hơn)
  let nextBestTier = prevBestTier;
  let nextBestPct = prevBestPct;
  const curRank = TIER_RANK[bossTier] || 0;
  const prevRank = TIER_RANK[prevBestTier] || 0;
  if (!prevBestTier || curRank > prevRank || (curRank === prevRank && safeDamagePct > prevBestPct)) {
    nextBestTier = bossTier;
    nextBestPct = safeDamagePct;
  }
  const nextBestRaw = Math.max(prevBestRaw, safeDamageRaw);

  await conn.execute(
    `UPDATE arena_boss_daily
        SET claimed_milk = ?,
            claimed_shards = ?,
            best_tier = ?,
            best_damage_pct = ?,
            best_damage_raw = ?,
            attempts = attempts + 1
      WHERE user_id = ? AND boss_date = ?`,
    [
      nextClaimedMilk,
      nextClaimedShards,
      nextBestTier,
      nextBestPct,
      nextBestRaw,
      uid,
      bossDate,
    ]
  );

  return {
    bossId: effectiveBossId,
    bossDate,
    bossTier,
    damageRaw: safeDamageRaw,
    damagePct: safeDamagePct,
    highestMilestonePct,
    reachedMilestones,
    deltaMilk: grantedMilk,
    deltaShards: grantedShards,
    autoCombinedStones,
    claimedMilk: nextClaimedMilk,
    claimedShards: nextClaimedShards,
    maxDailyMilk,
    maxDailyShards,
    bestTier: nextBestTier,
    bestDamagePct: nextBestPct,
    bestDamageRaw: nextBestRaw,
    attempts: Number(locked?.attempts || 0) + 1,
    isPracticeOnly: prevMilk >= maxDailyMilk && prevShards >= maxDailyShards,
  };
}
