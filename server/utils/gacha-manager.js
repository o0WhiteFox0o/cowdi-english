// ============================================================
// Cowdi English — Gacha & Starter Pull Manager (GĐ6–GĐ7 · D5, D7)
// - RNG an toàn phía server (crypto.randomInt).
// - Loại bỏ mọi pet chưa đủ 5/5 hình (isPetImageComplete).
// - Mọi biến động vé / Gem / Sữa / Mảnh đá đi qua wallet_ledger.
// ============================================================

import crypto from 'node:crypto';
import pool from '../config/database.js';
import {
  GACHA_CONFIG,
  PET_BATTLE_DATA,
  isPetImageComplete,
} from '../../shared/game-config.js';
import { ALL_COSMETIC_ITEMS } from '../../shared/cosmetics-data.js';
import { getWallet } from './wallet.js';
import { getUserClaim, parsePetData, stripAutoCowdi } from './invite-claims.js';
import {
  createGiftCard,
  ensureGiftCardsSchema,
  getGiftCardSummary,
} from './gift-cards.js';

function cryptoRng() {
  return crypto.randomInt(0, 1_000_000) / 1_000_000;
}

function makeRefId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Chọn 1 phần tử theo trọng số `rate` (hoặc `weight`).
 */
export function pickWeighted(items, rng = cryptoRng) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const total = items.reduce((s, it) => s + Number(it.rate ?? it.weight ?? 0), 0);
  if (total <= 0) return items[0];
  let r = rng() * total;
  for (const it of items) {
    r -= Number(it.rate ?? it.weight ?? 0);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

/**
 * Trả về bể Pet khởi đầu (loại trừ cowdi và mọi pet chưa đủ 5 hình).
 */
export function getStarterPool() {
  const byRarity = { common: [], rare: [], epic: [], event: [], legendary: [] };
  for (const [id, info] of Object.entries(PET_BATTLE_DATA)) {
    if (id === 'cowdi') continue;
    if (!isPetImageComplete(id)) continue;
    const rarity = info?.rarity || 'common';
    if (byRarity[rarity]) {
      byRarity[rarity].push(id);
    }
  }
  return byRarity;
}

/**
 * Trả về bể Pet Gacha thường (loại trừ mọi pet chưa đủ 5 hình).
 */
export function getGachaPetPools() {
  const epic = [];
  const limited = [];
  for (const [id, info] of Object.entries(PET_BATTLE_DATA)) {
    if (id === 'cowdi') continue;
    if (!isPetImageComplete(id)) continue;
    if (info.rarity === 'epic') epic.push(id);
    if (info.rarity === 'event' || info.rarity === 'legendary') limited.push(id);
  }
  return { epic, limited };
}

/**
 * Quay 1 Pet khởi đầu (hàm thuần, hỗ trợ inject rng để test).
 */
export function rollStarterPet(rng = cryptoRng) {
  const pools = getStarterPool();
  const availableRates = GACHA_CONFIG.STARTER_POOL_RATES.filter(
    (r) => Array.isArray(pools[r.rarity]) && pools[r.rarity].length > 0
  );
  const pickedTier = pickWeighted(availableRates, rng) || availableRates[0];
  const candidates = pools[pickedTier.rarity];
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return {
    speciesId: candidates[idx],
    rarity: pickedTier.rarity,
    label: pickedTier.label,
  };
}

/**
 * Quay 1 lượt Gacha thường theo tỉ lệ 67 / 22 / 8 / 3 (hàm thuần).
 */
export function rollStandardGachaOutcome(
  {
    ownedPetSpecies = new Set(),
    streakShields = 0,
    unownedRareCosmetics = [],
    activeBanner = GACHA_CONFIG.ACTIVE_BANNER,
  } = {},
  rng = cryptoRng
) {
  const tierObj = pickWeighted(GACHA_CONFIG.STANDARD_RATES, rng) || GACHA_CONFIG.STANDARD_RATES[0];
  const tier = tierObj.tier;
  const pools = getGachaPetPools();

  if (tier === 'common') {
    const options = [
      { rewardType: 'milk', rewardId: 'milk', amount: 250, label: '250 Sữa 🥛' },
      { rewardType: 'arena_ticket', rewardId: 'arena_ticket', amount: 4, label: '4 Vé Đấu trường 🎫' },
    ];
    if (streakShields < 2) {
      options.push({ rewardType: 'streak_shield', rewardId: 'streak_shield', amount: 1, label: '1 Khăn giữ lửa 🧣' });
    }
    const pick = options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
    return { tier, isDuplicate: false, ...pick };
  }

  if (tier === 'rare') {
    const options = [
      { rewardType: 'stone_shard', rewardId: 'stone_shard', amount: 3, label: '3 Mảnh đá nguyên tố 💠' },
      { rewardType: 'milk', rewardId: 'milk', amount: GACHA_CONFIG.DUPLICATE_COMMON_MILK || 600, label: '600 Sữa 🥛' },
    ];
    if (Array.isArray(unownedRareCosmetics) && unownedRareCosmetics.length > 0) {
      const cos = unownedRareCosmetics[Math.min(unownedRareCosmetics.length - 1, Math.floor(rng() * unownedRareCosmetics.length))];
      options.push({
        rewardType: 'cosmetic',
        rewardId: cos.id,
        amount: 1,
        label: `Đồ trang trí: ${cos.name || cos.id}`,
      });
    } else {
      // Đã đủ hết đồ trang trí Thường/Hiếm -> fallback 600 Sữa (Q3)
      options.push({
        rewardType: 'milk',
        rewardId: 'milk',
        amount: GACHA_CONFIG.DUPLICATE_COMMON_MILK || 600,
        label: `${GACHA_CONFIG.DUPLICATE_COMMON_MILK || 600} Sữa 🥛 (đủ đồ trang trí)`,
      });
    }
    const pick = options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
    return { tier, isDuplicate: false, ...pick };
  }

  if (tier === 'epic') {
    const baseCandidates = pools.epic.length > 0 ? pools.epic : pools.limited;
    const featured = new Set(activeBanner?.featuredEpicSpeciesIds || []);
    const weighted = [];
    for (const id of baseCandidates) {
      weighted.push(id);
      if (featured.has(id)) weighted.push(id); // Tăng tỉ lệ ×2 trong bậc Sử thi
    }
    const speciesId = weighted[Math.min(weighted.length - 1, Math.floor(rng() * weighted.length))];
    if (ownedPetSpecies.has(speciesId)) {
      return {
        tier,
        rewardType: 'gem',
        rewardId: speciesId,
        amount: GACHA_CONFIG.DUPLICATE_EPIC_GEM,
        isDuplicate: true,
        label: `Trùng pet Sử thi → +${GACHA_CONFIG.DUPLICATE_EPIC_GEM} Gem 💎`,
      };
    }
    return {
      tier,
      rewardType: 'pet',
      rewardId: speciesId,
      amount: 1,
      isDuplicate: false,
      label: `Pet Sử thi: ${speciesId}`,
    };
  }

  // limited (3%, D26)
  const bannerLimited = activeBanner?.limitedSpeciesId && isPetImageComplete(activeBanner.limitedSpeciesId)
    ? [activeBanner.limitedSpeciesId]
    : null;
  const limCandidates = bannerLimited || (pools.limited.length > 0 ? pools.limited : pools.epic);
  const speciesId = limCandidates[Math.min(limCandidates.length - 1, Math.floor(rng() * limCandidates.length))];
  if (ownedPetSpecies.has(speciesId)) {
    return {
      tier,
      rewardType: 'gift_card',
      rewardId: speciesId,
      amount: 1,
      isDuplicate: true,
      label: `Trùng pet Đặc biệt → Thẻ tặng pet 🎁 (${speciesId})`,
    };
  }
  return {
    tier,
    rewardType: 'pet',
    rewardId: speciesId,
    amount: 1,
    isDuplicate: false,
    label: `Pet Đặc biệt: ${speciesId}`,
  };
}

let schemaEnsured = false;
export async function ensureGachaSchema(db = pool) {
  if (schemaEnsured) return;
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS gacha_history (
        id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id       INT UNSIGNED NOT NULL,
        pool_type     VARCHAR(32) NOT NULL DEFAULT 'standard',
        tier          VARCHAR(32) NOT NULL,
        reward_type   VARCHAR(32) NOT NULL,
        reward_id     VARCHAR(64) DEFAULT NULL,
        reward_amount INT NOT NULL DEFAULT 1,
        is_duplicate  TINYINT(1) NOT NULL DEFAULT 0,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_gacha_user_time (user_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invites'
         AND COLUMN_NAME IN ('starter_choice', 'starter_species')`
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has('starter_choice')) {
      await db.execute(`ALTER TABLE invites ADD COLUMN starter_choice VARCHAR(16) DEFAULT NULL`);
    }
    if (!existing.has('starter_species')) {
      await db.execute(`ALTER TABLE invites ADD COLUMN starter_species VARCHAR(32) DEFAULT NULL`);
    }
    schemaEnsured = true;
  } catch (err) {
    console.warn('[gacha] ensureGachaSchema warning:', err.message);
  }
}

function buildNewPetInstance(speciesId, source = 'gacha') {
  const now = new Date().toISOString();
  const instanceId = speciesId === 'cowdi' ? 'cowdi_1' : `${speciesId}_${Date.now()}`;
  return {
    instanceId,
    pet: {
      instanceId,
      speciesId,
      customName: '',
      evolution: 0,
      skills: { listening: 0, speaking: 0, reading: 0, writing: 0 },
      needs: { energy: 80, happiness: 80, health: 80, knowledge: 80 },
      cosmetics: { hat: null, outfit: null, room: null, effect: null },
      totalXpEarned: 0,
      source,
      needsUpdatedAt: now,
      unlockedAt: now,
    },
  };
}

/**
 * Cấp pet khởi đầu cho người mới nhận lời mời (chọn Cowdi hoặc Quay pet).
 * - Chọn Quay: xoá Cowdi tự tạo chưa nuôi (nếu chỉ có nó), khoá starter_locked = 'pull'.
 * - Ghi lựa chọn vào invite_claims (claimId) — bảng invites không còn giữ trạng thái nhận.
 */
export async function claimInviteStarter({ userId, code, claimId = null, starterChoice = 'cowdi', db = pool }) {
  await ensureGachaSchema(db);
  const choice = starterChoice === 'pull' ? 'pull' : 'cowdi';

  const [[prog]] = await db.execute(
    'SELECT pet_data FROM user_progress WHERE user_id = ?',
    [userId]
  );
  let petData = parsePetData(prog?.pet_data);
  if (!petData.collection || typeof petData.collection !== 'object') {
    petData.collection = {};
  }

  let speciesId = 'cowdi';
  let rarity = 'starter';
  let label = 'Cowdi';
  let removedAutoCowdi = [];

  if (choice === 'pull') {
    const stripped = stripAutoCowdi(petData);
    petData = stripped.petData;
    removedAutoCowdi = stripped.removed;
    const rolled = rollStarterPet();
    speciesId = rolled.speciesId;
    rarity = rolled.rarity;
    label = rolled.label;
  }

  const { instanceId, pet } = buildNewPetInstance(
    speciesId,
    choice === 'pull' ? 'starter_pull' : 'starter'
  );
  if (choice === 'cowdi') {
    pet.customName = 'Cowdi';
    if (!Array.isArray(petData.ownedItems)) petData.ownedItems = [];
    if (!petData.ownedItems.includes(GACHA_CONFIG.FIRST_FRIEND_SCARF_ID)) {
      petData.ownedItems.push(GACHA_CONFIG.FIRST_FRIEND_SCARF_ID);
    }
  }

  petData.collection[instanceId] = pet;
  petData.activePetId = instanceId;

  if (prog) {
    await db.execute(
      'UPDATE user_progress SET pet_data = ? WHERE user_id = ?',
      [JSON.stringify(petData), userId]
    );
  } else {
    await db.execute(
      'INSERT INTO user_progress (user_id, pet_data) VALUES (?, ?)',
      [userId, JSON.stringify(petData)]
    );
  }

  if (choice === 'pull') {
    await db.execute(
      "UPDATE user_progress SET starter_locked = 'pull' WHERE user_id = ?",
      [userId]
    );
  }

  if (claimId) {
    await db.execute(
      'UPDATE invite_claims SET starter_choice = ?, starter_species = ? WHERE id = ?',
      [choice, speciesId, claimId]
    );
  }

  if (choice === 'pull') {
    await db.execute(
      `INSERT INTO gacha_history (user_id, pool_type, tier, reward_type, reward_id, reward_amount, is_duplicate)
       VALUES (?, 'starter_pull', ?, 'pet', ?, 1, 0)`,
      [userId, rarity, speciesId]
    ).catch(() => {});
  }

  return {
    choice,
    code,
    speciesId,
    rarity,
    label,
    instanceId,
    pet,
    petData,
    removedAutoCowdi,
    accessoryGranted: choice === 'cowdi' ? GACHA_CONFIG.FIRST_FRIEND_SCARF_NAME : null,
  };
}

async function readPetData(userId, db) {
  const [[prog]] = await db.execute('SELECT pet_data FROM user_progress WHERE user_id = ?', [userId]);
  return parsePetData(prog?.pet_data);
}

async function alreadyChosenResult(claim, userId, db) {
  const petData = await readPetData(userId, db);
  const instanceId = Object.keys(petData.collection || {}).find(
    (id) => petData.collection[id]?.speciesId === claim.starter_species
  ) || petData.activePetId || null;
  return {
    ok: true,
    already: true,
    starter: {
      choice: claim.starter_choice,
      code: claim.code,
      speciesId: claim.starter_species || null,
      instanceId,
      pet: instanceId ? petData.collection?.[instanceId] || null : null,
      accessoryGranted: claim.starter_choice === 'cowdi' ? GACHA_CONFIG.FIRST_FRIEND_SCARF_NAME : null,
    },
    petData,
  };
}

/**
 * POST /api/starter/choose — chọn pet khởi đầu cho claim đang chờ.
 * Idempotent: gọi lại (bấm 2 lần / F5) trả kết quả cũ, không quay lần 2.
 */
export async function chooseInviteStarter({ userId, choice, db = pool }) {
  if (choice !== 'cowdi' && choice !== 'pull') {
    return { ok: false, status: 400, error: 'Lựa chọn không hợp lệ.' };
  }
  let claim = await getUserClaim(userId, db);
  if (!claim) {
    return { ok: false, status: 404, error: 'Bạn chưa nhận lời mời nào.' };
  }
  if (claim.starter_choice === 'pending') {
    return { ok: false, status: 409, error: 'Đang xử lý lựa chọn của bạn, thử lại sau giây lát.' };
  }
  if (claim.starter_choice) {
    return alreadyChosenResult(claim, userId, db);
  }

  // Khoá nguyên tử để 2 request đồng thời không quay 2 lần
  const [lock] = await db.execute(
    "UPDATE invite_claims SET starter_choice = 'pending' WHERE id = ? AND starter_choice IS NULL",
    [claim.id]
  );
  if (!lock || lock.affectedRows !== 1) {
    claim = await getUserClaim(userId, db);
    if (claim?.starter_choice && claim.starter_choice !== 'pending') {
      return alreadyChosenResult(claim, userId, db);
    }
    return { ok: false, status: 409, error: 'Đang xử lý lựa chọn của bạn, thử lại sau giây lát.' };
  }

  try {
    const starter = await claimInviteStarter({
      userId,
      code: claim.code,
      claimId: claim.id,
      starterChoice: choice,
      db,
    });
    const { petData, ...starterPublic } = starter;
    return { ok: true, already: false, starter: starterPublic, petData };
  } catch (err) {
    await db.execute(
      "UPDATE invite_claims SET starter_choice = NULL WHERE id = ? AND starter_choice = 'pending'",
      [claim.id]
    ).catch(() => {});
    throw err;
  }
}

/**
 * POST /api/starter/default — cấp Cowdi cho người tự đăng ký (D3).
 * Chỉ cấp khi bộ sưu tập rỗng và không có claim đang chờ chọn. Idempotent.
 */
export async function grantDefaultStarter({ userId, db = pool }) {
  const claim = await getUserClaim(userId, db);
  if (claim && !claim.starter_choice) {
    return {
      ok: false,
      status: 409,
      error: 'Bạn đang có lượt chọn pet khởi đầu từ lời mời.',
      pendingInvite: claim.code,
    };
  }
  const [[prog]] = await db.execute(
    'SELECT pet_data, starter_locked FROM user_progress WHERE user_id = ?',
    [userId]
  );
  const petData = parsePetData(prog?.pet_data);
  if (!petData.collection || typeof petData.collection !== 'object') petData.collection = {};
  if (Object.keys(petData.collection).length > 0) {
    return { ok: true, already: true, petData };
  }
  if (prog?.starter_locked === 'pull') {
    return { ok: false, status: 409, error: 'Tài khoản đã chọn Quay pet khởi đầu nên không nhận Cowdi.' };
  }

  const { instanceId, pet } = buildNewPetInstance('cowdi', 'starter');
  pet.customName = 'Cowdi';
  petData.collection[instanceId] = pet;
  petData.activePetId = instanceId;
  if (!Array.isArray(petData.ownedItems)) petData.ownedItems = [];

  if (prog) {
    await db.execute('UPDATE user_progress SET pet_data = ? WHERE user_id = ?', [JSON.stringify(petData), userId]);
  } else {
    await db.execute('INSERT INTO user_progress (user_id, pet_data) VALUES (?, ?)', [userId, JSON.stringify(petData)]);
  }
  return { ok: true, already: false, petData, instanceId };
}

/**
 * Mua 1 vé Gacha (50 Gem) qua ledger trong transaction.
 */
export async function buyGachaTicket(userId, db = pool) {
  await ensureGachaSchema(db);
  // Đảm bảo dòng user_progress tồn tại TRƯỚC transaction (tránh S-lock -> X-lock deadlock trong InnoDB)
  await db.execute(
    'INSERT IGNORE INTO user_progress (user_id) VALUES (?)',
    [userId]
  );
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Khoá hàng user_progress trước khi đọc ví để tránh race condition (tiêu lố Gem)
    await conn.execute(
      'SELECT user_id FROM user_progress WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const wallet = await getWallet(userId, conn);
    if (wallet.gem < GACHA_CONFIG.TICKET_PRICE_GEM) {
      await conn.rollback();
      return { ok: false, error: `Không đủ Gem (cần ${GACHA_CONFIG.TICKET_PRICE_GEM} Gem).`, wallet };
    }
    const refId = makeRefId('buy');
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gem', ?, 'gacha_ticket_purchase', ?)`,
      [userId, -GACHA_CONFIG.TICKET_PRICE_GEM, refId]
    );
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gacha_ticket', 1, 'gacha_ticket_purchase', ?)`,
      [userId, refId]
    );
    await conn.commit();
    const updatedWallet = await getWallet(userId, db);
    return { ok: true, wallet: updatedWallet };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Quay 1 lượt Gacha thường (tốn 1 gacha_ticket).
 */
export async function pullStandardGacha(userId, db = pool) {
  await ensureGachaSchema(db);
  await ensureGiftCardsSchema(db);
  // Đảm bảo dòng user_progress tồn tại TRƯỚC transaction (tránh S-lock -> X-lock deadlock trong InnoDB)
  await db.execute(
    'INSERT IGNORE INTO user_progress (user_id) VALUES (?)',
    [userId]
  );
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Khoá hàng user_progress trước khi đọc ví để tránh race condition (quay 2 lần với 1 vé)
    const [[prog]] = await conn.execute(
      'SELECT pet_data FROM user_progress WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const wallet = await getWallet(userId, conn);
    if (wallet.gacha_ticket < 1) {
      await conn.rollback();
      return { ok: false, error: 'Bạn đã hết vé Gacha! Hãy mua thêm bằng 50 Gem hoặc làm nhiệm vụ.', wallet };
    }

    const petData = parsePetData(prog?.pet_data);
    const ownedSpecies = new Set(
      Object.values(petData.collection || {}).map((p) => p?.speciesId).filter(Boolean)
    );
    let streakShields = 0;
    try {
      const [[stRow]] = await conn.execute(
        'SELECT freeze_count FROM user_streak_state WHERE user_id = ?',
        [userId]
      );
      streakShields = Number(stRow?.freeze_count || 0);
    } catch {
      /* ignore if user_streak_state missing on mock DB */
    }

    // Lấy danh sách đồ trang trí Thường/Hiếm chưa sở hữu
    let ownedCosmeticIds = new Set();
    try {
      const [cosRows] = await conn.execute(
        'SELECT cosmetic_id FROM owned_cosmetics WHERE user_id = ?',
        [userId]
      );
      ownedCosmeticIds = new Set((cosRows || []).map((r) => r.cosmetic_id));
    } catch {
      /* ignore if owned_cosmetics missing */
    }
    const unownedRareCosmetics = (ALL_COSMETIC_ITEMS || []).filter(
      (c) => (c.rarity === 'common' || c.rarity === 'rare') && !ownedCosmeticIds.has(c.id)
    );

    const outcome = rollStandardGachaOutcome({
      ownedPetSpecies: ownedSpecies,
      streakShields,
      unownedRareCosmetics,
      activeBanner: GACHA_CONFIG.ACTIVE_BANNER,
    });

    const refId = makeRefId('pull');
    // Trừ 1 vé gacha
    await conn.execute(
      `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
       VALUES (?, 'gacha_ticket', -1, 'gacha_pull', ?)`,
      [userId, refId]
    );

    let grantedPet = null;
    let grantedGiftCard = null;
    if (outcome.rewardType === 'milk') {
      await conn.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'milk', ?, 'gacha_pull', ?)`,
        [userId, outcome.amount, refId]
      );
      await conn.execute(
        'UPDATE user_progress SET total_xp = COALESCE(total_xp, 0) + ? WHERE user_id = ?',
        [outcome.amount, userId]
      );
    } else if (outcome.rewardType === 'stone_shard') {
      await conn.execute(
        `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'stone_shard', ?, 'gacha_pull', ?)`,
        [userId, outcome.amount, refId]
      );
    } else if (outcome.rewardType === 'gem') {
      await conn.execute(
        `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'gem', ?, 'gacha_duplicate', ?)`,
        [userId, outcome.amount, refId]
      );
    } else if (outcome.rewardType === 'arena_ticket') {
      await conn.execute(
        `INSERT INTO arena_profiles (user_id, tickets) VALUES (?, LEAST(15, 3 + ?))
         ON DUPLICATE KEY UPDATE tickets = LEAST(15, tickets + ?)`,
        [userId, outcome.amount, outcome.amount]
      );
    } else if (outcome.rewardType === 'streak_shield') {
      await conn.execute(
        `INSERT INTO user_streak_state (user_id, freeze_count) VALUES (?, 1)
         ON DUPLICATE KEY UPDATE freeze_count = LEAST(2, COALESCE(freeze_count, 0) + 1)`,
        [userId]
      );
    } else if (outcome.rewardType === 'cosmetic') {
      await conn.execute(
        `INSERT IGNORE INTO owned_cosmetics (user_id, cosmetic_id, unlocked_via)
         VALUES (?, ?, 'gacha')`,
        [userId, outcome.rewardId]
      );
    } else if (outcome.rewardType === 'gift_card') {
      grantedGiftCard = await createGiftCard({
        ownerId: userId,
        speciesId: outcome.rewardId,
        sourceRefId: refId,
        db: conn,
      });
    } else if (outcome.rewardType === 'pet') {
      const { instanceId, pet } = buildNewPetInstance(outcome.rewardId, 'gacha');
      if (!petData.collection) petData.collection = {};
      petData.collection[instanceId] = pet;
      if (!petData.activePetId) petData.activePetId = instanceId;
      grantedPet = pet;
      await conn.execute(
        'UPDATE user_progress SET pet_data = ? WHERE user_id = ?',
        [JSON.stringify(petData), userId]
      );
    }

    await conn.execute(
      `INSERT INTO gacha_history (user_id, pool_type, tier, reward_type, reward_id, reward_amount, is_duplicate)
       VALUES (?, 'standard', ?, ?, ?, ?, ?)`,
      [userId, outcome.tier, outcome.rewardType, outcome.rewardId, outcome.amount, outcome.isDuplicate ? 1 : 0]
    );

    await conn.commit();
    const updatedWallet = await getWallet(userId, db);
    return {
      ok: true,
      outcome,
      grantedPet,
      grantedGiftCard,
      wallet: updatedWallet,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Tiến độ Banner 3 tuần + nhiệm vụ sự kiện 15 bài (+ lấy lại Cowdi nếu chưa có Cowdi).
 */
export async function getBannerProgress(userId, db = pool, bannerOverride = null) {
  await ensureGiftCardsSchema(db);
  const banner = bannerOverride || GACHA_CONFIG.ACTIVE_BANNER;
  const startsAtMs = banner?.startsAt ? Date.parse(banner.startsAt) : 0;
  const endsAtMs = banner?.endsAt ? Date.parse(banner.endsAt) : (Date.now() + 21 * 86400000);
  const startSec = Math.floor(startsAtMs / 1000);
  const endSec = Math.floor(endsAtMs / 1000);

  const [lessonRows] = await db.execute(
    `SELECT created_at FROM wallet_ledger
     WHERE user_id = ? AND currency = 'milk' AND reason = 'lesson_first'
       AND UNIX_TIMESTAMP(created_at) >= ? AND UNIX_TIMESTAMP(created_at) <= ?`,
    [userId, startSec, endSec]
  );
  const newLessonsInBanner = (lessonRows || []).length;

  const [[prog]] = await db.execute(
    'SELECT pet_data FROM user_progress WHERE user_id = ?',
    [userId]
  );
  const petData = parsePetData(prog?.pet_data);
  const hasCowdi = Object.values(petData.collection || {}).some((p) => p?.speciesId === 'cowdi');

  const [[claimRow]] = await db.execute(
    `SELECT claimed_banner, claimed_cowdi FROM user_banner_progress
     WHERE user_id = ? AND banner_id = ? LIMIT 1`,
    [userId, banner.id]
  );

  return {
    ...banner,
    requiredLessons: GACHA_CONFIG.BANNER_EVENT_LESSONS || 15,
    newLessonsInBanner,
    hasCowdi,
    claimedBanner: Boolean(claimRow?.claimed_banner),
    claimedCowdi: Boolean(claimRow?.claimed_cowdi),
    canClaimBanner: Boolean(banner.limitedSpeciesId) && !claimRow?.claimed_banner && newLessonsInBanner >= (GACHA_CONFIG.BANNER_EVENT_LESSONS || 15),
    canClaimCowdi: !hasCowdi && !claimRow?.claimed_cowdi && newLessonsInBanner >= (GACHA_CONFIG.COWDI_RECOVERY_LESSONS || 15),
  };
}

export async function claimBannerEventReward(userId, target = 'cowdi', db = pool) {
  await ensureGiftCardsSchema(db);
  const progress = await getBannerProgress(userId, db);
  const reqLessons = progress.requiredLessons;
  if (progress.newLessonsInBanner < reqLessons) {
    return { ok: false, error: `Bạn cần học đủ ${reqLessons} bài mới trong sự kiện (hiện tại: ${progress.newLessonsInBanner}/${reqLessons}).` };
  }

  const isCowdi = target === 'cowdi';
  if (isCowdi) {
    if (progress.hasCowdi || progress.claimedCowdi) {
      return { ok: false, error: 'Bạn đã sở hữu Cowdi rồi.' };
    }
  } else {
    if (!progress.limitedSpeciesId) {
      return { ok: false, error: 'Banner hiện tại chưa cấu hình pet giới hạn.' };
    }
    if (progress.claimedBanner) {
      return { ok: false, error: 'Bạn đã nhận thưởng nhiệm vụ banner này rồi.' };
    }
  }

  const speciesId = isCowdi ? 'cowdi' : progress.limitedSpeciesId;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[prog]] = await conn.execute(
      'SELECT pet_data FROM user_progress WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const petData = parsePetData(prog?.pet_data);
    if (!petData.collection) petData.collection = {};

    const alreadyOwns = Object.values(petData.collection).some((p) => p?.speciesId === speciesId);
    let grantedPet = null;
    let grantedGiftCard = null;

    if (alreadyOwns && !isCowdi) {
      grantedGiftCard = await createGiftCard({
        ownerId: userId,
        speciesId,
        sourceRefId: `banner:${progress.id}`,
        db: conn,
      });
    } else if (!alreadyOwns) {
      const { instanceId, pet } = buildNewPetInstance(speciesId, `event:${progress.id}`);
      petData.collection[instanceId] = pet;
      if (!petData.activePetId) petData.activePetId = instanceId;
      grantedPet = pet;
      await conn.execute(
        'UPDATE user_progress SET pet_data = ? WHERE user_id = ?',
        [JSON.stringify(petData), userId]
      );
    }

    await conn.execute(
      `INSERT INTO user_banner_progress (user_id, banner_id, new_lessons, claimed_banner, claimed_cowdi, updated_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE
         new_lessons = VALUES(new_lessons),
         claimed_banner = GREATEST(claimed_banner, VALUES(claimed_banner)),
         claimed_cowdi = GREATEST(claimed_cowdi, VALUES(claimed_cowdi)),
         updated_at = UTC_TIMESTAMP()`,
      [userId, progress.id, progress.newLessonsInBanner, isCowdi ? 0 : 1, isCowdi ? 1 : 0]
    );

    await conn.commit();
    return {
      ok: true,
      grantedPet,
      grantedGiftCard,
      banner: await getBannerProgress(userId, db),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Lấy thông tin Gacha: ví, bảng tỉ lệ công khai, thẻ tặng, banner và lịch sử 100 lượt.
 */
export async function getGachaInfo(userId, db = pool) {
  await ensureGachaSchema(db);
  await ensureGiftCardsSchema(db);
  const giftCards = await getGiftCardSummary(userId, db);
  const wallet = await getWallet(userId, db);
  const banner = await getBannerProgress(userId, db);
  const historyLimit = Math.max(1, Math.min(500, Math.floor(Number(GACHA_CONFIG.HISTORY_LIMIT) || 100)));
  const [history] = await db.execute(
    `SELECT id, pool_type, tier, reward_type, reward_id, reward_amount, is_duplicate, created_at
       FROM gacha_history
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT ${historyLimit}`,
    [userId]
  );

  return {
    wallet,
    ticketPriceGem: GACHA_CONFIG.TICKET_PRICE_GEM,
    hasPity: GACHA_CONFIG.HAS_PITY,
    standardRates: GACHA_CONFIG.STANDARD_RATES,
    starterRates: GACHA_CONFIG.STARTER_POOL_RATES,
    pools: getGachaPetPools(),
    starterPools: getStarterPool(),
    incompleteImagePets: GACHA_CONFIG.INCOMPLETE_IMAGE_PETS,
    giftCards,
    banner,
    history,
  };
}
