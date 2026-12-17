import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState, Suspense, lazy } from 'react';
import BookShell from './components/layout/BookShell';
import ErrorBoundary from './components/layout/ErrorBoundary';
import { PetDirectorProvider } from './pet-director/DirectorContext';
import { ToastProvider, useToast } from './components/layout/Toast';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import InviteRewardNotice from './features/invite/InviteRewardNotice';
import FriendDuelInviteBanner from './features/duel/FriendDuelInviteBanner';
import RequireAdmin from './components/RequireAdmin';
import { SoundProvider } from './hooks/useSound';
import { ScreenConfigProvider } from './hooks/useScreenConfig';
import { useFeature } from './hooks/useFeature';
import LearningPathPage from './pages/LearningPathPage';
import { refreshCast } from './utils/npcCast';

// Lazy-load route pages so initial bundle stays small (LearningPathPage is eager).
const HomePage            = lazy(() => import('./pages/HomePage'));
const LessonsPage         = lazy(() => import('./pages/LessonsPage'));
const LessonDetailPage    = lazy(() => import('./pages/LessonDetailPage'));
const VocabularyPage      = lazy(() => import('./pages/VocabularyPage'));
const PracticePage        = lazy(() => import('./pages/PracticePage'));
const ProgressPage        = lazy(() => import('./pages/ProgressPage'));
const AuthCallbackPage    = lazy(() => import('./pages/AuthCallbackPage'));
const PetPage             = lazy(() => import('./pages/PetPage'));
const CollectionPage      = lazy(() => import('./pages/CollectionPage'));
const ShopPage            = lazy(() => import('./pages/ShopPage'));
const LeaderboardPage     = lazy(() => import('./pages/LeaderboardPage'));
const MiniGamePage        = lazy(() => import('./pages/MiniGamePage'));
const AccountPage         = lazy(() => import('./pages/AccountPage'));
const NotebookPage        = lazy(() => import('./features/notebook/NotebookPage'));
const BookScanPage        = lazy(() => import('./features/notebook/scan/BookScanPage'));
const DuelPage            = lazy(() => import('./pages/DuelPage'));
const StudentRankingPage  = lazy(() => import('./pages/StudentRankingPage'));
const AdminPage           = lazy(() => import('./pages/AdminPage'));
const AdminImageManagerPage = lazy(() => import('./pages/AdminImageManagerPage'));
const PetMotionPage       = lazy(() => import('./admin/pet-motion/PetMotionPage'));
const AdminScreensPage    = lazy(() => import('./admin/screens/AdminScreensPage'));
const NpcCastPage         = lazy(() => import('./admin/npc/NpcCastPage'));
const InvitePage          = lazy(() => import('./pages/InvitePage'));
const WordCardPage        = lazy(() => import('./features/card/WordCardPage'));
const GachaPage           = lazy(() => import('./features/gacha/GachaPage'));
const FriendsPage         = lazy(() => import('./pages/FriendsPage'));
const FriendPetPage       = lazy(() => import('./pages/FriendPetPage'));
const TypingPage          = lazy(() => import('./pages/TypingPage'));
const PrivacyPage         = lazy(() => import('./pages/PrivacyPage'));
const PlacementTest       = lazy(() => import('./features/placement/PlacementTest'));

function ReviewRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/notebook${search}`} replace />;
}

function PageFallback() {
  return (
    <div className="text-center py-5">
      <div className="spinner-border text-cowdi-primary" role="status" aria-label="Đang tải">
        <span className="visually-hidden">Đang tải...</span>
      </div>
    </div>
  );
}

function RealtimeAuthWatcher() {
  const { showToast } = useToast();
  useEffect(() => {
    const onUnauthorized = () => {
      showToast('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 'warning');
    };
    window.addEventListener('cowdi:realtime-unauthorized', onUnauthorized);
    return () => window.removeEventListener('cowdi:realtime-unauthorized', onUnauthorized);
  }, [showToast]);
  return null;
}

function PvpInviteBannerGate() {
  const canUsePvp = useFeature('pvp');
  if (!canUsePvp) return null;
  return <FriendDuelInviteBanner />;
}

export default function App() {
  const navigate = useNavigate();

  // Lắng nghe message từ Service Worker (notification click navigate / bg-sync done)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (event) => {
      const data = event.data || {};
      if (data.type === 'NAVIGATE' && data.url) {
        navigate(data.url);
      } else if (data.type === 'BG_SYNC_DONE') {
        // Có thể tích hợp toast nếu cần — để tránh dependency, console log
        console.log(`[Cowdi] Đã đồng bộ ${data.count} thay đổi offline`);
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, [navigate]);

  // Dàn nhân vật NPC động: đổi tên ở /admin/npc thì lời truyện đổi theo (re-render 1 lần khi có thay đổi).
  const [, setCastVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    refreshCast().then((changed) => { if (alive && changed) setCastVersion((v) => v + 1); });
    return () => { alive = false; };
  }, []);

  return (
    <SoundProvider>
    <ToastProvider>
    <ScreenConfigProvider>
    <PetDirectorProvider>
      <BookShell>
        <main className="book-main">
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<LearningPathPage />} />
            <Route path="/learning-path" element={<LearningPathPage />} />
            <Route path="/placement" element={<PlacementTest />} />
            <Route path="/overview" element={<HomePage />} />
            <Route path="/lessons" element={<LessonsPage />} />
            <Route path="/lessons/category/:categoryId" element={<LessonsPage />} />
            <Route path="/lessons/:id" element={<LessonDetailPage />} />
            <Route path="/lesson/:id" element={<LessonDetailPage />} />
            <Route path="/vocabulary" element={<VocabularyPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/review" element={<ReviewRedirect />} />
            <Route path="/notebook" element={<NotebookPage />} />
            <Route path="/notebook/scan" element={<BookScanPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/pet" element={<PetPage />} />
            <Route path="/collection" element={<CollectionPage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/gacha" element={<GachaPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/duel" element={<DuelPage />} />
            <Route path="/student-ranking" element={<StudentRankingPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/images" element={<AdminImageManagerPage />} />
            <Route path="/admin/pet-motion" element={<RequireAdmin><PetMotionPage /></RequireAdmin>} />
            <Route path="/admin/screens" element={<RequireAdmin><AdminScreensPage /></RequireAdmin>} />
            <Route path="/admin/npc" element={<RequireAdmin><NpcCastPage /></RequireAdmin>} />
            <Route path="/mini-games" element={<MiniGamePage />} />
            <Route path="/typing" element={<TypingPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/friends" element={<FriendsPage />} />
            <Route path="/friends/:userId" element={<FriendPetPage />} />
            <Route path="/auth-callback" element={<AuthCallbackPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/i/:code" element={<InvitePage />} />
            <Route path="/w/:key" element={<WordCardPage />} />
            <Route path="*" element={<LearningPathPage />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
        </main>
      </BookShell>
      <RealtimeAuthWatcher />
      <InviteRewardNotice />
      <PvpInviteBannerGate />
      <PWAInstallPrompt />
    </PetDirectorProvider>
    </ScreenConfigProvider>
    </ToastProvider>
    </SoundProvider>
  );
}
