import { useAuth } from './useAuth';
import { canUseFeature } from '../../shared/feature-flags';

/**
 * Kiểm tra user hiện tại có được mở tính năng đang nằm sau Staff Feature Gate không.
 * Fail-closed: user chưa đăng nhập hoặc feature không xác định → false.
 */
export function useFeature(feature) {
  const { user, isAdmin } = useAuth();
  if (!user) return false;
  return canUseFeature(feature, {
    ...user,
    isAdmin: Boolean(isAdmin || Number(user.is_admin) === 1),
    is_admin: (isAdmin || Number(user.is_admin) === 1) ? 1 : 0,
  });
}
