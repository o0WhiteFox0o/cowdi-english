import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { FRIEND_LIMITS } from '../../shared/game-config.js';
import {
  computeDeviceHash,
  getClientIp,
  isSameDeviceOrIpWithin24h,
  getInviteStats,
} from '../utils/invite-rewards.js';
import {
  createAutoFriendshipFromInvite,
  createHourlyRateLimiter,
  ensureFriendCode,
  resolveUserDisplayName,
  sendFriendRequest,
} from '../utils/friends-manager.js';
import { chooseInviteStarter } from '../utils/gacha-manager.js';
import {
  CARD_INVITE_EXPIRY_DAYS,
  ensureInviteClaimsSchema,
  generateInviteCode,
  generateUniqueInviteCode,
  getInviteEligibility,
  getOrCreatePersonalInvite,
  getUserClaim,
} from '../utils/invite-claims.js';
import {
  ensureGiftCardsSchema,
  reserveGiftCardForInvite,
  claimGiftCardForNewUser,
} from '../utils/gift-cards.js';
import { GACHA_CONFIG } from '../../shared/game-config.js';

// Giữ export cũ cho các module/test đang dùng
export function generateCode(length = FRIEND_LIMITS.CODE_LENGTH) {
  return generateInviteCode(length);
}

function normalizeCode(raw) {
  return String(raw || '').toUpperCase().slice(0, 12);
}

const NOT_ELIGIBLE_MESSAGE = 'Quà pet khởi đầu chỉ dành cho tài khoản mới. Bạn vẫn có thể kết bạn và học cùng nhau!';

async function loadSenderDisplayName(userId, db) {
  const [[user]] = await db.execute(
    `SELECT u.nickname, u.display_name, up.nickname AS progress_nickname, up.pet_data
       FROM users u
       LEFT JOIN user_progress up ON up.user_id = u.id
      WHERE u.id = ?`,
    [userId]
  );
  return resolveUserDisplayName({
    petData: user?.pet_data,
    userNickname: user?.nickname,
    progressNickname: user?.progress_nickname,
    displayName: user?.display_name,
  });
}

function clientDeviceHash(req) {
  const clientDeviceId = req.headers['x-device-id'] || req.body?.deviceId || '';
  return computeDeviceHash(req.headers['user-agent'], clientDeviceId);
}

