/**
 * Định tuyến nhóm tab điều hướng di động (B6 — mỗi trang có nav chỉ đúng 1 tab active).
 * Pure JS để chạy unit test trên toàn bộ danh sách route của app.
 */

export const PATH_TAB_PATHS     = ['/', '/learning-path'];
export const LEARN_PATHS        = ['/placement', '/lessons', '/vocabulary'];
export const PRACTICE_PATHS     = ['/practice', '/review', '/mini-games', '/duel', '/typing'];
export const PET_PATHS          = ['/pet', '/collection', '/shop', '/gacha'];
export const ME_PATHS           = ['/overview', '/progress', '/friends', '/student-ranking', '/leaderboard', '/account', '/admin', '/i'];

export function matchesPathList(pathname, paths) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  return paths.some((p) => {
    if (p === '/') return clean === '/';
    return clean === p || clean.startsWith(`${p}/`);
  });
}

/**
 * Trả về đúng 1 tab active ('path' | 'learn' | 'practice' | 'pet' | 'me') cho mọi trang có nav.
 * Route bài học (/lessons/:id) chạy ở Focus mode (ẩn bottom nav).
 */
export function resolveActiveMobileTab(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  if (matchesPathList(clean, PATH_TAB_PATHS)) return 'path';
  if (matchesPathList(clean, LEARN_PATHS)) return 'learn';
  if (matchesPathList(clean, PRACTICE_PATHS)) return 'practice';
  if (matchesPathList(clean, PET_PATHS)) return 'pet';
  if (matchesPathList(clean, ME_PATHS)) return 'me';
  // Fallback route `*` hiển thị LearningPathPage → sáng tab Lộ trình
  return 'path';
}

export function isLessonFocusRoute(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  if (clean.startsWith('/w/')) return true;
  return /^\/lessons\/[^/]+$/.test(clean) && !clean.startsWith('/lessons/category/');
}
