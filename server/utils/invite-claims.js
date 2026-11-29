// ============================================================
// Cowdi English — Invite Claims & Starter Choice (GEMINI-INVITE-STARTER-FIX v1.0)
// - Mã mời cá nhân dùng nhiều lần (invites.is_personal = 1, không hết hạn)
// - Mỗi lượt nhận ghi 1 dòng invite_claims (mỗi tài khoản chỉ được mời 1 lần)
// - Server giữ trạng thái "chờ chọn pet khởi đầu" (starter_choice IS NULL)
// - Chọn Quay pet ⇒ bỏ quyền nhận Cowdi (user_progress.starter_locked = 'pull')
// ============================================================

import crypto from 'node:crypto';
import pool from '../config/database.js';
import { FRIEND_LIMITS, GACHA_CONFIG, INVITE_REWARDS } from '../../shared/game-config.js';

export const NEW_ACCOUNT_MAX_AGE_DAYS = INVITE_REWARDS.NEW_ACCOUNT_MAX_AGE_DAYS;
export const CARD_INVITE_EXPIRY_DAYS = INVITE_REWARDS.CARD_EXPIRY_DAYS;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// ── Schema (idempotent, chạy 1 lần / process / pool) ────────────────────────
const ensuredPools = new WeakSet();

async function columnInfo(db, table, column) {
  const [rows] = await db.execute(
    `SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0] || null;
}

async function addColumnIfMissing(db, table, column, def) {
  if (await columnInfo(db, table, column)) return false;
  await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  return true;
}

/**
 * Tạo bảng invite_claims, thêm cột mới và chép dữ liệu nhận thiệp cũ sang.
 * An toàn khi gọi nhiều lần.
 */
export async function ensureInviteClaimsSchema(db = pool) {
  if (ensuredPools.has(db)) return;
  await addColumnIfMissing(db, 'invites', 'is_personal', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColumnIfMissing(db, 'invites', 'creator_seen_at', 'DATETIME NULL DEFAULT NULL');
  await addColumnIfMissing(db, 'invites', 'starter_choice', 'VARCHAR(16) DEFAULT NULL');
  await addColumnIfMissing(db, 'invites', 'starter_species', 'VARCHAR(32) DEFAULT NULL');
  const exp = await columnInfo(db, 'invites', 'expires_at');
  if (exp && exp.IS_NULLABLE !== 'YES') {
    await db.query('ALTER TABLE invites MODIFY expires_at DATETIME NULL');
  }
  await addColumnIfMissing(db, 'user_progress', 'starter_locked', 'VARCHAR(16) DEFAULT NULL');

  await db.query(`
    CREATE TABLE IF NOT EXISTS invite_claims (
      id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      code               VARCHAR(12)  NOT NULL,
      sender_id          INT UNSIGNED NOT NULL,
      claimed_by         INT UNSIGNED NOT NULL,
      claimed_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      claim_ip           VARCHAR(64)  DEFAULT NULL,
      claim_device_hash  VARCHAR(128) DEFAULT NULL,
      flagged            TINYINT(1)   NOT NULL DEFAULT 0,
      starter_choice     VARCHAR(16)  DEFAULT NULL,
      starter_species    VARCHAR(32)  DEFAULT NULL,
      rewarded_sender    TINYINT(1)   NOT NULL DEFAULT 0,
      rewarded_at        DATETIME NULL DEFAULT NULL,
      UNIQUE KEY uq_claim_user (claimed_by),
      INDEX idx_claim_sender (sender_id, rewarded_sender),
      INDEX idx_claim_code (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await migrateLegacyClaims(db);
  ensuredPools.add(db);
}

/**
 * Chép các thiệp cũ đã có người nhận sang invite_claims (INSERT IGNORE ⇒ idempotent).
 * Thiệp cũ nhận trước GĐ6 không lưu lựa chọn pet ⇒ đánh dấu 'legacy' để không bị hỏi lại.
 */
export async function migrateLegacyClaims(db = pool) {
  const [res] = await db.query(`
    INSERT IGNORE INTO invite_claims
      (code, sender_id, claimed_by, claimed_at, claim_ip, claim_device_hash, flagged,
       starter_choice, starter_species, rewarded_sender, rewarded_at)
    SELECT code, sender_id, claimed_by, COALESCE(claimed_at, created_at), claim_ip, claim_device_hash, flagged,
           COALESCE(starter_choice, 'legacy'), starter_species, rewarded_sender, rewarded_at
      FROM invites
     WHERE claimed_by IS NOT NULL
  `);
  return Number(res?.affectedRows || 0);
}

// ── Mã ngẫu nhiên ───────────────────────────────────────────────────────────
export function generateInviteCode(length = FRIEND_LIMITS.CODE_LENGTH) {
  const ALPHABET = FRIEND_LIMITS.CODE_ALPHABET;
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export async function generateUniqueInviteCode(db = pool) {
  for (let i = 0; i < 8; i++) {
    const candidate = generateInviteCode();
    const [[exists]] = await db.execute('SELECT 1 AS x FROM invites WHERE code = ?', [candidate]);
    if (!exists) return candidate;
  }
  return null;
}

/**
 * Lấy (hoặc tạo lười) mã mời cá nhân của user: dùng nhiều lần, không hết hạn.
 * Cập nhật IP/thiết bị người gửi mỗi lần mở để chống gian lận vẫn có tác dụng.
 */
export async function getOrCreatePersonalInvite(
  userId,
  { senderName = '', creatorIp = null, creatorDeviceHash = null, db = pool } = {}
) {
  const [[existing]] = await db.execute(
    'SELECT code FROM invites WHERE sender_id = ? AND is_personal = 1 ORDER BY created_at ASC LIMIT 1',
    [userId]
  );
  if (existing) {
    await db.execute(
      `UPDATE invites
          SET creator_ip = COALESCE(?, creator_ip),
              creator_device_hash = COALESCE(?, creator_device_hash),
              creator_seen_at = NOW()
        WHERE code = ?`,
      [creatorIp, creatorDeviceHash, existing.code]
    );
    return { code: existing.code, url: `/i/${existing.code}`, created: false };
  }
  const code = await generateUniqueInviteCode(db);
  if (!code) throw new Error('Không tạo được mã mời.');
  await db.execute(
    `INSERT INTO invites
       (code, sender_id, sender_name, sender_avatar, pet_species, message,
        creator_ip, creator_device_hash, creator_seen_at, expires_at, is_personal)
     VALUES (?, ?, ?, NULL, 'cowdi', NULL, ?, ?, NOW(), NULL, 1)`,
    [code, userId, String(senderName || '').slice(0, 255), creatorIp, creatorDeviceHash]
  );
  return { code, url: `/i/${code}`, created: true };
}

// ── Định nghĩa "tài khoản mới" (3.3) ────────────────────────────────────────
export function countCompletedLessons(prog) {
  let n = Number(prog?.lessons_completed || 0);
  if (n === 0 && prog?.completed_lessons) {
    try {
      const parsed = typeof prog.completed_lessons === 'string'
        ? JSON.parse(prog.completed_lessons)
        : prog.completed_lessons;
      if (Array.isArray(parsed)) n = parsed.length;
    } catch { /* ignore */ }
  }
  return n;
}

/**
 * Hàm thuần: tài khoản đủ điều kiện được mời khi đồng thời
 * chưa có claim, chưa học bài nào và tạo chưa quá 7 ngày.
 */
export function isEligibleNewAccount({ hasClaim, lessonsCompleted, accountCreatedAt, now = new Date() }) {
  if (hasClaim) return { eligible: false, reason: 'already_invited' };
  if (Number(lessonsCompleted || 0) > 0) return { eligible: false, reason: 'has_lessons' };
  const createdMs = accountCreatedAt ? new Date(accountCreatedAt).getTime() : Number.NaN;
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  if (Number.isFinite(createdMs) && nowMs - createdMs > NEW_ACCOUNT_MAX_AGE_DAYS * MS_PER_DAY) {
    return { eligible: false, reason: 'account_too_old' };
  }
  return { eligible: true, reason: null };
}

export async function getUserClaim(userId, db = pool) {
  const [[row]] = await db.execute(
    'SELECT id, code, sender_id, starter_choice, starter_species FROM invite_claims WHERE claimed_by = ? LIMIT 1',
    [userId]
  );
  return row || null;
}

export async function getInviteEligibility(userId, { db = pool, now = new Date() } = {}) {
  const claim = await getUserClaim(userId, db);
  const [[prog]] = await db.execute(
    'SELECT lessons_completed, completed_lessons FROM user_progress WHERE user_id = ?',
    [userId]
  );
  const [[userRow]] = await db.execute('SELECT created_at FROM users WHERE id = ?', [userId]);
  const result = isEligibleNewAccount({
    hasClaim: Boolean(claim),
    lessonsCompleted: countCompletedLessons(prog),
    accountCreatedAt: userRow?.created_at,
    now,
  });
  return { ...result, claim };
}

// ── Pet data helpers ────────────────────────────────────────────────────────
export function parsePetData(raw) {
  if (!raw) return { activePetId: null, collection: {}, ownedItems: [] };
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) || { activePetId: null, collection: {}, ownedItems: [] }; }
    catch { return { activePetId: null, collection: {}, ownedItems: [] }; }
  }
  return { ...raw };
}

function skillSum(pet) {
  const s = pet?.skills || {};
  return ['listening', 'speaking', 'reading', 'writing'].reduce((t, k) => t + (Number(s[k]) || 0), 0);
}

/** Cowdi do client/server tự cấp, chưa được nuôi (0 XP, chưa tiến hoá). */
export function isUntouchedAutoCowdi(pet) {
  if (!pet || pet.speciesId !== 'cowdi') return false;
  if (pet.source && pet.source !== 'starter') return false;
  if (Number(pet.evolution || 0) > 0) return false;
  if (Number(pet.totalXpEarned || 0) > 0) return false;
  return skillSum(pet) === 0;
}

/**
 * 3.3: Khi chọn Quay mà tài khoản chỉ có 1 Cowdi tự tạo chưa nuôi ⇒ xoá Cowdi đó
 * và gỡ "Khăn Bạn Đầu Tiên". Trả về petData mới (không sửa input).
 */
export function stripAutoCowdi(petData) {
  const data = { ...(petData || {}) };
  const collection = { ...(data.collection || {}) };
  const ids = Object.keys(collection);
  if (ids.length !== 1 || !isUntouchedAutoCowdi(collection[ids[0]])) {
    return { petData: { ...data, collection }, removed: [] };
  }
  delete collection[ids[0]];
  const ownedItems = Array.isArray(data.ownedItems)
    ? data.ownedItems.filter((id) => id !== GACHA_CONFIG.FIRST_FRIEND_SCARF_ID)
    : [];
  return {
    petData: {
      ...data,
      collection,
      ownedItems,
      activePetId: data.activePetId === ids[0] ? null : data.activePetId,
    },
    removed: ids,
  };
}

/**
 * 3.3: Với tài khoản đã chọn Quay (starter_locked = 'pull'), bỏ mọi Cowdi khởi đầu
 * mà client đẩy lên nhưng DB chưa có sẵn. Sửa trực tiếp `clean`.
 */
export function filterLockedStarterCowdi(clean, oldData, starterLocked) {
  if (starterLocked !== 'pull' || !clean?.collection || typeof clean.collection !== 'object') {
    return { removed: [] };
  }
  const removed = [];
  for (const [id, pet] of Object.entries(clean.collection)) {
    if (!pet || pet.speciesId !== 'cowdi') continue;
    if (pet.source && pet.source !== 'starter') continue;
    if (oldData?.collection?.[id]) continue;
    delete clean.collection[id];
    removed.push(id);
  }
  if (removed.length > 0) {
    if (Array.isArray(clean.ownedItems) && !(oldData?.ownedItems || []).includes(GACHA_CONFIG.FIRST_FRIEND_SCARF_ID)) {
      clean.ownedItems = clean.ownedItems.filter((x) => x !== GACHA_CONFIG.FIRST_FRIEND_SCARF_ID);
    }
    if (!clean.collection[clean.activePetId]) {
      clean.activePetId = oldData?.collection?.[oldData?.activePetId]
        ? oldData.activePetId
        : (Object.keys(clean.collection)[0] || null);
    }
  }
  return { removed };
}

/**
 * Bảo vệ PUT /api/pet-data: client không được xoá trắng bộ sưu tập
 * hay làm mất pet do server cấp (quay khởi đầu) mà client chưa biết.
 */
export function protectServerGrantedPets(clean, oldData) {
  const oldCol = oldData?.collection;
  if (!oldCol || typeof oldCol !== 'object' || Object.keys(oldCol).length === 0) return;
  if (!clean.collection || typeof clean.collection !== 'object') return;
  if (Object.keys(clean.collection).length === 0) {
    clean.collection = { ...oldCol };
    if (!clean.collection[clean.activePetId]) clean.activePetId = oldData.activePetId || Object.keys(oldCol)[0];
    return;
  }
  for (const [id, pet] of Object.entries(oldCol)) {
    if (!clean.collection[id] && pet?.source === 'starter_pull') {
      clean.collection[id] = pet;
    }
  }
}

// ── Trạng thái pet khởi đầu ─────────────────────────────────────────────────
export async function getStarterStatus(userId, { db = pool, now = new Date() } = {}) {
  const elig = await getInviteEligibility(userId, { db, now });
  const [[prog]] = await db.execute('SELECT pet_data FROM user_progress WHERE user_id = ?', [userId]);
  const petData = parsePetData(prog?.pet_data);
  const hasPet = Object.keys(petData.collection || {}).length > 0;
  const claim = elig.claim;
  const choice = claim?.starter_choice || null;
  return {
    hasPet,
    eligible: elig.eligible,
    reason: elig.reason,
    claimCode: claim?.code || null,
    pendingInvite: claim && !choice ? claim.code : null,
    choiceMade: choice === 'cowdi' || choice === 'pull' ? choice : null,
  };
}
