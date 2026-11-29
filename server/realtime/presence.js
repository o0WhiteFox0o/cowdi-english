import { getAcceptedFriendIds } from '../utils/friends-manager.js';

const PRESENCE_DEBOUNCE_MS = 10000; // 10 giây tránh nhấp nháy khi mạng chập chờn

// userId -> { sockets: Set<string>, offlineTimer: Timeout | null, isOnline: boolean }
const _presenceMap = new Map();

export function isUserOnline(userId) {
  const entry = _presenceMap.get(Number(userId));
  return Boolean(entry?.isOnline);
}

export function clearPresenceState() {
  for (const entry of _presenceMap.values()) {
    if (entry.offlineTimer) clearTimeout(entry.offlineTimer);
  }
  _presenceMap.clear();
}

async function getOnlineFriendIds(userId) {
  try {
    const friendIds = await getAcceptedFriendIds(userId);
    return friendIds.filter((fid) => isUserOnline(fid));
  } catch {
    return [];
  }
}

async function broadcastPresenceToFriends(io, userId, eventName) {
  try {
    const friendIds = await getAcceptedFriendIds(userId);
    for (const fid of friendIds) {
      if (isUserOnline(fid)) {
        io.to(`user:${fid}`).emit(eventName, { userId });
      }
    }
  } catch {
    /* silent */
  }
}

/**
 * Module hiện diện (presence:online / presence:offline) chỉ gửi cho bạn bè,
 * có debounce 10 giây khi ngắt kết nối.
 */
export function register(io, socket) {
  const userId = Number(socket.data.userId);
  let entry = _presenceMap.get(userId);
  if (!entry) {
    entry = { sockets: new Set(), offlineTimer: null, isOnline: false };
    _presenceMap.set(userId, entry);
  }

  if (entry.offlineTimer) {
    clearTimeout(entry.offlineTimer);
    entry.offlineTimer = null;
  }

  entry.sockets.add(socket.id);
  const becameOnline = !entry.isOnline;
  entry.isOnline = true;

  if (becameOnline) {
    broadcastPresenceToFriends(io, userId, 'presence:online');
  }

  // Gửi snapshot bạn bè đang online cho tab vừa kết nối
  getOnlineFriendIds(userId).then((onlineUserIds) => {
    if (socket.connected) {
      socket.emit('presence:snapshot', { onlineUserIds });
    }
  });

  socket.on('presence:list', async (_payload, ack) => {
    const onlineUserIds = await getOnlineFriendIds(userId);
    if (typeof ack === 'function') {
      ack({ ok: true, data: { onlineUserIds } });
    }
  });

  socket.on('disconnect', () => {
    const cur = _presenceMap.get(userId);
    if (!cur) return;
    cur.sockets.delete(socket.id);
    if (cur.sockets.size > 0) return;

    if (cur.offlineTimer) clearTimeout(cur.offlineTimer);
    cur.offlineTimer = setTimeout(() => {
      const latest = _presenceMap.get(userId);
      if (!latest || latest.sockets.size > 0) return;
      latest.isOnline = false;
      latest.offlineTimer = null;
      _presenceMap.delete(userId);
      broadcastPresenceToFriends(io, userId, 'presence:offline');
    }, PRESENCE_DEBOUNCE_MS);
  });
}
