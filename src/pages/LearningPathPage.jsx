// ════════════════════════════════════════════════════════════════
// LearningPathPage — Trang Lộ trình học 3 nhóm (SDD-LEARNING-GROUPS §5.3 & §5.4)
// — Tích hợp GroupPicker (chọn/đổi nhóm), PlacementTest (/placement)
// — Hỗ trợ trạng thái node: done / current / open / placed / locked + comingSoon
// — Kiểm tra unit mới: buildCheckpointQuestions (H5), đồng hồ 45s (exam), modal thoát, giải thích
// — Huy hiệu Gem unit đúng luật L6 & ước tính Sữa theo công thức thật (H8)
// ════════════════════════════════════════════════════════════════
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { speakQuiet, canSpeak } from '../audio/speak';
import { useSEO } from '../hooks/useSEO';
import { SEO_CONFIGS } from '../data/seo-config';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ALL_LESSONS, getGroup, getGroupOfPath } from '../data/lessons';
import {
  ALL_PATHS,
  getPathById,
  buildPathNodes,
  isAdvancedUnlocked,
  estimateLessonMilk,
} from '../data/path';
import { buildCheckpointQuestions } from '../utils/quiz-gen';
import { PET_REGISTRY, getEvolutionInfo } from '../data/pets';
import { useUser } from '../hooks/useUser';
import { useAuth } from '../hooks/useAuth';
import { usePet } from '../hooks/usePet';
import { useToast } from '../components/layout/Toast';
import { useFocusMode } from '../components/layout/BookShell';
import PictureQuestionCard from '../components/learn/PictureQuestionCard';
import { filterAndReplaceInvalidQuestions } from '../components/learn/pictureQuestionGuard';
import GroupPicker from '../features/onboarding/GroupPicker';
import PlacementTest from '../features/placement/PlacementTest';
import { useFriendPositions } from '../features/friends/useFriendPositions';
import { FRIEND_LIMITS } from '../../shared/game-config';
import { SEASON2_UNITS } from '../../shared/story-season2';
import UnitStoryEpilogue from '../features/lesson/story/UnitStoryEpilogue';
import { isStorySeen } from '../features/lesson/story/petImage';
import { usePetDirector } from '../pet-director/DirectorContext';
import { PathPet, PathPetCard } from '../pet-director/PathPet';
import Icon from '../components/Icon';
import Emoji from '../components/Emoji';
import StarRating from '../components/StarRating';

const PATH_IDS = ALL_PATHS.map((p) => p.id);
const WIGGLE = [0, 44, 72, 44, 0, -44, -72, -44];
const UNIT_ICONS = ['blocks', 'chat', 'sprout', 'leaf', 'tree', 'clover', 'star', 'trophy', 'target', 'medal'];

