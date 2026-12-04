import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { connectRealtime, disconnectRealtime } from '../lib/realtime';
import { getDeviceId } from '../lib/deviceId.js';

const JWT_KEY = 'cowdi_jwt';
const API     = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// ── Helpers ──────────────────────────────────────────────────────────────────
function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    // Decode UTF-8 (hỗ trợ tiếng Việt)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function isTokenValid(token) {
  if (!token) return false;
  const payload = parseJwt(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 > Date.now();
}

function loadToken() {
  const t = localStorage.getItem(JWT_KEY);
  return isTokenValid(t) ? t : null;
}

// ── Context ───────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadToken);
  const [serverIsAdmin, setServerIsAdmin] = useState(null);
  const rawUser = token ? parseJwt(token) : null;
  const jwtIsAdmin = Boolean(rawUser?.is_admin || rawUser?.isAdmin);
  const isAdmin = serverIsAdmin !== null ? serverIsAdmin : jwtIsAdmin;
  const user = rawUser ? { ...rawUser, isAdmin, is_admin: isAdmin ? 1 : 0 } : null;

  // Đồng bộ quyền quản trị thật từ DB (/api/me) để không bị kẹt 403 do JWT cũ
  useEffect(() => {
    if (!token) {
      setServerIsAdmin(null);
      return undefined;
    }
    let active = true;
    fetch(`${API}/api/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (active && me && typeof me.isAdmin === 'boolean') {
          setServerIsAdmin(me.isAdmin);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [token]);

  // Gắn địa chỉ API lên dataset của <html> để tiện ích Cowdi Dict đồng bộ không phụ thuộc ID cứng
  useEffect(() => {
    try {
      document.documentElement.dataset.cowdiApi = API;
      window.dispatchEvent(new CustomEvent('cowdi:auth-sync'));
    } catch {
      // ignore
    }
  }, [token]);

  // Kết nối Socket.IO khi đã đăng nhập; ngắt khi logout hoặc token đổi
  useEffect(() => {
    if (token) {
      connectRealtime(token);
    } else {
      disconnectRealtime();
    }
  }, [token]);

  const saveToken = useCallback((newToken) => {
    localStorage.setItem(JWT_KEY, newToken);
    setToken(newToken);
  }, []);

  const logout = useCallback(async () => {
    const currentToken = token || localStorage.getItem(JWT_KEY);
    if (currentToken) {
      try {
        await fetch(`${API}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        /* best effort: vẫn xóa phiên phía client */
      }
    }
    disconnectRealtime();
    localStorage.removeItem(JWT_KEY);
    setToken(null);
    // Redirect về trang chủ sau khi đăng xuất
    window.location.href = '/';
  }, [token]);

  /**
   * Redirect tới Google OAuth (server sẽ xử lý flow).
   * Mã mời (nếu có) đi theo OAuth `state` để không mất khi đổi trình duyệt.
   * Lưu ý: nút gọi `onClick={loginWithGoogle}` sẽ truyền event ⇒ chỉ nhận chuỗi.
   */
  const loginWithGoogle = useCallback((inviteCode) => {
    let code = typeof inviteCode === 'string' ? inviteCode : '';
    if (!code) {
      try { code = localStorage.getItem('cowdi_pending_invite') || ''; } catch { /* ignore */ }
    }
    code = String(code).trim().toUpperCase();
    const qs = /^[A-Z0-9]{4,12}$/.test(code) ? `?invite=${code}` : '';
    window.location.href = `${API}/auth/google${qs}`;
  }, []);

  /** Gọi API backend có kèm JWT & múi giờ IANA */
  const authFetch = useCallback(
    (url, options = {}) => {
      let tz = 'Asia/Ho_Chi_Minh';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch {}
      const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
      return fetch(`${API}${url}`, {
        ...options,
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          'X-Timezone': tz,
          'X-Device-Id': getDeviceId(),
          ...(options.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    },
    [token]
  );

  return (
    <AuthContext.Provider value={{ user, isAdmin, token, loginWithGoogle, logout, saveToken, authFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
