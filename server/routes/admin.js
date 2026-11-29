import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import pool from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { COSMETIC_RARITIES, ALL_COSMETIC_ITEMS } from '../../shared/cosmetics-data.js';
import { invalidateShopCatalogCache } from '../utils/cosmetics-manager.js';
import { listSuspiciousPairs } from '../utils/arena-anti-abuse.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COSMETICS_STORAGE_DIR = path.resolve(__dirname, '../storage/cosmetics');

const uploadCosmeticImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.mimetype);
    cb(ok ? null : new Error('Chỉ hỗ trợ ảnh PNG, JPG, WebP hoặc GIF.'), ok);
  },
});

const router = express.Router();

// Tất cả route dưới đây đều yêu cầu admin
router.use(requireAuth, requireAdmin);

// ── GET /api/admin/overview ───────────────────────────────────────
//   Trả về toàn bộ chỉ số dashboard: KPI + timeseries + top users + churn
router.get('/overview', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days || '30', 10) || 30, 90);

    // 1) KPI tổng
    const [[totals]] = await pool.execute(
      `SELECT
         (SELECT COUNT(*) FROM users)                                                            AS totalUsers,
         (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY))        AS newToday,
         (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY))        AS newWeek,
         (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY))       AS newMonth,
         (SELECT COUNT(DISTINCT user_id) FROM daily_traffic WHERE date = CURDATE())              AS dau,
         (SELECT COUNT(DISTINCT user_id) FROM daily_traffic
            WHERE date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY))                                   AS wau,
         (SELECT COUNT(DISTINCT user_id) FROM daily_traffic
            WHERE date >= DATE_SUB(CURDATE(), INTERVAL 29 DAY))                                  AS mau,
         (SELECT IFNULL(SUM(hits), 0) FROM daily_traffic WHERE date = CURDATE())                 AS hitsToday,
         (SELECT IFNULL(SUM(hits), 0) FROM daily_traffic
            WHERE date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY))                                   AS hitsWeek
      `
    );

    // 2) Timeseries: signups + active users + traffic theo ngày (N ngày gần nhất)
    const [signupRows] = await pool.execute(
      `SELECT DATE(created_at) AS d, COUNT(*) AS c
         FROM users
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        GROUP BY d ORDER BY d ASC`,
      [days]
    );
    const [activeRows] = await pool.execute(
      `SELECT date AS d, COUNT(DISTINCT user_id) AS c, SUM(hits) AS hits
         FROM daily_traffic
        WHERE date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        GROUP BY date ORDER BY date ASC`,
      [days]
    );

    // Lấp ngày trống để vẽ chart liền mạch
    const series = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isoDate = (offset) => {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      return d.toISOString().slice(0, 10);
    };
    const sMap = new Map(signupRows.map(r => [String(r.d).slice(0, 10), Number(r.c)]));
    const aMap = new Map(activeRows.map(r => [String(r.d).slice(0, 10), { active: Number(r.c), hits: Number(r.hits) }]));
    for (let i = days - 1; i >= 0; i--) {
      const dStr = isoDate(i);
      const a = aMap.get(dStr) || { active: 0, hits: 0 };
      series.push({
        date: dStr,
        signups: sMap.get(dStr) || 0,
        active:  a.active,
        hits:    a.hits,
      });
    }

    // 3) Top 10 user hoạt động (7 ngày)
    const [topUsers] = await pool.execute(
      `SELECT u.id, u.email, u.display_name, u.avatar_url, u.created_at, u.last_seen_at,
              SUM(dt.hits) AS hits7d,
              COUNT(DISTINCT dt.date) AS activeDays7d,
              up.total_xp, up.streak, up.lessons_completed
         FROM daily_traffic dt
         JOIN users u           ON u.id = dt.user_id
    LEFT JOIN user_progress up  ON up.user_id = u.id
        WHERE dt.date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY u.id
        ORDER BY hits7d DESC
        LIMIT 10`
    );

    // 4) User mới đăng ký gần nhất
    const [recentSignups] = await pool.execute(
      `SELECT id, email, display_name, avatar_url, created_at, last_seen_at
         FROM users
        ORDER BY created_at DESC
        LIMIT 10`
    );

    // 5) User có nguy cơ rời (last_seen 3-14 ngày + có XP)
    const [atRisk] = await pool.execute(
      `SELECT u.id, u.email, u.display_name, u.avatar_url, u.last_seen_at,
              up.streak, up.total_xp, up.lessons_completed,
              TIMESTAMPDIFF(DAY, u.last_seen_at, NOW()) AS daysAway
         FROM users u
         JOIN user_progress up ON up.user_id = u.id
        WHERE u.last_seen_at IS NOT NULL
          AND u.last_seen_at < DATE_SUB(NOW(), INTERVAL 3 DAY)
          AND u.last_seen_at > DATE_SUB(NOW(), INTERVAL 14 DAY)
          AND up.total_xp > 100
        ORDER BY u.last_seen_at DESC
        LIMIT 15`
    );

    // 6) Retention đơn giản: trong N user mới 7 ngày trước, bao nhiêu vẫn active 7 ngày qua?
    const [[retention]] = await pool.execute(
      `SELECT
         (SELECT COUNT(*) FROM users
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
              AND created_at <  DATE_SUB(CURDATE(), INTERVAL 7 DAY))  AS cohort,
         (SELECT COUNT(DISTINCT u.id) FROM users u
            JOIN daily_traffic dt ON dt.user_id = u.id
           WHERE u.created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
             AND u.created_at <  DATE_SUB(CURDATE(), INTERVAL 7 DAY)
             AND dt.date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY))      AS retained
      `
    );

    res.json({
      kpi: {
        totalUsers: Number(totals.totalUsers || 0),
        newToday:   Number(totals.newToday || 0),
        newWeek:    Number(totals.newWeek || 0),
        newMonth:   Number(totals.newMonth || 0),
        dau:        Number(totals.dau || 0),
        wau:        Number(totals.wau || 0),
        mau:        Number(totals.mau || 0),
        hitsToday:  Number(totals.hitsToday || 0),
        hitsWeek:   Number(totals.hitsWeek || 0),
        stickiness: totals.mau ? +(totals.dau / totals.mau).toFixed(2) : 0, // DAU/MAU
      },
      retention7d: {
        cohort:   Number(retention.cohort || 0),
        retained: Number(retention.retained || 0),
        rate:     retention.cohort ? +(retention.retained / retention.cohort).toFixed(2) : 0,
      },
      series,
      topUsers,
      recentSignups,
      atRisk,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    res.status(500).json({ error: 'Lỗi tải dữ liệu admin.' });
  }
});