export function createInvitesRouter({
  db = pool,
  authMiddleware = requireAuth,
  onClaimed,
  ensureSchema = ensureInviteClaimsSchema,
  rateLimiter = createHourlyRateLimiter(),
} = {}) {
  const router = express.Router();
  const schemaReady = async () => {
    try { await ensureSchema(db); } catch (err) {
      console.warn('[invites] ensureInviteClaimsSchema warning:', err.message);
    }
    try { await ensureGiftCardsSchema(db); } catch {
      /* ignore on mock db */
    }
  };

  // ── GET /api/invites/mine/personal — mã mời cá nhân (dùng nhiều lần) ──────
  router.get('/mine/personal', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const senderName = await loadSenderDisplayName(req.user.id, db);
      const info = await getOrCreatePersonalInvite(req.user.id, {
        senderName,
        creatorIp: getClientIp(req),
        creatorDeviceHash: clientDeviceHash(req),
        db,
      });
      res.json({ code: info.code, url: info.url, expires_at: null, personal: true });
    } catch (err) {
      console.error('GET /api/invites/mine/personal error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── GET /api/invites/mine/list — lịch sử thiệp đã gửi ────────────────────
  router.get('/mine/list', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const [rows] = await db.execute(
        `SELECT i.code, i.pet_species, i.message, i.is_personal,
                (SELECT COUNT(*) FROM invite_claims c WHERE c.code = i.code) AS claim_count,
                (SELECT COUNT(*) FROM invite_claims c WHERE c.code = i.code AND c.rewarded_sender = 1) AS rewarded_count,
                i.expires_at, i.created_at
           FROM invites i
          WHERE i.sender_id = ?
          ORDER BY i.created_at DESC LIMIT 50`,
        [req.user.id]
      );
      res.json(rows.map((r) => ({
        ...r,
        claimed: Number(r.claim_count || 0) > 0,
      })));
    } catch (err) {
      console.error('GET /api/invites/mine/list error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── GET /api/invites/mine/stats — thống kê mời bạn & mốc thưởng (FR-RWD-06)
  router.get('/mine/stats', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const stats = await getInviteStats(req.user.id, new Date(), db);
      res.json(stats);
    } catch (err) {
      console.error('GET /api/invites/mine/stats error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── POST /api/invites — tạo thiệp có lời nhắn riêng (dùng nhiều lần, 30 ngày)
  // D1: không còn giới hạn số thiệp / ngày / tuần.
  router.post('/', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const { pet_species = 'cowdi', message = null, gift_card_id = null } = req.body || {};
      const safePet = String(pet_species).slice(0, 32);
      const safeMsg = message ? String(message).slice(0, 280) : null;
      const giftCardId = gift_card_id ? Number(gift_card_id) : null;
      const senderDisplayName = await loadSenderDisplayName(req.user.id, db);
      const creatorIp = getClientIp(req);
      const creatorDeviceHash = clientDeviceHash(req);

      // Thiệp kèm Thẻ tặng pet (D6): giới hạn 3 thẻ/tháng, link hết hạn sau 7 ngày
      if (giftCardId) {
        const code = await generateUniqueInviteCode(db);
        if (!code) return res.status(500).json({ error: 'Không tạo được mã. Thử lại.' });

        const reserved = await reserveGiftCardForInvite({
          ownerId: req.user.id,
          cardId: giftCardId,
          inviteCode: code,
          db,
        });
        if (!reserved.ok) {
          return res.status(reserved.status || 400).json({ error: reserved.error });
        }

        const expiryDays = Number(GACHA_CONFIG.GIFT_CARD_INVITE_EXPIRY_DAYS || 7);
        await db.execute(
          `INSERT INTO invites
             (code, sender_id, sender_name, sender_avatar, pet_species, message,
              creator_ip, creator_device_hash, expires_at, is_personal, gift_card_id)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY), 0, ?)`,
          [code, req.user.id, senderDisplayName, reserved.speciesId, safeMsg || 'Mình tặng bạn 1 thẻ pet đặc biệt!', creatorIp, creatorDeviceHash, expiryDays, giftCardId]
        );
        const [[row]] = await db.execute('SELECT code, expires_at, gift_card_id, pet_species FROM invites WHERE code = ?', [code]);
        return res.json({
          code,
          url: `/i/${code}`,
          expires_at: row?.expires_at || null,
          personal: false,
          gift_card_id: giftCardId,
          pet_species: reserved.speciesId,
        });
      }

      // Không có lời nhắn ⇒ dùng luôn mã cá nhân, không tạo thiệp mới
      if (!safeMsg) {
        const info = await getOrCreatePersonalInvite(req.user.id, {
          senderName: senderDisplayName, creatorIp, creatorDeviceHash, db,
        });
        return res.json({ code: info.code, url: info.url, expires_at: null, personal: true });
      }

      const code = await generateUniqueInviteCode(db);
      if (!code) return res.status(500).json({ error: 'Không tạo được mã. Thử lại.' });

      await db.execute(
        `INSERT INTO invites
           (code, sender_id, sender_name, sender_avatar, pet_species, message,
            creator_ip, creator_device_hash, expires_at, is_personal)
         VALUES (?, ?, ?, NULL, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY), 0)`,
        [code, req.user.id, senderDisplayName, safePet, safeMsg, creatorIp, creatorDeviceHash, CARD_INVITE_EXPIRY_DAYS]
      );
      const [[row]] = await db.execute('SELECT code, expires_at FROM invites WHERE code = ?', [code]);

      // NFR-06: ghi sự kiện invite_shared
      db.execute(
        `INSERT INTO app_events (user_id, name, props) VALUES (?, 'invite_shared', ?)`,
        [req.user.id, JSON.stringify({ code, petSpecies: safePet })]
      ).catch(() => {});

      res.json({ code, url: `/i/${code}`, expires_at: row?.expires_at || null, personal: false });
    } catch (err) {
      console.error('POST /api/invites error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── GET /api/invites/:code — đọc thông tin thiệp (không cần auth) ────────
  router.get('/:code', async (req, res) => {
    try {
      const code = normalizeCode(req.params.code);
      const [[row]] = await db.execute(
        `SELECT i.code, i.sender_id, i.sender_name, i.pet_species, i.message, i.is_personal,
                i.gift_card_id, i.expires_at, i.created_at,
                u.nickname AS sender_nickname
           FROM invites i
           LEFT JOIN users u ON u.id = i.sender_id
          WHERE i.code = ?`,
        [code]
      );
      if (!row) return res.status(404).json({ error: 'Thiệp không tồn tại hoặc đã hết hạn.' });

      const personal = Number(row.is_personal || 0) === 1;
      const expired = !personal && Boolean(row.expires_at) && new Date(row.expires_at) < new Date();
      // NFR-03: chỉ trả biệt danh, không trả ảnh Google / email / IP
      res.json({
        code: row.code,
        sender_id: row.sender_id,
        sender_name: row.sender_nickname || row.sender_name || 'Một người bạn',
        pet_species: row.pet_species,
        gift_card_id: row.gift_card_id || null,
        message: row.message,
        personal,
        // Một mã dùng được cho nhiều người mới ⇒ thiệp không bao giờ "đã bị người khác nhận"
        claimed: false,
        expires_at: personal ? null : row.expires_at,
        created_at: row.created_at,
        expired,
      });
    } catch (err) {
      console.error('GET /api/invites/:code error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── POST /api/invites/:code/claim — bước 1: ghi nhận lời mời + kết bạn ───
  // Bước 2 (chọn pet) ở POST /api/starter/choose. Vẫn nhận `starterChoice`
  // trong body để tương thích (gọi bước 2 ngay).
  router.post('/:code/claim', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const code = normalizeCode(req.params.code);
      const starterChoice = req.body?.starterChoice;
      const wantsChoice = starterChoice === 'cowdi' || starterChoice === 'pull';

      const [[row]] = await db.execute(
        `SELECT sender_id, expires_at, created_at, is_personal, creator_seen_at,
                creator_ip, creator_device_hash
           FROM invites
          WHERE code = ?`,
        [code]
      );
      if (!row) return res.status(404).json({ error: 'Thiệp không tồn tại.' });
      let giftCardId = null;
      try {
        const [[gcRow]] = await db.execute('SELECT gift_card_id FROM invites WHERE code = ?', [code]);
        giftCardId = gcRow?.gift_card_id || null;
      } catch {
        /* ignore on fake/old db */
      }
      const personal = Number(row.is_personal || 0) === 1;
      if (row.sender_id === req.user.id) {
        return res.status(400).json({ error: 'Đây là mã mời của bạn.', code: 'OWN_INVITE' });
      }

      const finishWithChoice = async (base) => {
        if (!wantsChoice) return res.json(base);
        const chosen = await chooseInviteStarter({ userId: req.user.id, choice: starterChoice, db });
        if (!chosen.ok) return res.status(chosen.status || 400).json({ ...base, error: chosen.error });
        return res.json({ ...base, starter: chosen.starter, petData: chosen.petData, alreadyChosen: chosen.already });
      };

      // Đã từng được mời: cùng mã ⇒ idempotent; mã khác ⇒ từ chối
      const existing = await getUserClaim(req.user.id, db);
      if (existing) {
        if (existing.code === code) {
          return finishWithChoice({ ok: true, already: true, starterChoice: existing.starter_choice || null });
        }
        return res.status(409).json({ error: 'Tài khoản này đã được mời rồi.', code: 'ALREADY_INVITED' });
      }

      if (!personal && row.expires_at && new Date(row.expires_at) < new Date()) {
        return res.status(410).json({ error: 'Thiệp đã hết hạn.' });
      }

      const elig = await getInviteEligibility(req.user.id, { db });
      if (!elig.eligible) {
        return res.status(409).json({ error: NOT_ELIGIBLE_MESSAGE, code: 'NOT_ELIGIBLE', reason: elig.reason });
      }

      // FR-RWD-01: lưu IP & device_hash, gắn flagged = 1 nếu trùng người gửi trong 24h
      const claimIp = getClientIp(req);
      const claimDeviceHash = clientDeviceHash(req);
      const flagged = isSameDeviceOrIpWithin24h({
        creatorIp: row.creator_ip,
        creatorDeviceHash: row.creator_device_hash,
        createdAt: row.creator_seen_at || row.created_at,
        claimIp,
        claimDeviceHash,
      }) ? 1 : 0;

      try {
        await db.execute(
          `INSERT INTO invite_claims
             (code, sender_id, claimed_by, claim_ip, claim_device_hash, flagged)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [code, row.sender_id, req.user.id, claimIp, claimDeviceHash, flagged]
        );
      } catch (err) {
        if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) {
          const again = await getUserClaim(req.user.id, db);
          if (again?.code === code) {
            return finishWithChoice({ ok: true, already: true, starterChoice: again.starter_choice || null });
          }
          return res.status(409).json({ error: 'Tài khoản này đã được mời rồi.', code: 'ALREADY_INVITED' });
        }
        throw err;
      }

      // FR-FRD-01 & FR-RWD-03: tự tạo quan hệ accepted (kể cả khi flagged)
      await createAutoFriendshipFromInvite(row.sender_id, req.user.id, db);

      if (typeof onClaimed === 'function') {
        await onClaimed({ senderId: row.sender_id, receiverId: req.user.id, code, flagged: Boolean(flagged), db });
      }

      // NFR-06: ghi sự kiện invite_claimed
      db.execute(
        `INSERT INTO app_events (user_id, name, props) VALUES (?, 'invite_claimed', ?)`,
        [req.user.id, JSON.stringify({ code, personal, flagged: Boolean(flagged), starterChoice: wantsChoice ? starterChoice : null })]
      ).catch(() => {});

      // Nếu thiệp kèm Thẻ tặng pet (D6): cấp thẳng pet được tặng cho người mới
      if (giftCardId) {
        const gcRes = await claimGiftCardForNewUser({
          userId: req.user.id,
          giftCardId,
          inviteCode: code,
          db,
        });
        if (!gcRes.ok) {
          return res.status(gcRes.status || 400).json({ error: gcRes.error });
        }
        return res.json({
          ok: true,
          already: false,
          flagged: Boolean(flagged),
          giftCardClaimed: true,
          starter: { choice: 'gift_card', speciesId: gcRes.speciesId },
          petData: gcRes.petData,
        });
      }

      return finishWithChoice({ ok: true, already: false, flagged: Boolean(flagged) });
    } catch (err) {
      console.error('POST /api/invites/:code/claim error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // ── POST /api/invites/:code/befriend — người không đủ điều kiện: chỉ kết bạn (3.4)
  router.post('/:code/befriend', authMiddleware, async (req, res) => {
    try {
      const code = normalizeCode(req.params.code);
      const [[row]] = await db.execute('SELECT sender_id FROM invites WHERE code = ?', [code]);
      if (!row) return res.status(404).json({ error: 'Thiệp không tồn tại.' });
      if (row.sender_id === req.user.id) {
        return res.status(400).json({ error: 'Đây là mã mời của bạn.' });
      }
      const info = await ensureFriendCode(row.sender_id, db);
      if (!info?.friendCode) return res.status(404).json({ error: 'Không tìm thấy người mời.' });
      const result = await sendFriendRequest(req.user.id, info.friendCode, { source: 'code', rateLimiter, db });
      if (!result.ok) {
        return res.status(result.status || 400).json({ error: result.messageVi || result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/invites/:code/befriend error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  return router;
}

export default createInvitesRouter();
