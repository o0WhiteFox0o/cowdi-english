import './config/env.js';
import http from 'http';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import session from 'express-session';
import passport from './config/passport.js';
import authRouter from './routes/auth.js';
import apiRouter from './routes/api.js';
import shopRouter from './routes/shop.js';
import adminRouter from './routes/admin.js';
import { createPetMotionAdminRouter } from './routes/petMotionAdmin.js';
import { createPetMotionPublicRouter } from './routes/petMotionPublic.js';
import { createMediaAdminRouter, createMediaPublicRouter } from './routes/media.js';
import { createMotionCache } from './utils/petMotion.js';
import invitesRouter from './routes/invites.js';
import friendsRouter from './routes/friends.js';
import arenaRouter from './routes/arena.js';
import minigameRouter from './routes/minigame.js';
import gachaRouter from './routes/gacha.js';
import starterRouter from './routes/starter.js';
import dictSyncRouter, { ensureSavedWordsSchema } from './routes/dictSync.js';
import { ensureInviteClaimsSchema } from './utils/invite-claims.js';
import { createScreensRouter } from './routes/screens.js';
import { createNpcCastRouter } from './routes/npcCast.js';
import createInviteLandingRouter from './routes/inviteLanding.js';
import { createCardLandingRouter, createCardEventRouter } from './routes/card.js';
import pool from './config/database.js';
import { startReminderJob } from './jobs/reminder.js';
import { startScheduleJob } from './jobs/schedule-reminder.js';
import { startForgetReminderJob } from './jobs/forget-reminder.js';
import { ensureNotebookSchema } from './utils/notebook-schema.js';
import { startArenaCleanupJob } from './jobs/arena-cleanup.js';
import { refundOrphanedFriendRoomTickets } from './utils/arena-manager.js';
import { ensureArenaMatchSchema } from './utils/arena-match-service.js';
import { ensureUsersTokenVersionSchema } from './middleware/auth.js';
import { isPushReady } from './config/push.js';
import { attachRealtime } from './realtime/index.js';
import { securityHeaders } from './middleware/security.js';

const app  = express();
const PORT = process.env.PORT || 3001;
const __serverDir = path.dirname(fileURLToPath(import.meta.url));
app.use('/storage/cosmetics', express.static(path.resolve(__serverDir, 'storage/cosmetics'), { maxAge: '7d' }));

// ── Trust proxy (Nginx reverse proxy trên aaPanel) ───────────────────────────
app.set('trust proxy', 1);

// ── Security headers (Luật 9 — STD-v1.2) ─────────────────────────────────────
app.use(securityHeaders());

// ── CORS: cho phép frontend domain + tiện ích trình duyệt Cowdi Dict ────────
const allowedFrontend = process.env.FRONTEND_URL || 'http://localhost:5173';
const allowedExtIds = (process.env.ALLOWED_EXTENSION_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === allowedFrontend) {
      return callback(null, true);
    }
    if (/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) {
      if (allowedExtIds.length === 0 || allowedExtIds.includes(origin.slice('chrome-extension://'.length))) {
        return callback(null, true);
      }
    }
    return callback(null, false);
  },
  credentials: true,
}));

// ── Body parser (giảm trần 256kb chống DoS) ──────────────────────────────────
app.use(express.json({ limit: '256kb' }));

// ── Session (chỉ dùng trong quá trình OAuth dance) ──────────────────────────
const sessionSecret = process.env.SESSION_SECRET;
if (process.env.NODE_ENV === 'production' && (!sessionSecret || sessionSecret.length < 32)) {
  console.error('❌ FATAL: SESSION_SECRET thiếu hoặc ngắn hơn 32 ký tự ở môi trường production.');
  process.exit(1);
}
app.use(session({
  secret:            sessionSecret || 'dev_only_local_session_secret_do_not_use_in_prod',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    secure:   process.env.NODE_ENV === 'production', // HTTPS only in prod
    httpOnly: true,
    sameSite: 'lax',
    maxAge:   5 * 60 * 1000, // 5 phút – chỉ đủ cho OAuth dance
  },
}));

// ── Passport ─────────────────────────────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());

// ── Routes ───────────────────────────────────────────────────────────────────
const petMotionCache = createMotionCache();
const petMotionAdminRouter = createPetMotionAdminRouter({ motionCache: petMotionCache });
const petMotionPublicRouter = createPetMotionPublicRouter({ motionCache: petMotionCache });

