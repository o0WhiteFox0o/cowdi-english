import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './hooks/useAuth';
import { UserProvider } from './hooks/useUser';
import { PetProvider } from './hooks/usePet';
import './styles/cowdi-tokens.css';
import './styles/styles.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/pet.css';
import './styles/book.css';
import './styles/path.css';
import './styles/dex.css';
import { initPwaUpdate } from './pwa/registerUpdate';
import { waitForVoices } from './audio/speak';

// Kích hoạt cập nhật PWA êm ái + nạp sẵn danh sách giọng trên iOS (§1.2b, §2.2)
initPwaUpdate();
waitForVoices(1500).catch(() => {});

// ── Fix: Nginx có thể thêm # vào URL callback ──────────────────────────────
// Chuyển /#/auth-callback?token=... thành /auth-callback?token=...
(function fixHashCallback() {
  const hash = window.location.hash;
  if (hash.startsWith('#/auth-callback')) {
    const cleanUrl = window.location.origin + hash.slice(1); // bỏ dấu #
    window.history.replaceState(null, '', cleanUrl);
    window.location.reload();
  }
})();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <UserProvider>
          <PetProvider>
            <App />
          </PetProvider>
        </UserProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
