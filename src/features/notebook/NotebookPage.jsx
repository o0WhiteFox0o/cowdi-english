// Trang chính Sổ tay từ (/notebook) — tích hợp trọn bộ v3.0 + v3.2 + v3.3.
// Dữ liệu chính lưu trong userData.notebook (đồng bộ qua PUT /api/progress); localStorage chỉ làm cache.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { usePet } from '../../hooks/usePet';
import { useFocusMode } from '../../components/layout/BookShell';
import {
  crossedMilestone,
  fetchAllSavedWebWords,
  getNotebookSummary,
  groupEntriesByMonth,
  hydrateNotebookState,
  isWordMayForget,
  isWordRemembered,
  loadNotebookCache,
  notebookSignature,
  recordQuiz,
  saveNotebookCache,
  todayDateStr,
} from './notebookStore';
import {
  buildParentQuizItems,
  buildSelfQuizItems,
  computeSkillAwards,
} from './quizGenerator';
import { getCowdiLexiconFallback, getCowdiWordMap } from './wordMapHelper';
import NotebookCover from './NotebookCover';
import MonthDetailView from './MonthDetailView';
import MilestoneSheet from './MilestoneSheet';
import QuizSetupSheet from './QuizSetupSheet';
import QuizScreen from './QuizScreen';
import NotebookResult from './NotebookResult';
import './notebook.css';

