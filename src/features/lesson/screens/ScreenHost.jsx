import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALL_LESSONS } from '../../../data/lessons';
import { findPathForLesson } from '../../../data/path';
import { getUnitRegion, REGIONS } from '../../../../shared/regions';
import { HUMAN_CAST } from '../../../../shared/human-cast';
import { getScreenTitle } from '../../../../shared/screen-scenarios';
import { resolveLessonStory } from '../story/resolveStory';
import { useAuth } from '../../../hooks/useAuth';
import { useUser } from '../../../hooks/useUser';
import { usePet } from '../../../hooks/usePet';
import { useSound } from '../../../hooks/useSound';
import { useToast } from '../../../components/layout/Toast';
import { usePetDirector } from '../../../pet-director/DirectorContext';
import PetStage from '../../../pet-director/PetStage';
import { ScreenPetGuideContext } from './friendly/FriendlyFrame';
import { speakWord } from '../../../utils/speech';
import { SCREEN_CONFIG } from '../../../data/config/screens';
import { createRng, hashString, buildAttemptSeed } from './seededRandom';
import { mixLesson, computeMiddleOrder } from './mixer';
import { pictureToScreenLesson, isPictureLesson } from './pictureAdapter';
import { getScreen } from './registry';
import { setActiveLessonReloadLock, flushPendingPwaReload } from '../../../pwa/registerUpdate';
import { listenItems, speakItems, writeItems, bossItems } from './items';
import { useScreenEvents } from './screenEvents';
import { pickGuestWords } from './guestWords';
import { selectScreenIntro } from './introSelector';
import { getSlotIntro } from './intro';
import { loadLessonSession, saveLessonSession, clearLessonSession } from './lessonSession';
import RouteHeader from './RouteHeader';
import StageIntro from './StageIntro';
import ScreenIntro from './ScreenIntro';
import StageSummary from './StageSummary';
import GrammarSheet from './GrammarSheet';
import './screens.css';

// Bộ nhớ đệm câu dẫn theo vùng (client-side ETag cache)
const INTRO_CACHE = new Map(); // region -> { etag, items }

async function fetchScreenIntrosForRegion(region) {
  const cached = INTRO_CACHE.get(region);
  const headers = {};
  if (cached?.etag) headers['If-None-Match'] = cached.etag;
  try {
    const res = await fetch(`/api/screen-intros?region=${encodeURIComponent(region)}`, { headers });
    if (res.status === 304 && cached) return cached.items;
    if (!res.ok) return cached?.items || [];
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    const etag = res.headers.get('ETag') || null;
    INTRO_CACHE.set(region, { etag, items });
    return items;
  } catch {
    return cached?.items || [];
  }
}

function buildItemsForSlot(slot, lesson, rng) {
  switch (slot) {
    case 'listen': return listenItems(lesson);
    case 'speak':  return speakItems(lesson);
    case 'write':  return writeItems(lesson, 4);
    case 'boss':   return bossItems(lesson, rng);
    default:       return [];
  }
}

/**
 * ScreenHost — Khung chạy 6 màn trộn tái sử dụng nguyên vẹn layout đồng hành Cowdi
 * (.pd-lesson-layout + PetStage + BookShell), bổ sung Đợt 3: Mở ải, 5 màn F, câu dẫn
 * không lặp 10 ải, khách quen, 4 chấm kỹ năng và Tổng kết mới.
 */
