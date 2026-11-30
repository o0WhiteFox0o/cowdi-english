import { Router } from 'express';
import defaultPool from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { BASE_CAST_IDS } from '../../shared/human-cast.js';
import { validateCastInput, rowToCast, buildAdminList } from '../utils/npc-cast.js';

/**
 * Dàn nhân vật NPC quản lý động (STD-STORY-VOICE v1.1 §4). Mount tại /api.
 *  - GET    /api/npc-cast                 công khai, client merge vào HUMAN_CAST
 *  - GET    /api/admin/npc-cast           danh sách đầy đủ (vai gốc + vai tự thêm)
 *  - PUT    /api/admin/npc-cast/:id       tạo / sửa
 *  - DELETE /api/admin/npc-cast/:id       vai gốc: trả về mặc định; vai tự thêm: xoá
 */
export function createNpcCastRouter({ pool = defaultPool, authMiddleware = requireAuth, adminMiddleware = requireAdmin } = {}) {
  const router = Router();
  const SELECT = `SELECT npc_id, title_vi, name_vi, title_en, name_en, role_vi, member_vi, is_active, updated_at FROM npc_cast`;
  const missingTable = (err) => err?.code === 'ER_NO_SUCH_TABLE';

  router.get('/npc-cast', async (_req, res) => {
    try {
      const [rows] = await pool.execute(`${SELECT} ORDER BY npc_id`);
      // member_vi là ghi chú nội bộ, không trả cho người học
      const cast = rows.map(rowToCast).map(({ memberVi, updatedAt, ...pub }) => pub);
      res.set('Cache-Control', 'public, max-age=300');
      res.json({ cast });
    } catch (err) {
      if (missingTable(err)) return res.json({ cast: [] });
      console.error('GET /api/npc-cast error:', err);
      res.status(500).json({ error: 'Không tải được dàn nhân vật.' });
    }
  });

  router.get('/admin/npc-cast', authMiddleware, adminMiddleware, async (_req, res) => {
    try {
      const [rows] = await pool.execute(SELECT);
      res.json({ cast: buildAdminList(rows) });
    } catch (err) {
      if (missingTable(err)) return res.status(503).json({ error: 'Chưa chạy migration server/db/migrate-npc-cast.sql.' });
      console.error('GET /api/admin/npc-cast error:', err);
      res.status(500).json({ error: 'Lỗi tải dàn nhân vật.' });
    }
  });

  router.put('/admin/npc-cast/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const id = String(req.params.id || '').trim();
    const { ok, errors, value: v } = validateCastInput(id, req.body);
    if (!ok) return res.status(400).json({ error: errors.join(' ') });
    try {
      await pool.execute(
        `INSERT INTO npc_cast (npc_id, title_vi, name_vi, title_en, name_en, role_vi, member_vi, is_active, updated_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE title_vi = VALUES(title_vi), name_vi = VALUES(name_vi), title_en = VALUES(title_en),
           name_en = VALUES(name_en), role_vi = VALUES(role_vi), member_vi = VALUES(member_vi),
           is_active = VALUES(is_active), updated_by = VALUES(updated_by)`,
        [id, v.titleVi, v.nameVi, v.titleEn, v.nameEn, v.roleVi, v.memberVi, v.isActive ? 1 : 0, req.user?.id ?? null],
      );
      const [rows] = await pool.execute(SELECT);
      res.json({ cast: buildAdminList(rows) });
    } catch (err) {
      if (missingTable(err)) return res.status(503).json({ error: 'Chưa chạy migration server/db/migrate-npc-cast.sql.' });
      console.error('PUT /api/admin/npc-cast error:', err);
      res.status(500).json({ error: 'Lỗi lưu nhân vật.' });
    }
  });

  router.delete('/admin/npc-cast/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const id = String(req.params.id || '').trim();
    try {
      await pool.execute('DELETE FROM npc_cast WHERE npc_id = ?', [id]);
      const [rows] = await pool.execute(SELECT);
      res.json({ cast: buildAdminList(rows), reset: BASE_CAST_IDS.includes(id) });
    } catch (err) {
      if (missingTable(err)) return res.status(503).json({ error: 'Chưa chạy migration server/db/migrate-npc-cast.sql.' });
      console.error('DELETE /api/admin/npc-cast error:', err);
      res.status(500).json({ error: 'Lỗi xoá nhân vật.' });
    }
  });

  return router;
}
