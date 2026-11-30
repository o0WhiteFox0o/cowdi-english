// shared/human-cast.js — Dàn nhân vật người (STORY-BIBLE-IMPLEMENTATION 1.3b).
//
// QUẢN LÝ ĐỘNG (STD-STORY-VOICE v1.1 §4):
//  - Bảng dưới đây là giá trị MẶC ĐỊNH. Admin đổi tên, xưng hô, vai, người phụ trách
//    tại /admin/npc (bảng `npc_cast`); client gọi mergeDynamicCast() lúc khởi động.
//  - Lời truyện KHÔNG viết cứng tên nhân vật. Dùng token, resolve lúc hiển thị bằng fillCast():
//      {tom}        → "thầy Sơn"   (xưng hô + tên, tiếng Việt; tự viết hoa đầu câu)
//      {tom.title}  → "thầy"       {tom.name}    → "Sơn"
//      {tom.en}     → "Mr. Son"    {tom.name_en} → "Son"
//  - Mã vai (tom, ong_tu…) là khoá nội bộ cố định: ảnh /image/npc/<mã>.webp, speaker_id trong kịch bản.
//    Đổi người đóng vai thì sửa tên, KHÔNG đổi mã.
// Không thêm nhân vật người mới vào bài học nếu chưa có trong bảng này.

const DEFAULT_CAST = {
  mai:    { titleVi: '',     nameVi: 'Mai',  titleEn: '',    nameEn: 'Mai',  roleVi: 'em gái Minh, khoảng 6 tuổi; nhân vật chính Mùa 1 (Mới học)' },
  minh:   { titleVi: '',     nameVi: 'Minh', titleEn: '',    nameEn: 'Minh', roleVi: 'học sinh THCS; nhân vật chính Mùa 2 (Trung bình)' },
  lan:    { titleVi: '',     nameVi: 'Lan',  titleEn: '',    nameEn: 'Lan',  roleVi: 'bạn cùng lớp của Minh; nhân vật chính thứ hai Mùa 2' },
  tom:    { titleVi: 'thầy', nameVi: 'Sơn',  titleEn: 'Mr.', nameEn: 'Son',  roleVi: 'giáo viên tiếng Anh ở trường Minh và Lan' },
  khoa:   { titleVi: 'anh',  nameVi: 'Khoa', titleEn: '',    nameEn: 'Khoa', roleVi: 'anh trai Minh, sinh viên; nhân vật chính Mùa 3 (Luyện thi)' },
  ong_tu: { titleVi: 'ông',  nameVi: 'Tư',   titleEn: '',    nameEn: 'Tu',   roleVi: 'chèo đò ngang ở Bến Đò; người lớn học từ cháu' },
};

export const BASE_CAST_IDS = Object.freeze(Object.keys(DEFAULT_CAST));
export const NPC_ID_PATTERN = /^[a-z][a-z0-9_]{1,30}$/;

const joinName = (title, name) => [title, name].filter(Boolean).join(' ').trim();

export function buildEntry(id, src = {}) {
  const titleVi = String(src.titleVi ?? '').trim();
  const nameVi = String(src.nameVi ?? id).trim();
  const titleEn = String(src.titleEn ?? '').trim();
  const nameEn = String(src.nameEn ?? nameVi).trim();
  return {
    id,
    titleVi,
    givenVi: nameVi,
    titleEn,
    givenEn: nameEn,
    // nameVi: tên hiển thị đầy đủ (giữ tên trường cũ để code hiện có không phải sửa)
    nameVi: joinName(titleVi, nameVi),
    nameEn: joinName(titleEn, nameEn),
    roleVi: String(src.roleVi ?? '').trim(),
    memberVi: String(src.memberVi ?? '').trim(), // thành viên nhóm đóng vai (ghi chú nội bộ)
    isCustom: Boolean(src.isCustom),
  };
}

