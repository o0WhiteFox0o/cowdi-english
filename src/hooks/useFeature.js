// GEMINI-SAFE-RELEASE-STAFF-GATE §3.1 (nguyên văn).
import { useAuth } from './useAuth';
import { canUseFeature } from '../../shared/feature-flags';
export function useFeature(feature) {
  const { user, isAdmin } = useAuth();
  return canUseFeature(feature, { ...user, isAdmin });
}