// ── GET /api/admin/friend-reports – danh sách báo cáo bạn bè (FR-FRD-04) ────
router.get('/friend-reports', async (req, res) => {
  try {
    const onlyOpen = req.query.handled === '0';
    const [rows] = await pool.execute(
      `SELECT r.id, r.reporter_id, r.reported_id, r.reason, r.created_at, r.handled,
              u1.nickname AS reporter_nickname, u2.nickname AS reported_nickname
         FROM friend_reports r
         LEFT JOIN users u1 ON u1.id = r.reporter_id
         LEFT JOIN users u2 ON u2.id = r.reported_id
        ${onlyOpen ? 'WHERE r.handled = 0' : ''}
        ORDER BY r.handled ASC, r.created_at DESC
        LIMIT 100`
    );
    res.json({ reports: rows });
  } catch (err) {
    console.error('GET /api/admin/friend-reports error:', err);
    res.status(500).json({ error: 'Lỗi tải báo cáo bạn bè.' });
  }
});

// ── PATCH /api/admin/friend-reports/:id/handle – đánh dấu đã xử lý ──────────
router.patch('/friend-reports/:id/handle', async (req, res) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return res.status(400).json({ error: 'ID báo cáo không hợp lệ.' });
    }
    await pool.execute('UPDATE friend_reports SET handled = 1 WHERE id = ?', [reportId]);
    res.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/admin/friend-reports/:id/handle error:', err);
    res.status(500).json({ error: 'Lỗi cập nhật báo cáo.' });
  }
});

