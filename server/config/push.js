/**
 * server/config/push.js
 * Web Push helper: setup VAPID + sendPushToUser().
 * Tự động xử lý subscription expired (410/404) → xoá khỏi DB.
 */
import webpush from 'web-push';
import pool from './database.js';

const PUBLIC_KEY  = process.env.VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const SUBJECT     = process.env.VAPID_SUBJECT || 'mailto:admin@cowdi.net';

let pushReady = false;
if (PUBLIC_KEY && PRIVATE_KEY) {
  webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, PRIVATE_KEY);
  pushReady = true;
  console.log('🔔 Web Push: ready (VAPID configured)');
} else {
  console.warn('⚠️  Web Push: tắt — thiếu VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY trong .env');
  console.warn('   Sinh key: cd server && node scripts/generate-vapid-keys.js');
}

export const isPushReady = () => pushReady;
export const getPublicKey = () => PUBLIC_KEY || '';

const ALLOWED_PUSH_HOST_EXACT = new Set([
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'notify.windows.com',
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  '.push.apple.com',
  '.notify.windows.com',
  '.push.services.mozilla.com',
];

/**
 * Chống SSRF (Luật 6): chỉ cho phép endpoint HTTPS thuộc các nhà cung cấp Web Push hợp lệ.
 */
export function isAllowedPushEndpoint(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length > 500) return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!host) return false;
  if (ALLOWED_PUSH_HOST_EXACT.has(host)) return true;
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

/**
 * Giờ yên lặng toàn cục: 21:00 – 07:00 theo giờ Việt Nam (UTC+7).
 */
export function isQuietHoursVN(now = new Date()) {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      hour12: false,
    });
    const hourStr = fmt.formatToParts(now).find((p) => p.type === 'hour')?.value || '12';
    const hour = Number(hourStr === '24' ? '0' : hourStr);
    return hour >= 21 || hour < 7;
  } catch {
    const vnHour = (now.getUTCHours() + 7) % 24;
    return vnHour >= 21 || vnHour < 7;
  }
}

/**
 * Gửi push notification tới TẤT CẢ thiết bị của user.
 * Áp dụng giờ yên lặng 21:00–07:00 VN tập trung (trừ `bypassQuietHours: true`).
 * @param {number} userId
 * @param {object} payload  { title, body, icon, badge, tag, url, actions? }
 * @param {object} [options] { bypassQuietHours?: boolean }
 * @returns {Promise<{sent:number, failed:number, skipped?:string}>}
 */
export async function sendPushToUser(userId, payload, options = {}) {
  if (!pushReady) return { sent: 0, failed: 0 };
  if (!options?.bypassQuietHours && isQuietHoursVN()) {
    return { sent: 0, failed: 0, skipped: 'quiet_hours' };
  }

  const [subs] = await pool.execute(
    'SELECT id, endpoint, p256dh, auth_key FROM push_subscriptions WHERE user_id = ?',
    [userId]
  );
  if (!subs.length) return { sent: 0, failed: 0 };

  let sent = 0, failed = 0;
  const data = JSON.stringify(payload);

  await Promise.all(subs.map(async (sub) => {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth_key },
        },
        data
      );
      sent++;
      // update last_used (best-effort, non-blocking)
      pool.execute('UPDATE push_subscriptions SET last_used = NOW() WHERE id = ?', [sub.id])
        .catch(() => {});
    } catch (err) {
      failed++;
      // Subscription expired → cleanup
      if (err.statusCode === 404 || err.statusCode === 410) {
        await pool.execute('DELETE FROM push_subscriptions WHERE id = ?', [sub.id]).catch(() => {});
      } else {
        console.error(`Push error user=${userId} sub=${sub.id}:`, err.statusCode || err.message);
      }
    }
  }));

  return { sent, failed };
}
