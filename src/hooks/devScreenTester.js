/**
 * Helper thuần JS kiểm tra cờ dev ép tài khoản thử màn F (Mục 2 GEMINI-BEGINNER-SCREENS-DECISIONS).
 * - Chỉ có hiệu lực khi `isDev === true` (`import.meta.env.DEV === true`).
 * - Build production (`isDev === false`) LUÔN bỏ qua cờ này và trả về `false`.
 */
export function resolveDevForceTester({
  isDev = false,
  envFlag = undefined,
  localFlag = undefined,
} = {}) {
  if (isDev !== true) return false;
  const normEnv = String(envFlag ?? '').trim().toLowerCase();
  if (normEnv === '1' || normEnv === 'true') return true;
  const normLocal = String(localFlag ?? '').trim().toLowerCase();
  if (normLocal === '1' || normLocal === 'true') return true;
  return false;
}