// ── Quản lý Vật phẩm Cửa hàng v3 (D24) ──────────────────────────────────────
const VALID_COSMETIC_ID = /^(room|effect)_[a-z0-9_]{2,56}$/;
const VALID_CURRENCIES = new Set(['milk', 'gem', 'free', 'season']);

function validateShopItemInput(body, isCreate = false) {
  const id = String(body.id || '').trim();
  if (isCreate && !VALID_COSMETIC_ID.test(id)) {
    return { error: 'Mã vật phẩm phải bắt đầu bằng room_ hoặc effect_ (chữ thường, số, _).' };
  }
  const category = body.category;
  if (!['room', 'effect'].includes(category)) {
    return { error: 'Loại vật phẩm phải là room hoặc effect.' };
  }
  if (isCreate && !id.startsWith(`${category}_`)) {
    return { error: `Mã vật phẩm loại ${category} phải bắt đầu bằng ${category}_.` };
  }
  const name = String(body.name || '').trim();
  if (!name) return { error: 'Tên vật phẩm không được để trống.' };

  const rarity = String(body.rarity || 'common');
  if (!COSMETIC_RARITIES[rarity]) {
    return { error: 'Độ hiếm không hợp lệ.' };
  }
  const currency = String(body.currency || COSMETIC_RARITIES[rarity].currency || 'milk');
  if (!VALID_CURRENCIES.has(currency)) {
    return { error: 'Loại tiền tệ không hợp lệ.' };
  }
  const price = Math.round(Number(body.price ?? 0));
  if (!Number.isFinite(price) || price < 0) {
    return { error: 'Giá vật phẩm phải >= 0.' };
  }
  return {
    ok: true,
    data: {
      id,
      category,
      name: name.slice(0, 120),
      rarity,
      theme: body.theme ? String(body.theme).trim().slice(0, 32) : null,
      element: body.element ? String(body.element).trim().slice(0, 32) : null,
      currency,
      price,
      unlockRule: body.unlockCondition ? JSON.stringify(body.unlockCondition) : (body.unlockRule || null),
      bgStyle: body.bgStyle ? String(body.bgStyle) : null,
      imageUrl: body.imageUrl || body.bgImage ? String(body.imageUrl || body.bgImage).slice(0, 255) : null,
      emoji: body.emoji ? String(body.emoji).slice(0, 16) : null,
      description: body.description ? String(body.description) : null,
      note: body.note ? String(body.note).slice(0, 120) : null,
      auraJson: body.aura ? JSON.stringify(body.aura) : null,
      isActive: body.isActive === undefined ? 1 : (body.isActive ? 1 : 0),
    },
  };
}

