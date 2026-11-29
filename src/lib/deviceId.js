/**
 * Mã thiết bị ẩn danh (uuid lưu localStorage) — server chỉ dùng để không cho
 * 2 tài khoản trên cùng 1 máy đấu trận có thưởng với nhau. Không chứa thông tin cá nhân.
 */
const KEY = 'cowdi_device_id';
let _cached = null;

function makeId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '');
    }
  } catch { /* ignore */ }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export function getDeviceId() {
  if (_cached) return _cached;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && /^[A-Za-z0-9_-]{8,64}$/.test(saved)) {
      _cached = saved;
      return saved;
    }
    const id = makeId();
    localStorage.setItem(KEY, id);
    _cached = id;
    return id;
  } catch {
    _cached = _cached || makeId();
    return _cached;
  }
}
