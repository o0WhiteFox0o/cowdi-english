import { getIO } from './index.js';
import { getIncomingFriendRooms, registerArenaRealtimeHooks } from '../utils/arena-manager.js';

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

export function emitInviteNew(room) {
  const io = getIO();
  if (!io || !room?.opponent?.userId) return;
  io.to(`user:${room.opponent.userId}`).emit('invite:new', serializeInvite(room));
}

export function emitInviteClosed({ roomId, opponentId, challengerId, reason, roomForChallenger }) {
  const io = getIO();
  if (!io || !roomId) return;
  if (opponentId) {
    io.to(`user:${opponentId}`).emit('invite:closed', { roomId, reason: reason || 'closed' });
  }
  if (challengerId) {
    io.to(`user:${challengerId}`).emit('invite:status', {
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
