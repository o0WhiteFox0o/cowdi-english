// ============================================================
// Cowdi English — Server Cosmetics Manager (Giai đoạn 4)
// Quản lý mua đồ trang trí (Nền & Hào quang) qua ledger,
// lưu trữ sở hữu vào owned_cosmetics và đồng bộ pet_data.
// ============================================================

import pool from '../config/database.js';
import {
  BACKGROUND_ITEMS,
  EFFECT_ITEMS,
  ALL_COSMETIC_ITEMS,
  COSMETIC_MAP,
  COSMETIC_RARITIES,
  getCosmeticPrice,
  checkCosmeticUnlocked,
} from '../../shared/cosmetics-data.js';
import { getWallet } from './wallet.js';

// Export alias cho kiểm thử
export const checkMilestoneUnlock = checkCosmeticUnlocked;

const CATALOG_CACHE_TTL_MS = 60 * 1000;
let catalogCache = { expiresAt: 0, data: null };

export function invalidateShopCatalogCache() {
  catalogCache = { expiresAt: 0, data: null };
}

function parseJsonSafe(raw, fallback = null) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw); } catch { return fallback; }
}

function mapDbRowToCosmetic(row) {
  const currency = row.currency || 'milk';
  const price = Math.max(0, Number(row.price) || 0);
  const aura = parseJsonSafe(row.aura_json, null);
  const fallbackStatic = COSMETIC_MAP[row.id] || null;
  const imageUrl = row.image_url || fallbackStatic?.bgImage || null;

  return {
    id: row.id,
    category: row.category,
    name: row.name,
    rarity: row.rarity || 'common',
    currency,
    price,
    priceMilk: currency === 'milk' ? price : 0,
    priceGem: currency === 'gem' ? price : 0,
    theme: row.theme || fallbackStatic?.theme || null,
    description: row.description ?? fallbackStatic?.description ?? '',
    note: row.note ?? fallbackStatic?.note ?? '',
    unlockCondition: parseJsonSafe(row.unlock_rule, fallbackStatic?.unlockCondition || null),
    bgStyle: row.bg_style ?? fallbackStatic?.bgStyle ?? null,
    bgImage: row.category === 'room' ? imageUrl : null,
    imageUrl,
    emoji: row.emoji ?? fallbackStatic?.emoji ?? '✨',
    aura: aura || fallbackStatic?.aura || null,
    sortOrder: Number(row.sort_order) || 0,
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
  };
}

/**
 * Đọc danh mục Cửa hàng v3 từ DB (cache 60s, fallback về shared/cosmetics-data.js nếu DB lỗi hoặc chưa migrate).
 */
export async function getShopCatalog({ includeInactive = false } = {}, db = pool) {
  const now = Date.now();
  const useDefaultCache = db === pool && catalogCache.data && catalogCache.expiresAt > now;

  let allItems = null;
  let auraOverrides = {};

  if (useDefaultCache) {
    allItems = catalogCache.data.allItems;
    auraOverrides = catalogCache.data.auraOverrides;
  } else {
    try {
      const [rows] = await db.execute(
        'SELECT * FROM shop_cosmetics ORDER BY sort_order ASC, id ASC'
      );
      if (Array.isArray(rows) && rows.length > 0) {
        allItems = rows.map(mapDbRowToCosmetic);
      }
      const [ovRows] = await db.execute(
        'SELECT cosmetic_id, species_id, stage, offset_x, offset_y, scale FROM aura_species_overrides'
      );
      if (Array.isArray(ovRows)) {
        for (const r of ovRows) {
          const key = `${r.cosmetic_id || '*'}:${r.species_id}:${Number(r.stage) || 0}`;
          auraOverrides[key] = {
            offsetX: Number(r.offset_x) || 0,
            offsetY: Number(r.offset_y) || 0,
            scale: Number(r.scale) || 1,
          };
        }
      }
    } catch {
      // Fallback sang dữ liệu tĩnh nếu bảng chưa tồn tại hoặc DB mock không có
      allItems = null;
    }

    if (!allItems || allItems.length === 0) {
      allItems = ALL_COSMETIC_ITEMS.map((item, idx) => ({
        ...item,
        currency: item.rarity === 'achievement' ? 'free' : item.rarity === 'season' ? 'season' : (item.priceGem > 0 ? 'gem' : 'milk'),
        price: item.priceGem > 0 ? item.priceGem : (item.priceMilk || 0),
        sortOrder: idx + 1,
        isActive: true,
      }));
    }

    if (db === pool) {
      catalogCache = {
        expiresAt: now + CATALOG_CACHE_TTL_MS,
        data: { allItems, auraOverrides },
      };
    }
  }

  const visibleItems = includeInactive ? allItems : allItems.filter((it) => it.isActive !== false);
  const backgrounds = visibleItems.filter((it) => it.category === 'room');
  const effects = visibleItems.filter((it) => it.category === 'effect');
  const itemMap = Object.fromEntries(allItems.map((it) => [it.id, it]));

  return {
    allItems: visibleItems,
    allItemsWithInactive: allItems,
    backgrounds,
    effects,
    itemMap,
    auraOverrides,
    rarities: COSMETIC_RARITIES,
  };
}

