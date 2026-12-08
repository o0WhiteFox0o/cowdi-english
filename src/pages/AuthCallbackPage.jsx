import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSEO } from '../hooks/useSEO';
import { SEO_CONFIGS } from '../data/seo-config';
import { consumeCardReturnTo } from '../features/card/pendingCardWords';

const API = import.meta.env.VITE_API_URL || '';

/**
 * Trang trung gian hoàn tất Google OAuth.
 * Backend redirect tới: /auth-callback?code=<one-time-code>
 * (hỗ trợ đổi code qua POST /auth/exchange để JWT không xuất hiện trên URL).
 */
export default function AuthCallbackPage() {
  useSEO(SEO_CONFIGS['/auth-callback']);
  const [params] = useSearchParams();
  const { saveToken, user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [resolvedInvite, setResolvedInvite] = useState(() => params.get('invite') || null);

  // Bước 1: Đổi mã một lần lấy JWT (fallback token cũ nếu có)
  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const code = params.get('code');
      if (code) {
        try {
          const res = await fetch(`${API}/auth/exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
          });
          if (!res.ok) throw new Error('exchange_failed');
          const data = await res.json();
          if (!active) return;
          if (data?.token) {
            if (data.invite) setResolvedInvite(data.invite);
            saveToken(data.token);
            // Xóa code khỏi thanh địa chỉ trình duyệt ngay
            window.history.replaceState({}, document.title, '/auth-callback');
            setSaved(true);
            return;
          }
        } catch {
          if (active) navigate('/?login=failed', { replace: true });
          return;
        }
      }

      // Fallback tương thích chuyển tiếp khi backend cũ trả ?token=
      let token = params.get('token');
      if (!token) {
        const hash = window.location.hash;
        const match = hash.match(/[?&]token=([^&]+)/);
        if (match) token = match[1];
      }
      if (token) {
        saveToken(token);
        window.history.replaceState({}, document.title, '/auth-callback');
        setSaved(true);
      } else if (active) {
        navigate('/?login=failed', { replace: true });
      }
    }

    completeAuth();
    return () => { active = false; };
  }, []);

  // Bước 2: Chờ user state cập nhật rồi mới navigate
  useEffect(() => {
    if (saved && user) {
      const pendingInvite = resolvedInvite || params.get('invite') || localStorage.getItem('cowdi_pending_invite');
      if (pendingInvite && /^[A-Z0-9]{4,12}$/i.test(pendingInvite)) {
        localStorage.setItem('cowdi_pending_invite', pendingInvite.toUpperCase());
        navigate(`/i/${pendingInvite.toUpperCase()}`, { replace: true });
        return;
      }
      const pendingFriendAdd = localStorage.getItem('cowdi_pending_friend_add');
      if (pendingFriendAdd && /^[A-Z0-9]{8}$/i.test(pendingFriendAdd)) {
        localStorage.removeItem('cowdi_pending_friend_add');
        navigate(`/friends?add=${pendingFriendAdd.toUpperCase()}`, { replace: true });
        return;
      }
      const cardReturnTo = consumeCardReturnTo();
      if (cardReturnTo) {
        navigate(cardReturnTo, { replace: true });
        return;
      }
      navigate('/account', { replace: true });
    }
  }, [saved, user, navigate, params, resolvedInvite]);

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
      <div className="text-center">
        <div className="spinner-border text-cowdi-primary mb-3" role="status"></div>
        <p className="text-secondary">Đang đăng nhập...</p>
      </div>
    </div>
  );
}