export default function LearningPathPage() {
  useSEO(SEO_CONFIGS['/learning-path']);
  const navigate = useNavigate();
  const { userData, addXP, incrementQuizzes, saveCheckpointScore, setLearningGroup, recordQuestionResult, refreshWallet, completeCheckpointServer } = useUser();
  const cpRunSetRef = useRef(new Set());
  const cpAnswersRef = useRef([]);
  const { getActivePetWithDecay } = usePet();
  const { register, dispatch } = usePetDirector();
  const showToast = useToast();
  const { setFocusMode } = useFocusMode();
  const pathPetRef = useRef(null);

  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [skippedPlacement, setSkippedPlacement] = useState(false);
  const [nodeFriendsModal, setNodeFriendsModal] = useState(null); // { label, friends[] }

  // Checkpoint test state
  const [testUnit, setTestUnit] = useState(null);
  const [testQuestions, setTestQuestions] = useState([]);
  const [testIdx, setTestIdx] = useState(0);
  const [testScore, setTestScore] = useState(0);
  const [testAnswered, setTestAnswered] = useState(null);
  const [testFinished, setTestFinished] = useState(false);
  const [testIsTestOut, setTestIsTestOut] = useState(false);
  const [testExitModal, setTestExitModal] = useState(false);
  const [epilogueDismissed, setEpilogueDismissed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  // Path tab: ?tab=<pathId> (hỗ trợ cả ?tab=general cũ → activePath)
  const [searchParams, setSearchParams] = useSearchParams();
  const wantsPickerFromUrl = searchParams.get('pickGroup') === '1';
  const isFreshNewUser = !userData.learnerGroup
    && !userData.placement
    && (userData.completedLessons?.length || 0) === 0;
  const shouldForceOnboarding = !userData.learnerGroup && !searchParams.get('tab');
  const isOnboardingActive = shouldForceOnboarding || showGroupPicker || wantsPickerFromUrl;

  useEffect(() => {
    if (isOnboardingActive) return undefined;
    const unregister = register('path', pathPetRef);
    dispatch('app_open');
    dispatch('screen_enter', { screen: 'path' });
    return unregister;
  }, [register, dispatch, isOnboardingActive]);
  const resolveTabFromUrl = useCallback(() => {
    const raw = searchParams.get('tab');
    if (raw && raw !== 'general' && PATH_IDS.includes(raw)) return raw;
    return userData.activePath && PATH_IDS.includes(userData.activePath)
      ? userData.activePath
      : 'intermediate';
  }, [searchParams, userData.activePath]);

  const { authFetch, isLoggedIn } = useAuth();
  const [completedSheet, setCompletedSheet] = useState(null);

  const SLOT_META = {
    intro:  { label: 'Từ mới', icon: 'book' },
    listen: { label: 'Nghe',   icon: 'ear' },
    speak:  { label: 'Nói',    icon: 'speak' },
    read:   { label: 'Đọc',    icon: 'redbook' },
    write:  { label: 'Viết',   icon: 'pencil' },
    boss:   { label: 'Boss',   icon: 'trophy' },
  };
  const DEFAULT_SLOTS = ['intro', 'listen', 'speak', 'read', 'write', 'boss'];

  const openCompletedSheet = useCallback((node, label) => {
    const lessonId = node.lessonId;
    const localLog = [...(userData?.lessonMixLog || [])].reverse().find((x) => x.lessonId === lessonId);
    if (localLog?.order?.length) {
      const screens = localLog.order.map((slot, i) => ({
        slot,
        code: localLog.screens?.[i] || slot,
      }));
      setCompletedSheet({
        lessonId,
        label,
        loading: false,
        screens,
        results: Array.isArray(localLog.results) ? localLog.results : [],
      });
      return;
    }

    const fallbackScreens = DEFAULT_SLOTS.map((slot) => ({ slot, code: slot }));
    setCompletedSheet({
      lessonId,
      label,
      loading: Boolean(isLoggedIn),
      screens: fallbackScreens,
      results: [],
    });

    if (isLoggedIn) {
      authFetch(`/api/lessons/${encodeURIComponent(lessonId)}/latest-attempt`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const att = data?.attempt;
          if (!att?.mix?.screens?.length) {
            setCompletedSheet((prev) => (prev?.lessonId === lessonId ? { ...prev, loading: false } : prev));
            return;
          }
          setCompletedSheet((prev) => (prev?.lessonId === lessonId ? {
            ...prev,
            loading: false,
            screens: att.mix.screens,
            results: Array.isArray(att.results) ? att.results : [],
          } : prev));
        })
        .catch(() => {
          setCompletedSheet((prev) => (prev?.lessonId === lessonId ? { ...prev, loading: false } : prev));
        });
    }
  }, [userData?.lessonMixLog, isLoggedIn, authFetch]);

  const [pathTab, setPathTab] = useState(resolveTabFromUrl);

  useEffect(() => {
    setPathTab(resolveTabFromUrl());
  }, [resolveTabFromUrl]);

  const changePath = (id) => {
    if (id === 'advanced' && !isAdvancedUnlocked(userData)) {
      showToast('🔒 Hoàn thành lộ trình Trung bình (Unit 10) hoặc vượt kiểm tra đầu vào để mở Nâng cao C1–C2!', 'warning');
      return;
    }
    setPathTab(id);
    const targetGroup = getGroupOfPath(id);
    if (targetGroup && userData.learnerGroup === targetGroup.id) {
      setLearningGroup(targetGroup.id, id);
    }
    setSearchParams({ tab: id }, { replace: true });
  };

  const lessonMap = useMemo(() => {
    const m = {};
    for (const l of ALL_LESSONS) m[l.id] = l;
    return m;
  }, []);

  const activePath = useMemo(() => getPathById(pathTab), [pathTab]);
  const pathGroup = useMemo(() => getGroupOfPath(activePath.id) || getGroup('intermediate'), [activePath.id]);
  const userGroup = useMemo(() => (userData.learnerGroup ? getGroup(userData.learnerGroup) : null), [userData.learnerGroup]);
  const isCrossGroup = Boolean(userGroup && userGroup.id !== pathGroup.id);

  // Bộ chọn lộ trình chỉ liệt kê các lộ trình thuộc nhóm hiện tại (hoặc nhóm của tab đang xem)
  const visibleGroup = userGroup || pathGroup;
  const visiblePaths = useMemo(
    () => ALL_PATHS.filter((p) => visibleGroup.paths.includes(p.id)),
    [visibleGroup]
  );

  const nodes = useMemo(
    () => buildPathNodes(activePath, userData),
    [activePath, userData.completedLessons, userData.checkpointScores, userData.placement]
  );
  const doneCount = nodes.filter((n) => n.status === 'done' || n.status === 'placed').length;
  const pct = nodes.length ? Math.round((doneCount / nodes.length) * 100) : 0;
  const currentNode = nodes.find((n) => n.status === 'current');

  // Quản lý trạng thái thu gọn các Unit (lưu theo từng lộ trình vào localStorage)
  const storageKey = `cowdi_collapsed_${activePath.id}`;
  const [collapsedUnits, setCollapsedUnits] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return new Set(JSON.parse(saved));
    } catch (_) {}
    return new Set();
  });

  const [showAllUnits, setShowAllUnits] = useState(false);

  // Khi đổi lộ trình, nạp lại trạng thái đã lưu
  useEffect(() => {
    setShowAllUnits(false);
    try {
      const saved = localStorage.getItem(`cowdi_collapsed_${activePath.id}`);
      if (saved) {
        setCollapsedUnits(new Set(JSON.parse(saved)));
      } else {
        setCollapsedUnits(new Set());
      }
    } catch (_) {
      setCollapsedUnits(new Set());
    }
  }, [activePath.id]);

  const toggleUnitCollapse = useCallback((unitId) => {
    setCollapsedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      try {
        localStorage.setItem(`cowdi_collapsed_${activePath.id}`, JSON.stringify(Array.from(next)));
      } catch (_) {}
      return next;
    });
  }, [activePath.id]);

  const collapseAllUnits = useCallback(() => {
    const allIds = activePath.units.filter((u) => !u.comingSoon && u.lessons?.length).map((u) => u.id);
    const next = new Set(allIds);
    setCollapsedUnits(next);
    try {
      localStorage.setItem(`cowdi_collapsed_${activePath.id}`, JSON.stringify(Array.from(next)));
    } catch (_) {}
  }, [activePath]);

  const expandAllUnits = useCallback(() => {
    const next = new Set();
    setCollapsedUnits(next);
    try {
      localStorage.setItem(`cowdi_collapsed_${activePath.id}`, JSON.stringify([]));
    } catch (_) {}
  }, [activePath.id]);

  // FR-MAP-01..08: Bạn bè trên bản đồ lộ trình (kiểu Candy Crush Saga)
  const handlePassedFriends = useCallback((passed) => {
    const names = passed.slice(0, 2).map((f) => f.nickname).join(', ');
    const extra = passed.length > 2 ? ` và ${passed.length - 2} bạn khác` : '';
    showToast(`🎉 Bạn vừa vượt qua ${names}${extra}!`, 'success');
  }, [showToast]);

  const {
    otherPathFriends,
    byNodeKey: friendsByNodeKey,
    nearestAhead,
  } = useFriendPositions({
    activePath,
    nodes,
    completedLessonsCount: userData.completedLessons?.length || 0,
    onPassedFriends: handlePassedFriends,
  });
  // Mascot next to the current node
  const activePet = getActivePetWithDecay();
  const petSpecies = activePet ? PET_REGISTRY[activePet.speciesId] : null;
  const petEvo = activePet && petSpecies ? getEvolutionInfo(activePet.speciesId, activePet.evolution) : null;
  const petImg = petEvo?.image || '/assets/images/logo/MiniLogoCowdi.svg';

  const currentRef = useRef(null);
  useEffect(() => {
    if (!testUnit && currentRef.current && currentNode && currentNode.index > 3) {
      currentRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [pathTab, testUnit]);

  const speakWord = useCallback((text) => {
    if (!text) return;
    speakQuiet(text, { lang: 'en', rate: pathGroup?.rules?.ttsRate || 0.85 });
  }, [pathGroup]);

  const cpRules = pathGroup.rules.checkpoint;
  const secPerQ = cpRules.secondsPerQuestion;

  // Focus mode (P0.3 / B5): ẩn header tiền tệ, bottom nav, nút 🎁 khi đang làm Kiểm tra Unit
  useEffect(() => {
    setFocusMode(Boolean(testUnit));
    return () => setFocusMode(false);
  }, [testUnit, setFocusMode]);

  // Start checkpoint test (dùng buildCheckpointQuestions mới — H5 + guard STD 5.3)
  function startCheckpoint(unit, isTestOut = false) {
    const rawQs = buildCheckpointQuestions(unit, cpRules.questionCount, ALL_LESSONS, pathGroup.id);
    const ttsAvailable = canSpeak('en');
    let qs = rawQs;
    if (pathGroup.id === 'beginner') {
      const extraPool = buildCheckpointQuestions(unit, cpRules.questionCount * 2, ALL_LESSONS, pathGroup.id);
      const checked = filterAndReplaceInvalidQuestions(rawQs, extraPool, {
        ttsAvailable,
        context: `checkpoint:${unit?.id}`,
      });
      qs = checked.questions;
    }
    if (qs.length === 0) {
      showToast('Unit này chưa đủ câu hỏi để tạo bài kiểm tra.', 'warning');
      return;
    }
    cpRunSetRef.current = new Set();
    cpAnswersRef.current = [];
    setTestUnit(unit);
    setTestQuestions(qs);
    setTestIdx(0);
    setTestScore(0);
    setTestAnswered(null);
    setTestFinished(false);
    setTestIsTestOut(isTestOut);
    setTestExitModal(false);
    setTimeLeft(secPerQ || null);
  }

  const advanceCheckpoint = useCallback((currentScore) => {
    if (testIdx + 1 < testQuestions.length) {
      setTestIdx((i) => i + 1);
      setTestAnswered(null);
      setTimeLeft(secPerQ || null);
    } else {
      const total = testQuestions.length;
      const ratio = total > 0 ? currentScore / total : 0;
      const passed = ratio >= cpRules.passRate;
      const prevCp = userData.checkpointScores?.[testUnit.id];
      const alreadyPassedReal = Boolean(prevCp?.passed && (prevCp.source ?? 'checkpoint') === 'checkpoint');

      saveCheckpointScore(testUnit.id, currentScore, total, {
        source: 'checkpoint',
        passRate: cpRules.passRate,
      });

      const base = currentScore * 10 + (passed && !alreadyPassedReal ? 80 : 0) + (ratio >= 1 ? 20 : 0);
      const xp = alreadyPassedReal ? Math.max(5, Math.round(base / 3)) : base;
      incrementQuizzes(ratio >= 1);
      setTestFinished(true);
      if (typeof completeCheckpointServer === 'function') {
        completeCheckpointServer(testUnit.id, {
          answers: cpAnswersRef.current,
          groupId: pathGroup.id,
        }).then((res) => {
          if (!res) {
            addXP(xp);
            if (typeof refreshWallet === 'function') refreshWallet();
          }
        });
      } else {
        addXP(xp);
        if (typeof refreshWallet === 'function') refreshWallet();
      }
      const passPct = Math.round(cpRules.passRate * 100);
      showToast(
        passed ? `Vượt qua! +${xp} Sữa 🥛 🎉` : `Chưa đạt – cần ≥${passPct}%. Cố gắng thêm! 💪`,
        passed ? 'success' : 'warning'
      );
    }
  }, [testIdx, testQuestions.length, secPerQ, cpRules.passRate, userData.checkpointScores, testUnit, saveCheckpointScore, addXP, incrementQuizzes, showToast]);

  // Đồng hồ đếm ngược 45s cho nhóm Luyện thi (SDD §5.4)
  useEffect(() => {
    if (!testUnit || testFinished || !secPerQ || testAnswered !== null || testExitModal) return;
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      // Hết giờ tính sai và tự sang câu tiếp
      setTestAnswered(-1);
      recordQuestionResult(testQuestions[testIdx], false, cpRunSetRef.current, pathGroup.rules);
      const t = setTimeout(() => advanceCheckpoint(testScore), 900);
      return () => clearTimeout(t);
    }
    const iv = setTimeout(() => setTimeLeft((s) => (s != null ? s - 1 : null)), 1000);
    return () => clearTimeout(iv);
  }, [testUnit, testFinished, secPerQ, testAnswered, testExitModal, timeLeft, advanceCheckpoint, testScore]);

  function handleTestAnswer(idx) {
    if (testAnswered !== null) return;
    setTestAnswered(idx);
    const q = testQuestions[testIdx];
    cpAnswersRef.current[testIdx] = {
      question: q.question,
      word: q.targetWords?.[0] || null,
      choice: idx,
      choiceText: q.options?.[idx],
    };
    const ok = idx === q.correct;
    recordQuestionResult(q, ok, cpRunSetRef.current, pathGroup.rules);
    const nextScore = ok ? testScore + 1 : testScore;
    if (ok) {
      setTestScore(nextScore);
      setTimeout(() => advanceCheckpoint(nextScore), 800);
    }
    // Trả lời sai: giữ màn để người học xem đáp án đúng + explanation rồi bấm "Tiếp"
  }

  // ── Luồng onboarding cho người chưa chọn nhóm:
  //    • Người mới hoàn toàn (0 bài đã học, chưa làm placement) → hiện Kiểm tra đầu vào trước;
  //      nếu bỏ qua kiểm tra (hoặc ?pickGroup=1) → chuyển sang màn chọn nhóm học (GroupPicker).
  //    • Người dùng cũ đã có tiến độ → hiện GroupPicker (kèm thẻ "Gợi ý cho bạn").
  if (shouldForceOnboarding && isFreshNewUser && !skippedPlacement && !wantsPickerFromUrl && !showGroupPicker) {
    return (
      <PlacementTest
        isNewUserOnboarding
        onSkip={() => {
          setSkippedPlacement(true);
          setShowGroupPicker(true);
        }}
      />
    );
  }

  if (shouldForceOnboarding || showGroupPicker || wantsPickerFromUrl) {
    return (
      <GroupPicker
        onDone={(gid, pid) => {
          setShowGroupPicker(false);
          if (pid) {
            setPathTab(pid);
            setSearchParams({ tab: pid }, { replace: true });
          } else if (wantsPickerFromUrl) {
            setSearchParams({}, { replace: true });
          }
        }}
      />
    );
  }

  /* ── Checkpoint test in progress ── */
  if (testUnit && !testFinished) {
    const q = testQuestions[testIdx];
    const isPictureCheckpoint =
      pathGroup.id === 'beginner' ||
      q?.kind === 'image-pick-word' ||
      q?.kind === 'listen-pick-image' ||
      q?.kind === 'pattern-fill';

    return (
      <div className="fade-in position-relative focus-stage-shell">
        {/* Focus header 48px (P0.3) */}
        <header className="focus-header-bar">
          <button
            type="button"
            className="focus-header-btn"
            aria-label="Thoát bài kiểm tra"
            title="Thoát"
            onClick={() => setTestExitModal(true)}
          >
            ✕
          </button>
          <div className="focus-header-mid">
            <div className="focus-header-meta">
              <span style={{ color: testUnit.color }}>
                <Emoji e={testUnit.icon} size={15} /> {testUnit.checkpoint.title}
              </span>
              <span>Câu {testIdx + 1}/{testQuestions.length}</span>
            </div>
            <div className="focus-progress-track">
              <div
                className="focus-progress-fill"
                style={{ width: `${((testIdx + 1) / testQuestions.length) * 100}%`, backgroundColor: testUnit.color }}
              />
            </div>
          </div>
          <div className="d-flex align-items-center gap-1 flex-shrink-0">
            {secPerQ && timeLeft !== null && (
              <span className={`badge ${timeLeft <= 10 ? 'bg-danger' : 'bg-info text-dark'}`}>
                ⏱ {timeLeft}s
              </span>
            )}
            <span className="badge bg-warning text-dark">
              <Icon name="star" size={13} /> {testScore}/{testQuestions.length}
            </span>
          </div>
        </header>

        <div className="focus-stage-body">
          {isPictureCheckpoint ? (
            <PictureQuestionCard
              question={q}
              picked={testAnswered}
              onPick={handleTestAnswer}
              onNext={() => advanceCheckpoint(testScore)}
              nextLabel={testIdx + 1 < testQuestions.length ? 'Tiếp →' : 'Xem kết quả →'}
              visualSize={120}
              ttsRate={pathGroup?.rules?.ttsRate || 0.8}
              petAvatarSrc={petImg}
            />
          ) : (
            <div className="quiz-viewport-stage">
              <div className="card shadow-sm quiz-question-card mb-2">
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                    <span className="text-muted small">Câu {testIdx + 1}/{testQuestions.length}</span>
                    {(q.speak || q.audioText) && (
                      <button type="button" className="btn btn-sm btn-cowdi-primary" onClick={() => speakWord(q.audioText || q.speak)}>
                        <Icon name="sound" size={15} /> Nghe phát âm
                      </button>
                    )}
                  </div>
                  <p className="fs-5 fw-bold mb-0">{q.question}</p>
                </div>
              </div>

              <div className="row g-2">
                {q.options.map((opt, i) => {
                  let cls = 'btn w-100 quiz-option-btn';
                  if (testAnswered !== null) {
                    cls += i === q.correct ? ' btn-success' : i === testAnswered ? ' btn-danger' : ' btn-outline-secondary';
                  } else {
                    cls += ' btn-outline-primary';
                  }
                  return (
                    <div className="col-12 col-md-6" key={i}>
                      <button type="button" className={cls} onClick={() => handleTestAnswer(i)} disabled={testAnswered !== null}>
                        {opt}
                      </button>
                    </div>
                  );
                })}
              </div>

              {testAnswered !== null && testAnswered !== q.correct && (
                <div className="quiz-sticky-action-bar is-wrong fade-in mt-2">
                  <div className="quiz-sticky-feedback text-danger">
                    <strong>{testAnswered === -1 ? 'Hết giờ!' : 'Chưa đúng.'}</strong> Đáp án đúng: <b>{q.options[q.correct]}</b>
                    {q.explanation && <div className="small text-dark mt-1">{q.explanation}</div>}
                  </div>
                  <div className="quiz-sticky-actions">
                    <button type="button" className="btn btn-cowdi-primary px-4" onClick={() => advanceCheckpoint(testScore)}>
                      {testIdx + 1 < testQuestions.length ? 'Tiếp →' : 'Xem kết quả →'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal xác nhận thoát trong app (không dùng window.confirm — SDD §5.4) */}
        {testExitModal && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: 'rgba(0,0,0,0.45)', zIndex: 1080 }}
          >
            <div className="card shadow p-4" style={{ maxWidth: 380, width: '90%', borderRadius: 16 }}>
              <h5 className="fw-bold mb-2">Thoát bài kiểm tra?</h5>
              <p className="text-muted small mb-3">Tiến độ bài kiểm tra hiện tại sẽ không được lưu.</p>
              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setTestExitModal(false)}>
                  Tiếp tục làm
                </button>
                <button type="button" className="btn btn-danger" onClick={() => { setTestExitModal(false); setTestUnit(null); }}>
                  Thoát
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ── Checkpoint test results ── */
  if (testUnit && testFinished) {
    const total = testQuestions.length;
    const pctVal = total > 0 ? Math.round((testScore / total) * 100) : 0;
    const passPct = Math.round(cpRules.passRate * 100);
    const passed = total > 0 && testScore / total >= cpRules.passRate;
    const playableUnits = activePath.units.filter((u) => !u.comingSoon && u.lessons?.length > 0);
    const isLastUnit = playableUnits[playableUnits.length - 1]?.id === testUnit.id;
    const allUnitLessonsDone = testUnit.lessons.every((lid) => userData.completedLessons?.includes(lid));

    if (passed && SEASON2_UNITS[testUnit.id] && !epilogueDismissed && !isStorySeen(`epilogue:${testUnit.id}`)) {
      const activePet = getActivePetWithDecay();
      return (
        <UnitStoryEpilogue
          unitId={testUnit.id}
          companionId={activePet?.speciesId || 'cowdi'}
          companionC={(activePet?.evolution ?? activePet?.stage ?? 0) + 1}
          onClose={() => setEpilogueDismissed(true)}
        />
      );
    }

    return (
      <div className="text-center py-5 fade-in" style={{ maxWidth: 620, margin: '0 auto' }}>
        <div style={{ fontSize: '5rem' }} className="emoji-big"><Icon name={passed ? 'trophy' : 'muscle'} size={96} /></div>
        <h2 className="fw-bold mt-3">{testUnit.checkpoint.title}</h2>
        <p className="text-muted"><Emoji e={testUnit.icon} size={16} /> {testUnit.title} – {testUnit.subtitle}</p>
        <div className="display-4 fw-bold my-3" style={{ color: passed ? '#4CAF50' : '#F44336' }}>{testScore}/{total}</div>
        <p className="lead text-muted">
          {pctVal}% —{' '}
          {passed ? (
            isLastUnit ? (
              <>Bạn đã hoàn thành lộ trình! <Icon name="party" size={20} /></>
            ) : testIsTestOut && !allUnitLessonsDone ? (
              <>Đã mở unit tiếp theo. Học xong các bài trong unit này để nhận <Icon name="res_gem" size={16} />!</>
            ) : (
              <>Đạt! Unit tiếp theo đã mở! <Icon name="party" size={20} /></>
            )
          ) : (
            `Chưa đạt (cần ≥${passPct}%). Ôn lại bài nhé!`
          )}
        </p>
        <div className="d-flex gap-3 justify-content-center flex-wrap mt-4">
          {!passed && (
            <button type="button" className="btn btn-cowdi-primary" onClick={() => startCheckpoint(testUnit, testIsTestOut)}>
              Làm lại
            </button>
          )}
          <button type="button" className="btn btn-outline-secondary" onClick={() => setTestUnit(null)}>
            Quay lại lộ trình
          </button>
        </div>
      </div>
    );
  }

  /* ── Node click handlers ── */
  function onLockedClick(node) {
    const prev = nodes[node.index - 1];
    const hint = prev
      ? prev.type === 'lesson'
        ? `Hoàn thành bài "${lessonMap[prev.lessonId]?.title || ''}" trước nhé!`
        : `Vượt qua "${prev.unit.checkpoint.title}" trước nhé!`
      : 'Bài này chưa mở.';
    showToast(`🔒 ${hint}`, 'warning');
  }

  function nodeFace(node, lesson) {
    if (node.status === 'done') return <Icon name="star" size={44} className="ic-white" />;
    if (node.status === 'placed') return <span style={{ opacity: 0.55 }}><Icon name="star" size={40} /></span>;
    if (node.type === 'checkpoint') return <Icon name="trophy" size={node.status === 'locked' ? 40 : 48} />;
    if (node.status === 'locked') return <Icon name="lock" size={36} />;
    return <span className="path-node-emoji"><Emoji e={lesson?.icon || '📖'} size={36} /></span>;
  }

  /* ── Visual Learning Path ── */
  const doneAll = nodes.length > 0 && doneCount === nodes.length;
  const advUnlocked = isAdvancedUnlocked(userData);

  return (
    <div className="fade-in path-page">
      {/* Header: chip nhóm + Đổi nhóm + chọn lộ trình trong nhóm */}
      <div className="path-head">
        <div className="path-head-main">
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span
              className="badge rounded-pill px-3 py-2 text-white"
              style={{ background: visibleGroup.color, fontSize: '0.85rem' }}
            >
              <Icon name={visibleGroup.icon} size={14} /> Nhóm: {visibleGroup.title}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setShowGroupPicker(true)}
            >
              Đổi nhóm học
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => navigate('/placement')}
            >
              🧭 Kiểm tra đầu vào
            </button>
          </div>
          <h2 className="mb-0 d-flex align-items-center gap-2">
            <Icon name="road" size={32} /> {activePath.title}
          </h2>
          <p className="text-muted mb-0 small">{activePath.description}</p>
        </div>

        {visiblePaths.length > 1 && (
          <label className="path-picker">
            <span>Lộ trình</span>
            <select
              className="form-select form-select-sm"
              value={pathTab}
              onChange={(e) => changePath(e.target.value)}
            >
              {visiblePaths.map((p) => {
                const lockedAdv = p.id === 'advanced' && !advUnlocked;
                return (
                  <option key={p.id} value={p.id}>
                    {p.title}{lockedAdv ? ' 🔒 (Hoàn thành Trung bình để mở)' : ''}
                  </option>
                );
              })}
            </select>
          </label>
        )}
      </div>

      {/* Banner nếu đang xem lộ trình thuộc nhóm khác */}
      {isCrossGroup && (
        <div className="alert alert-info d-flex align-items-center justify-content-between flex-wrap gap-2 py-2 px-3 my-2">
          <span className="small">
            Lộ trình này thuộc nhóm <strong>{pathGroup.title}</strong>. Bạn có muốn đặt làm nhóm học chính không?
          </span>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => {
              setLearningGroup(pathGroup.id, activePath.id);
              showToast(`Đã chuyển sang nhóm ${pathGroup.title} · ${activePath.title}`, 'success');
            }}
          >
            Đặt làm nhóm chính
          </button>
        </div>
      )}

      <div className="path-progress">
        <div className="book-bar"><i style={{ width: `${pct}%`, background: activePath.color }} /></div>
        <span>{doneCount}/{nodes.length} · {pct}%</span>
      </div>
      <div className="d-flex justify-content-center gap-3 text-muted small mt-1 mb-3 flex-wrap">
        <span><Icon name="res_gem" size={18} /> Gem kế tiếp: <b>{(userData.completedLessons?.length || 0) % 2}/2</b> bài mới</span>
        <span>·</span>
        <span><Icon name="res_stone" size={18} /> Đá kế tiếp: <b>{(userData.completedLessons?.length || 0) % 10}/10</b> bài mới</span>
      </div>

      {/* FR-MAP-06: Dòng bạn gần nhất phía trước trên cùng lộ trình */}
      {nearestAhead && (
        <div className="d-flex justify-content-center mb-2">
          <Link
            to={`/friends/${nearestAhead.friend.userId}`}
            className="badge rounded-pill bg-warning-subtle text-dark border border-warning px-3 py-2 text-decoration-none"
          >
            🏃 <strong>{nearestAhead.friend.nickname}</strong> đang đi trước bạn{' '}
            <strong>{nearestAhead.stepsAhead}</strong> bài
          </Link>
        </div>
      )}

      {/* FR-MAP-05: Dải chip bạn bè ở lộ trình khác (bấm -> thăm pet, không đổi lộ trình mình) */}
      {otherPathFriends.length > 0 && (
        <div className="d-flex align-items-center justify-content-center flex-wrap gap-1 mb-3 small">
          <span className="text-muted me-1">Bạn bè ở lộ trình khác:</span>
          {otherPathFriends.slice(0, 8).map((f) => {
            const fp = f.activePath ? getPathById(f.activePath) : null;
            return (
              <Link
                key={f.userId}
                to={`/friends/${f.userId}`}
                className="badge rounded-pill bg-light text-dark border text-decoration-none px-2 py-1"
              >
                {f.nickname} ({fp?.title || 'Chưa chọn'})
              </Link>
            );
          })}
        </div>
      )}

      {/* Thanh tiện ích Thu gọn / Mở rộng các Unit */}
      <div className="path-collapse-bar">
        <div className="path-collapse-bar-stats">
          <span>📚 {activePath.units.filter((u) => !u.comingSoon && u.lessons?.length).length} Unit</span>
          <span className="text-muted">·</span>
          <span>{collapsedUnits.size > 0 ? `Đang thu gọn ${collapsedUnits.size} unit` : 'Đang mở tất cả bài học'}</span>
        </div>
        <div className="path-collapse-bar-actions">
          <button
            type="button"
            className="path-collapse-btn"
            onClick={collapseAllUnits}
            title="Thu gọn tất cả để xem danh sách Unit gọn gàng"
          >
            Thu gọn tất cả
          </button>
          <button
            type="button"
            className="path-collapse-btn"
            onClick={expandAllUnits}
            title="Mở rộng tất cả các bài học"
          >
            Mở rộng tất cả
          </button>
        </div>
      </div>

      {/* Trail */}
      <div className="path-trail">
        {(() => {
          const currentUnitIdx = currentNode?.unitIndex ?? 0;
          const isUnitActiveOrDone = (u, idx) => {
            if (u.comingSoon || !u.lessons?.length) return false;
            const uNodes = nodes.filter((n) => n.unitIndex === idx);
            return uNodes.some((n) => n.status === 'done' || n.status === 'placed' || n.status === 'current');
          };
          let highestActiveIdx = currentUnitIdx;
          activePath.units.forEach((u, idx) => {
            if (isUnitActiveOrDone(u, idx) && idx > highestActiveIdx) {
              highestActiveIdx = idx;
            }
          });
          const nextUnitIdx = activePath.units.findIndex(
            (u, idx) => idx > highestActiveIdx && !isUnitActiveOrDone(u, idx)
          );
          const visibleIndices = new Set();
          activePath.units.forEach((u, idx) => {
            if (showAllUnits || idx <= highestActiveIdx || isUnitActiveOrDone(u, idx) || idx === nextUnitIdx) {
              visibleIndices.add(idx);
            }
          });
          const hiddenCount = activePath.units.length - visibleIndices.size;

          return (
            <>
              {activePath.units.map((unit, uIdx) => {
                if (!visibleIndices.has(uIdx)) return null;

                // Unit S2–S10 sắp ra mắt (không khoá luồng)
                if (unit.comingSoon || !unit.lessons?.length) {
                  return (
                    <section key={unit.id} className="path-unit locked" style={{ '--u': unit.color, opacity: 0.72 }}>
                      <header className="path-unit-head">
                        <div className="path-unit-ico"><Emoji e={unit.icon} size={28} /></div>
                        <div className="path-unit-txt">
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <small>Unit {uIdx + 1}</small>
                            <span className="badge bg-secondary">Sắp ra mắt</span>
                          </div>
                          <b>{unit.title}</b>
                          <span>{unit.subtitle}</span>
                        </div>
                      </header>
                    </section>
                  );
                }

          const unitNodes = nodes.filter((n) => n.unitIndex === uIdx);
          const unitDone = unitNodes.filter((n) => n.status === 'done' || n.status === 'placed').length;
          const unitLocked = unitNodes.length > 0 && unitNodes.every((n) => n.status === 'locked');
          const cpScore = userData.checkpointScores?.[unit.id];
          const cpRealPassed = Boolean(cpScore?.passed && (cpScore.source ?? 'checkpoint') === 'checkpoint');
          const cpPlaced = Boolean(cpScore?.passed && (cpScore.source === 'placement' || cpScore.source === 'legacy')) || unitNodes.some((n) => n.status === 'placed');
          const allLessonsDone = unit.lessons.every((lid) => userData.completedLessons?.includes(lid));
          const allLessons100 = unit.lessons.every((lid) => (userData.lessonScores?.[lid] || 0) >= 100);
          const isPerfect100 = allLessonsDone && allLessons100 && cpRealPassed && cpScore.total > 0 && cpScore.score === cpScore.total;
          const isCollapsed = collapsedUnits.has(unit.id);
          const hasCurrentNode = unitNodes.some((n) => n.status === 'current');

          return (
            <section
              key={unit.id}
              className={`path-unit ${unitLocked ? 'locked' : ''} ${isPerfect100 ? 'unit-perfect' : ''} ${isCollapsed ? 'collapsed' : ''}`}
              style={{
                '--u': unit.color,
                border: isPerfect100 ? '2px solid #F59E0B' : undefined,
                boxShadow: isPerfect100 ? '0 0 12px rgba(245, 158, 11, 0.25)' : undefined,
              }}
            >
              <header
                className="path-unit-head is-clickable"
                onClick={() => toggleUnitCollapse(unit.id)}
                role="button"
                tabIndex={0}
                aria-expanded={!isCollapsed}
                title={isCollapsed ? `Nhấp để mở rộng các bài học của ${unit.title}` : `Nhấp để thu gọn ${unit.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleUnitCollapse(unit.id);
                  }
                }}
              >
                <div className="path-unit-ico">
                  {isPerfect100 ? <Icon name="star" size={30} /> : <Icon name={UNIT_ICONS[uIdx % UNIT_ICONS.length]} size={30} />}
                </div>
                <div className="path-unit-txt">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <small>Unit {uIdx + 1} · {unitDone}/{unitNodes.length}</small>
                    {isPerfect100 ? (
                      <span className="badge bg-warning text-dark"><Icon name="star" size={12} /> 100% · <Icon name="res_gem" size={14} /> 3</span>
                    ) : allLessonsDone && cpRealPassed ? (
                      <span className="badge bg-light text-success">✓ <Icon name="res_gem" size={14} /> 1</span>
                    ) : cpPlaced ? (
                      <span className="badge bg-light text-success">✓ Đã hoàn thành</span>
                    ) : null}
                  </div>
                  <b>{unit.title}</b>
                  <span>{unit.subtitle}</span>
                </div>

                <div className="path-unit-actions">
                  {isCollapsed && (uIdx === highestActiveIdx && (hasCurrentNode || unitDone > 0)) && (
                    <span className="path-unit-cur-badge" title="Bài học tiếp theo của bạn ở đây">
                      🐾 Đang học
                    </span>
                  )}
                  {unitLocked && (
                    <span className="path-unit-lock" title="Chưa mở">
                      <Icon name="lock" size={24} />
                    </span>
                  )}
                  <button
                    type="button"
                    className={`path-unit-toggle-btn ${isCollapsed ? 'is-collapsed' : 'is-expanded'}`}
                    aria-label={isCollapsed ? `Mở rộng ${unit.title}` : `Thu gọn ${unit.title}`}
                    title={isCollapsed ? 'Bấm để mở rộng bài học' : 'Bấm để thu gọn bài học'}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleUnitCollapse(unit.id);
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                </div>
              </header>

              <div className="path-nodes-wrap">
                <div className="path-nodes-inner">
                  <ol className="path-nodes">
                {unitNodes.map((node) => {
                  const x = WIGGLE[node.index % WIGGLE.length];
                  const isCur = node.status === 'current';
                  const lesson = node.type === 'lesson' ? lessonMap[node.lessonId] : null;
                  const label = node.type === 'lesson'
                    ? (lesson?.title || node.lessonId)
                    : (node.isTestOut ? `Kiểm tra vượt unit` : unit.checkpoint.title);
                  const isDone = node.type === 'lesson' && userData.completedLessons?.includes(node.lessonId);
                  const nodeStars = node.type === 'lesson' && node.status === 'done'
                    ? Math.max(1, Math.min(3, Number(userData.lessonStars?.[node.lessonId] || 1)))
                    : 0;
                  const cls = `path-node ${node.type} ${node.status}${nodeStars > 0 ? ` stars-${nodeStars}` : ''}`;
                  const score = node.type === 'checkpoint' ? userData.checkpointScores?.[unit.id] : null;
                  const newLessonCount = (userData.completedLessons?.length || 0) + 1;
                  const willGiveGem = !isDone && (newLessonCount % 2 === 0);
                  const willGiveStone = !isDone && (newLessonCount % 10 === 0);
                  const estMilk = lesson ? estimateLessonMilk(lesson, { isRepeat: isDone, prevStarsPaid: Number(userData.lessonStarPaid?.[node.lessonId] || 0) }) : 0;
                  const rewardLabel = isDone ? `~+${estMilk} (ôn lại 1/3)` : `~+${estMilk} Sữa`;

                  const inner = (
                    <>
                      {isCur && (
                        <span className="path-node-tip d-inline-flex align-items-center gap-1">
                          {node.type === 'lesson' ? (
                            <>
                              BẮT ĐẦU · <Icon name="res_milk" size={15} /> {rewardLabel}
                              {willGiveGem && <> + <Icon name="res_gem" size={15} /></>}
                              {willGiveStone && <> + <Icon name="res_stone" size={15} /></>}
                            </>
                          ) : 'KIỂM TRA'}
                        </span>
                      )}
                      <span className="path-node-btn"><span>{nodeFace(node, lesson)}</span></span>
                      {nodeStars > 0 && (
                        <span className="path-node-stars">
                          <StarRating count={nodeStars} size="sm" />
                        </span>
                      )}
                      <span className="path-node-label">
                        {label}
                        {node.status === 'placed' && <small className="text-muted">Đã vượt</small>}
                        {score && score.total > 0 && <small>{score.score}/{score.total}</small>}
                      </span>
                    </>
                  );

                  const nodeFriends = friendsByNodeKey[node.key] || [];
                  const maxVisibleFriends = FRIEND_LIMITS.MAX_AVATARS_PER_NODE || 3;
                  const visibleFriends = nodeFriends.slice(0, maxVisibleFriends);
                  const extraFriendCount = Math.max(0, nodeFriends.length - maxVisibleFriends);

                  return (
                    <li key={node.key} className="path-step" style={{ '--x': `${x}px` }} ref={isCur ? currentRef : null}>
                      {isCur && (
                        <PathPet
                          pet={activePet}
                          petRef={pathPetRef}
                          side={x >= 0 ? 'left' : 'right'}
                        />
                      )}
                      {node.status === 'locked' ? (
                        <button type="button" className={cls} onClick={() => onLockedClick(node)} aria-label={`${label} (đã khoá)`}>
                          {inner}
                        </button>
                      ) : node.type === 'lesson' && node.status === 'done' ? (
                        <button type="button" className={cls} onClick={() => openCompletedSheet(node, label)}>
                          {inner}
                        </button>
                      ) : node.type === 'lesson' ? (
                        <Link to={`/lessons/${node.lessonId}`} className={cls}>{inner}</Link>
                      ) : (
                        <button type="button" className={cls} onClick={() => startCheckpoint(unit, node.isTestOut)}>{inner}</button>
                      )}

                      {/* FR-MAP-04: Avatar bạn bè cạnh node (tối đa 3 + "+N", 👑 nếu xong lộ trình) */}
                      {nodeFriends.length > 0 && (
                        <div className="path-friend-list">
                          {visibleFriends.map((fr) => {
                            const frEvo = getEvolutionInfo(fr.petId || 'cowdi', fr.petEvolution || 0);
                            return (
                              <Link
                                key={fr.userId}
                                to={`/friends/${fr.userId}`}
                                className="path-friend-chip"
                                title={`${fr.nickname}${fr.finished ? ' (Đã xong lộ trình 👑)' : ''}`}
                              >
                                <img
                                  src={frEvo?.image || '/assets/images/pets/Cowdi/Cowdi_egg.webp'}
                                  alt={fr.nickname}
                                  width="20"
                                  height="20"
                                  className="path-friend-avatar"
                                />
                                <span className="path-friend-name">{fr.nickname}</span>
                                {fr.finished && <span className="path-friend-crown" aria-label="Hoàn thành lộ trình">👑</span>}
                              </Link>
                            );
                          })}
                          {extraFriendCount > 0 && (
                            <button
                              type="button"
                              className="badge rounded-pill bg-secondary border-0 path-friend-more"
                              onClick={() => setNodeFriendsModal({ label, friends: nodeFriends })}
                            >
                              +{extraFriendCount}
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
                  </ol>
                </div>
              </div>
            </section>
          );
        })}

              {(hiddenCount > 0 || showAllUnits) && (
                <div className="text-center my-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                    onClick={() => setShowAllUnits((v) => !v)}
                  >
                    {showAllUnits
                      ? 'Ẩn các unit chưa học'
                      : `🔒 Đã ẩn ${hiddenCount} unit chưa học · Xem tất cả`}
                  </button>
                </div>
              )}
            </>
          );
        })()}

        <div className={`path-finish ${doneAll ? 'done' : ''}`}>
          <div className="path-finish-ico"><Icon name={doneAll ? 'trophy' : 'flag'} size={44} /></div>
          <p className="text-muted">
            {doneAll ? <>Hoàn thành toàn bộ lộ trình! Bạn thật xuất sắc! <Icon name="party" size={16} /></> : `Còn ${nodes.length - doneCount} bước nữa để về đích!`}
          </p>
        </div>
      </div>

      <PathPetCard
        petName={activePet?.customName || PET_REGISTRY[activePet?.speciesId]?.name || 'Cowdi'}
        currentNode={currentNode}
        onStartCheckpoint={startCheckpoint}
      />

      {currentNode && (
        <div className="path-fab">
          {currentNode.type === 'lesson' ? (
            <Link to={`/lessons/${currentNode.lessonId}`} className="btn btn-cowdi-primary d-inline-flex align-items-center gap-2">
              <Icon name="play" size={20} />
              <span>Học tiếp: {lessonMap[currentNode.lessonId]?.title}</span>
              <span className="badge bg-warning text-dark ms-1 d-inline-flex align-items-center gap-1">
                <Icon name="res_milk" size={14} /> ~+{estimateLessonMilk(lessonMap[currentNode.lessonId], {
                  isRepeat: Boolean(userData.completedLessons?.includes(currentNode.lessonId)),
                  prevStarsPaid: Number(userData.lessonStarPaid?.[currentNode.lessonId] || 0),
                })}
              </span>
            </Link>
          ) : (
            <button type="button" className="btn btn-warning d-inline-flex align-items-center gap-2" onClick={() => startCheckpoint(currentNode.unit, currentNode.isTestOut)}>
              <Icon name="trophy" size={20} /> {currentNode.unit.checkpoint.title}
            </button>
          )}
        </div>
      )}
      {completedSheet && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: 'rgba(0,0,0,0.45)', zIndex: 1095 }}
          onClick={() => setCompletedSheet(null)}
        >
          <div className="bg-white rounded-4 p-3 p-sm-4 shadow" style={{ maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div>
                <h6 className="fw-bold mb-0">{completedSheet.label}</h6>
                <small className="text-muted">Chạm 1 màn để luyện lại (cộng điểm kỹ năng Pet)</small>
              </div>
              <button type="button" className="btn btn-sm btn-light" onClick={() => setCompletedSheet(null)} aria-label="Đóng">✕</button>
            </div>

            {completedSheet.loading ? (
              <div className="text-center py-3">
                <div className="spinner-border spinner-border-sm text-cowdi-primary" role="status" />
              </div>
            ) : (
              <div className="d-grid gap-2 my-3" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                {(completedSheet.screens || []).map((scr, idx) => {
                  const meta = SLOT_META[scr.slot] || { label: scr.slot, icon: 'star' };
                  const res = completedSheet.results?.[idx];
                  const total = Number(res?.total) || 0;
                  const correct = Number(res?.firstTryCorrect) || 0;
                  const isLow = total > 0 && (correct / total) < 0.7;
                  return (
                    <button
                      key={`${scr.slot}-${idx}`}
                      type="button"
                      onClick={() => {
                        const targetId = completedSheet.lessonId;
                        setCompletedSheet(null);
                        navigate(`/lessons/${targetId}?practice=${encodeURIComponent(scr.slot)}`);
                      }}
                      className="btn btn-light d-flex flex-column align-items-center justify-content-center py-2 px-1"
                      style={{
                        borderRadius: 14,
                        border: isLow ? '2px solid #f59e0b' : '1.5px solid #e2e8f0',
                        minHeight: 78,
                      }}
                    >
                      <Icon name={meta.icon} size={22} />
                      <span className="small fw-semibold mt-1">{meta.label}</span>
                      <span className="text-muted" style={{ fontSize: 11 }}>
                        {total > 0 ? `${correct}/${total}` : '✓'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="btn btn-cowdi-primary w-100 fw-semibold"
              style={{ minHeight: 44 }}
              onClick={() => {
                const targetId = completedSheet.lessonId;
                setCompletedSheet(null);
                navigate(`/lessons/${targetId}`);
              }}
            >
              Học lại cả bài
            </button>
          </div>
        </div>
      )}

      {nodeFriendsModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: 'rgba(0,0,0,0.45)', zIndex: 1090 }}
          onClick={() => setNodeFriendsModal(null)}
        >
          <div className="bg-white rounded-4 p-3 shadow" style={{ maxWidth: 380, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold mb-0">Bạn bè tại: {nodeFriendsModal.label}</h6>
              <button type="button" className="btn btn-sm btn-light" onClick={() => setNodeFriendsModal(null)}>✕</button>
            </div>
            <div className="d-flex flex-column gap-2" style={{ maxHeight: 300, overflowY: 'auto' }}>
              {nodeFriendsModal.friends.map((fr) => {
                const frEvo = getEvolutionInfo(fr.petId || 'cowdi', fr.petEvolution || 0);
                return (
                  <Link
                    key={fr.userId}
                    to={`/friends/${fr.userId}`}
                    onClick={() => setNodeFriendsModal(null)}
                    className="d-flex align-items-center justify-content-between border rounded-3 p-2 text-decoration-none text-dark"
                  >
                    <div className="d-flex align-items-center gap-2">
                      <img src={frEvo?.image} alt="" width="32" height="32" className="rounded-circle bg-light" style={{ objectFit: 'contain' }} />
                      <span className="fw-semibold">{fr.nickname} {fr.finished ? '👑' : ''}</span>
                    </div>
                    <span className="small text-primary">Thăm pet →</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
