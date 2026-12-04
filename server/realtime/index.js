import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { register as registerPresence } from './presence.js';
import { register as registerInvites } from './invites.js';
import { register as registerMatchmaking } from './matchmaking.js';
import { register as registerFriendRoom } from './friend-room.js';
import { sanitizeDeviceId } from '../utils/arena-anti-abuse.js';
import { canUseFeature } from '../../shared/feature-flags.js';

let _io = null;

const PVP_LOCKED_EVENTS = [
  'invite:sync',
  'matchmaking:join',
  'matchmaking:leave',
  'friend_room:create',
  'friend_room:join',
  'friend_room:respond',
  'friend_room:cancel',
  'friend_room:answer',
  'friend_room:forfeit',
  'friend_room:submit',
];

// Quản lý tối đa 5 socket / userId (theo thứ tự kết nối cũ -> mới)
const MAX_SOCKETS_PER_USER = 5;
const RATE_LIMIT_MAX_PER_SEC = 10;
const RATE_LIMIT_KICK_MS = 10000;

const _userSockets = new Map(); // userId -> Socket[]
const _eventTimestamps = []; // timestamps (ms) trong 60s gần nhất để tính eventsPerMin

function recordEvent(now = Date.now()) {
  _eventTimestamps.push(now);
  const cutoff = now - 60000;
  while (_eventTimestamps.length > 0 && _eventTimestamps[0] < cutoff) {
    _eventTimestamps.shift();
  }
}

export function getRealtimeStats() {
  const now = Date.now();
  const cutoff = now - 60000;
  while (_eventTimestamps.length > 0 && _eventTimestamps[0] < cutoff) {
    _eventTimestamps.shift();
  }
  return {
    sockets: _io ? _io.engine.clientsCount : 0,
    rooms: _io ? _io.sockets.adapter.rooms.size : 0,
    eventsPerMin: _eventTimestamps.length,
  };
}

export function getIO() {
  return _io;
}

/**
 * Ngắt toàn bộ socket đang mở của 1 user (khi logout hoặc thu hồi quyền).
 */
export function disconnectUserSockets(userId) {
  const uid = Number(userId);
  if (!uid) return;
  if (_io) {
    try {
      _io.in(`user:${uid}`).disconnectSockets(true);
    } catch { /* ignore */ }
  }
  const list = _userSockets.get(uid);
  if (list) {
    for (const s of [...list]) {
      try { s.disconnect(true); } catch { /* ignore */ }
    }
    _userSockets.delete(uid);
  }
}

/**
 * Gắn Socket.IO vào HTTP server (1 tiến trình Node).
 * Chỗ cắm @socket.io/redis-adapter được chuẩn bị sẵn khi mở rộng nhiều tiến trình.
 */
