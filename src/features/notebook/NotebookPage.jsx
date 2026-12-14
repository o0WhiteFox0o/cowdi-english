// Trang chính Sổ tay từ (/notebook) — Giao diện tranh v5.0 (§3.1, theo design/Main.dc.html)
// Bìa sổ và kho từ là một màn duy nhất. Dữ liệu chính lưu trong userData.notebook; localStorage chỉ làm cache.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { usePet } from '../../hooks/usePet';
import { useFocusMode } from '../../components/layout/BookShell';
import { PetAvatar } from '../../pet-rig/PetAvatar';
import {
  crossedMilestone,
  fetchAllSavedWebWords,
  getNotebookSummary,
  hydrateNotebookState,
  isWordMayForget,
  isWordRemembered,
  loadNotebookCache,
  notebookSignature,
  normalizeWordKey,
  recordQuiz,
  saveNotebookCache,
  selectReviewBatch,
  todayDateStr,
} from './notebookStore';
import {
  buildParentQuizItems,
  buildSelfQuizItems,
  computeSkillAwards,
} from './quizGenerator';
import { getCowdiLexiconFallback, getCowdiWordMap } from './wordMapHelper';
import { getWordImage } from './wordImage';
import { groupNotebookEntriesV5, searchNotebookEntries } from './wordDetail';
import WordDetailSheet from './WordDetailSheet';
import MilestoneSheet from './MilestoneSheet';
import QuizScreen from './QuizScreen';
import NotebookResult from './NotebookResult';
import './notebook.css';