/**
 * Lấy danh mục Cửa hàng Đồ trang trí kèm trạng thái sở hữu của user
 */
export async function getCosmeticsCatalog(userId, db = pool) {
  const [catalog, userCosmetics] = await Promise.all([
    getShopCatalog({ includeInactive: false }, db),
    getUserCosmetics(userId, db),
  ]);
  return {
    rarities: catalog.rarities,
    backgrounds: catalog.backgrounds,
    effects: catalog.effects,
    auraOverrides: catalog.auraOverrides,
    ownedIds: userCosmetics.ownedIds,
    userStats: userCosmetics.userStats,
  };
}

/**
 * Lấy danh sách đồ đã sở hữu và trạng thái mốc học của người dùng.
 */
export async function getUserCosmetics(userId, db = pool) {
  // 1. Đọc từ bảng owned_cosmetics
  const [ownedRows] = await db.execute(
    'SELECT cosmetic_id, category, currency, price_paid, acquired_from, created_at FROM owned_cosmetics WHERE user_id = ?',
    [userId]
  );

  const ownedIdsSet = new Set(ownedRows.map((r) => r.cosmetic_id));

  // 2. Đọc pet_data để lấy đồ cũ + stats + pet hiện tại
  const [[progRow]] = await db.execute(
    'SELECT pet_data, skill_xp, streak FROM user_progress WHERE user_id = ?',
    [userId]
  );

  let petData = null;
  if (progRow?.pet_data) {
    try {
      petData = typeof progRow.pet_data === 'string' ? JSON.parse(progRow.pet_data) : progRow.pet_data;
    } catch {
      petData = null;
    }
  }

  // Kết hợp legacy ownedItems nếu có
  if (Array.isArray(petData?.ownedItems)) {
    for (const id of petData.ownedItems) {
      if (id && typeof id === 'string') ownedIdsSet.add(id);
    }
  }

  // 3. Đọc streak từ user_streak_state (nếu có)
  const [[streakRow]] = await db.execute(
    'SELECT current_streak, best_streak FROM user_streak_state WHERE user_id = ?',
    [userId]
  );

  // Parse skill_xp
  let skills = { listening: 0, speaking: 0, reading: 0, writing: 0 };
  if (progRow?.skill_xp) {
    try {
      skills = typeof progRow.skill_xp === 'string' ? JSON.parse(progRow.skill_xp) : progRow.skill_xp;
    } catch {}
  }

  const streak = Math.max(
    Number(streakRow?.current_streak || 0),
    Number(progRow?.streak || 0)
  );

  const userStats = {
    streak,
    skills,
    unitsCompleted: 1, // mặc định mở mốc cơ bản
    lessonsCompleted: 1,
  };

  return {
    ownedIds: Array.from(ownedIdsSet),
    ownedDetails: ownedRows,
    userStats,
    petData,
  };
}