export function attachRealtime(httpServer, options = {}) {
  const jwtSecret = options.jwtSecret || process.env.JWT_SECRET;
  const corsOrigin = options.corsOrigin || process.env.FRONTEND_URL || 'http://localhost:5173';
  const db = options.db !== undefined ? options.db : pool;

  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: { origin: corsOrigin, credentials: true },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
    maxHttpBufferSize: 16 * 1024,
    perMessageDeflate: false,
    connectionStateRecovery: {
      maxDisconnectionDuration: 20000,
      skipMiddlewares: false,
    },
  });

  // Chỗ cắm sẵn @socket.io/redis-adapter (chưa bật — chỉ bật khi chạy nhiều tiến trình Node):
  // if (process.env.REDIS_URL) {
  //   const { createAdapter } = await import('@socket.io/redis-adapter');
  //   const { createClient } = await import('redis');
  //   const pubClient = createClient({ url: process.env.REDIS_URL });
  //   const subClient = pubClient.duplicate();
  //   await Promise.all([pubClient.connect(), subClient.connect()]);
  //   io.adapter(createAdapter(pubClient, subClient));
  // }

  // Xác thực JWT ngay ở handshake + kiểm tra token_version & is_admin từ DB
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('unauthorized'));
    }
    try {
      const payload = jwt.verify(token, jwtSecret);
      if (!payload?.id) return next(new Error('unauthorized'));

      let isAdmin = Number(payload.is_admin) === 1;
      if (db && typeof db.execute === 'function') {
        let row = null;
        try {
          const [[r]] = await db.execute(
            'SELECT token_version, is_admin FROM users WHERE id = ?',
            [payload.id]
          );
          row = r || null;
        } catch (colErr) {
          if (colErr?.code === 'ER_BAD_FIELD_ERROR' || String(colErr?.message || '').includes('token_version')) {
            const [[r2]] = await db.execute(
              'SELECT is_admin FROM users WHERE id = ?',
              [payload.id]
            );
            row = r2 ? { ...r2, token_version: 1 } : null;
          } else {
            throw colErr;
          }
        }
        if (!row) return next(new Error('unauthorized'));
        const dbVersion = Number(row.token_version ?? 1);
        const tokenVersion = payload.tv !== undefined ? Number(payload.tv) : 1;
        if (process.env.NODE_ENV === 'production' && payload.tv === undefined) {
          return next(new Error('unauthorized'));
        }
        if (tokenVersion !== dbVersion) {
          return next(new Error('unauthorized'));
        }
        isAdmin = Number(row.is_admin) === 1;
      }

      socket.data.userId = Number(payload.id);
      socket.data.isAdmin = isAdmin;
      socket.data.user = { ...payload, is_admin: isAdmin ? 1 : 0 };
      // Mã thiết bị (uuid lưu localStorage) — chỉ dùng chống 2 tài khoản cùng máy đấu có thưởng
      socket.data.deviceId = sanitizeDeviceId(socket.handshake.auth?.deviceId);
      return next();
    } catch {
      return next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;

    // Giới hạn tối đa 5 socket/user — quá thì ngắt socket cũ nhất
    let list = _userSockets.get(userId);
    if (!list) {
      list = [];
      _userSockets.set(userId, list);
    }
    while (list.length >= MAX_SOCKETS_PER_USER) {
      const oldest = list.shift();
      if (oldest && oldest.id !== socket.id) {
        try {
          oldest.emit('session:replaced', { reason: 'too_many_connections' });
          oldest.disconnect(true);
        } catch { /* ignore */ }
      }
    }
    list.push(socket);

    // Room riêng của user để server đẩy sự kiện tới mọi tab
    socket.join(`user:${userId}`);

    // Rate limit theo socket: tối đa 10 sự kiện/giây; vượt liên tục 10s thì ngắt kết nối
    let windowStart = Date.now();
    let countInWindow = 0;
    let firstViolationAt = null;
    let lastViolationSec = null;

    socket.use((packet, next) => {
      const now = Date.now();
      recordEvent(now);

      const currentSec = Math.floor(now / 1000);
      if (now - windowStart >= 1000) {
        windowStart = now;
        countInWindow = 0;
        // Nếu có trọn 1 giây không bị vượt -> reset chuỗi vi phạm liên tục
        if (lastViolationSec !== null && currentSec - lastViolationSec > 1) {
          firstViolationAt = null;
          lastViolationSec = null;
        }
      }

      countInWindow += 1;
      if (countInWindow > RATE_LIMIT_MAX_PER_SEC) {
        if (firstViolationAt === null) firstViolationAt = now;
        lastViolationSec = currentSec;

        const maybeAck = packet[packet.length - 1];
        if (typeof maybeAck === 'function') {
          try {
            maybeAck({ ok: false, error: 'rate_limited' });
          } catch { /* ignore */ }
        }

        if (now - firstViolationAt >= RATE_LIMIT_KICK_MS) {
          socket.disconnect(true);
        }
        return; // chặn không cho vào handler
      }

      next();
    });

    // Đăng ký các module chức năng
    registerPresence(io, socket);
    if (canUseFeature('pvp', { is_admin: socket.data.isAdmin ? 1 : 0 })) {
      registerInvites(io, socket);
      registerMatchmaking(io, socket);
      registerFriendRoom(io, socket);
    } else {
      // Fail-closed: socket người dùng thường gọi sự kiện PvP luôn nhận lỗi feature_locked
      for (const evt of PVP_LOCKED_EVENTS) {
        socket.on(evt, (_payload, ack) => {
          if (typeof ack === 'function') {
            ack({ ok: false, error: 'feature_locked' });
          }
        });
      }
    }

    socket.on('disconnect', () => {
      const arr = _userSockets.get(userId);
      if (arr) {
        const idx = arr.indexOf(socket);
        if (idx !== -1) arr.splice(idx, 1);
        if (arr.length === 0) _userSockets.delete(userId);
      }
    });
  });

  _io = io;
  return io;
}