app.use('/i', createInviteLandingRouter());
app.use('/w', createCardLandingRouter());
app.use('/api/card', createCardEventRouter());
app.use('/auth', authRouter);
app.use('/api/invites', invitesRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/shop', shopRouter);
app.use('/api/admin/pet-motion', petMotionAdminRouter);
app.use('/api/pet-motion', petMotionPublicRouter);
app.use('/api/admin/media', createMediaAdminRouter());
app.use('/api/media', createMediaPublicRouter());
app.use('/api', createScreensRouter());
app.use('/api', createNpcCastRouter());
app.use('/api/admin', adminRouter);
app.use('/api/arena', (req, res, next) => {
  const startMs = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 400) {
      const uid = req.user?.id ?? '-';
      console.warn(`[arena-err] ${req.method} ${req.originalUrl} status=${res.statusCode} userId=${uid} ms=${Date.now() - startMs}`);
    }
  });
  next();
}, arenaRouter);
app.use('/api/minigame', minigameRouter);
app.use('/api/gacha', gachaRouter);
app.use('/api/starter', starterRouter);
app.use('/api/dict', dictSyncRouter);
app.use('/api',  apiRouter);

// ── Health check công khai rút gọn (Luật 9 — không lộ uptime/rss/realtime) ───
app.get('/health', async (_req, res) => {
  let db = 'error';
  try {
    await Promise.race([
      pool.query('SELECT 1'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB health timeout')), 2000)),
    ]);
    db = 'ok';
  } catch {
    db = 'error';
  }
  const statusCode = db === 'ok' ? 200 : 503;
  res.status(statusCode).json({
    status: db === 'ok' ? 'ok' : 'degraded',
  });
});

// ── 404 JSON cho toàn bộ /api/* & error middleware luôn trả JSON ─────────────
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API không tồn tại: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  const status = err?.status || err?.statusCode || (err?.type === 'entity.parse.failed' ? 400 : 500);
  const isProd = process.env.NODE_ENV === 'production';
  const rawMessage = err?.type === 'entity.parse.failed'
    ? 'Dữ liệu JSON không hợp lệ.'
    : (err?.message || 'Lỗi máy chủ nội bộ.');
  console.error('[express-error]', status, rawMessage, err?.stack || '');
  if (res.headersSent) return;
  const publicMessage = (isProd && status >= 500) ? 'Lỗi máy chủ nội bộ.' : rawMessage;
  res.status(status).json({ error: publicMessage });
});

// ── Bắt lỗi không xử lý để log đầy đủ stack ──────────────────────────────────
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason?.stack || reason);
});

process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err?.stack || err);
  process.exit(1);
});

// ── Khởi động ────────────────────────────────────────────────────────────────
async function start() {
  try {
    await pool.query('SELECT 1'); // kiểm tra kết nối DB
    console.log('✅ Database kết nối thành công');
    try {
      await ensureInviteClaimsSchema(pool);
      console.log('✅ invite_claims schema sẵn sàng');
    } catch (err) {
      console.warn('⚠️  ensureInviteClaimsSchema:', err.message);
    }
    try {
      await ensureUsersTokenVersionSchema(pool);
      console.log('✅ users.token_version schema sẵn sàng');
    } catch (err) {
      console.warn('⚠️  ensureUsersTokenVersionSchema:', err.message);
    }
    try {
      await ensureArenaMatchSchema(pool);
      console.log('✅ arena_matches schema sẵn sàng');
    } catch (err) {
      console.warn('⚠️  ensureArenaMatchSchema:', err.message);
    }
    try {
      await ensureSavedWordsSchema(pool);
      console.log('✅ user_saved_words schema sẵn sàng');
    } catch (err) {
      console.warn('⚠️  ensureSavedWordsSchema:', err.message);
    }
    try {
      await ensureNotebookSchema(pool);
      console.log('✅ user_progress.notebook schema sẵn sàng');
    } catch (err) {
      console.warn('⚠️  ensureNotebookSchema:', err.message);
    }
    await refundOrphanedFriendRoomTickets();
    const httpServer = http.createServer(app);
    attachRealtime(httpServer);
    httpServer.listen(PORT, () => {
      console.log(`🚀 Backend chạy tại http://localhost:${PORT}`);
      console.log(`   Socket.IO: ws://localhost:${PORT}/socket.io`);
      console.log(`   Google OAuth: http://localhost:${PORT}/auth/google`);
      if (isPushReady()) {
        console.log('🔔 Push notifications: ENABLED');
      } else {
        console.log('🔔 Push notifications: DISABLED (missing VAPID keys)');
      }
    });
    startArenaCleanupJob();
    console.log('⏰ Arena cleanup job: started (runs every 1m)');
    if (isPushReady()) {
      startReminderJob();
      startScheduleJob();
      startForgetReminderJob();
      console.log('⏰ Reminder job: started (runs every 1h)');
      console.log('⏰ Schedule job: started (runs every 1m)');
      console.log('⏰ Forget reminder job: started (runs every 6h)');
    }
  } catch (err) {
    console.error('❌ Không kết nối được database:', err.message);
    console.error('   Kiểm tra .env và đảm bảo MySQL đang chạy.');
    process.exit(1);
  }
}

start();