// Đối tượng dùng chung toàn app: merge động sẽ sửa TẠI CHỖ để mọi import thấy giá trị mới.
export const HUMAN_CAST = Object.fromEntries(
  Object.entries(DEFAULT_CAST).map(([id, v]) => [id, buildEntry(id, v)]),
);

/**
 * Ghép dữ liệu từ GET /api/npc-cast vào HUMAN_CAST.
 * @param {{ cast?: Array<{id,titleVi,nameVi,titleEn,nameEn,roleVi,memberVi,isActive,isCustom}> }} payload
 * @returns {boolean} có thay đổi hay không
 */
export function mergeDynamicCast(payload) {
  const rows = Array.isArray(payload?.cast) ? payload.cast : [];
  let changed = false;
  for (const r of rows) {
    if (!r?.id || !NPC_ID_PATTERN.test(r.id)) continue;
    if (r.isActive === false) {
      // Vai gốc không xoá được (kịch bản đang dùng); chỉ vai tự thêm mới tắt được.
      if (HUMAN_CAST[r.id] && !BASE_CAST_IDS.includes(r.id)) { delete HUMAN_CAST[r.id]; changed = true; }
      continue;
    }
    const base = DEFAULT_CAST[r.id] || {};
    const pick = (k) => (r[k] !== undefined && r[k] !== null ? r[k] : base[k]);
    const next = buildEntry(r.id, {
      titleVi: pick('titleVi'), nameVi: pick('nameVi'), titleEn: pick('titleEn'), nameEn: pick('nameEn'),
      roleVi: pick('roleVi'), memberVi: r.memberVi, isCustom: !DEFAULT_CAST[r.id],
    });
    if (JSON.stringify(HUMAN_CAST[r.id]) !== JSON.stringify(next)) {
      HUMAN_CAST[r.id] = next;
      changed = true;
    }
  }
  return changed;
}

/** Trả dàn nhân vật về mặc định (dùng cho test). */
export function resetCast() {
  for (const k of Object.keys(HUMAN_CAST)) delete HUMAN_CAST[k];
  for (const [id, v] of Object.entries(DEFAULT_CAST)) HUMAN_CAST[id] = buildEntry(id, v);
}

const TOKEN_RE = /\{([a-z][a-z0-9_]{1,30})(?:\.(title|name|en|name_en))?\}/g;

function tokenValue(entry, field) {
  switch (field) {
    case 'title': return entry.titleVi || entry.givenVi;
    case 'name': return entry.givenVi;
    case 'en': return entry.nameEn;
    case 'name_en': return entry.givenEn;
    default: return entry.nameVi;
  }
}

/**
 * Thay token nhân vật trong một chuỗi; viết hoa chữ đầu nếu token đứng đầu câu.
 * Token không có trong HUMAN_CAST (ví dụ {pet}) được giữ nguyên để lớp khác xử lý.
 */
export function fillCast(text, cast = HUMAN_CAST) {
  if (typeof text !== 'string' || !text.includes('{')) return text;
  return text.replace(TOKEN_RE, (whole, id, field, offset, str) => {
    const entry = cast[id];
    if (!entry) return whole;
    let val = tokenValue(entry, field);
    const before = str.slice(0, offset).replace(/["“'(\s]+$/u, '');
    if (before === '' || /[.!?…:]$/u.test(before)) val = val.charAt(0).toUpperCase() + val.slice(1);
    return val;
  });
}

/** Thay token trong mọi chuỗi của một object/array (không sửa đầu vào). */
export function fillCastDeep(value) {
  if (typeof value === 'string') return fillCast(value);
  if (Array.isArray(value)) return value.map(fillCastDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = fillCastDeep(v);
    return out;
  }
  return value;
}

// Ai được làm "NPC" trong màn Mở ải / câu dẫn: người trong HUMAN_CAST
// hoặc pet chủ nhà của vùng (REGIONS[region].hosts). Không ai khác.
export function isValidNpc(npcId, region, REGIONS) {
  if (HUMAN_CAST[npcId]) return true;
  return !!REGIONS[region]?.hosts?.includes(npcId);
}
