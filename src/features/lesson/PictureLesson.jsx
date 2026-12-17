// ════════════════════════════════════════════════════════════════
// PictureLesson — Bài học Cấp 1 (Mới học / Starter, format: 'picture')
// Thiết kế: SDD-LEARNING-GROUPS-v2.0 §4.4, GEMINI-BEGINNER-SCREENS-FIX P0.2 & P0.3
// - Focus mode: Focus header 48px (✕ · tiến độ · ⏸), grid auto 1fr auto, không cuộn 360×640
// - Bước 4 "Mẫu câu": câu pattern-fill 3 lựa chọn dùng hình từ đích (ẩn với s1-hello, s1-size)
// - Bước 6 "Thử thách": dùng chung PictureQuestionCard + guard STD 5.3
// ════════════════════════════════════════════════════════════════
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { canSpeak, hasVoice, onVoicesChanged } from '../../audio/speak';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon';
import Emoji from '../../components/Emoji';
import PictureVisual from '../../components/learn/PictureVisual';
import PictureQuestionCard from '../../components/learn/PictureQuestionCard';
import { filterAndReplaceInvalidQuestions } from '../../components/learn/pictureQuestionGuard';
import { isPatternFillLessonEligible } from '../../../shared/question-rules';
import { shuffleArray, generatePictureChallenge } from '../../utils/quiz-gen';
import { usePetDirector } from '../../pet-director/DirectorContext';
import { useUser } from '../../hooks/useUser';
import { usePet } from '../../hooks/usePet';
import { PET_REGISTRY, getEvolutionInfo } from '../../data/pets';
import { getGroup } from '../../data/config/groups';

const ALL_PIC_STEPS = [
  { key: 'look',      label: 'Xem & nghe',     icon: 'eye' },
  { key: 'listen',    label: 'Nghe chọn hình', icon: 'ear' },
  { key: 'match',     label: 'Ghép hình',      icon: 'blocks' },
  { key: 'pattern',   label: 'Mẫu câu',        icon: 'chat' },
  { key: 'repeat',    label: 'Nhắc lại',       icon: 'speak', optional: true },
  { key: 'challenge', label: 'Thử thách',      icon: 'target' },
];

const DEFAULT_INSTRUCTIONS = {
  look:      'Bạn hãy chạm vào hình để nghe.',
  listen:    'Bạn hãy nghe và chọn đúng hình.',
  match:     'Bạn hãy chọn chữ rồi chạm đúng hình.',
  pattern:   'Bạn hãy chọn từ đúng với hình.',
  repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
  challenge: 'Bạn hãy trả lời đúng bốn câu.',
};

