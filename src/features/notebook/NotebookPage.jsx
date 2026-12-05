// Trang chính Sổ tay từ (/notebook) — tích hợp trọn bộ v3.0 + v3.2 + v3.3.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { usePet } from '../../hooks/usePet';
import { useFocusMode } from '../../components/layout/BookShell';
import {
  crossedMilestone,
  getNotebookSummary,
  groupEntriesByMonth,
  hydrateNotebookEntries,
  isWordRemembered,
  loadNotebookState,
  normalizeWordKey,
  recordQuiz,
  saveNotebookState,
  todayDateStr,
} from './notebookStore';
import {
  buildParentQuizItems,
  buildSelfQuizItems,
  computeSkillAwards,
} from './quizGenerator';
import { getCowdiLexiconFallback, getCowdiWordMap } from './wordMapHelper';
import NotebookCover from './NotebookCover';
import QuizSetupSheet from './QuizSetupSheet';
import QuizScreen from './QuizScreen';
import NotebookResult from './NotebookResult';
import './notebook.css';

export default function NotebookPage() {
  const { user, authFetch } = useAuth();
  const { userData, claimServerReward } = useUser();
  const { getActivePetWithDecay, addSkillPoints } = usePet();
  const { setFocusMode } = useFocusMode();

  const userId = user?.id ? String(user.id) : 'guest';
  const activePet = getActivePetWithDecay();

  const wordMap = useMemo(() => getCowdiWordMap(), []);
  const lexiconFallback = useMemo(() => getCowdiLexiconFallback(), []);

  const [savedWebWords, setSavedWebWords] = useState([]);
  const [nbState, setNbState] = useState(() => loadNotebookState(userId));
  const nbStateRef = useRef(nbState);
  nbStateRef.current = nbState;
  const [selectedMonth, setSelectedMonth] = useState(null);

  // Luồng màn hình: 'cover' | 'quiz' | 'result'
  const [screen, setScreen] = useState('cover');
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupPool, setSetupPool] = useState([]);

  // Dữ liệu lượt dò đang chạy
  const [quizSession, setQuizSession] = useState(null);
  const [resultData, setResultData] = useState(null);
  const startRememberedRef = useRef(0);

  // Tải từ lưu trên web (Cowdi Dict) nếu đã đăng nhập
  useEffect(() => {
    if (!user) {
      setSavedWebWords([]);
      return;
    }
    let alive = true;
    authFetch('/api/dict/saved?limit=200&offset=0')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && Array.isArray(data?.items)) {
          setSavedWebWords(data.items);
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [user, authFetch]);

  // Nạp & gộp từ từ wordProgress + srsData + savedWebWords + localStorage
  useEffect(() => {
    const stored = loadNotebookState(userId);
    const hydrated = hydrateNotebookEntries({
      storedState: stored,
      userData,
      savedWebWords,
      wordMap,
    });
    setNbState(hydrated);
    saveNotebookState(userId, hydrated);
  }, [userId, userData?.wordProgress, userData?.srsData, savedWebWords, wordMap]);

  // Ẩn khung sidebar/header khi đang ở QuizScreen để fit trọn 390×844 không cuộn
  useEffect(() => {
    setFocusMode(screen === 'quiz');
    return () => setFocusMode(false);
  }, [screen, setFocusMode]);

  const allEntries = useMemo(() => Object.values(nbState.entries || {}), [nbState]);
  const monthGroups = useMemo(() => groupEntriesByMonth(allEntries), [allEntries]);
  const summary = useMemo(() => getNotebookSummary(allEntries, todayDateStr()), [allEntries]);

  useEffect(() => {
    if (!selectedMonth && monthGroups.length > 0) {
      setSelectedMonth(monthGroups[0].monthKey);
    }
  }, [selectedMonth, monthGroups]);

  const handleAddQuickWord = useCallback((word, meaning) => {
    const key = normalizeWordKey(word);
    if (!key) return;
    const today = todayDateStr();
    const info = wordMap[key] || {};
    setNbState((prev) => {
      const next = {
        ...prev,
        entries: {
          ...(prev.entries || {}),
          [key]: {
            word: word.trim(),
            meaning: meaning.trim(),
            pos: info.pos || '',
            illustration: info.illustration || '',
            addedAt: today,
            correctStreak: 0,
            correctDays: [],
            wrongCount: 0,
            lastQuizAt: null,
            lastResult: null,
            remembered: false,
          },
        },
      };
      saveNotebookState(userId, next);
      return next;
    });
  }, [userId, wordMap]);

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
    // Ưu tiên từ sắp quên / đang học trước khi cắt theo số lượng
    const sorted = [...setupPool].sort((a, b) => {
      const ra = isWordRemembered(a) ? 1 : 0;
      const rb = isWordRemembered(b) ? 1 : 0;
      return ra - rb;
    });
    const chosen = sorted.slice(0, count);
    launchQuiz({ mode, targetEntries: chosen, isRetryWrong: false });
  }, [setupPool, launchQuiz]);

  const handleRecordWord = useCallback((word, isCorrect) => {
    const res = recordQuiz(nbStateRef.current, word, todayDateStr(), isCorrect);
    nbStateRef.current = res.nextState;
    setNbState(res.nextState);
    saveNotebookState(userId, res.nextState);
    return res;
  }, [userId]);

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

    // Tính số từ Đã nhớ mới nhất để kiểm tra mốc thành tích (P6)
    const latestState = loadNotebookState(userId);
    const endRemembered = Object.values(latestState.entries || {}).filter((e) => isWordRemembered(e)).length;
    const milestoneReached = crossedMilestone(startRememberedRef.current, endRemembered);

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
  }, [quizSession, addSkillPoints, claimServerReward, userId]);

  const handleRetryWrong = useCallback(() => {
    if (!resultData?.wrongEntries?.length) return;
    launchQuiz({
      mode: resultData.mode,
      targetEntries: resultData.wrongEntries,
      isRetryWrong: true,
    });
  }, [resultData, launchQuiz]);

  return (
    <div className={`nb-page${screen === 'quiz' ? ' nb-page--quiz' : ''}`}>
      {screen === 'cover' && (
        <NotebookCover
          pet={activePet}
          entries={allEntries}
          monthGroups={monthGroups}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonth}
          summary={summary}
          onOpenSetup={handleOpenSetup}
          onAddQuickWord={handleAddQuickWord}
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
