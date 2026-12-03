// Tính năng game người–người: chỉ staff (is_admin) dùng được cho đến khi tách app Cowdi Arena.
// Nguồn: GEMINI-SAFE-RELEASE-STAFF-GATE §2.1 (nguyên văn) + GEMINI-VOICE-HOWLER-KOKORO §9 / Addendum v1.1 Q2 (`voice_files`).
export const STAFF_ONLY_FEATURES = Object.freeze({
  arena: true,       // đấu trường, matchmaking, duel, friend-room
  league: true,      // /api/rankings, /api/leaderboard, LeaderboardPage
  voice_files: true, // giọng Kokoro: staff nghe trước; đổi false để mở cho mọi người
});

export function canUseFeature(feature, user) {
  if (!STAFF_ONLY_FEATURES[feature]) return true;
  return Boolean(user?.is_admin || user?.isAdmin);
}
