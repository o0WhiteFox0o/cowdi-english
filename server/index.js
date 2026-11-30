import './config/env.js';
import express from 'express';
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
import gachaRouter from './routes/gacha.js';
import starterRouter from './routes/starter.js';
import { ensureInviteClaimsSchema } from './utils/invite-claims.js';
import { createScreensRouter } from './routes/screens.js';
import { createNpcCastRouter } from './routes/npcCast.js';
import createInviteLandingRouter from './routes/inviteLanding.js';
import pool from './config/database.js';
import { startReminderJob } from './jobs/reminder.js';
import { startScheduleJob } from './jobs/schedule-reminder.js';
import { isPushReady } from './config/push.js';

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Trust proxy (Nginx reverse proxy trên aaPanel) ───────────────────────────
app.set('trust proxy', 1);

// ── CORS: chỉ cho phép frontend domain ──────────────────────────────────────
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

// ── Body parser ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));

// ── Session (chỉ dùng trong quá trình OAuth dance) ──────────────────────────
app.use(session({
  secret:            process.env.SESSION_SECRET || 'cowdi_session_secret',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    secure:   process.env.NODE_ENV === 'production', // HTTPS only in prod
    httpOnly: true,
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
app.use('/api/arena', arenaRouter);
app.use('/api/gacha', gachaRouter);
app.use('/api/starter', starterRouter);
app.use('/api',  apiRouter);

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date() }));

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
    app.listen(PORT, () => {
      console.log(`🚀 Backend chạy tại http://localhost:${PORT}`);
      console.log(`   Google OAuth: http://localhost:${PORT}/auth/google`);
      if (isPushReady()) {
        console.log('🔔 Push notifications: ENABLED');
      } else {
        console.log('🔔 Push notifications: DISABLED (missing VAPID keys)');
      }
    });
    if (isPushReady()) {
      startReminderJob();
      startScheduleJob();
      console.log('⏰ Reminder job: started (runs every 1h)');
      console.log('⏰ Schedule job: started (runs every 1m)');
    }
  } catch (err) {
    console.error('❌ Không kết nối được database:', err.message);
    console.error('   Kiểm tra .env và đảm bảo MySQL đang chạy.');
    process.exit(1);
  }
}

start();