router.get('/shop-items', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT sc.*, COALESCE(oc.owned_count, 0) AS ownedCount
       FROM shop_cosmetics sc
       LEFT JOIN (
         SELECT cosmetic_id, COUNT(*) AS owned_count
         FROM owned_cosmetics
         GROUP BY cosmetic_id
       ) oc ON oc.cosmetic_id = sc.id
       ORDER BY sc.sort_order ASC, sc.created_at ASC`
    );
    const items = rows.map((r) => {
      let aura = null;
      let unlockCondition = null;
      try { if (r.aura_json) aura = JSON.parse(r.aura_json); } catch {}
      try { if (r.unlock_rule) unlockCondition = JSON.parse(r.unlock_rule); } catch {}
      return {
        id: r.id,
        category: r.category,
        name: r.name,
        rarity: r.rarity,
        theme: r.theme,
        element: r.element,
        currency: r.currency,
        price: Number(r.price || 0),
        priceMilk: r.currency === 'milk' ? Number(r.price || 0) : 0,
        priceGem: r.currency === 'gem' ? Number(r.price || 0) : 0,
        unlockCondition,
        bgStyle: r.bg_style,
        bgImage: r.image_url,
        imageUrl: r.image_url,
        emoji: r.emoji,
        description: r.description,
        note: r.note,
        aura,
        sortOrder: Number(r.sort_order || 0),
        isActive: Boolean(r.is_active),
        ownedCount: Number(r.ownedCount || 0),
      };
    });
    res.json({ ok: true, items, rarities: COSMETIC_RARITIES });
  } catch (err) {
    console.warn('GET /api/admin/shop-items fallback:', err.message);
    res.json({ ok: true, items: ALL_COSMETIC_ITEMS.map((i, idx) => ({ ...i, sortOrder: idx + 1, isActive: true, ownedCount: 0 })), rarities: COSMETIC_RARITIES, fallback: true });
  }
});

router.post('/shop-items', async (req, res) => {
  try {
    const v = validateShopItemInput(req.body || {}, true);
    if (!v.ok) return res.status(400).json({ error: v.error });
    const d = v.data;

    const [[dup]] = await pool.execute('SELECT id FROM shop_cosmetics WHERE id = ?', [d.id]);
    if (dup) return res.status(409).json({ error: `Mã ${d.id} đã tồn tại.` });

    const [[maxRow]] = await pool.execute('SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM shop_cosmetics');
    const nextOrder = Number(maxRow?.maxOrder || 0) + 1;

    await pool.execute(
      `INSERT INTO shop_cosmetics
         (id, category, name, rarity, theme, element, currency, price,
          unlock_rule, bg_style, image_url, emoji, description, note, aura_json,
          sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        d.id, d.category, d.name, d.rarity, d.theme, d.element, d.currency, d.price,
        d.unlockRule, d.bgStyle, d.imageUrl, d.emoji, d.description, d.note, d.auraJson,
        nextOrder, d.isActive,
      ]
    );
    invalidateShopCatalogCache();
    res.json({ ok: true, id: d.id });
  } catch (err) {
    console.error('POST /api/admin/shop-items error:', err);
    res.status(500).json({ error: 'Lỗi khi tạo vật phẩm mới.' });
  }
});