function WordTile({ entry, wordMap, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const key = normalizeWordKey(entry.word);
  const img = getWordImage(key, { wordMap, size: 'sm' });
  const done = isWordRemembered(entry);
  const forget = isWordMayForget(entry);

  return (
    <button
      type="button"
      className={`nb5-tile${forget ? ' is-forget' : ''}`}
      onClick={() => onOpen(entry)}
    >
      <div className="nb5-tile-art">
        {img.kind !== 'letter' && img.src && !imgFailed ? (
          <img
            src={img.src}
            alt=""
            width={76}
            height={76}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="nb5-tile-letter" aria-hidden="true">
            {img.letter || entry.word.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <span className="nb5-tile-word">{entry.word}</span>
      {done && (
        <span className="nb5-tile-done" aria-label="Đã nhớ">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
      )}
    </button>
  );
}

export default function NotebookPage() {
  const navigate = useNavigate();
  const { user, authFetch } = useAuth();
  const { userData, updateNotebook, claimServerReward } = useUser();
  const { getActivePetWithDecay, addSkillPoints } = usePet();
  const { setFocusMode } = useFocusMode();

  const userId = user?.id ? String(user.id) : 'guest';
  const activePet = getActivePetWithDecay();
  const petName = activePet?.customName || 'Cowdi';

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

  // Luồng màn hình: 'cover' | 'quiz' | 'result'
  const [screen, setScreen] = useState('cover');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState({});
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedWord, setSelectedWord] = useState(null); // { entry, groupItems }
  const [milestoneOpen, setMilestoneOpen] = useState(false);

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

  // Gộp userData.notebook + cache + wordProgress + srsData + savedWebWords + migration v5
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

    if (typeof updateNotebook === 'function'
      && notebookSignature(hydrated) !== notebookSignature(userData?.notebook)) {
      updateNotebook(hydrated);
    }
  }, [userId, userData?.notebook, userData?.learnerGroup, userData?.wordProgress, userData?.srsData, savedWebWords, wordMap, updateNotebook]);

  // Ăn mừng mốc cao nhất đúng 1 lần sau khi migration v5 (§1.4 bước 5)
  useEffect(() => {
    if (nbState?.pendingMilestoneCelebration && screen === 'cover') {
      setMilestoneOpen(true);
      const cleared = { ...nbStateRef.current, pendingMilestoneCelebration: null };
      nbStateRef.current = cleared;
      setNbState(cleared);
      saveNotebookCache(userId, cleared);
      if (typeof updateNotebook === 'function') updateNotebook(cleared);
    }
  }, [nbState?.pendingMilestoneCelebration, screen, userId, updateNotebook]);

  useEffect(() => {
    setFocusMode(screen === 'quiz');
    return () => setFocusMode(false);
  }, [screen, setFocusMode]);

  const allEntries = useMemo(() => Object.values(nbState.entries || {}), [nbState]);
  const summary = useMemo(() => getNotebookSummary(allEntries, todayDateStr()), [allEntries]);
  const bookPages = useMemo(
    () => (Array.isArray(nbState.bookPages) && nbState.bookPages.length
      ? nbState.bookPages
      : (Array.isArray(userData?.bookPages) ? userData.bookPages : [])),
    [nbState.bookPages, userData?.bookPages]
  );

  const reviewSelection = useMemo(() => selectReviewBatch(allEntries, 10), [allEntries]);

  const groups = useMemo(
    () => groupNotebookEntriesV5(allEntries, { bookPages }),
    [allEntries, bookPages]
  );

  const searchResults = useMemo(
    () => (searchQuery.trim() ? searchNotebookEntries(allEntries, searchQuery, wordMap) : []),
    [allEntries, searchQuery, wordMap]
  );

  const persistNotebook = useCallback((nextState) => {
    nbStateRef.current = nextState;
    setNbState(nextState);
    saveNotebookCache(userId, nextState);
    if (typeof updateNotebook === 'function') {
      updateNotebook(nextState);
    }
  }, [userId, updateNotebook]);

  const launchQuiz = useCallback(({ mode = 'self', targetEntries, isRetryWrong = false, isSingleWord = false }) => {
    if (!targetEntries?.length) return;
    let items;
    if (isSingleWord) {
      // §3.2: Ôn từ này = 1 câu "Nghe → chọn nghĩa" (listen_to_meaning)
      const built = buildSelfQuizItems(targetEntries.slice(0, 1), allEntries, lexiconFallback);
      items = built.map((it) => ({ ...it, type: 'listen_to_meaning' }));
    } else {
      items = mode === 'self'
        ? buildSelfQuizItems(targetEntries, allEntries, lexiconFallback)
        : buildParentQuizItems(targetEntries);
    }
    startRememberedRef.current = allEntries.filter((e) => isWordRemembered(e)).length;
    setSelectedWord(null);
    setQuizSession({ mode, items, isRetryWrong, isSingleWord });
    setResultData(null);
    setScreen('quiz');
  }, [allEntries, lexiconFallback]);

  const handleStartMainReview = useCallback(() => {
    if (!reviewSelection.items.length) return;
    launchQuiz({ mode: 'self', targetEntries: reviewSelection.items, isRetryWrong: false, isSingleWord: false });
  }, [reviewSelection, launchQuiz]);

  const handleRecordWord = useCallback((word, isCorrect) => {
    const res = recordQuiz(nbStateRef.current, word, todayDateStr(), isCorrect);
    persistNotebook(res.nextState);
    return res;
  }, [persistNotebook]);

  const handleQuizComplete = useCallback(({ results, wrongEntries, parentQuestionType }) => {
    const mode = quizSession?.mode || 'self';
    const isRetryWrong = Boolean(quizSession?.isRetryWrong);
    const isSingleWord = Boolean(quizSession?.isSingleWord);
    const score = results.filter((r) => r.correct).length;
    const total = results.length;

    // §3.2 & §7.15: "Ôn từ này" KHÔNG cộng Sữa và KHÔNG cộng điểm kỹ năng pet
    const awards = isSingleWord
      ? []
      : computeSkillAwards({ mode, parentQuestionType, isRetryWrong, results });
    for (const a of awards) {
      addSkillPoints(a.quizCategory, a.correct, a.total);
    }

    if (!isSingleWord && !isRetryWrong && score > 0 && typeof claimServerReward === 'function') {
      claimServerReward('review', `notebook_${Date.now()}`, {
        score,
        isPerfect: total > 0 && score === total,
      }).catch(() => {});
    }

    const latest = nbStateRef.current;
    const endRemembered = Object.values(latest.entries || {}).filter((e) => isWordRemembered(e)).length;
    const milestoneReached = crossedMilestone(startRememberedRef.current, endRemembered);
    const nextMilestones = milestoneReached
      ? [...new Set([...(latest.milestonesReached || []), milestoneReached])].sort((a, b) => a - b)
      : (latest.milestonesReached || []);

    const finalState = {
      ...latest,
      lastQuiz: isSingleWord
        ? latest.lastQuiz
        : { at: new Date().toISOString(), score, total, mode },
      milestonesReached: nextMilestones,
    };
    persistNotebook(finalState);

    if (isSingleWord) {
      setScreen('cover');
      return;
    }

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

  const handleDeleteWebWord = useCallback(async (word) => {
    const key = normalizeWordKey(word);
    if (!key) return;
    const nextEntries = { ...(nbStateRef.current.entries || {}) };
    delete nextEntries[key];
    persistNotebook({ ...nbStateRef.current, entries: nextEntries });
    setSavedWebWords((prev) => prev.filter((w) => normalizeWordKey(w?.word) !== key));
    setSelectedWord(null);
    if (user && typeof authFetch === 'function') {
      authFetch(`/api/dict/saved/${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {});
    }
  }, [persistNotebook, user, authFetch]);

  const handleOpenScan = useCallback(() => {
    navigate('/notebook/scan');
  }, [navigate]);

  // Mở lượt ôn ngay sau khi bấm "Lưu N từ và ôn ngay" ở Quét sách (§4.1)
  const reviewBookId = searchParams.get('reviewBook');
  const reviewBookHandledRef = useRef('');
  useEffect(() => {
    if (!reviewBookId || reviewBookHandledRef.current === reviewBookId) return;
    const page = bookPages.find((p) => p.id === reviewBookId);
    if (!page || !Array.isArray(page.words) || !page.words.length) return;
    const targets = page.words
      .map((w) => nbState.entries?.[normalizeWordKey(w)])
      .filter(Boolean);
    if (!targets.length) return;
    reviewBookHandledRef.current = reviewBookId;
    setSearchParams({}, { replace: true });
    launchQuiz({ mode: 'self', targetEntries: targets.slice(0, 10), isRetryWrong: false, isSingleWord: false });
  }, [reviewBookId, bookPages, nbState.entries, setSearchParams, launchQuiz]);

  const toggleGroupExpand = useCallback((groupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  }, []);

  return (
    <div className={`nb-page nb5-page${screen === 'quiz' ? ' nb-page--quiz' : ''}`}>
      {screen === 'cover' && (
        <div className="nb5-cover">
          <header className="nb5-header">
            <h1 className="nb5-title">Sổ tay từ</h1>
            <button
              type="button"
              className="nb5-search-toggle"
              aria-label="Tìm từ"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setSearchQuery('');
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
            </button>
          </header>

          {searchOpen && (
            <div className="nb5-search-bar">
              <input
                type="search"
                className="nb5-search-input"
                placeholder="Gõ tiếng Anh hoặc tiếng Việt..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  className="nb5-search-clear"
                  aria-label="Xoá từ khoá"
                  onClick={() => setSearchQuery('')}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#46603e" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              )}
            </div>
          )}

          <section className="nb5-hero-card">
            <div className="nb5-hero-top">
              <div className="nb5-hero-pet" aria-hidden="true">
                <PetAvatar
                  species={activePet?.species || 'cowdi'}
                  evolution={activePet?.evolution ?? 1}
                  size={56}
                />
              </div>
              <div className="nb5-stats">
                <div className="nb5-stat nb5-stat--done">
                  <div className="nb5-stat-num">{summary.remembered}</div>
                  <div className="nb5-stat-label">Đã nhớ</div>
                </div>
                <div className="nb5-stat nb5-stat--forget">
                  <div className="nb5-stat-num">{summary.mayForget}</div>
                  <div className="nb5-stat-label">Có thể quên</div>
                </div>
              </div>
            </div>

            <div className="nb5-hero-actions">
              <button
                type="button"
                className="nb5-btn nb5-btn--primary"
                disabled={allEntries.length === 0}
                onClick={handleStartMainReview}
              >
                {reviewSelection.isRememberedReview && allEntries.length > 0
                  ? 'Ôn lại từ đã nhớ'
                  : `Ôn cùng ${petName}`}
              </button>
              <button
                type="button"
                className="nb5-btn nb5-btn--secondary"
                onClick={handleOpenScan}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span>Quét sách</span>
              </button>
            </div>
          </section>

          {allEntries.length === 0 ? (
            <section className="nb5-empty">
              <p className="nb5-empty-text">
                Sổ tay của bạn chưa có từ nào. Bạn hãy học một bài hoặc quét một trang sách.
              </p>
              <div className="nb5-empty-actions">
                <button
                  type="button"
                  className="nb5-btn nb5-btn--primary"
                  onClick={() => navigate('/learn')}
                >
                  Học một bài
                </button>
                <button
                  type="button"
                  className="nb5-btn nb5-btn--secondary"
                  onClick={handleOpenScan}
                >
                  Quét sách
                </button>
              </div>
            </section>
          ) : searchQuery.trim() ? (
            <section className="nb5-group">
              <div className="nb5-group-head">
                <h2 className="nb5-group-title">Kết quả tìm kiếm</h2>
                <span className="nb5-group-meta">{searchResults.length} từ</span>
              </div>
              {searchResults.length === 0 ? (
                <p className="nb5-search-empty">Không thấy từ nào khớp với “{searchQuery.trim()}”.</p>
              ) : (
                <div className="nb5-grid">
                  {searchResults.map((item) => (
                    <WordTile
                      key={normalizeWordKey(item.word)}
                      entry={item}
                      wordMap={wordMap}
                      onOpen={(e) => setSelectedWord({ entry: e, groupItems: searchResults })}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : (
            groups.map((g) => {
              const isCollapsedTier = (g.kind === 'tier' || g.kind === 'untiered') && g.allRemembered && !expandedGroups[g.id];
              if (isCollapsedTier) {
                return (
                  <button
                    key={g.id}
                    type="button"
                    className="nb5-group-collapsed"
                    onClick={() => toggleGroupExpand(g.id)}
                  >
                    <span className="nb5-group-title">{g.title}</span>
                    <span className="nb5-group-meta">{g.meta}</span>
                  </button>
                );
              }

              const isExpanded = Boolean(expandedGroups[g.id]);
              const hasMore = !isExpanded && g.items.length > 6;
              const visibleItems = hasMore ? g.items.slice(0, 5) : g.items;
              const extraCount = g.items.length - 5;

              return (
                <section key={g.id} className="nb5-group">
                  <div className="nb5-group-head">
                    <h2 className={`nb5-group-title${g.kind === 'may_forget' ? ' nb5-group-title--forget' : ''}`}>{g.title}</h2>
                    <span className="nb5-group-meta">{g.meta}</span>
                  </div>
                  <div className="nb5-grid">
                    {visibleItems.map((item) => (
                      <WordTile
                        key={normalizeWordKey(item.word)}
                        entry={item}
                        wordMap={wordMap}
                        onOpen={(e) => setSelectedWord({ entry: e, groupItems: g.items })}
                      />
                    ))}
                    {hasMore && (
                      <button
                        type="button"
                        className="nb5-tile nb5-tile--more"
                        onClick={() => toggleGroupExpand(g.id)}
                      >
                        <span className="nb5-tile-more-num">+{extraCount}</span>
                        <span className="nb5-tile-word">Xem hết</span>
                      </button>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>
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

      <WordDetailSheet
        entry={selectedWord?.entry || null}
        groupItems={selectedWord?.groupItems || []}
        petName={petName}
        savedWebWords={savedWebWords}
        bookPages={bookPages}
        wordMap={wordMap}
        onSelectEntry={(nextEntry) => setSelectedWord((prev) => (prev ? { ...prev, entry: nextEntry } : null))}
        onPracticeOne={(e) => launchQuiz({ mode: 'self', targetEntries: [e], isSingleWord: true })}
        onDeleteWebWord={handleDeleteWebWord}
        onClose={() => setSelectedWord(null)}
      />

      <MilestoneSheet
        open={milestoneOpen}
        rememberedCount={summary.remembered}
        onClose={() => setMilestoneOpen(false)}
      />
    </div>
  );
}
