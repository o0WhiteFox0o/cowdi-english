import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getDeviceId } from './deviceId.js';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const HIDDEN_DISCONNECT_MS = 5 * 60 * 1000; // ngắt socket nếu tab ẩn quá 5 phút
const DEFAULT_ACK_TIMEOUT_MS = 5000;

let _socket = null;
let _currentToken = null;
let _status = 'offline'; // 'connected' | 'reconnecting' | 'offline'
let _hiddenTimer = null;
let _disconnectedByHidden = false;
let _visibilityBound = false;
let _unauthorizedNotified = false;

const _statusListeners = new Set();
const _socketChangeListeners = new Set();

function setSocketStatus(next) {
  if (_status === next) return;
  _status = next;
  _statusListeners.forEach((fn) => {
    try { fn(next); } catch { /* ignore */ }
  });
}

function notifySocketChange() {
  _socketChangeListeners.forEach((fn) => {
    try { fn(_socket); } catch { /* ignore */ }
  });
}

function bindVisibilityHandler() {
  if (_visibilityBound || typeof document === 'undefined') return;
  _visibilityBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (_hiddenTimer) clearTimeout(_hiddenTimer);
      _hiddenTimer = setTimeout(() => {
        _hiddenTimer = null;
        if (document.hidden && _socket && _socket.connected) {
          _disconnectedByHidden = true;
          _socket.disconnect();
          setSocketStatus('offline');
        }
      }, HIDDEN_DISCONNECT_MS);
    } else {
      if (_hiddenTimer) {
        clearTimeout(_hiddenTimer);
        _hiddenTimer = null;
      }
      if (_currentToken && _socket && !_socket.connected) {
        if (_disconnectedByHidden) {
          _disconnectedByHidden = false;
          setSocketStatus('reconnecting');
        }
        _socket.connect();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cowdi:realtime-resync'));
        }
      }
    }
  });
}

/**
 * Ngắt và dọn dẹp socket hiện tại (khi logout hoặc đổi token).
 */
export function disconnectRealtime() {
  if (_hiddenTimer) {
    clearTimeout(_hiddenTimer);
    _hiddenTimer = null;
  }
  _disconnectedByHidden = false;
  _currentToken = null;
  if (_socket) {
    try {
      _socket.removeAllListeners();
      _socket.disconnect();
    } catch { /* ignore */ }
    _socket = null;
    notifySocketChange();
  }
  setSocketStatus('offline');
}

/**
 * Khởi tạo / cập nhật singleton Socket.IO theo token đăng nhập.
 * Chỉ kết nối khi đã đăng nhập (`token` hợp lệ).
 */
export function connectRealtime(token) {
  if (!token) {
    disconnectRealtime();
    return null;
  }

  bindVisibilityHandler();

  if (_socket && _currentToken === token) {
    if (!_socket.connected && typeof document !== 'undefined' && !document.hidden) {
      _socket.connect();
    }
    return _socket;
  }

  // Token đổi -> tạo kết nối mới
  disconnectRealtime();
  _currentToken = token;
  _unauthorizedNotified = false;
  setSocketStatus('reconnecting');

  const sock = io(API, {
    path: '/socket.io',
    auth: { token, deviceId: getDeviceId() },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    randomizationFactor: 0.5,
    autoConnect: true,
  });

  sock.on('connect', () => {
    _unauthorizedNotified = false;
    setSocketStatus('connected');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cowdi:realtime-resync'));
    }
  });

  sock.on('disconnect', (reason) => {
    setSocketStatus(reason === 'io client disconnect' ? 'offline' : 'reconnecting');
  });

  sock.io.on('reconnect_attempt', () => {
    setSocketStatus('reconnecting');
  });

  sock.io.on('reconnect_failed', () => {
    setSocketStatus('offline');
  });

  sock.on('connect_error', (err) => {
    if (err?.message === 'unauthorized') {
      setSocketStatus('offline');
      if (!_unauthorizedNotified) {
        _unauthorizedNotified = true;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cowdi:realtime-unauthorized'));
        }
      }
    } else {
      setSocketStatus('reconnecting');
    }
  });

  _socket = sock;
  notifySocketChange();
  return sock;
}

/**
 * Trả về singleton Socket.IO hiện tại (hoặc khởi tạo nếu truyền token).
 */
export function getSocket(token) {
  if (token !== undefined) return connectRealtime(token);
  return _socket;
}

/**
 * Gửi sự kiện có ack, timeout mặc định 5 giây.
 * Luôn trả Promise<{ ok: boolean, error?: string, data?: any }>.
 */
export function emitWithAck(event, payload = {}, timeoutMs = DEFAULT_ACK_TIMEOUT_MS) {
  return new Promise((resolve) => {
    if (!_socket || !_socket.connected) {
      resolve({ ok: false, error: 'offline' });
      return;
    }
    _socket.timeout(timeoutMs).emit(event, payload, (err, res) => {
      if (err) {
        resolve({ ok: false, error: 'timeout' });
        return;
      }
      if (res && typeof res === 'object') {
        resolve(res);
      } else {
        resolve({ ok: true, data: res });
      }
    });
  });
}

/**
 * Hook đăng ký lắng nghe sự kiện Socket.IO, tự gỡ listener khi unmount.
 */
export function useRealtime(event, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const [sock, setSock] = useState(() => _socket);

  useEffect(() => {
    setSock(_socket);
    const onChange = (nextSock) => setSock(nextSock);
    _socketChangeListeners.add(onChange);
    return () => {
      _socketChangeListeners.delete(onChange);
    };
  }, []);

  useEffect(() => {
    if (!sock || !event) return undefined;
    const listener = (...args) => {
      if (typeof handlerRef.current === 'function') {
        handlerRef.current(...args);
      }
    };
    sock.on(event, listener);
    return () => {
      sock.off(event, listener);
    };
  }, [sock, event]);
}

/**
 * Hook trả về trạng thái kết nối realtime: 'connected' | 'reconnecting' | 'offline'.
 */
export function useSocketStatus() {
  const [status, setStatus] = useState(() => _status);
  useEffect(() => {
    setStatus(_status);
    _statusListeners.add(setStatus);
    return () => {
      _statusListeners.delete(setStatus);
    };
  }, []);
  return status;
}

/**
 * Trả true khi trạng thái Socket.IO KHÁC 'connected' liên tục quá `ms` (mặc định 15 giây).
 */
export function useRealtimeDegraded(ms = 15000) {
  const status = useSocketStatus();
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    if (status === 'connected') {
      setDegraded(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setDegraded(true);
    }, ms);
    return () => clearTimeout(timer);
  }, [status, ms]);

  return degraded;
}