router.put('/shop-items/reorder', async (req, res) => {
  try {
    const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    if (orderedIds.length === 0) return res.status(400).json({ error: 'Thiếu danh sách orderedIds.' });

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (let i = 0; i < orderedIds.length; i++) {
        await conn.execute(
          'UPDATE shop_cosmetics SET sort_order = ?, updated_at = NOW() WHERE id = ?',
          [i + 1, String(orderedIds[i])]
        );
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
    invalidateShopCatalogCache();
    res.json({ ok: true });
  } catch (err) {
    console.error('PUT /api/admin/shop-items/reorder error:', err);
    res.status(500).json({ error: 'Lỗi sắp xếp thứ tự vật phẩm.' });
  }
});

router.put('/shop-items/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const v = validateShopItemInput({ ...(req.body || {}), id }, false);
    if (!v.ok) return res.status(400).json({ error: v.error });
    const d = v.data;

    const [upd] = await pool.execute(
      `UPDATE shop_cosmetics
       SET category = ?, name = ?, rarity = ?, theme = ?, element = ?, currency = ?, price = ?,
           unlock_rule = ?, bg_style = ?, image_url = ?, emoji = ?, description = ?, note = ?, aura_json = ?,
           is_active = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        d.category, d.name, d.rarity, d.theme, d.element, d.currency, d.price,
        d.unlockRule, d.bgStyle, d.imageUrl, d.emoji, d.description, d.note, d.auraJson,
        d.isActive, id,
      ]
    );
    if (!upd || upd.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy vật phẩm.' });
    }
    invalidateShopCatalogCache();
    res.json({ ok: true, id });
  } catch (err) {
    console.error('PUT /api/admin/shop-items/:id error:', err);
    res.status(500).json({ error: 'Lỗi cập nhật vật phẩm.' });
  }
});

router.patch('/shop-items/:id/active', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const isActive = req.body?.isActive ? 1 : 0;
    const [upd] = await pool.execute(
      'UPDATE shop_cosmetics SET is_active = ?, updated_at = NOW() WHERE id = ?',
      [isActive, id]
    );
    if (!upd || upd.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy vật phẩm.' });
    }
    invalidateShopCatalogCache();
    res.json({ ok: true, id, isActive: Boolean(isActive) });
  } catch (err) {
    console.error('PATCH /api/admin/shop-items/:id/active error:', err);
    res.status(500).json({ error: 'Lỗi cập nhật trạng thái ẩn/hiện.' });
  }
});

router.delete('/shop-items/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const [[ownRow]] = await pool.execute(
      'SELECT COUNT(*) AS n FROM owned_cosmetics WHERE cosmetic_id = ?',
      [id]
    );
    if (Number(ownRow?.n || 0) > 0) {
      return res.status(400).json({
        error: `Món đồ đã có ${ownRow.n} lượt sở hữu — chỉ có thể ẩn (is_active = 0), không được xoá cứng.`,
      });
    }
    const [del] = await pool.execute('DELETE FROM shop_cosmetics WHERE id = ?', [id]);
    if (!del || del.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy vật phẩm.' });
    }
    invalidateShopCatalogCache();
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/shop-items/:id error:', err);
    res.status(500).json({ error: 'Lỗi xoá vật phẩm.' });
  }
});

router.get('/aura-overrides', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM aura_species_overrides ORDER BY species_id ASC, stage ASC');
    res.json({ ok: true, overrides: rows });
  } catch (err) {
    console.error('GET /api/admin/aura-overrides error:', err);
    res.status(500).json({ error: 'Lỗi tải cấu hình căn hào quang.' });
  }
});

router.put('/aura-overrides', async (req, res) => {
  try {
    const cosmeticId = req.body?.cosmeticId ? String(req.body.cosmeticId).trim() : null;
    const speciesId = String(req.body?.speciesId || '').trim();
    const stage = Math.max(0, Math.min(4, Number(req.body?.stage) || 0));
    const offsetX = Number(req.body?.offsetX) || 0;
    const offsetY = Number(req.body?.offsetY) || 0;
    const scale = Math.max(0.3, Math.min(2.5, Number(req.body?.scale) || 1));

    if (!speciesId) return res.status(400).json({ error: 'Thiếu speciesId.' });

    const [[existing]] = cosmeticId
      ? await pool.execute(
          'SELECT id FROM aura_species_overrides WHERE cosmetic_id = ? AND species_id = ? AND stage = ?',
          [cosmeticId, speciesId, stage]
        )
      : await pool.execute(
          'SELECT id FROM aura_species_overrides WHERE cosmetic_id IS NULL AND species_id = ? AND stage = ?',
          [speciesId, stage]
        );

    if (existing) {
      await pool.execute(
        'UPDATE aura_species_overrides SET offset_x = ?, offset_y = ?, scale = ?, updated_at = NOW() WHERE id = ?',
        [offsetX, offsetY, scale, existing.id]
      );
    } else {
      await pool.execute(
        `INSERT INTO aura_species_overrides (cosmetic_id, species_id, stage, offset_x, offset_y, scale, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [cosmeticId, speciesId, stage, offsetX, offsetY, scale]
      );
    }
    invalidateShopCatalogCache();
    res.json({ ok: true, cosmeticId, speciesId, stage, offsetX, offsetY, scale });
  } catch (err) {
    console.error('PUT /api/admin/aura-overrides error:', err);
    res.status(500).json({ error: 'Lỗi lưu căn hào quang.' });
  }
});

