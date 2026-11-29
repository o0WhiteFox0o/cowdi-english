import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { register as registerPresence } from './presence.js';
import { register as registerInvites } from './invites.js';
import { register as registerMatchmaking } from './matchmaking.js';
import { register as registerFriendRoom } from './friend-room.js';
import { sanitizeDeviceId } from '../utils/arena-anti-abuse.js';

let _io = null;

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
 * Gắn Socket.IO vào HTTP server (1 tiến trình Node).
 * Chỗ cắm @socket.io/redis-adapter được chuẩn bị sẵn khi mở rộng nhiều tiến trình.
 */
export function attachRealtime(httpServer, options = {}) {
  const jwtSecret = options.jwtSecret || process.env.JWT_SECRET;
  const corsOrigin = options.corsOrigin || process.env.FRONTEND_URL || 'http://localhost:5173';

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

  // Xác thực JWT ngay ở handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('unauthorized'));
    }
    try {
      const payload = jwt.verify(token, jwtSecret);
      if (!payload?.id) return next(new Error('unauthorized'));
      socket.data.userId = Number(payload.id);
      socket.data.user = payload;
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
    registerInvites(io, socket);
    registerMatchmaking(io, socket);
    registerFriendRoom(io, socket);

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