/**
 * Mua đồ trang trí bằng Sữa (milk) hoặc Gem (gem) qua ledger.
 * @param {number} userId
 * @param {string} cosmeticId
 * @param {object} options { petId, applyComboDiscount }
 */
export async function buyCosmetic(userId, cosmeticId, options = {}, db = pool) {
  const catalog = await getShopCatalog({ includeInactive: true }, db);
  const item = catalog.itemMap[cosmeticId] || COSMETIC_MAP[cosmeticId];
  if (!item) {
    return { ok: false, error: 'Món đồ không tồn tại trong danh mục cửa hàng.' };
  }
  if (item.isActive === false) {
    return { ok: false, error: 'Món đồ này hiện đã ngừng bán.' };
  }

  if (item.rarity === 'achievement' || item.currency === 'free') {
    return { ok: false, error: 'Đồ Mốc học không thể mua bằng tiền, chỉ có thể mở khi đạt thành tích học tập!' };
  }

  if (item.rarity === 'season' || item.currency === 'season') {
    return { ok: false, error: 'Đồ Mùa chỉ có thể nhận qua Thẻ Mùa (Season Pass).' };
  }

  // 1. Kiểm tra đã sở hữu chưa
  const [[existing]] = await db.execute(
    'SELECT id FROM owned_cosmetics WHERE user_id = ? AND cosmetic_id = ?',
    [userId, cosmeticId]
  );
  if (existing) {
    return { ok: false, error: 'Bạn đã sở hữu món đồ này rồi!' };
  }

  // 2. Tính giá từ DB/catalog (không tin giá từ client; hỗ trợ combo 20% nếu cùng chủ đề)
  let isCombo = Boolean(options.applyComboDiscount);
  if (!isCombo && item.theme) {
    const [themeRows] = await db.execute(
      `SELECT oc.cosmetic_id FROM owned_cosmetics oc
       WHERE oc.user_id = ?`,
      [userId]
    );
    for (const r of themeRows) {
      const other = catalog.itemMap[r.cosmetic_id] || COSMETIC_MAP[r.cosmetic_id];
      if (other && other.id !== item.id && other.theme === item.theme) {
        isCombo = true;
        break;
      }
    }
  }

  const price = getCosmeticPrice(item, isCombo);
  const currency = item.currency === 'gem' || item.priceGem > 0 ? 'gem' : 'milk';
  const amountToPay = currency === 'gem' ? price.gem : price.milk;

  // 3. Kiểm tra số dư ví
  const wallet = await getWallet(userId, db);
  if (currency === 'milk' && wallet.milk < amountToPay) {
    return {
      ok: false,
      error: `Bạn cần ${amountToPay.toLocaleString('vi-VN')} Sữa để mua ${item.name} (hiện có: ${wallet.milk.toLocaleString('vi-VN')} 🥛). Hãy học thêm bài để tích lũy Sữa nhé!`,
    };
  }

  if (currency === 'gem' && wallet.gem < amountToPay) {
    return {
      ok: false,
      error: `Bạn cần ${amountToPay} Gem để mua ${item.name} (hiện có: ${wallet.gem} 💎). Hãy hoàn thành các Unit để nhận thêm Gem nhé!`,
    };
  }

  // 4. Thực hiện transaction
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const timestampRef = Date.now().toString();

    // a. Trừ tiền qua ledger
    if (amountToPay > 0) {
      await conn.execute(
        `INSERT INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, ?, ?, 'buy_cosmetic', ?)`,
        [userId, currency, -amountToPay, cosmeticId]
      );
    }

    // b. Ghi nhận sở hữu vào owned_cosmetics
    await conn.execute(
      `INSERT INTO owned_cosmetics (user_id, cosmetic_id, category, currency, price_paid, acquired_from, created_at)
       VALUES (?, ?, ?, ?, ?, 'shop', NOW())
       ON DUPLICATE KEY UPDATE price_paid = VALUES(price_paid)`,
      [userId, cosmeticId, item.category, currency, amountToPay]
    );

    // c. Cập nhật pet_data trong user_progress
    const [[progRow]] = await conn.execute(
      'SELECT pet_data FROM user_progress WHERE user_id = ? FOR UPDATE',
      [userId]
    );

    let petData = {};
    if (progRow?.pet_data) {
      try {
        petData = typeof progRow.pet_data === 'string' ? JSON.parse(progRow.pet_data) : progRow.pet_data;
      } catch {
        petData = {};
      }
    }

    if (!Array.isArray(petData.ownedItems)) {
      petData.ownedItems = [];
    }
    if (!petData.ownedItems.includes(cosmeticId)) {
      petData.ownedItems.push(cosmeticId);
    }

    // Tự động trang bị nếu chỉ định petId
    const targetPetId = options.petId || petData.activePetId;
    if (targetPetId && petData.collection && petData.collection[targetPetId]) {
      const pet = petData.collection[targetPetId];
      if (!pet.cosmetics) pet.cosmetics = { hat: null, outfit: null, room: null, effect: null };
      pet.cosmetics[item.category] = cosmeticId;
    }

    await conn.execute(
      `INSERT INTO user_progress (user_id, pet_data)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE pet_data = VALUES(pet_data)`,
      [userId, JSON.stringify(petData)]
    );

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  // 5. Trả về kết quả ví mới và danh sách sở hữu
  const newWallet = await getWallet(userId, db);
  const userCosmetics = await getUserCosmetics(userId, db);

  return {
    ok: true,
    cosmetic: item,
    pricePaid: amountToPay,
    currency,
    isComboDiscounted: isCombo,
    wallet: newWallet,
    ownedIds: userCosmetics.ownedIds,
    petData: userCosmetics.petData,
  };
}