export default function ScreenHost({
  lesson: rawLesson,
  group = 'intermediate',
  rules,
  config = SCREEN_CONFIG,
  isTester = false,
  sandbox = false,
  seedOverride = null,
  onFinishLessonAttempt,
  pathNext,
  pathQuerySuffix = '',
  onSandboxEvent,
  onExitOverride,
  initialPracticeSlot = null,
}) {
  const lesson = useMemo(
    () => (rawLesson?.format === 'picture' && rawLesson?.variant !== 'picture' ? pictureToScreenLesson(rawLesson) : rawLesson),
    [rawLesson],
  );
  const screenVariant = isPictureLesson(lesson) ? 'picture' : 'standard';
  const navigate = useNavigate();
  const { authFetch, isLoggedIn, user } = useAuth();
  const {
    userData,
    addXP,
    addSkillXP,
    recordWordEncounter,
    recordQuestionResult,
    recordWordSkillHit,
    recordLessonMix,
    recordRecentIntros,
  } = useUser();
  const { getActivePetWithDecay } = usePet();
  const { play, muted } = useSound();
  const showToast = useToast();
  const { dispatch } = usePetDirector();

  const activePet = getActivePetWithDecay();
  const petRef = useRef(null);
  const exitDialogRef = useRef(null);
  const defaultTtsRate = rules?.ttsRate || 0.85;

  const userId = user?.id || userData?.userId || userData?.id || 'local';
  const attemptCount = (userData?.lessonMixLog || []).filter((x) => x.lessonId === lesson?.id).length;

  // Xác định vùng đất & lộ trình chứa bài hiện tại
  const lessonPathInfo = useMemo(() => (lesson?.id ? findPathForLesson(lesson.id) : null), [lesson?.id]);
  const unitId = lessonPathInfo?.unit?.id || null;
  const unitLessons = lessonPathInfo?.unit?.lessons || [];
  const stageIdx = lesson?.id ? unitLessons.indexOf(lesson.id) : -1;
  const stageNumber = stageIdx >= 0 ? stageIdx + 1 : 1;
  const stageTotal = unitLessons.length > 0 ? unitLessons.length : 1;
  const region = useMemo(() => {
    return (unitId && getUnitRegion(unitId)) || 'BD';
  }, [unitId]);

  const pathLessons = useMemo(() => {
    if (!lessonPathInfo?.path) return ALL_LESSONS;
    const idSet = new Set(
      (lessonPathInfo.path.units || []).flatMap((u) => u.lessons || [])
    );
    return ALL_LESSONS.filter((l) => idSet.has(l.id));
  }, [lessonPathInfo]);

  // Tải kho câu dẫn approved cho vùng hiện tại
  const [regionIntros, setRegionIntros] = useState(() => INTRO_CACHE.get(region)?.items || []);
  useEffect(() => {
    let active = true;
    fetchScreenIntrosForRegion(region).then((items) => {
      if (active) setRegionIntros(items);
    });
    return () => { active = false; };
  }, [region]);

  const initSession = (targetUserId = userId) => {
    if (!sandbox) {
      const existing =
        loadLessonSession(targetUserId, lesson?.id) ||
        (targetUserId !== 'local' ? loadLessonSession('local', lesson?.id) : null);
      if (existing) {
        if (targetUserId !== 'local') saveLessonSession(targetUserId, lesson?.id, existing);
        return existing;
      }
    }
    // Xáo ổn định theo id của ải (không đổi mỗi lần mở lại) và đảm bảo khác thứ tự ải liền trước trong cùng unit
    const seed = seedOverride != null
      ? seedOverride
      : hashString(`stage:${lesson?.id || 'default'}`);
    let avoidOrder = null;
    if (stageIdx > 0 && unitLessons.length > 0) {
      // Tính chuỗi avoidOrder dọc theo các ải trước trong unit để 2 ải kề nhau luôn có thứ tự khác
      let prevOrder = null;
      for (let i = 0; i < stageIdx; i++) {
        prevOrder = computeMiddleOrder(hashString(`stage:${unitLessons[i]}`), prevOrder);
      }
      avoidOrder = prevOrder;
    }
    const mix = mixLesson({
      lesson,
      group,
      // §3.2: bỏ lastMix (phụ thuộc từng máy) khỏi đầu vào trộn để iPhone & Android ra cùng 6 màn
      lastMix: {},
      config,
      isTester,
      seed,
      avoidOrder,
    });
    const created = { attemptId: null, attemptNo: Math.max(1, attemptCount + 1), seed, mix, currentIndex: 0, results: [] };
    return created;
  };

  const [session, setSession] = useState(() => initSession(userId));
  const [phase, setPhase] = useState(() => (session.currentIndex > 0 ? 'intro' : 'stage_intro'));
  const [paused, setPaused] = useState(false);
  const [screenRetryNonce, setScreenRetryNonce] = useState(0);
  const [grammarOpen, setGrammarOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [friendlyGuide, setFriendlyGuide] = useState(null);
  const [introPetLine, setIntroPetLine] = useState('');
  const [introEnLine, setIntroEnLine] = useState('');
  const [summaryData, setSummaryData] = useState(null);
  const [practiceIndex, setPracticeIndex] = useState(null);
  const [streakCount, setStreakCount] = useState(0);
  const [skillGains, setSkillGains] = useState({ listen: 0, read: 0, write: 0, speak: 0 });
  const usedIntroIdsRef = useRef([]);
  const screenStartedAtRef = useRef(Date.now());
  const statSentKeyRef = useRef('');

  const reportScreenStat = useCallback((payload) => {
    // Q7: Không gửi thống kê khi sandbox = true hoặc chưa đăng nhập
    if (sandbox || !isLoggedIn || !payload?.code) return;
    const mode = payload.mode || 'lesson';
    const dedupeKey = `${session.seed}:${session.currentIndex}:${payload.code}:${mode}`;
    if (statSentKeyRef.current === dedupeKey) return;
    statSentKeyRef.current = dedupeKey;
    authFetch('/api/screen-stats', {
      method: 'POST',
      body: JSON.stringify({
        code: payload.code,
        group,
        mode,
        outcome: payload.outcome === 'quit' ? 'quit' : 'done',
        items: Number(payload.items) || 0,
        firstTryCorrect: Number(payload.firstTryCorrect) || 0,
        durationMs: Number(payload.durationMs) || 0,
        audioOff: Boolean(payload.audioOff),
      }),
    }).catch(() => {});
  }, [sandbox, isLoggedIn, session.seed, session.currentIndex, authFetch, group]);

  useEffect(() => {
    setActiveLessonReloadLock(phase === 'play');
    if (phase === 'play') {
      screenStartedAtRef.current = Date.now();
    } else {
      flushPendingPwaReload();
    }
    return () => setActiveLessonReloadLock(false);
  }, [phase, session.currentIndex, session.seed]);

  useEffect(() => {
    const fresh = initSession(userId);
    setSession(fresh);
    setPhase(fresh.currentIndex > 0 ? 'intro' : 'stage_intro');
    setPaused(false);
    setScreenRetryNonce(0);
    setSummaryData(null);
    setStreakCount(0);
    setSkillGains({ listen: 0, read: 0, write: 0, speak: 0 });
    usedIntroIdsRef.current = [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id, seedOverride, sandbox]);

  // U3 §3.3: Đồng bộ lượt học từ server (`POST /api/lessons/:id/attempt`) — khi online, server thắng
  useEffect(() => {
    if (sandbox || !isLoggedIn || !lesson?.id || initialPracticeSlot) return undefined;
    let active = true;
    const localSeed = session.seed;
    const localMix = session.mix;
    authFetch(`/api/lessons/${encodeURIComponent(lesson.id)}/attempt`, {
      method: 'POST',
      body: JSON.stringify({
        fresh: false,
        seed: localSeed,
        mix: localMix,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((srv) => {
        if (!active || !srv || !srv.attemptId || !srv.mix?.screens?.length) return;
        const synced = {
          attemptId: srv.attemptId,
          attemptNo: srv.attemptNo || 1,
          seed: srv.seed,
          mix: srv.mix,
          currentIndex: Math.min(Number(srv.currentIndex) || 0, Math.max(0, srv.mix.screens.length - 1)),
          results: Array.isArray(srv.results) ? srv.results : [],
        };
        setSession(synced);
        saveLessonSession(userId, lesson.id, synced);
        if (synced.currentIndex > 0) {
          setPhase((prev) => (prev === 'stage_intro' ? 'intro' : prev));
        }
      })
      .catch(() => { /* offline: giữ localStorage */ });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id, isLoggedIn, sandbox, initialPracticeSlot]);

  // U4 §4.3: Hỗ trợ mở thẳng 1 màn từ route `/lesson/:id?practice=<slot>`
  useEffect(() => {
    if (!initialPracticeSlot || !lesson?.id) return undefined;
    let active = true;

    const applyPracticeMix = (mixObj, seedVal, resultsArr) => {
      if (!active || !mixObj?.screens?.length) return;
      const targetIdx = mixObj.screens.findIndex(
        (s) => s.slot === initialPracticeSlot || s.code === initialPracticeSlot,
      );
      const idx = targetIdx >= 0 ? targetIdx : 0;
      setSession((prev) => ({
        ...prev,
        seed: seedVal ?? prev.seed,
        mix: mixObj,
        currentIndex: idx,
        results: Array.isArray(resultsArr) ? resultsArr : prev.results,
      }));
      setSummaryData({
        bossScore: 0,
        bossTotal: 0,
        passed: true,
        stars: 0,
        accuracy: 1,
        bossPerfect: false,
        milk: 0,
        gem: 0,
        stone: 0,
        wrongAnswers: [],
        results: Array.isArray(resultsArr) ? resultsArr : [],
      });
      setPracticeIndex(idx);
      setPhase('play');
    };

    const localLog = [...(userData?.lessonMixLog || [])].reverse().find((x) => x.lessonId === lesson.id);
    if (localLog?.screens?.length) {
      const rebuiltMix = {
        screens: localLog.screens.map((code, i) => {
          const meta = getScreen(code);
          return {
            slot: localLog.order?.[i] || meta?.slot || 'intro',
            code,
            level: meta?.level || (code.startsWith('F-') ? 'friendly' : 'focus'),
          };
        }),
        order: localLog.order || [],
        skipped: localLog.skipped || [],
      };
      applyPracticeMix(rebuiltMix, localLog.seed, localLog.results);
      return () => { active = false; };
    }

    if (isLoggedIn) {
      authFetch(`/api/lessons/${encodeURIComponent(lesson.id)}/latest-attempt`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.attempt?.mix?.screens?.length) {
            applyPracticeMix(data.attempt.mix, data.attempt.seed, data.attempt.results);
          } else {
            applyPracticeMix(session.mix, session.seed, session.results);
          }
        })
        .catch(() => applyPracticeMix(session.mix, session.seed, session.results));
    } else {
      applyPracticeMix(session.mix, session.seed, session.results);
    }

    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPracticeSlot, lesson?.id]);

  // Nếu user.id đăng nhập mới nạp xong sau mount mà phiên đang ở Màn 1, tự khôi phục tiến độ đã lưu của user đó
  useEffect(() => {
    if (sandbox || !lesson?.id || userId === 'local') return;
    if (session.currentIndex > 0 || phase === 'summary') return;
    const saved = loadLessonSession(userId, lesson.id);
    if (saved && saved.currentIndex > 0) {
      setSession(saved);
      setPhase('intro');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, lesson?.id, sandbox]);

  useEffect(() => {
    // Chỉ lưu khi người học đã vượt ít nhất Màn 1 (currentIndex > 0) để không bao giờ
    // ghi đè tiến độ đã lưu khi userId mới nạp xong sau khi mount.
    if (!sandbox && phase !== 'summary' && session.currentIndex > 0) {
      saveLessonSession(userId, lesson?.id, session);
    }
  }, [sandbox, phase, userId, lesson?.id, session]);

  const handleSkillGain = useCallback((skill, amt = 1) => {
    setSkillGains((prev) => ({ ...prev, [skill]: (prev[skill] || 0) + amt }));
  }, []);

  const { handleEvent: routeEvent, resetRun } = useScreenEvents({
    lessonId: lesson?.id,
    rules,
    sandbox,
    recordWordEncounter,
    recordQuestionResult,
    recordWordSkillHit,
    addSkillXP,
    onSkillGain: handleSkillGain,
  });

  const handleEvent = useCallback((type, payload) => {
    if (type === 'item_correct') setStreakCount((c) => c + 1);
    else if (type === 'item_wrong') setStreakCount(0);
    routeEvent(type, payload);
    if (sandbox && typeof onSandboxEvent === 'function') {
      onSandboxEvent({ at: Date.now(), type, payload });
    }
  }, [routeEvent, sandbox, onSandboxEvent]);

  const screens = session.mix?.screens || [];
  const currentEntry = screens[session.currentIndex] || null;
  const currentMeta = currentEntry ? getScreen(currentEntry.code) : null;

  // Biến nội suy cho câu dẫn ({npc}, {region}, {pet}, {word1}, {word2})
  const introVars = useMemo(() => {
    const npcId = lesson?.story?.npc || REGIONS[region]?.humanHost || 'ong_tu';
    const npcName = HUMAN_CAST[npcId]?.nameVi || REGIONS[region]?.nameVi || 'ông Tư';
    const vocab = lesson?.vocabulary || [];
    return {
      npc: npcName,
      region: REGIONS[region]?.nameVi || 'Bến Đò Ông Tư',
      pet: activePet?.customName || 'Cowdi',
      word1: vocab[0]?.word || '',
      word2: vocab[1]?.word || '',
    };
  }, [lesson?.story?.npc, lesson?.vocabulary, region, activePet?.customName]);

  // Câu dẫn Mở ải (OPEN) khi bài chưa có story.introVi
  const openIntro = useMemo(() => {
    return selectScreenIntro({
      intros: regionIntros,
      screenCode: 'OPEN',
      region,
      recentIntros: userData?.recentIntros || [],
      vars: introVars,
      seed: session.seed + 7,
    });
  }, [regionIntros, region, userData?.recentIntros, introVars, session.seed]);

  // Chọn câu dẫn cho từng màn hiện tại: ưu tiên kịch bản bài theo slot → kho approved 10 ải → fallback Director
  useEffect(() => {
    if (phase !== 'intro' || !currentEntry) return;
    const resolved = getSlotIntro(lesson, currentEntry.slot, region, {
      code: currentEntry.code,
      intros: regionIntros,
      recentIntros: userData?.recentIntros || [],
      vars: { ...introVars, pet: activePet?.customName || 'Cowdi' },
      seed: session.seed + session.currentIndex * 31,
    });

    if (resolved.source === 'story' || resolved.source === 'screen_intro') {
      setIntroPetLine(resolved.vi);
      setIntroEnLine(resolved.en || '');
      if (resolved.id && !usedIntroIdsRef.current.includes(resolved.id)) {
        usedIntroIdsRef.current.push(resolved.id);
      }
      return;
    }

    const dec = dispatch('screen_enter', {
      screen: 'lesson',
      slot: currentEntry.slot,
      code: currentEntry.code,
      lessonId: lesson?.id,
      lessonTitle: lesson?.title,
    });
    setIntroPetLine(dec?.speech?.vi || resolved.vi || '');
    setIntroEnLine('');
  }, [phase, currentEntry, lesson, regionIntros, region, userData?.recentIntros, introVars, activePet?.customName, session.seed, session.currentIndex, dispatch]);

  // A3: Khách quen (Q8, §5) — chốt bất biến theo (session.seed, session.currentIndex).
  // Cố ý đọc userData qua ref để khi bé trả lời đúng làm đổi wordProgress giữa màn,
  // danh sách guestWords không bị tính lại gây nhảy/lệch câu hỏi đang chơi.
  const guestUserDataRef = useRef(userData);
  guestUserDataRef.current = userData;
  const guestWords = useMemo(() => {
    if (sandbox) return [];
    const ud = guestUserDataRef.current;
    return pickGuestWords({
      currentLesson: lesson,
      allLessons: pathLessons,
      completedLessons: ud?.completedLessons || [],
      wordProgress: ud?.wordProgress || {},
      rules,
      screenItemCount: 8,
      maxGuests: 3,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sandbox, lesson?.id, pathLessons, rules, session.seed, session.currentIndex]);

  useEffect(() => {
    const dlg = exitDialogRef.current;
    if (!dlg) return;
    if (exitOpen && !dlg.open) dlg.showModal();
    else if (!exitOpen && dlg.open) dlg.close();
  }, [exitOpen]);

  useEffect(() => {
    const dlg = exitDialogRef.current;
    if (!dlg) return undefined;
    const onNativeClose = () => {
      dlg.returnValue = '';
      setExitOpen(false);
    };
    dlg.addEventListener('close', onNativeClose);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e) => { pressedOutside = isOutside(e); };
      const onUp = (e) => { if (pressedOutside && isOutside(e)) dlg.close(); };
      dlg.addEventListener('pointerdown', onDown);
      dlg.addEventListener('pointerup', onUp);
      return () => {
        dlg.removeEventListener('close', onNativeClose);
        dlg.removeEventListener('pointerdown', onDown);
        dlg.removeEventListener('pointerup', onUp);
      };
    }
    return () => dlg.removeEventListener('close', onNativeClose);
  }, []);

  const currentItems = useMemo(() => {
    if (!currentEntry) return [];
    const slotRng = createRng((Number(session.seed) || 0) + (Number(session.currentIndex) || 0) * 101);
    return buildItemsForSlot(currentEntry.slot, lesson, slotRng);
  }, [currentEntry, lesson, session.seed, session.currentIndex]);

  const handleStartFromStageIntro = useCallback(() => {
    // 1 chạm vận hành mở khoá audio cho toàn ải (P10)
    play?.('click');
    if (openIntro?.id && !lesson?.story?.introVi && !usedIntroIdsRef.current.includes(openIntro.id)) {
      usedIntroIdsRef.current.push(openIntro.id);
    }
    setPhase('intro');
  }, [play, openIntro?.id, lesson?.story?.introVi]);

  const handleScreenDone = useCallback((result) => {
    const normalized = {
      code: result?.code || currentEntry?.code,
      slot: result?.slot || currentEntry?.slot,
      total: Number(result?.total) || 0,
      firstTryCorrect: Number(result?.firstTryCorrect) || 0,
      guestTotal: Number(result?.guestTotal) || 0,
      guestCorrect: Number(result?.guestCorrect) || 0,
      audioOff: Boolean(result?.audioOff),
      durationMs: Number(result?.durationMs) || (Date.now() - screenStartedAtRef.current),
    };
    handleEvent('screen_done', normalized);
    reportScreenStat({
      code: normalized.code,
      outcome: 'done',
      mode: practiceIndex !== null ? 'practice' : 'lesson',
      items: normalized.total,
      firstTryCorrect: normalized.firstTryCorrect,
      durationMs: normalized.durationMs,
      audioOff: normalized.audioOff,
    });

    // §4 (U4): Chế độ luyện lại 1 màn — giữ nguyên Sữa/Gem/sao, đã cộng điểm kỹ năng Pet & Sổ tay từ, quay về Tổng kết
    if (practiceIndex !== null) {
      const doneIdx = practiceIndex;
      setPracticeIndex(null);
      setSummaryData((prev) => {
        if (!prev) return prev;
        const updatedResults = [...(prev.results || [])];
        updatedResults[doneIdx] = normalized;
        return { ...prev, results: updatedResults };
      });
      setPhase('summary');
      showToast?.('Đã luyện lại màn xong! (+điểm kỹ năng Pet)', 'success');
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextResults = [...(session.results || []), normalized];
    const nextIdx = session.currentIndex + 1;

    if (nextIdx < screens.length) {
      setSession((prev) => ({
        ...prev,
        currentIndex: nextIdx,
        results: nextResults,
      }));
      if (!sandbox && isLoggedIn && session.attemptId) {
        authFetch(`/api/lesson-attempts/${session.attemptId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            currentIndex: nextIdx,
            results: nextResults,
            status: 'open',
          }),
        }).catch(() => {});
      }
      setPhase('intro');
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const bossScore = Number(result?.score ?? normalized.firstTryCorrect) || 0;
    const bossTotal = Number(normalized.total) || 0;
    let attemptOutcome = {
      passed: bossTotal === 0 ? true : (bossScore / bossTotal) >= (rules?.lessonPassRate ?? 0.7),
      milk: 0,
      gem: 0,
      stone: 0,
      stars: 0,
      accuracy: bossTotal > 0 ? bossScore / bossTotal : 1,
      bossPerfect: bossTotal > 0 && bossScore === bossTotal,
    };

    if (!sandbox && typeof onFinishLessonAttempt === 'function') {
      attemptOutcome = onFinishLessonAttempt({
        finalScore: bossScore,
        total: bossTotal,
        results: nextResults,
      }) || attemptOutcome;
    }

    const attemptAt = new Date().toISOString();
    const logEntry = {
      lessonId: lesson?.id,
      at: attemptAt,
      seed: session.seed,
      order: session.mix?.order || screens.map((s) => s.slot),
      screens: screens.map((s) => s.code),
      skipped: session.mix?.skipped || [],
      results: nextResults,
      passed: Boolean(attemptOutcome.passed),
      stars: Number(attemptOutcome.stars) || 0,
    };
    const nextLastMix = {};
    for (const s of screens) nextLastMix[s.slot] = s.code;

    if (!sandbox) {
      if (typeof recordLessonMix === 'function') {
        recordLessonMix(logEntry, nextLastMix);
      }
      if (typeof recordRecentIntros === 'function' && usedIntroIdsRef.current.length > 0) {
        recordRecentIntros(usedIntroIdsRef.current, attemptAt);
      }
      clearLessonSession(userId, lesson?.id);
      if (userId !== 'local') clearLessonSession('local', lesson?.id);
      if (isLoggedIn && session.attemptId) {
        authFetch(`/api/lesson-attempts/${session.attemptId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            currentIndex: screens.length,
            results: nextResults,
            status: 'completed',
          }),
        }).catch(() => {});
      }
    }

    setSummaryData({
      bossScore,
      bossTotal,
      passed: Boolean(attemptOutcome.passed),
      stars: Number(attemptOutcome.stars) || 0,
      accuracy: attemptOutcome.accuracy ?? 0,
      bossPerfect: Boolean(attemptOutcome.bossPerfect),
      milk: attemptOutcome.milk ?? attemptOutcome.xp ?? 0,
      gem: attemptOutcome.gem ?? 0,
      stone: attemptOutcome.stone ?? 0,
      wrongAnswers: result?.wrongAnswers || [],
      results: nextResults,
    });
    setPhase('summary');
  }, [
    currentEntry,
    handleEvent,
    session,
    screens,
    rules?.lessonPassRate,
    sandbox,
    onFinishLessonAttempt,
    lesson?.id,
    recordLessonMix,
    recordRecentIntros,
    reportScreenStat,
    userId,
  ]);

  const handleReplay = () => {
    resetRun();
    setStreakCount(0);
    setSkillGains({ listen: 0, read: 0, write: 0, speak: 0 });
    usedIntroIdsRef.current = [];
    if (!sandbox) {
      clearLessonSession(userId, lesson?.id);
      if (userId !== 'local') clearLessonSession('local', lesson?.id);
      if (isLoggedIn && session.attemptId) {
        authFetch(`/api/lesson-attempts/${session.attemptId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            currentIndex: screens.length,
            results: nextResults,
            status: 'completed',
          }),
        }).catch(() => {});
      }
    }
    // §3.2 & §3.3: seed cố định theo lượt học (bỏ Date.now() và lastMix để 2 máy ra cùng bộ màn)
    const nextAttemptNo = Math.max((session.attemptNo || 1) + 1, attemptCount + 2);
    const nextSeed = buildAttemptSeed(lesson?.id, nextAttemptNo);
    const mix = mixLesson({
      lesson,
      group,
      lastMix: {},
      config,
      isTester,
      seed: nextSeed,
    });
    const fresh = { attemptId: null, attemptNo: nextAttemptNo, seed: nextSeed, mix, currentIndex: 0, results: [] };
    if (!sandbox) saveLessonSession(userId, lesson?.id, fresh);
    setSession(fresh);
    setSummaryData(null);
    setPracticeIndex(null);
    setPhase('stage_intro');

    if (!sandbox && isLoggedIn && lesson?.id) {
      authFetch(`/api/lessons/${encodeURIComponent(lesson.id)}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ fresh: true, seed: nextSeed, mix }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((srv) => {
          if (!srv?.attemptId) return;
          setSession((prev) => {
            const updated = { ...prev, attemptId: srv.attemptId, attemptNo: srv.attemptNo || nextAttemptNo };
            saveLessonSession(userId, lesson.id, updated);
            return updated;
          });
        })
        .catch(() => {});
    }
  };

  // §4 (U4): Luyện lại đúng 1 màn bất kỳ từ màn Tổng kết (bỏ lời dẫn truyện & màn chuyển tiếp)
  const handlePracticeScreen = (slotIdx) => {
    if (slotIdx < 0 || slotIdx >= screens.length) return;
    setPracticeIndex(slotIdx);
    setSession((prev) => ({ ...prev, currentIndex: slotIdx }));
    setScreenRetryNonce((n) => n + 1);
    setPaused(false);
    setPhase('play');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmExit = () => {
    if (phase === 'play' && currentEntry?.code) {
      reportScreenStat({
        code: currentEntry.code,
        outcome: 'quit',
        items: 0,
        firstTryCorrect: 0,
        durationMs: Date.now() - screenStartedAtRef.current,
        audioOff: muted,
      });
    }
    setExitOpen(false);
    if (typeof onExitOverride === 'function') {
      onExitOverride();
    } else {
      navigate(`/learning-path${pathQuerySuffix}`);
    }
  };

  const companionId = activePet?.speciesId || 'cowdi';
  const companionC = (activePet?.evolution ?? activePet?.stage ?? 0) + 1;
  const companionName = activePet?.customName || '';

  const resolvedStory = useMemo(
    () =>
      resolveLessonStory({
        lesson,
        unitId,
        region,
        companionId,
        companionC,
        companionName,
      }),
    [lesson, unitId, region, companionId, companionC, companionName],
  );
  const landmarkName = resolvedStory.landmarkName || '';
  const afterVi = resolvedStory.afterVi || '';
  const bossTitle = resolvedStory.boss ? `Boss: ${resolvedStory.boss.name}` : '';

  const ActiveComponent = currentMeta?.Component || null;
  const currentTitle = currentEntry
    ? (currentEntry.code === 'F-06' && bossTitle
      ? bossTitle
      : getScreenTitle(currentEntry.code, region, currentMeta?.name || ''))
    : '';
  const hasGrammar = (lesson?.grammar || []).length > 0;
  const showGrammarBtn = phase === 'play' && currentEntry?.slot === 'write' && hasGrammar;
  const isFriendlyScreen = Boolean(currentEntry?.code?.startsWith('F-'));

  const isCenteredLayout =
    phase !== 'play' ||
    isFriendlyScreen ||
    ['T-02', 'T-05', 'T-06', 'T-07', 'T-08'].includes(currentEntry?.code);
  const isFlashcardLayout = phase === 'play' && currentEntry?.code === 'T-02';

  const stageHint = phase === 'summary'
    ? 'Xong bài học rồi!'
    : phase === 'stage_intro'
      ? `Sẵn sàng vượt ải tại ${REGIONS[region]?.nameVi || 'Bến Đò Ông Tư'}!`
      : phase === 'intro'
        ? `Chuẩn bị: ${currentTitle}`
        : currentEntry?.code === 'T-06'
          ? 'Nghe → Nhấn mic → Nói → Xem điểm!'
          : currentEntry?.code === 'T-05'
            ? 'Nghe kỹ và chọn nghĩa đúng nha!'
            : currentEntry?.code === 'T-02'
              ? 'Nghe rồi chạm để lật!'
              : currentEntry?.code === 'T-08'
                ? 'Xếp hoặc gõ câu đúng nhé!'
                : '';

  const activeSubtitle =
    phase === 'play' && isFriendlyScreen && friendlyGuide?.text
      ? friendlyGuide.text
      : stageHint;
  const activeSubtitleTone =
    phase === 'play' && isFriendlyScreen && friendlyGuide?.tone
      ? friendlyGuide.tone
      : 'neutral';

  const petDock = activePet ? (
    <PetStage
      pet={activePet}
      petRef={petRef}
      mode={phase === 'summary' ? 'home' : (phase === 'play' && currentEntry?.code === 'F-06' ? 'battle' : 'lesson')}
      compact={phase === 'play' && (currentEntry?.code === 'T-07' || isFriendlyScreen)}
      streak={streakCount}
      subtitle={activeSubtitle}
      subtitleTone={activeSubtitleTone}
      onSpeak={(en) => speakWord(en, { rate: defaultTtsRate, lang: 'en-US' }).catch(() => {})}
    />
  ) : null;

  return (
    <div className={`fade-in position-relative ss-host-flow${sandbox ? ' is-sandbox' : ''}`}>
      {phase !== 'summary' && phase !== 'stage_intro' && (
        <RouteHeader
          lesson={lesson}
          screens={screens}
          currentIndex={session.currentIndex}
          currentScreenMeta={currentMeta}
          currentTitle={currentTitle}
          landmark={landmarkName}
          paused={paused}
          onRequestExit={() => setExitOpen(true)}
          onTogglePause={() => setPaused((p) => !p)}
          showGrammarButton={showGrammarBtn}
          onOpenGrammar={() => setGrammarOpen(true)}
        />
      )}

      <div
        className={`pd-lesson-layout${petDock ? ' has-left-pet-stage' : ''}${isCenteredLayout ? ' pd-lesson-layout--centered' : ''}${isFlashcardLayout ? ' pd-lesson-layout--flashcard' : ''}`}
      >
        {petDock && (
          <aside className={`pd-lesson-stage-col${(phase === 'stage_intro' || phase === 'intro' || isFriendlyScreen) ? ' ss-hide-stage-narrow' : ''}`}>
            {petDock}
          </aside>
        )}

        <div className="pd-lesson-content-col">
          {phase === 'stage_intro' && (
            <StageIntro
              lesson={lesson}
              unitId={unitId}
              region={region}
              stageNumber={stageNumber}
              stageTotal={stageTotal}
              screens={screens}
              passRate={rules?.lessonPassRate ?? 0.7}
              openIntroText={openIntro?.text || ''}
              companionId={companionId}
              companionC={companionC}
              companionName={companionName}
              sandbox={sandbox}
              onStart={handleStartFromStageIntro}
            />
          )}

          {phase === 'intro' && currentEntry && (
            <ScreenIntro
              screen={currentEntry}
              screenMeta={currentMeta}
              region={region}
              index={session.currentIndex}
              total={screens.length}
              group={group}
              petLine={introPetLine}
              intro={{ vi: introPetLine, en: introEnLine }}
              muted={muted}
              ttsRate={defaultTtsRate}
              onFinish={() => setPhase('play')}
            />
          )}

          {phase === 'play' && ActiveComponent && !paused && (
            <ScreenPetGuideContext.Provider value={setFriendlyGuide}>
              <ActiveComponent
                key={`${currentEntry.code}-${session.currentIndex}-${session.seed}-${screenRetryNonce}`}
                lesson={lesson}
                group={group}
                variant={screenVariant}
                items={currentItems}
                rules={rules}
                seed={session.seed}
                muted={muted}
                play={play}
                sandbox={sandbox}
                onEvent={handleEvent}
                onDone={handleScreenDone}
                onOpenGrammar={() => setGrammarOpen(true)}
                extra={{
                  wordProgress: userData?.wordProgress || {},
                  completedLessons: userData?.completedLessons || [],
                  checkpointPassed: Boolean(unitId && userData?.checkpointScores?.[unitId]?.passed),
                  unitId,
                  companionName,
                  guestWords,
                  region,
                  addXP,
                  showToast,
                  petRef,
                }}
              />
            </ScreenPetGuideContext.Provider>
          )}

          {phase === 'play' && paused && (
            <div className="card shadow-sm">
              <div className="card-body text-center py-5">
                <h3 className="fw-bold mb-2">⏸ Đang tạm dừng</h3>
                <p className="text-muted mb-3">
                  Màn {session.currentIndex + 1}/{screens.length}: {currentTitle || currentMeta?.name}
                </p>
                <div className="d-flex gap-2 justify-content-center flex-wrap">
                  <button type="button" className="btn btn-cowdi-primary ss-tap-btn" onClick={() => setPaused(false)}>
                    ▶ Tiếp tục học
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-primary ss-tap-btn"
                    onClick={() => {
                      setScreenRetryNonce((n) => n + 1);
                      setPaused(false);
                    }}
                  >
                    ↺ Làm lại màn {session.currentIndex + 1}
                  </button>
                  <button type="button" className="btn btn-outline-secondary ss-tap-btn" onClick={() => setExitOpen(true)}>
                    Thoát (giữ tiến độ)
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'summary' && summaryData && (
            <StageSummary
              lesson={lesson}
              group={group}
              rules={rules}
              screens={screens}
              summaryData={summaryData}
              wordProgress={userData?.wordProgress || {}}
              skillGains={skillGains}
              landmark={landmarkName}
              afterVi={afterVi}
              sandbox={sandbox}
              hasGrammar={hasGrammar}
              pathNext={pathNext}
              play={play}
              onNextLesson={() => pathNext?.lessonId && navigate(`/lessons/${pathNext.lessonId}`)}
              onReplay={handleReplay}
              onPracticeScreen={handlePracticeScreen}
              onOpenGrammar={() => setGrammarOpen(true)}
              onExit={handleConfirmExit}
            />
          )}
        </div>
      </div>

      {/* Bottom sheet Xem ngữ pháp (thay T-03) */}
      <GrammarSheet open={grammarOpen} onClose={() => setGrammarOpen(false)} lesson={lesson} />

      {/* Hộp xác nhận thoát trong app (native <dialog>, không dùng window.confirm) */}
      <dialog
        ref={exitDialogRef}
        className="ss-exit-dialog"
        closedby="any"
        aria-labelledby="ss-exit-title"
      >
        <h1 id="ss-exit-title" className="h5 fw-bold mb-2">Thoát bài học?</h1>
        <p className="text-muted small mb-3">
          Tiến độ đến màn {session.currentIndex + 1}/{screens.length} đã được lưu trên máy — quay lại sẽ học tiếp đúng màn này, không phải làm lại từ đầu nhé.
        </p>
        <div className="d-flex gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-outline-danger ss-tap-btn"
            onClick={handleConfirmExit}
          >
            Thoát
          </button>
          <button
            type="button"
            className="btn btn-cowdi-primary ss-tap-btn"
            onClick={() => exitDialogRef.current?.close()}
            autoFocus
          >
            Tiếp tục học
          </button>
        </div>
      </dialog>
    </div>
  );
}
