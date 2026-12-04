import { getIO } from './index.js';
import { getIncomingFriendRooms, registerArenaRealtimeHooks } from '../utils/arena-manager.js';
import { STAFF_ONLY_FEATURES } from '../../shared/feature-flags.js';

function serializeInvite(room) {
  return {
    roomId: room.roomId,
    hasTicket: Boolean(room.hasTicket),
    challenger: {
      userId: room.challenger.userId,
      displayName: room.challenger.displayName,
      lp: room.challenger.lp,
      tier: room.challenger.tier,
      petSnapshot: room.challenger.petSnapshot,
    },
    createdAt: room.createdAt,
  };
}

export async function emitInviteNew(room) {
  const io = getIO();
  if (!io || !room?.opponent?.userId) return;
  if (STAFF_ONLY_FEATURES.pvp) {
    const sockets = await io.in(`user:${room.opponent.userId}`).fetchSockets();
    const payload = serializeInvite(room);
    for (const s of sockets) {
      if (s.data?.isAdmin) s.emit('invite:new', payload);
    }
    return;
  }
  io.to(`user:${room.opponent.userId}`).emit('invite:new', serializeInvite(room));
}

export async function emitInviteClosed({ roomId, opponentId, challengerId, reason, roomForChallenger }) {
  const io = getIO();
  if (!io || !roomId) return;
  const emitToAllowed = async (uid, evt, data) => {
    if (!STAFF_ONLY_FEATURES.pvp) {
      io.to(`user:${uid}`).emit(evt, data);
      return;
    }
    const sockets = await io.in(`user:${uid}`).fetchSockets();
    for (const s of sockets) {
      if (s.data?.isAdmin) s.emit(evt, data);
    }
  };
  if (opponentId) {
    await emitToAllowed(opponentId, 'invite:closed', { roomId, reason: reason || 'closed' });
  }
  if (challengerId) {
    await emitToAllowed(challengerId, 'invite:status', {
      roomId,
      status: reason || 'closed',
      room: roomForChallenger || null,
    });
  }
}

registerArenaRealtimeHooks({
  onInviteCreated: emitInviteNew,
  onInviteClosed: emitInviteClosed,
});

/**
 * Module lời mời đấu bạn bè:
 * - Gửi `invite:list` ngay khi socket kết nối.
 * - Hỗ trợ `invite:sync` (ack) khi client cần đồng bộ lại.
 */
export function register(_io, socket) {
  const userId = socket.data.userId;

  // Đẩy danh sách lời mời còn hiệu lực ngay khi kết nối
  try {
    const rooms = getIncomingFriendRooms(userId);
    socket.emit('invite:list', { rooms });
  } catch { /* ignore */ }

  socket.on('invite:sync', (_payload, ack) => {
    try {
      const rooms = getIncomingFriendRooms(userId);
      socket.emit('invite:list', { rooms });
      if (typeof ack === 'function') ack({ ok: true, data: { rooms } });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err?.message || 'sync_failed' });
    }
  });
}
