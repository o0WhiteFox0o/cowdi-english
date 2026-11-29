// ============================================================
// Cowdi English — Arena Expired Match Cleanup Job (P0-2)
// Chạy mỗi phút: chốt các trận pending quá deadline_at + 60s.
// ============================================================

import { cleanupExpiredArenaMatches } from '../utils/arena-match-service.js';

let timer = null;

export function startArenaCleanupJob() {
  if (timer) return;
  timer = setInterval(async () => {
    try {
      const n = await cleanupExpiredArenaMatches();
      if (n > 0) {
        console.log(`[arena-cleanup] Settled ${n} expired pending match(es).`);
      }
    } catch (err) {
      console.warn('[arena-cleanup] Job error:', err.message);
    }
  }, 60 * 1000);
}