router.post('/shop-items/upload', (req, res) => {
  uploadCosmeticImage.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Lỗi upload ảnh.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Thiếu file ảnh.' });
    }
    try {
      await fs.mkdir(COSMETICS_STORAGE_DIR, { recursive: true });
      const ext = path.extname(req.file.originalname || '').toLowerCase() || '.webp';
      const safeBase = path.basename(req.file.originalname || 'item', ext).replace(/[^a-z0-9_-]/gi, '_').slice(0, 40);
      const filename = `${safeBase}_${Date.now()}${ext}`;
      await fs.writeFile(path.join(COSMETICS_STORAGE_DIR, filename), req.file.buffer);
      res.json({ ok: true, url: `/storage/cosmetics/${filename}` });
    } catch (saveErr) {
      console.error('POST /api/admin/shop-items/upload error:', saveErr);
      res.status(500).json({ error: 'Không thể lưu file ảnh.' });
    }
  });
});

// ── GET /api/admin/users?q=&limit=30 – tìm kiếm tài khoản & ví Kinh tế v2 ───
router.get('/users', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit || '30', 10) || 30, 1), 100);
    const like = `%${q}%`;

    const [users] = await pool.execute(
      `SELECT u.id, u.email, u.display_name, u.nickname, u.is_admin, u.created_at, u.last_seen_at,
              up.total_xp, up.streak, up.lessons_completed
         FROM users u
    LEFT JOIN user_progress up ON up.user_id = u.id
        ${q ? 'WHERE u.email LIKE ? OR u.display_name LIKE ? OR u.nickname LIKE ?' : ''}
        ORDER BY u.last_seen_at DESC, u.created_at DESC
        LIMIT ${limit}`,
      q ? [like, like, like] : []
    );

    const ids = users.map((u) => u.id);
    const ledgerByUser = new Map();
    const arenaMap = new Map();

    if (ids.length > 0) {
      const ph = ids.map(() => '?').join(',');
      try {
        // Khớp getWallet (P0): Sữa dương đã cộng vào total_xp → với milk chỉ lấy các khoản âm (đã tiêu)
        const [ledgers] = await pool.execute(
          `SELECT user_id, currency,
                  COALESCE(SUM(CASE WHEN currency = 'milk' AND amount >= 0 THEN 0 ELSE amount END), 0) AS total
             FROM wallet_ledger
            WHERE user_id IN (${ph})
            GROUP BY user_id, currency`,
          ids
        );
        for (const row of ledgers) {
          if (!ledgerByUser.has(row.user_id)) ledgerByUser.set(row.user_id, {});
          ledgerByUser.get(row.user_id)[row.currency] = Number(row.total || 0);
        }
      } catch {
        // Bảng wallet_ledger có thể chưa bật trên DB cũ
      }

      try {
        const [arenas] = await pool.execute(
          `SELECT user_id, tickets, lp, tier, wins_this_week
             FROM arena_profiles
            WHERE user_id IN (${ph})`,
          ids
        );
        for (const a of arenas) arenaMap.set(a.user_id, a);
      } catch {
        // Bảng arena_profiles có thể chưa bật trên DB cũ
      }
    }

    res.json({
      ok: true,
      users: users.map((u) => {
        const l = ledgerByUser.get(u.id) || {};
        const a = arenaMap.get(u.id);
        const totalXp = Number(u.total_xp || 0);
        const milk = Math.max(0, totalXp + Number(l.milk || 0));
        return {
          id: u.id,
          email: u.email,
          displayName: u.display_name || u.nickname || '(Chưa đặt tên)',
          isAdmin: Boolean(u.is_admin),
          createdAt: u.created_at,
          lastSeenAt: u.last_seen_at,
          totalXp,
          streak: Number(u.streak || 0),
          lessonsCompleted: Number(u.lessons_completed || 0),
          wallet: {
            milk,
            gem: Math.max(0, Number(l.gem || 0)),
            stone: Math.max(0, Number(l.stone || 0)),
            stoneShard: Math.max(0, Number(l.stone_shard || 0)),
            arenaTickets: a ? Number(a.tickets || 0) : 0,
          },
          arena: a
            ? {
                lp: Number(a.lp || 0),
                winsThisWeek: Number(a.wins_this_week || 0),
                tier: a.tier || 'bronze',
              }
            : null,
        };
      }),
    });
  } catch (err) {
    console.error('GET /api/admin/users error:', err);
    res.status(500).json({ error: 'Lỗi tải danh sách người dùng.' });
  }
});