export default function PictureLesson({
  lesson,
  rules,
  speakWord,
  play,
  onPetAnswer,
  userData,
  pathQuerySuffix,
  pathNext,
  onComplete,
}) {
  const navigate = useNavigate();
  const { dispatch } = usePetDirector();
  const { userData: ctxUserData, recordQuestionResult, addSkillXP } = useUser();
  const isLessonCompletedBefore = Boolean((userData || ctxUserData)?.completedLessons?.includes(lesson?.id));
  const { getActivePetWithDecay } = usePet();

  const activePet = getActivePetWithDecay?.();
  const petSpecies = activePet ? PET_REGISTRY[activePet.speciesId] : null;
  const petEvo = activePet && petSpecies ? getEvolutionInfo(activePet.speciesId, activePet.evolution) : null;
  const petImg = petEvo?.image || '/assets/images/logo/MiniLogoCowdi.svg';

  const reportAnswer = useCallback(
    (ok, meta = {}) => {
      if (onPetAnswer) onPetAnswer(ok, meta);
      else dispatch(ok ? 'answer_correct' : 'answer_wrong', { ...meta, lessonId: lesson?.id });
    },
    [onPetAnswer, dispatch, lesson?.id],
  );

  const words = useMemo(
    () => (lesson.words || []).map((w) => ({ ...w, category: w.category || lesson.category })),
    [lesson.words, lesson.category],
  );
  const pattern = lesson.pattern || null;
  const hasPatternStep = useMemo(() => isPatternFillLessonEligible(lesson), [lesson]);
  const activeSteps = useMemo(
    () => ALL_PIC_STEPS.filter((s) => s.key !== 'pattern' || hasPatternStep),
    [hasPatternStep],
  );

  const instructions = { ...DEFAULT_INSTRUCTIONS, ...(lesson.instructionsVi || {}) };
  const ttsRate = rules?.ttsRate || 0.8;
  const passRate = rules?.lessonPassRate || 4 / 6;

  // Cho phép mở thẳng bước qua query ?step=pattern (hữu ích khi kiểm thử)
  const initialStepIdx = useMemo(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const req = sp.get('step');
      if (req) {
        const idx = activeSteps.findIndex((s) => s.key === req);
        if (idx >= 0) return idx;
      }
    } catch { /* ignore */ }
    return 0;
  }, [activeSteps]);

  const [stepIdx, setStepIdx] = useState(initialStepIdx);
  const [paused, setPaused] = useState(false);
  const [exitModal, setExitModal] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [practiceStepMode, setPracticeStepMode] = useState(false);

  const step = activeSteps[stepIdx] || activeSteps[0];

  const [hasViVoice, setHasViVoice] = useState(false);
  useEffect(() => {
    const check = () => setHasViVoice(hasVoice('vi'));
    check();
    return onVoicesChanged(check);
  }, []);

  const playAudioOrSpeak = useCallback((wordOrObj) => {
    const audioUrl = typeof wordOrObj === 'object' ? wordOrObj?.audio : null;
    const text = typeof wordOrObj === 'object' ? wordOrObj?.word : String(wordOrObj || '');
    if (audioUrl && typeof Audio !== 'undefined') {
      try {
        const a = new Audio(audioUrl);
        a.play().catch(() => speakWord(text, ttsRate, { lang: 'en-US' }));
        return;
      } catch { /* fallback */ }
    }
    speakWord(text, ttsRate, { lang: 'en-US' });
  }, [speakWord, ttsRate]);

  const goNextStep = useCallback(() => {
    setStepIdx((idx) => Math.min(idx + 1, activeSteps.length - 1));
  }, [activeSteps.length]);

  // ── Bước 1: Xem & nghe ──
  const [heardWords, setHeardWords] = useState(() => new Set());
  const allHeard = words.length > 0 && heardWords.size >= words.length;

  // ── Bước 2: Nghe chọn hình (6 lượt, tối đa 3 lựa chọn hình) ──
  const [listenTurns, setListenTurns] = useState([]);
  const [listenIdx, setListenIdx] = useState(0);
  const [listenPick, setListenPick] = useState(null);

  useEffect(() => {
    if (step.key !== 'listen') return;
    const qs = generatePictureChallenge(words, null, 6, { onlyKind: 'listen-pick-image', optionCount: 3 });
    const ttsAvailable = canSpeak('en', lesson?.id);
    const checked = filterAndReplaceInvalidQuestions(qs, [], { ttsAvailable, context: `picture-listen:${lesson?.id}` });
    setListenTurns(checked.questions);
    setListenIdx(0);
    setListenPick(null);
  }, [step.key, words, lesson?.id]);

  // ── Bước 3: Ghép hình với chữ (tối đa 4 từ/lượt để vừa 360×640 không cuộn) ──
  const [matchWords, setMatchWords] = useState([]);
  const [matchPics, setMatchPics] = useState([]);
  const [selectedWord, setSelectedWord] = useState(null);
  const [matchedSet, setMatchedSet] = useState(() => new Set());
  const [wrongPair, setWrongPair] = useState(null);

  useEffect(() => {
    if (step.key !== 'match') return;
    const slice = shuffleArray(words).slice(0, 4);
    setMatchWords(shuffleArray(slice));
    setMatchPics(shuffleArray(slice));
    setSelectedWord(null);
    setMatchedSet(new Set());
    setWrongPair(null);
  }, [step.key, words]);

  const tryMatchPair = (wordStr, picWordStr) => {
    if (!wordStr || matchedSet.has(wordStr)) return;
    const matchedObj = words.find((w) => w.word === wordStr);
    if (wordStr === picWordStr) {
      play('correct');
      reportAnswer(true, matchedObj ? { word: matchedObj.word, meaning: matchedObj.meaning } : {});
      playAudioOrSpeak(matchedObj);
      setMatchedSet((prev) => new Set([...prev, wordStr]));
      setSelectedWord(null);
      setWrongPair(null);
    } else {
      play('wrong');
      reportAnswer(false, matchedObj ? { word: matchedObj.word, meaning: matchedObj.meaning } : {});
      setWrongPair(picWordStr);
      setTimeout(() => setWrongPair(null), 500);
    }
  };

  // ── Bước 4: Mẫu câu (pattern-fill 3 lựa chọn dùng hình từ đích — D2+D3) ──
  const [patternQs, setPatternQs] = useState([]);
  const [patIdx, setPatIdx] = useState(0);
  const [patPicked, setPatPicked] = useState(null);

  useEffect(() => {
    if (step.key !== 'pattern') return;
    const raw = generatePictureChallenge(words, pattern, 4, { onlyKind: 'pattern-fill', optionCount: 3 });
    const checked = filterAndReplaceInvalidQuestions(raw, [], { context: `picture-pattern:${lesson?.id}` });
    setPatternQs(checked.questions);
    setPatIdx(0);
    setPatPicked(null);
  }, [step.key, words, pattern, lesson?.id]);

  const advancePattern = useCallback(() => {
    if (patIdx + 1 < patternQs.length) {
      setPatIdx((i) => i + 1);
      setPatPicked(null);
    } else {
      goNextStep();
    }
  }, [patIdx, patternQs.length, goNextStep]);

  const handlePatternPick = (optIdx) => {
    if (patPicked !== null) return;
    const q = patternQs[patIdx];
    const ok = optIdx === q.correct;
    setPatPicked(optIdx);
    const meta = q?.promptWord ? { word: q.promptWord.word, meaning: q.promptWord.meaning } : {};
    if (ok) {
      play('correct');
      reportAnswer(true, meta);
      if (q.patternEn && q.promptWord?.word) {
        speakWord(q.patternEn.replace('___', q.promptWord.word), ttsRate, { lang: 'en-US' });
      }
      setTimeout(() => advancePattern(), 1000);
    } else {
      play('wrong');
      reportAnswer(false, meta);
    }
  };

  // ── Bước 5: Nhắc lại (tuỳ chọn, KHÔNG chấm điểm) ──
  const [repeatIdx, setRepeatIdx] = useState(0);
  const [repeatCheered, setRepeatCheered] = useState(false);

  const handleRepeatDone = () => {
    setRepeatCheered(true);
    play('correct');
    const cur = words[repeatIdx];
    reportAnswer(true, cur ? { word: cur.word, meaning: cur.meaning } : {});
  };

  // ── Bước 6: Thử thách (6 câu, 3 lựa chọn, ≥4/6 đạt) ──
  const [challengeQs, setChallengeQs] = useState([]);
  const [chIdx, setChIdx] = useState(0);
  const [chPicked, setChPicked] = useState(null);
  const [chScore, setChScore] = useState(0);
  const [chFinished, setChFinished] = useState(false);
  const [rewardInfo, setRewardInfo] = useState(null);
  const chRunSetRef = useRef(new Set());
  const beginnerRules = useMemo(() => getGroup('beginner')?.rules, []);

  const startChallenge = useCallback(() => {
    const ttsAvailable = canSpeak('en', lesson?.id);
    const raw = generatePictureChallenge(words, pattern, 6, { optionCount: 3, allowListening: ttsAvailable });
    const extra = generatePictureChallenge(words, pattern, 12, { optionCount: 3, allowListening: ttsAvailable });
    const checked = filterAndReplaceInvalidQuestions(raw, extra, { ttsAvailable, context: `picture-challenge:${lesson?.id}` });
    chRunSetRef.current = new Set();
    setChallengeQs(checked.questions);
    setChIdx(0);
    setChPicked(null);
    setChScore(0);
    setChFinished(false);
    setRewardInfo(null);
  }, [words, pattern, lesson?.id]);

  useEffect(() => {
    if (step.key === 'challenge') startChallenge();
  }, [step.key, startChallenge]);

  const advanceChallenge = useCallback((scoreNow) => {
    if (chIdx + 1 < challengeQs.length) {
      setChIdx((i) => i + 1);
      setChPicked(null);
    } else {
      setChFinished(true);
      const total = challengeQs.length;
      const pct = total > 0 ? scoreNow / total : 0;
      const passed = pct >= passRate;
      if (practiceStepMode) {
        // U4 §4.2: Luyện lại 1 bước — cộng điểm kỹ năng Pet, không cộng thêm Sữa/Gem/sao
        addSkillXP?.('listen', Math.max(2, scoreNow));
        setRewardInfo(null);
        setPracticeStepMode(false);
      } else {
        const info = onComplete?.({ score: scoreNow, total, passed });
        setRewardInfo(info || null);
      }
    }
  }, [chIdx, challengeQs.length, passRate, onComplete, practiceStepMode, addSkillXP]);

  const handleChallengePick = (optIdx) => {
    if (chPicked !== null) return;
    const q = challengeQs[chIdx];
    const ok = optIdx === q.correct;
    recordQuestionResult(q, ok, chRunSetRef.current, beginnerRules);
    setChPicked(optIdx);
    const nextScore = ok ? chScore + 1 : chScore;
    const meta = q?.promptWord ? { word: q.promptWord.word, meaning: q.promptWord.meaning } : {};
    if (ok) {
      setChScore(nextScore);
      play('correct');
      reportAnswer(true, meta);
      setTimeout(() => advanceChallenge(nextScore), 900);
    } else {
      play('wrong');
      reportAnswer(false, meta);
    }
  };

  // ── Màn kết quả Thử thách ──
  if (step.key === 'challenge' && chFinished) {
    const total = challengeQs.length || 6;
    const passed = chScore / total >= passRate;
    return (
      <div className="focus-stage-shell fade-in text-center">
        <header className="focus-header-bar">
          <button type="button" className="focus-header-btn" aria-label="Về lộ trình" onClick={() => navigate(`/learning-path${pathQuerySuffix || ''}`)}>
            ✕
          </button>
          <div className="focus-header-mid">
            <div className="focus-header-meta">
              <span>{lesson.title}</span>
              <span>Hoàn thành</span>
            </div>
            <div className="focus-progress-track">
              <div className="focus-progress-fill" style={{ width: '100%' }} />
            </div>
          </div>
        </header>

        <div className="focus-stage-body">
          <div className="card shadow-sm p-3 mx-auto w-100" style={{ maxWidth: 560, borderRadius: 18 }}>
            <div className="my-1"><Icon name={passed ? 'trophy' : 'muscle'} size={72} /></div>
            <h3 className="fw-bold mt-1 mb-1">{passed ? 'Tuyệt vời! Con đã hoàn thành bài!' : 'Cố lên chút nữa nhé!'}</h3>
            <div className="display-5 fw-bold text-cowdi-primary my-1">{chScore}/{total}</div>
            <p className="text-muted small mb-2">
              {passed
                ? 'Con làm rất giỏi! Bài tiếp theo đã mở rồi đó!'
                : 'Cần đúng ít nhất 4/6 câu để qua bài. Mình thử lại nhé!'}
            </p>
            {rewardInfo && (
              <div className="d-flex justify-content-center gap-2 flex-wrap my-2">
                <span className="badge bg-primary fs-6 px-3 py-2">🥛 +{rewardInfo.milk} Sữa</span>
                {rewardInfo.gem > 0 && <span className="badge bg-info text-dark fs-6 px-3 py-2">💎 +{rewardInfo.gem} Gem</span>}
                {rewardInfo.stone > 0 && <span className="badge bg-success fs-6 px-3 py-2">💠 +{rewardInfo.stone} Đá</span>}
              </div>
            )}
            {lesson.parentTip && (
              <div className="alert alert-light border text-start py-2 px-3 mt-2 mb-0 small">
                <div className="fw-bold text-cowdi-primary">👨‍👩‍👧 Gợi ý phụ huynh</div>
                <div>{lesson.parentTip}</div>
              </div>
            )}
            {/* U4 §4.2: Chạm bước bất kỳ để luyện lại (cộng điểm kỹ năng, giữ nguyên Sữa/Gem/sao) */}
            <div className="mt-3 pt-2 border-top text-start">
              <div className="small text-muted mb-2">Chạm 1 bước để luyện lại:</div>
              <div className="d-flex flex-wrap gap-2">
                {activeSteps.map((s, i) => (
                  <button
                    key={s.key}
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    style={{ borderRadius: 999 }}
                    onClick={() => {
                      setPracticeStepMode(true);
                      setChFinished(false);
                      setStepIdx(i);
                      if (s.key === 'challenge') startChallenge();
                    }}
                  >
                    {i + 1}. {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="focus-stage-footer flex-wrap">
          {passed && pathNext?.type === 'lesson' && pathNext.lessonId !== lesson.id && (
            <button type="button" className="btn btn-cowdi-primary" style={{ minHeight: 48 }} onClick={() => navigate(`/lessons/${pathNext.lessonId}`)}>
              <Icon name="play" size={16} /> Bài tiếp theo
            </button>
          )}
          <button type="button" className={`btn ${passed ? 'btn-outline-secondary' : 'btn-cowdi-primary'}`} style={{ minHeight: 48 }} onClick={startChallenge}>
            <Icon name="refresh" size={15} /> Chơi lại
          </button>
          <button type="button" className="btn btn-outline-secondary" style={{ minHeight: 48 }} onClick={() => navigate(`/learning-path${pathQuerySuffix || ''}`)}>
            <Icon name="road" size={15} /> Lộ trình
          </button>
        </footer>
      </div>
    );
  }

  // ── Màn Tổng quan (P0.2: thanh bước + thẻ tiêu đề chỉ hiện ở tổng quan) ──
  if (showOverview) {
    return (
      <div className="focus-stage-shell fade-in">
        <header className="focus-header-bar">
          <button type="button" className="focus-header-btn" aria-label="Đóng tổng quan" onClick={() => setShowOverview(false)}>
            ✕
          </button>
          <div className="focus-header-mid">
            <div className="focus-header-meta">
              <span>Tổng quan bài học</span>
              <span>{stepIdx + 1}/{activeSteps.length}</span>
            </div>
          </div>
        </header>
        <div className="focus-stage-body">
          <div className="card shadow-sm p-3 mx-auto w-100" style={{ maxWidth: 560, borderRadius: 18 }}>
            <div className="d-flex align-items-center gap-3 mb-3">
              <Emoji e={lesson.icon} size={42} />
              <div>
                <h4 className="fw-bold mb-0">{lesson.title}</h4>
                <small className="text-muted">{lesson.description}</small>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {activeSteps.map((s, i) => {
                const canJump = isLessonCompletedBefore || chFinished || i <= stepIdx;
                return (
                  <button
                    key={s.key}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (isLessonCompletedBefore || chFinished) setPracticeStepMode(true);
                      setStepIdx(i);
                      setChFinished(false);
                      setShowOverview(false);
                    }}
                    className={`btn btn-sm ${i === stepIdx ? 'btn-cowdi-primary' : i < stepIdx || isLessonCompletedBefore ? 'btn-success' : 'btn-outline-secondary'}`}
                    style={{ borderRadius: 999 }}
                  >
                    {i + 1}. {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <footer className="focus-stage-footer">
          <button type="button" className="btn btn-cowdi-primary px-4" style={{ minHeight: 48 }} onClick={() => setShowOverview(false)}>
            Tiếp tục bước {stepIdx + 1} →
          </button>
        </footer>
      </div>
    );
  }

  const progressPct = Math.round(((stepIdx + 1) / activeSteps.length) * 100);

  return (
    <div className="focus-stage-shell fade-in">
      {/* Focus Header 48px (P0.2 & P0.3) */}
      <header className="focus-header-bar">
        <button
          type="button"
          className="focus-header-btn"
          aria-label="Thoát bài học"
          title="Thoát"
          onClick={() => setExitModal(true)}
        >
          ✕
        </button>
        <div className="focus-header-mid">
          <div className="focus-header-meta">
            <span>{step.label}</span>
            <span>Bước {stepIdx + 1}/{activeSteps.length}</span>
          </div>
          <div className="focus-progress-track">
            <div className="focus-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        {hasViVoice && (
          <button
            type="button"
            className="focus-header-btn"
            aria-label="Nghe hướng dẫn"
            title="Nghe hướng dẫn"
            onClick={() => speakWord(instructions[step.key], 0.9, { lang: 'vi-VN' })}
          >
            <Icon name="sound" size={16} />
          </button>
        )}
        <button
          type="button"
          className="focus-header-btn"
          aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
          title={paused ? 'Tiếp tục' : 'Tạm dừng'}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? '▶' : '⏸'}
        </button>
      </header>

      {/* Stage Body (1fr) */}
      <div className="focus-stage-body">
        {paused ? (
          <div className="card shadow-sm p-4 text-center mx-auto w-100" style={{ maxWidth: 420, borderRadius: 18 }}>
            <h4 className="fw-bold mb-2">⏸ Đang tạm dừng</h4>
            <p className="text-muted small mb-3">{lesson.title} · Bước {stepIdx + 1}/{activeSteps.length}: {step.label}</p>
            <div className="d-flex flex-column gap-2">
              <button type="button" className="btn btn-cowdi-primary" style={{ minHeight: 46 }} onClick={() => setPaused(false)}>
                ▶ Tiếp tục học
              </button>
              <button type="button" className="btn btn-outline-primary" style={{ minHeight: 46 }} onClick={() => { setPaused(false); setShowOverview(true); }}>
                📋 Xem tổng quan bài
              </button>
              <button type="button" className="btn btn-outline-secondary" style={{ minHeight: 46 }} onClick={() => { setPaused(false); setExitModal(true); }}>
                Thoát ra lộ trình
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ── BƯỚC 1: XEM VÀ NGHE ── */}
            {step.key === 'look' && (
              <div className="row g-2 w-100 mx-0">
                {words.map((w) => {
                  const heard = heardWords.has(w.word);
                  return (
                    <div className="col-6 col-md-4" key={w.word}>
                      <button
                        type="button"
                        className={`card w-100 h-100 text-center p-2 shadow-sm d-flex flex-column align-items-center justify-content-center ${heard ? 'border-success bg-success-subtle' : ''}`}
                        style={{ minHeight: 132, cursor: 'pointer', borderRadius: 14 }}
                        onClick={() => {
                          playAudioOrSpeak(w);
                          setHeardWords((prev) => new Set([...prev, w.word]));
                        }}
                      >
                        <PictureVisual wordObj={w} size={52} />
                        <div className="fw-bold text-cowdi-primary mt-1" style={{ fontSize: 22, lineHeight: 1.15 }}>{w.word}</div>
                        <div className="text-muted" style={{ fontSize: 13 }}>{w.meaning}</div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── BƯỚC 2: NGHE CHỌN HÌNH (dùng chung PictureQuestionCard) ── */}
            {step.key === 'listen' && listenTurns[listenIdx] && (
              <PictureQuestionCard
                question={listenTurns[listenIdx]}
                picked={listenPick}
                onPick={(optIdx) => {
                  if (listenPick !== null) return;
                  const q = listenTurns[listenIdx];
                  const ok = optIdx === q.correct;
                  setListenPick(optIdx);
                  const meta = q?.promptWord ? { word: q.promptWord.word, meaning: q.promptWord.meaning } : {};
                  if (ok) {
                    play('correct');
                    reportAnswer(true, meta);
                    setTimeout(() => {
                      if (listenIdx + 1 < listenTurns.length) {
                        setListenIdx((i) => i + 1);
                        setListenPick(null);
                      } else {
                        goNextStep();
                      }
                    }, 800);
                  } else {
                    play('wrong');
                    reportAnswer(false, meta);
                  }
                }}
                onNext={() => {
                  if (listenIdx + 1 < listenTurns.length) {
                    setListenIdx((i) => i + 1);
                    setListenPick(null);
                  } else {
                    goNextStep();
                  }
                }}
                visualSize={120}
                ttsRate={ttsRate}
                petAvatarSrc={petImg}
              />
            )}

            {/* ── BƯỚC 3: GHÉP HÌNH VỚI CHỮ (4 cặp/lượt, vừa 360×640 không cuộn) ── */}
            {step.key === 'match' && (
              <div className="row g-2 w-100 mx-0">
                <div className="col-6">
                  <div className="small text-muted fw-bold mb-1 text-center">Chữ tiếng Anh</div>
                  <div className="d-flex flex-column gap-2">
                    {matchWords.map((w) => {
                      const done = matchedSet.has(w.word);
                      const active = selectedWord === w.word;
                      return (
                        <button
                          key={w.word}
                          type="button"
                          draggable={!done}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', w.word);
                            setSelectedWord(w.word);
                          }}
                          disabled={done}
                          onClick={() => {
                            setSelectedWord(w.word);
                            playAudioOrSpeak(w);
                          }}
                          className={`btn fw-bold ${done ? 'btn-success opacity-50' : active ? 'btn-cowdi-primary' : 'btn-outline-primary'}`}
                          style={{ minHeight: 56, fontSize: 20, borderRadius: 14 }}
                        >
                          {w.word}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-6">
                  <div className="small text-muted fw-bold mb-1 text-center">Hình minh hoạ</div>
                  <div className="d-flex flex-column gap-2">
                    {matchPics.map((w) => {
                      const done = matchedSet.has(w.word);
                      const wrong = wrongPair === w.word;
                      return (
                        <button
                          key={w.word}
                          type="button"
                          disabled={done}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const dragged = e.dataTransfer.getData('text/plain') || selectedWord;
                            tryMatchPair(dragged, w.word);
                          }}
                          onClick={() => tryMatchPair(selectedWord, w.word)}
                          className={`btn d-flex align-items-center justify-content-center gap-2 ${
                            done ? 'btn-success opacity-50' : wrong ? 'btn-danger' : 'btn-outline-secondary'
                          }`}
                          style={{ minHeight: 56, borderRadius: 14 }}
                        >
                          <PictureVisual wordObj={w} size={40} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── BƯỚC 4: MẪU CÂU (pattern-fill 3 lựa chọn — D2+D3, dùng chung PictureQuestionCard) ── */}
            {step.key === 'pattern' && patternQs[patIdx] && (
              <PictureQuestionCard
                question={patternQs[patIdx]}
                picked={patPicked}
                onPick={handlePatternPick}
                onNext={advancePattern}
                nextLabel={patIdx + 1 < patternQs.length ? 'Tiếp →' : 'Sang bước sau →'}
                visualSize={120}
                ttsRate={ttsRate}
                petAvatarSrc={petImg}
              />
            )}

            {/* ── BƯỚC 5: NHẮC LẠI (tuỳ chọn, KHÔNG chấm điểm) ── */}
            {step.key === 'repeat' && words[repeatIdx] && (
              <div className="card shadow-sm p-3 text-center mx-auto w-100" style={{ maxWidth: 460, borderRadius: 18 }}>
                <div className="text-muted small mb-2">Từ {repeatIdx + 1}/{words.length} · Bước tuỳ chọn (không chấm điểm)</div>
                <div className="d-flex justify-content-center my-2">
                  <PictureVisual wordObj={words[repeatIdx]} size={108} />
                </div>
                <div className="fw-bold text-cowdi-primary" style={{ fontSize: 32 }}>{words[repeatIdx].word}</div>
                <div className="text-muted mb-3" style={{ fontSize: 17 }}>{words[repeatIdx].meaning}</div>

                <div className="d-flex gap-2 justify-content-center flex-wrap">
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    style={{ minHeight: 52 }}
                    onClick={() => playAudioOrSpeak(words[repeatIdx])}
                  >
                    <Icon name="sound" size={18} /> Nghe mẫu
                  </button>
                  <button
                    type="button"
                    className="btn btn-success"
                    style={{ minHeight: 52 }}
                    onClick={handleRepeatDone}
                  >
                    <Icon name="mic" size={18} /> Con đã nói!
                  </button>
                </div>
                {repeatCheered && (
                  <div className="alert alert-success py-2 mt-2 mb-0 fw-bold small">
                    🌟 Giỏi lắm! Cowdi vỗ tay khen con đó!
                  </div>
                )}
              </div>
            )}

            {/* ── BƯỚC 6: THỬ THÁCH (6 câu, 3 lựa chọn, dùng chung PictureQuestionCard) ── */}
            {step.key === 'challenge' && challengeQs[chIdx] && (
              <PictureQuestionCard
                question={challengeQs[chIdx]}
                picked={chPicked}
                onPick={handleChallengePick}
                onNext={() => advanceChallenge(chScore)}
                nextLabel={chIdx + 1 < challengeQs.length ? 'Tiếp →' : 'Xem kết quả →'}
                visualSize={120}
                ttsRate={ttsRate}
                petAvatarSrc={petImg}
              />
            )}
          </>
        )}
      </div>

      {/* Footer Action Bar (grid row auto — KHÔNG đè Stage) */}
      <footer className="focus-stage-footer">
        {!paused && step.key === 'look' && (
          <button
            type="button"
            className="btn btn-cowdi-primary px-4 w-100"
            style={{ minHeight: 48, maxWidth: 420 }}
            disabled={!allHeard}
            onClick={goNextStep}
          >
            {allHeard ? 'Tiếp tục →' : `Chạm nghe hết ${words.length} hình (${heardWords.size}/${words.length})`}
          </button>
        )}
        {!paused && step.key === 'match' && (
          <button
            type="button"
            className="btn btn-cowdi-primary px-4 w-100"
            style={{ minHeight: 48, maxWidth: 420 }}
            disabled={matchedSet.size < matchWords.length}
            onClick={goNextStep}
          >
            {matchedSet.size >= matchWords.length ? 'Tiếp tục →' : `Đã ghép ${matchedSet.size}/${matchWords.length}`}
          </button>
        )}
        {!paused && step.key === 'repeat' && (
          <div className="d-flex gap-2 w-100 justify-content-center" style={{ maxWidth: 460 }}>
            {repeatIdx + 1 < words.length && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                style={{ minHeight: 48 }}
                onClick={() => { setRepeatIdx((i) => i + 1); setRepeatCheered(false); }}
              >
                Từ tiếp →
              </button>
            )}
            <button type="button" className="btn btn-cowdi-primary px-4" style={{ minHeight: 48 }} onClick={goNextStep}>
              Sang Thử thách →
            </button>
          </div>
        )}
        {!paused && (step.key === 'listen' || step.key === 'pattern' || step.key === 'challenge') && (
          <span className="small text-muted fw-semibold">
            {step.key === 'listen' && `Lượt ${Math.min(listenIdx + 1, listenTurns.length)}/${listenTurns.length}`}
            {step.key === 'pattern' && `Câu mẫu ${Math.min(patIdx + 1, patternQs.length)}/${patternQs.length}`}
            {step.key === 'challenge' && `Câu ${Math.min(chIdx + 1, challengeQs.length)}/${challengeQs.length} · ⭐ ${chScore}`}
          </span>
        )}
      </footer>

      {/* Modal xác nhận thoát (dùng chung chuẩn không window.confirm) */}
      {exitModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: 'rgba(0,0,0,0.45)', zIndex: 1080 }}
        >
          <div className="card shadow p-4" style={{ maxWidth: 380, width: '90%', borderRadius: 16 }}>
            <h5 className="fw-bold mb-2">Thoát bài học?</h5>
            <p className="text-muted small mb-3">Con có muốn quay lại lộ trình không?</p>
            <div className="d-flex gap-2 justify-content-end">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setExitModal(false)}>
                Tiếp tục học
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setExitModal(false);
                  navigate(`/learning-path${pathQuerySuffix || ''}`);
                }}
              >
                Thoát
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
