// ============================================================
// Cowdi English — Cờ tính năng dùng chung client & server
// Mặc định fail-closed: mọi cờ không khai báo hoặc đang bật khóa
// chỉ mở cho nhân viên (is_admin === 1 / isAdmin === true).
// ============================================================

export const STAFF_ONLY_FEATURES = Object.freeze({
  // Chỉ ẩn đấu người với người thật (real-time PvP & thách đấu bạn bè trực tiếp).
  // Đấu trường solo (Bảng 3 đối thủ Bản sao số / Đánh Boss / Bản sao số bạn bè) và Mini Games giữ nguyên.
  pvp: true,
  // Giọng Kokoro (WS-12): staff nghe trước; đổi false để mở cho mọi người.
  voice_files: true,
});

// Ẩn hoàn toàn nút & khối Ghép cặp 15s trên UI /duel (không xoá code/route/socket matchmaking cũ)
export const ARENA_SHOW_MATCHMAKING_UI = false;

/**
 * Kiểm tra user có quyền sử dụng tính năng hay không.
 * Fail-closed: tên feature không nằm trong STAFF_ONLY_FEATURES → false.
 */
export function canUseFeature(feature, user) {
  if (typeof feature !== 'string' || !Object.prototype.hasOwnProperty.call(STAFF_ONLY_FEATURES, feature)) {
    return false;
  }
  if (!STAFF_ONLY_FEATURES[feature]) return true;
  return Boolean(user && (Number(user.is_admin) === 1 || user.isAdmin === true));
}