/**
 * Trang bị hoặc tháo bỏ đồ trang trí trên một pet.
 * @param {number} userId
 * @param {string} petInstanceId
 * @param {'room'|'effect'|'hat'|'outfit'} slot
 * @param {string|null} cosmeticId null nếu tháo bỏ
 */
export async function equipCosmetic(userId, petInstanceId, slot, cosmeticId, db = pool) {
  const allowedSlots = ['room', 'effect', 'hat', 'outfit'];
  if (!allowedSlots.includes(slot)) {
    return { ok: false, error: `Vị trí trang bị không hợp lệ: ${slot}` };
  }

  const { ownedIds, userStats, petData } = await getUserCosmetics(userId, db);

  if (!petData?.collection || !petData.collection[petInstanceId]) {
    return { ok: false, error: 'Thú cưng không tồn tại hoặc không thuộc sở hữu của bạn.' };
  }

  if (cosmeticId) {
    const catalog = await getShopCatalog({ includeInactive: true }, db);
    const item = catalog.itemMap?.[cosmeticId] || COSMETIC_MAP[cosmeticId];
    // Cho phép đồ cũ trong SHOP_ITEMS hoặc đồ đã ẩn (is_active=0) nếu người chơi đã sở hữu
    const isOwned = ownedIds.includes(cosmeticId);

    if (item && item.rarity === 'achievement') {
      // Đồ mốc học: kiểm tra điều kiện đạt mốc
      const isUnlocked = checkCosmeticUnlocked(item, userStats);
      if (!isUnlocked) {
        return { ok: false, error: `Bạn chưa đạt điều kiện mở khóa mốc học: ${item.note || item.name}` };
      }
    } else if (!isOwned) {
      return { ok: false, error: 'Bạn chưa sở hữu món đồ trang trí này.' };
    }
  }

  // Cập nhật slot trên pet
  const pet = petData.collection[petInstanceId];
  if (!pet.cosmetics) pet.cosmetics = { hat: null, outfit: null, room: null, effect: null };
  pet.cosmetics[slot] = cosmeticId || null;

  await db.execute(
    `INSERT INTO user_progress (user_id, pet_data)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE pet_data = VALUES(pet_data)`,
    [userId, JSON.stringify(petData)]
  );

  return {
    ok: true,
    petInstanceId,
    slot,
    cosmeticId: cosmeticId || null,
    cosmetics: pet.cosmetics,
    petData,
  };
}