// ── GET /api/admin/economy – tổng quan Kinh tế v2 (ví, ledger 7 ngày, đấu trường) ─
// ── Chống gian lận Đấu trường: cặp đấu nghi vấn tuần này (giờ VN) ──
router.get('/arena/suspicious-pairs', async (req, res) => {
  try {
    const pairs = await listSuspiciousPairs(pool, { limit: req.query.limit });
    res.json({ pairs });
  } catch (err) {
    console.error('GET /api/admin/arena/suspicious-pairs error:', err);
    res.status(500).json({ error: 'Không thể tải danh sách cặp đấu nghi vấn.' });
  }
});

router.get('/economy', async (_req, res) => {
  const result = {
    ok: true,
    circulation: { milk: 0, gem: 0, stone: 0, stoneShard: 0, arenaTickets: 0, walletCount: 0 },
    ledger7d: [],
    arenaMatches7d: 0,
    gachaPulls7d: 0,
  };

  try {
    const [[xpRow]] = await pool.execute(
      `SELECT COUNT(*) AS walletCount, COALESCE(SUM(total_xp), 0) AS sumXp FROM user_progress`
    );
    const [curRows] = await pool.execute(
      `SELECT currency,
              COALESCE(SUM(CASE WHEN currency = 'milk' AND amount >= 0 THEN 0 ELSE amount END), 0) AS total
         FROM wallet_ledger GROUP BY currency`
    );
    const curMap = Object.fromEntries(curRows.map((r) => [r.currency, Number(r.total || 0)]));
    let ticketSum = 0;
    try {
      const [[tRow]] = await pool.execute(`SELECT COALESCE(SUM(tickets), 0) AS total FROM arena_profiles`);
      ticketSum = Number(tRow?.total || 0);
    } catch { /* fallback 0 */ }

    result.circulation = {
      walletCount: Number(xpRow?.walletCount || 0),
      milk: Math.max(0, Number(xpRow?.sumXp || 0) + Number(curMap.milk || 0)),
      gem: Math.max(0, Number(curMap.gem || 0)),
      stone: Math.max(0, Number(curMap.stone || 0)),
      stoneShard: Math.max(0, Number(curMap.stone_shard || 0)),
      arenaTickets: ticketSum,
    };
  } catch { /* fallback 0 */ }

  try {
    const [rows] = await pool.execute(
      `SELECT currency, reason, COUNT(*) AS txCount, COALESCE(SUM(amount), 0) AS netDelta
         FROM wallet_ledger
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY currency, reason
        ORDER BY txCount DESC
        LIMIT 20`
    );
    result.ledger7d = rows.map((r) => ({
      currency: r.currency,
      reason: r.reason,
      txCount: Number(r.txCount || 0),
      netDelta: Number(r.netDelta || 0),
    }));
  } catch { /* fallback [] */ }

  try {
    const [[am]] = await pool.execute(
      `SELECT COUNT(*) AS c FROM arena_matches WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`
    );
    result.arenaMatches7d = Number(am?.c || 0);
  } catch { /* fallback 0 */ }

  try {
    const [[gp]] = await pool.execute(
      `SELECT COUNT(*) AS c FROM wallet_ledger
        WHERE reason LIKE 'gacha%' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`
    );
    result.gachaPulls7d = Number(gp?.c || 0);
  } catch { /* fallback 0 */ }

  res.json(result);
});

export default router;
