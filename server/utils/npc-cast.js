// server/utils/npc-cast.js — Kiểm tra dữ liệu & chuyển đổi dòng bảng npc_cast (thuần, test được không cần DB).
import { HUMAN_CAST, BASE_CAST_IDS, NPC_ID_PATTERN } from '../../shared/human-cast.js';

const LIMITS = { titleVi: 20, nameVi: 40, titleEn: 10, nameEn: 40, roleVi: 200, memberVi: 80 };

// Cấm ký tự token/markup để tên không phá vỡ kịch bản hay chèn HTML.
const FORBIDDEN = /[{}<>]/;

export function validateCastInput(id, body = {}) {
  const errors = [];
  if (!NPC_ID_PATTERN.test(String(id || ''))) errors.push('Mã vai chỉ gồm a-z, 0-9, _ (2–31 ký tự), bắt đầu bằng chữ.');
  const out = {};
  for (const [k, max] of Object.entries(LIMITS)) {
    const v = String(body[k] ?? '').trim().replace(/\s+/g, ' ');
    if (v.length > max) errors.push(`${k} tối đa ${max} ký tự.`);
    if (FORBIDDEN.test(v)) errors.push(`${k} không được chứa ký tự { } < >.`);
    out[k] = v;
  }
  if (!out.nameVi) errors.push('Tên tiếng Việt không được trống.');
  if (!out.nameEn) out.nameEn = out.nameVi;
  out.isActive = body.isActive === undefined ? true : Boolean(body.isActive);
  if (!out.isActive && BASE_CAST_IDS.includes(id)) errors.push('Vai gốc đang dùng trong kịch bản, không tắt được.');
  return { ok: errors.length === 0, errors, value: out };
}

export function rowToCast(r) {
  return {
    id: r.npc_id,
    titleVi: r.title_vi || '',
    nameVi: r.name_vi,
    titleEn: r.title_en || '',
    nameEn: r.name_en,
    roleVi: r.role_vi || '',
    memberVi: r.member_vi || '',
    isActive: Boolean(r.is_active),
    updatedAt: r.updated_at || null,
  };
}

/** Danh sách cho trang quản trị: vai gốc (mặc định hoặc đã sửa) + vai tự thêm. */
export function buildAdminList(rows = []) {
  const byId = new Map(rows.map((r) => [r.npc_id, rowToCast(r)]));
  const list = BASE_CAST_IDS.map((id) => {
    const d = HUMAN_CAST[id];
    const db = byId.get(id);
    return {
      ...(db || { id, titleVi: d.titleVi, nameVi: d.givenVi, titleEn: d.titleEn, nameEn: d.givenEn, roleVi: d.roleVi, memberVi: '', isActive: true }),
      isBase: true,
      overridden: Boolean(db),
    };
  });
  for (const [id, c] of byId) if (!BASE_CAST_IDS.includes(id)) list.push({ ...c, isBase: false, overridden: true });
  return list;
}
