/**
 * server/jobs/forget-reminder.js
 * Scheduled job: gửi push nhắc nhẹ khi sổ tay có từ "Có thể quên" (v3.1 mục 4 + điều kiện v3.2).
 *
 * Điều kiện v3.2 (dùng chung shared/notebook-core.js):
 *   - CHỈ đếm từ ở trạng thái Đã gặp (!isWordRemembered) có lastSeenDay >= 14 ngày.
 *   - Từ Đã nhớ KHÔNG BAO GIỜ bị nhắc.
 *   - Chỉ gửi khi có >= MIN_MAY_FORGET_WORDS từ Có thể quên.
 *   - Dedupe bằng last_forget_reminder_at: tối đa 1 lần / 7 ngày.
 */
import pool from '../config/database.js';
import { sendPushToUser, isPushReady } from '../config/push.js';
import { pickPetIcon } from '../utils/pet-icon.js';
import { countMayForgetWords, todayDateStr } from '../../shared/notebook-core.js';

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 giờ
export const MIN_MAY_FORGET_WORDS = 3;
export const FORGET_REMINDER_COOLDOWN_DAYS = 7;

export function parseNotebookJson(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function evaluateForgetReminder(notebookRaw, today = todayDateStr(), minWords = MIN_MAY_FORGET_WORDS) {
  const nb = parseNotebookJson(notebookRaw);
  if (!nb || !nb.entries) return { shouldSend: false, count: 0 };
  const count = countMayForgetWords(nb, today);
  return { shouldSend: count >= minWords, count };
}

export function buildForgetReminderPayload({ petName = 'Cowdi', count, icon }) {
  return {
    title: `${petName} nhắc sổ tay từ`,
    body: `Có ${count} từ mình sắp quên. Bạn hãy mở sổ tay ôn cùng mình nhé!`,
    icon,
    badge: '/pwa-192x192.png',
    tag: 'notebook-forget-reminder',
    url: '/notebook',
    renotify: false,
  };
}

export async function runForgetReminderCheck(now = Date.now()) {
  if (!isPushReady()) return { checked: 0, sent: 0 };

  const today = todayDateStr(now);
  let totalSent = 0;

  try {
    const [rows] = await pool.execute(
      `SELECT up.user_id, up.notebook, up.pet_data
         FROM user_progress up
        WHERE up.push_enabled = 1
          AND up.notebook IS NOT NULL
          AND (up.last_forget_reminder_at IS NULL
               OR TIMESTAMPDIFF(DAY, up.last_forget_reminder_at, NOW()) >= ?)
        LIMIT 500`,
      [FORGET_REMINDER_COOLDOWN_DAYS]
    );

    if (!rows.length) return { checked: 0, sent: 0 };

    for (const row of rows) {
      const { shouldSend, count } = evaluateForgetReminder(row.notebook, today);
      if (!shouldSend) continue;

      const { petName, icon } = pickPetIcon(row.pet_data);
      const payload = buildForgetReminderPayload({ petName, count, icon });
      const { sent } = await sendPushToUser(row.user_id, payload);

      if (sent > 0) {
        totalSent += 1;
        await pool.execute(
          'UPDATE user_progress SET last_forget_reminder_at = NOW() WHERE user_id = ?',
          [row.user_id]
        );
      }
    }

    if (totalSent > 0) {
      console.log(`📓 Forget reminder: gửi ${totalSent}/${rows.length} user`);
    }
    return { checked: rows.length, sent: totalSent };
  } catch (err) {
    console.error('Forget reminder job error:', err.message);
    return { checked: 0, sent: 0, error: err.message };
  }
}

export function startForgetReminderJob() {
  // Chạy lần đầu sau 10 phút, sau đó mỗi 6 giờ
  setTimeout(() => { runForgetReminderCheck(); }, 10 * 60 * 1000);
  setInterval(() => { runForgetReminderCheck(); }, CHECK_INTERVAL_MS);
  console.log('⏰ Forget reminder job: scheduled mỗi 6 giờ');
}