export default function NotebookPage() {
  const { user, authFetch } = useAuth();
  const { userData, updateNotebook, claimServerReward } = useUser();
  const { getActivePetWithDecay, addSkillPoints } = usePet();
  const { setFocusMode } = useFocusMode();

  const userId = user?.id ? String(user.id) : 'guest';
  const activePet = getActivePetWithDecay();

  const wordMap = useMemo(() => getCowdiWordMap(), []);
  const lexiconFallback = useMemo(() => getCowdiLexiconFallback(), []);

  const [savedWebWords, setSavedWebWords] = useState([]);
  const [nbState, setNbState] = useState(() => {
    const cached = loadNotebookCache(userId);
    return hydrateNotebookState({
      baseNotebook: userData?.notebook,
      cachedNotebook: cached,
      userData,
      savedWebWords: [],
      wordMap,
    });
  });
  const nbStateRef = useRef(nbState);
  nbStateRef.current = nbState;

  // Luồng màn hình: 'cover' | 'month' | 'quiz' | 'result'
  const [screen, setScreen] = useState('cover');
  const [activeMonthKey, setActiveMonthKey] = useState(null);
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupPool, setSetupPool] = useState([]);

  // Dữ liệu lượt dò đang chạy
  const [quizSession, setQuizSession] = useState(null);
  const [resultData, setResultData] = useState(null);
  const startRememberedRef = useRef(0);

  // Tải đủ toàn bộ từ lưu trên web (phân trang, không dừng ở 200)
  useEffect(() => {
    if (!user) {
      setSavedWebWords([]);
      return;
    }
    let alive = true;
    fetchAllSavedWebWords(authFetch, 200)
      .then((items) => {
        if (alive) setSavedWebWords(items);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [user, authFetch]);

  // Gộp userData.notebook + cache + wordProgress + srsData + savedWebWords
  useEffect(() => {
    const cached = loadNotebookCache(userId);
    const hydrated = hydrateNotebookState({
      baseNotebook: userData?.notebook,
      cachedNotebook: cached,
      userData,
      savedWebWords,
      wordMap,
    });
    nbStateRef.current = hydrated;
    setNbState(hydrated);
    saveNotebookCache(userId, hydrated);

    // Đồng bộ ngược lại vào userData.notebook khi có từ mới HOẶC lần gặp mới (từ web / bài học).
    // Trước đây chỉ so số từ nên lần gặp mới từ Cowdi Dict không bao giờ lên server.
    if (typeof updateNotebook === 'function'
      && notebookSignature(hydrated) !== notebookSignature(userData?.notebook)) {
      updateNotebook(hydrated);
    }
  }, [userId, userData?.notebook, userData?.wordProgress, userData?.srsData, savedWebWords, wordMap, updateNotebook]);

  // Ẩn khung sidebar/header khi đang ở QuizScreen để fit trọn 390×844 không cuộn
  useEffect(() => {
    setFocusMode(screen === 'quiz');
    return () => setFocusMode(false);
  }, [screen, setFocusMode]);

  const allEntries = useMemo(() => Object.values(nbState.entries || {}), [nbState]);
  const monthGroups = useMemo(() => groupEntriesByMonth(allEntries), [allEntries]);
  const summary = useMemo(() => getNotebookSummary(allEntries, todayDateStr()), [allEntries]);

  const persistNotebook = useCallback((nextState) => {
    nbStateRef.current = nextState;
    setNbState(nextState);
    saveNotebookCache(userId, nextState);
    if (typeof updateNotebook === 'function') {
      updateNotebook(nextState);
    }
  }, [userId, updateNotebook]);

  const handleOpenSetup = useCallback((pageItems) => {
    setSetupPool(pageItems);
    setSetupOpen(true);
  }, []);

  const launchQuiz = useCallback(({ mode, targetEntries, isRetryWrong = false }) => {
    const items = mode === 'self'
      ? buildSelfQuizItems(targetEntries, allEntries, lexiconFallback)
      : buildParentQuizItems(targetEntries);
    startRememberedRef.current = allEntries.filter((e) => isWordRemembered(e)).length;
    setQuizSession({ mode, items, isRetryWrong });
    setResultData(null);
    setSetupOpen(false);
    setScreen('quiz');
  }, [allEntries, lexiconFallback]);

  const handleStartFromSheet = useCallback(({ mode, count }) => {
    const today = todayDateStr();
    // Ưu tiên: Có thể quên (0) > Đã gặp (1) > Đã nhớ (2)
    const rankOf = (e) => {
      if (isWordMayForget(e, today)) return 0;
      if (!isWordRemembered(e)) return 1;
      return 2;
    };
    const sorted = [...setupPool].sort((a, b) => rankOf(a) - rankOf(b));
    const chosen = sorted.slice(0, count);
    launchQuiz({ mode, targetEntries: chosen, isRetryWrong: false });
  }, [setupPool, launchQuiz]);

  const handleRecordWord = useCallback((word, isCorrect) => {
    const res = recordQuiz(nbStateRef.current, word, todayDateStr(), isCorrect);
    persistNotebook(res.nextState);
    return res;
  }, [persistNotebook]);

  const handleQuizComplete = useCallback(({ results, wrongEntries, parentQuestionType }) => {
    const mode = quizSession?.mode || 'self';
    const isRetryWrong = Boolean(quizSession?.isRetryWrong);
    const score = results.filter((r) => r.correct).length;
    const total = results.length;

    // P4 + Mục 5: Cộng điểm kỹ năng pet qua addSkillPoints (chỉ lượt dò thường)
    const awards = computeSkillAwards({
      mode,
      parentQuestionType,
      isRetryWrong,
      results,
    });
    for (const a of awards) {
      addSkillPoints(a.quizCategory, a.correct, a.total);
    }

    // Thưởng Sữa qua server như v3.0 mục 3 (chỉ lượt dò thường)
    if (!isRetryWrong && score > 0 && typeof claimServerReward === 'function') {
      claimServerReward('review', `notebook_${Date.now()}`, {
        score,
        isPerfect: total > 0 && score === total,
      }).catch(() => {});
    }

    // Cập nhật "Lần dò gần nhất" & mốc thành tích đã đạt trong userData.notebook
    const latest = nbStateRef.current;
    const endRemembered = Object.values(latest.entries || {}).filter((e) => isWordRemembered(e)).length;
    const milestoneReached = crossedMilestone(startRememberedRef.current, endRemembered);
    const nextMilestones = milestoneReached
      ? [...new Set([...(latest.milestonesReached || []), milestoneReached])].sort((a, b) => a - b)
      : (latest.milestonesReached || []);

    const finalState = {
      ...latest,
      lastQuiz: {
        at: new Date().toISOString(),
        score,
        total,
        mode,
      },
      milestonesReached: nextMilestones,
    };
    persistNotebook(finalState);

    setResultData({
      mode,
      score,
      total,
      wrongEntries,
      milestoneReached,
      rememberedCount: endRemembered,
      skillAwards: awards,
    });
    setScreen('result');
  }, [quizSession, addSkillPoints, claimServerReward, persistNotebook]);

  const handleRetryWrong = useCallback(() => {
    if (!resultData?.wrongEntries?.length) return;
    launchQuiz({
      mode: resultData.mode,
      targetEntries: resultData.wrongEntries,
      isRetryWrong: true,
    });
  }, [resultData, launchQuiz]);

  // Liên kết sâu: /notebook?month=2026-12 (Cowdi Dict, thẻ QR) mở thẳng trang tháng
  const [searchParams] = useSearchParams();
  const deepMonth = searchParams.get('month');
  const deepLinkDoneRef = useRef(false);
  useEffect(() => {
    if (deepLinkDoneRef.current || !deepMonth || !/^\d{4}-\d{2}$/.test(deepMonth)) return;
    if (!monthGroups.some((g) => g.monthKey === deepMonth)) return;
    deepLinkDoneRef.current = true;
    setActiveMonthKey(deepMonth);
    setScreen('month');
  }, [deepMonth, monthGroups]);

  const activeMonthGroup = monthGroups.find((g) => g.monthKey === activeMonthKey) || null;

  return (
    <div className={`nb-page${screen === 'quiz' ? ' nb-page--quiz' : ''}`}>
      {screen === 'cover' && (
        <NotebookCover
          pet={activePet}
          entries={allEntries}
          monthGroups={monthGroups}
          summary={summary}
          lastQuiz={nbState.lastQuiz}
          onOpenSetup={handleOpenSetup}
          onOpenMonth={(mk) => {
            setActiveMonthKey(mk);
            setScreen('month');
          }}
          onOpenMilestones={() => setMilestoneOpen(true)}
        />
      )}

      {screen === 'month' && activeMonthGroup && (
        <MonthDetailView
          monthKey={activeMonthGroup.monthKey}
          items={activeMonthGroup.items}
          petName={activePet?.customName || 'Cowdi'}
          onBack={() => setScreen('cover')}
          onOpenSetup={handleOpenSetup}
        />
      )}

      {screen === 'quiz' && quizSession && (
        <QuizScreen
          mode={quizSession.mode}
          items={quizSession.items}
          pet={activePet}
          onRecordWord={handleRecordWord}
          onComplete={handleQuizComplete}
          onExit={() => setScreen('cover')}
        />
      )}

      {screen === 'result' && resultData && (
        <NotebookResult
          pet={activePet}
          mode={resultData.mode}
          score={resultData.score}
          total={resultData.total}
          wrongEntries={resultData.wrongEntries}
          milestoneReached={resultData.milestoneReached}
          rememberedCount={resultData.rememberedCount}
          skillAwards={resultData.skillAwards}
          onRetryWrong={handleRetryWrong}
          onBackToCover={() => setScreen('cover')}
        />
      )}

      <MilestoneSheet
        open={milestoneOpen}
        rememberedCount={summary.remembered}
        onClose={() => setMilestoneOpen(false)}
      />

      <QuizSetupSheet
        open={setupOpen}
        petName={activePet?.customName || 'Cowdi'}
        pageWordCount={setupPool.length}
        onClose={() => setSetupOpen(false)}
        onStart={handleStartFromSheet}
      />
    </div>
  );
}
