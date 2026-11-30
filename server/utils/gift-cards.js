// ============================================================
// Cowdi English — Pet Gift Cards Manager (GĐ7 · D6, Q3)
// - Thẻ tặng pet khi quay trùng pet giới hạn.
// - Gửi qua InviteSheet (tối đa 3 thẻ/tháng dương lịch).
// - Link mời mang thẻ hết hạn sau 7 ngày -> trả thẻ về held.
// - Thẻ chưa tặng hết hạn sau 60 ngày -> +10 Gem (gift_card_expired).
// ============================================================

import pool from '../config/database.js';
import { GACHA_CONFIG } from '../../shared/game-config.js';
import { parsePetData, stripAutoCowdi } from './invite-claims.js';

let giftCardsSchemaEnsured = false;

export async function ensureGiftCardsSchema(db = pool) {
  if (giftCardsSchemaEnsured && db === pool) return;
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS pet_gift_cards (
        id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        owner_id      INT UNSIGNED NOT NULL,
        species_id    VARCHAR(32) NOT NULL,
        status        VARCHAR(16) NOT NULL DEFAULT 'held',
        invite_code   VARCHAR(24) DEFAULT NULL,
        recipient_id  INT UNSIGNED DEFAULT NULL,
        source_ref_id VARCHAR(64) DEFAULT NULL,
        created_at    DATETIME NOT NULL,
        expires_at    DATETIME NOT NULL,
        sent_at       DATETIME DEFAULT NULL,
        claimed_at    DATETIME DEFAULT NULL,
        expired_at    DATETIME DEFAULT NULL,
        INDEX idx_gift_owner_status (owner_id, status),
        INDEX idx_gift_invite_code (invite_code),
        INDEX idx_gift_expires (status, expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS user_banner_progress (
        id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id         INT UNSIGNED NOT NULL,
        banner_id       VARCHAR(48) NOT NULL,
        new_lessons     INT NOT NULL DEFAULT 0,
        claimed_banner  TINYINT(1) NOT NULL DEFAULT 0,
        claimed_cowdi   TINYINT(1) NOT NULL DEFAULT 0,
        updated_at      DATETIME DEFAULT NULL,
        UNIQUE KEY uq_user_banner (user_id, banner_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invites'
         AND COLUMN_NAME = 'gift_card_id'`
    );
    if (Array.isArray(cols) && cols.length === 0) {
      await db.execute(`ALTER TABLE invites ADD COLUMN gift_card_id BIGINT UNSIGNED DEFAULT NULL`);
    }
    if (db === pool) giftCardsSchemaEnsured = true;
  } catch (err) {
    if (db === pool) {
      console.warn('[gift-cards] ensureGiftCardsSchema warning:', err.message);
    }
  }
}

export async function createGiftCard({ ownerId, speciesId, sourceRefId = null, db = pool }) {
  const expiryDays = Number(GACHA_CONFIG.GIFT_CARD_EXPIRY_DAYS || 60);
  const [res] = await db.execute(
    `INSERT INTO pet_gift_cards (owner_id, species_id, status, source_ref_id, created_at, expires_at)
     VALUES (?, ?, 'held', ?, UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
    [ownerId, speciesId, sourceRefId, expiryDays]
  );
  return {
    id: res?.insertId || null,
    ownerId,
    speciesId,
    status: 'held',
    expiryDays,
  };
}

/**
 * 1) Hoàn thẻ về 'held' nếu thiệp mời kèm thẻ đã hết hạn (7 ngày) mà chưa có ai nhận.
 * 2) Đổi thẻ 'held' quá hạn 60 ngày sang +10 Gem (reason = 'gift_card_expired').
 */
export async function expireGiftCards({ ownerId = null, db = pool } = {}) {
  const gemAmount = Number(GACHA_CONFIG.GIFT_CARD_EXPIRED_GEM || 10);
  const ownerFilter = ownerId ? ' AND c.owner_id = ?' : '';
  const ownerParams = ownerId ? [ownerId] : [];

  // 1) Link mời kèm thẻ hết hạn -> trả thẻ về held
  try {
    await db.execute(
      `UPDATE pet_gift_cards c
       JOIN invites i ON i.code = c.invite_code
       SET c.status = 'held', c.invite_code = NULL, c.sent_at = NULL
       WHERE c.status = 'sent'
         AND i.expires_at IS NOT NULL
         AND i.expires_at <= UTC_TIMESTAMP()${ownerFilter}`,
      ownerParams
    );
  } catch {
    /* ignore on mock DB without JOIN support */
  }

  // 2) Thẻ held quá hạn 60 ngày -> expired + +10 Gem
  const whereOwner = ownerId ? ' AND owner_id = ?' : '';
  const [expiredRows] = await db.execute(
    `SELECT id, owner_id, species_id FROM pet_gift_cards
     WHERE status = 'held' AND expires_at <= UTC_TIMESTAMP()${whereOwner}`,
    ownerParams
  );

  const expiredIds = [];
  for (const row of expiredRows || []) {
    const [upd] = await db.execute(
      `UPDATE pet_gift_cards
       SET status = 'expired', expired_at = UTC_TIMESTAMP()
       WHERE id = ? AND status = 'held'`,
      [row.id]
    );
    if (upd?.affectedRows > 0) {
      await db.execute(
        `INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
         VALUES (?, 'gem', ?, 'gift_card_expired', ?)`,
        [row.owner_id, gemAmount, `gift_card_exp:${row.id}`]
      );
      expiredIds.push(row.id);
    }
  }
  return { expiredCount: expiredIds.length, expiredIds, gemPerCard: gemAmount };
}

/**
 * Tính mốc đầu/cuối tháng dương lịch theo giờ Việt Nam (UTC+7), trả về chuỗi UTC DATETIME & epoch giây.
 */
export function getVnMonthUtcRange(now = new Date()) {
  const VN_OFFSET_MS = 7 * 3600 * 1000;
  const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
  const y = vnNow.getUTCFullYear();
  const m = vnNow.getUTCMonth(); // 0..11
  const startUtcMs = Date.UTC(y, m, 1, 0, 0, 0) - VN_OFFSET_MS;
  const endUtcMs = Date.UTC(y, m + 1, 1, 0, 0, 0) - VN_OFFSET_MS;
  const fmt = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  return {
    startUtc: fmt(startUtcMs),
    endUtc: fmt(endUtcMs),
    startSec: Math.floor(startUtcMs / 1000),
    endSec: Math.floor(endUtcMs / 1000),
    vnMonth: `${y}-${String(m + 1).padStart(2, '0')}`,
  };
}

export async function getMonthlySentGiftCardCount(userId, db = pool, now = new Date()) {
  const { startUtc, endUtc } = getVnMonthUtcRange(now);
  const [[row]] = await db.execute(
    `SELECT COUNT(*) AS cnt FROM pet_gift_cards
     WHERE owner_id = ?
       AND status IN ('sent', 'claimed')
       AND sent_at IS NOT NULL
       AND sent_at >= ? AND sent_at < ?`,
    [userId, startUtc, endUtc]
  );
  return Number(row?.cnt || 0);
}

export async function getGiftCardSummary(userId, db = pool, now = new Date()) {
  await ensureGiftCardsSchema(db);
  await expireGiftCards({ ownerId: userId, db });

  const [cards] = await db.execute(
    `SELECT id, species_id, status, invite_code, recipient_id, created_at, expires_at, sent_at, claimed_at
     FROM pet_gift_cards
     WHERE owner_id = ?
     ORDER BY id DESC
     LIMIT 50`,
    [userId]
  );
  const monthlySentCount = await getMonthlySentGiftCardCount(userId, db, now);
  const monthlyLimit = Number(GACHA_CONFIG.GIFT_CARD_MONTHLY_SEND_LIMIT || 3);

  return {
    heldCards: (cards || []).filter((c) => c.status === 'held'),
    sentCards: (cards || []).filter((c) => c.status === 'sent'),
    cards: cards || [],
    monthlySentCount,
    monthlyLimit,
    remainingMonthlySends: Math.max(0, monthlyLimit - monthlySentCount),
  };
}

/**
 * Khoá 1 thẻ tặng 'held' để gắn vào thiệp mời (giới hạn 3 thẻ/tháng dương lịch theo giờ VN).
 */
export async function reserveGiftCardForInvite({ ownerId, cardId, inviteCode, db = pool, now = new Date() }) {
  await ensureGiftCardsSchema(db);
  await expireGiftCards({ ownerId, db });

  const monthlySentCount = await getMonthlySentGiftCardCount(ownerId, db, now);
  const monthlyLimit = Number(GACHA_CONFIG.GIFT_CARD_MONTHLY_SEND_LIMIT || 3);
  if (monthlySentCount >= monthlyLimit) {
    return {
      ok: false,
      status: 429,
      error: `Bạn đã đạt giới hạn tặng tối đa ${monthlyLimit} thẻ/tháng. Hãy thử lại vào tháng sau!`,
    };
  }

  const [[card]] = await db.execute(
    `SELECT id, species_id, status FROM pet_gift_cards WHERE id = ? AND owner_id = ? LIMIT 1`,
    [cardId, ownerId]
  );
  if (!card) {
    return { ok: false, status: 404, error: 'Không tìm thấy thẻ tặng pet.' };
  }
  if (card.status !== 'held') {
    return { ok: false, status: 409, error: 'Thẻ tặng này đã được gửi hoặc đã hết hạn.' };
  }

  const [upd] = await db.execute(
    `UPDATE pet_gift_cards
     SET status = 'sent', invite_code = ?, sent_at = UTC_TIMESTAMP()
     WHERE id = ? AND owner_id = ? AND status = 'held'`,
    [inviteCode, cardId, ownerId]
  );
  if (!upd?.affectedRows) {
    return { ok: false, status: 409, error: 'Không thể giữ thẻ tặng, vui lòng thử lại.' };
  }

  return { ok: true, cardId: card.id, speciesId: card.species_id };
}

/**
 * Người mới nhận thiệp kèm thẻ tặng pet: nhận đúng pet được tặng (C1, source = 'gift_card').
 */
export async function claimGiftCardForNewUser({ userId, giftCardId, inviteCode, db = pool }) {
  await ensureGiftCardsSchema(db);
  const [[card]] = await db.execute(
    `SELECT id, owner_id, species_id, status FROM pet_gift_cards WHERE id = ? LIMIT 1`,
    [giftCardId]
  );
  if (!card) {
    return { ok: false, status: 404, error: 'Thẻ tặng pet không tồn tại.' };
  }
  if (card.owner_id === userId) {
    return { ok: false, status: 400, error: 'Không thể tự nhận thẻ tặng của chính mình.' };
  }
  if (card.status === 'claimed') {
    return { ok: false, status: 409, error: 'Thẻ tặng pet này đã có người nhận rồi.' };
  }
  if (card.status === 'expired') {
    return { ok: false, status: 410, error: 'Thẻ tặng pet này đã hết hạn.' };
  }

  const [upd] = await db.execute(
    `UPDATE pet_gift_cards
     SET status = 'claimed', recipient_id = ?, claimed_at = UTC_TIMESTAMP()
     WHERE id = ? AND status IN ('held', 'sent')`,
    [userId, giftCardId]
  );
  if (!upd?.affectedRows) {
    return { ok: false, status: 409, error: 'Thẻ tặng pet đã được nhận.' };
  }

  const [[prog]] = await db.execute(
    'SELECT pet_data FROM user_progress WHERE user_id = ?',
    [userId]
  );
  let petData = parsePetData(prog?.pet_data);
  petData = stripAutoCowdi(petData).petData;
  if (!petData.collection || typeof petData.collection !== 'object') {
    petData.collection = {};
  }

  const now = new Date().toISOString();
  const instanceId = `${card.species_id}_${Date.now()}`;
  const pet = {
    instanceId,
    speciesId: card.species_id,
    customName: '',
    evolution: 0,
    skills: { listening: 0, speaking: 0, reading: 0, writing: 0 },
    needs: { energy: 80, happiness: 80, health: 80, knowledge: 80 },
    cosmetics: { hat: null, outfit: null, room: null, effect: null },
    totalXpEarned: 0,
    source: 'gift_card',
    needsUpdatedAt: now,
    unlockedAt: now,
  };
  petData.collection[instanceId] = pet;
  petData.activePetId = instanceId;
  petData.starterLocked = 'gift_card';

  await db.execute(
    `INSERT INTO user_progress (user_id, pet_data)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE pet_data = VALUES(pet_data)`,
    [userId, JSON.stringify(petData)]
  );

  await db.execute(
    `UPDATE invite_claims
     SET starter_choice = 'gift_card', starter_species = ?, starter_chosen_at = COALESCE(starter_chosen_at, NOW())
     WHERE claimed_by = ? AND code = ?`,
    [card.species_id, userId, inviteCode]
  );

  return {
    ok: true,
    speciesId: card.species_id,
    pet,
    petData,
  };
}
