// Màn dò từ trong Sổ tay từ — hỗ trợ 2 chế độ: 'self' (Con tự ôn với pet) & 'parent' (Ba mẹ ôn cùng con).
// Fit trọn 390×844 không cuộn (Addendum v3.3 mục 2, 3, P5).
import { useEffect, useRef, useState, useCallback } from 'react';
import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import { PET_REGISTRY, getEvolutionInfo } from '../../data/pets';
import { usePetDirector } from '../../pet-director/DirectorContext';
import { PARENT_QUESTION_TYPE_KEY } from './notebookStore';

function loadParentQuestionType() {
  try {
    const v = window.localStorage.getItem(PARENT_QUESTION_TYPE_KEY);
    if (v === 'parent_reads' || v === 'pet_reads') return v;
  } catch { /* ignore */ }
  return 'pet_reads';
}

function saveParentQuestionType(val) {
  try {
    window.localStorage.setItem(PARENT_QUESTION_TYPE_KEY, val);
  } catch { /* ignore */ }
}

export default function QuizScreen({
  mode = 'self', // 'self' | 'parent'
  items = [],
  pet,
  onRecordWord, // (word, isCorrect) => { justRemembered }
  onComplete,   // ({ results, wrongEntries, parentQuestionType }) => void
  onExit,
}) {
  const { register, dispatch, speech, speakText } = usePetDirector();
  const petRef = useRef(null);
  const advanceTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressedRef = useRef(false);
  const advancingRef = useRef(false);

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]);
  const [pickedIdx, setPickedIdx] = useState(null);
  const [waitingNext, setWaitingNext] = useState(false);
  const [parentQType, setParentQType] = useState(loadParentQuestionType);
  const [busyParent, setBusyParent] = useState(false);

  const species = pet ? PET_REGISTRY[pet.speciesId] : null;
  const evo = species ? getEvolutionInfo(pet.speciesId, pet.evolution) : null;
  const petName = pet?.customName || species?.name || 'Cowdi';

  const current = items[index] || null;
  const total = items.length;

  useEffect(() => {
    if (!pet) return undefined;
    return register('notebook', petRef);
  }, [pet, register]);

  useEffect(() => () => {
    clearTimeout(advanceTimerRef.current);
    clearTimeout(longPressTimerRef.current);
  }, []);

  // Tự phát âm khi hiện thẻ ở kiểu Nghe (self: listen_to_meaning; parent: pet_reads)
  useEffect(() => {
    if (!current?.entry?.word) return;
    if (mode === 'self' && current.kind === 'listen_to_meaning') {
      speakText(current.entry.word);
    } else if (mode === 'parent' && parentQType === 'pet_reads') {
      speakText(current.entry.word);
    }
  }, [index, mode, parentQType, current, speakText]);

  const goNext = useCallback((nextResults) => {
    clearTimeout(advanceTimerRef.current);
    advancingRef.current = false;
    setPickedIdx(null);
    setWaitingNext(false);
    setBusyParent(false);

    if (index + 1 < total) {
      setIndex((i) => i + 1);
    } else {
      const wrongEntries = nextResults.filter((r) => !r.correct).map((r) => r.entry);
      onComplete({
        results: nextResults,
        wrongEntries,
        parentQuestionType: parentQType,
      });
    }
  }, [index, total, onComplete, parentQType]);

  // ── Chế độ Con tự ôn (self) ─────────────────────────────────────────────
  const handlePickOption = (opt, optIdx) => {
    if (pickedIdx !== null || !current) return;
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }

    setPickedIdx(optIdx);
    const isCorrect = Boolean(opt.isCorrect);
    const rec = onRecordWord(current.entry.word, isCorrect);
    const nextResults = [...results, { entry: current.entry, kind: current.kind, correct: isCorrect }];
    setResults(nextResults);

    if (isCorrect) {
      if (rec?.justRemembered) {
        // P5: Ăn mừng ngắn ≤ 1,2s, không dừng lượt dò
        dispatch('word_remembered', { screen: 'notebook', word: current.entry.word });
      } else {
        dispatch('answer_correct', { screen: 'notebook', word: current.entry.word, meaning: current.entry.meaning });
      }
      advanceTimerRef.current = setTimeout(() => goNext(nextResults), 700);
    } else {
      dispatch('answer_wrong', { screen: 'notebook', word: current.entry.word, meaning: current.entry.meaning });
      speakText(current.entry.word);
      setWaitingNext(true);
    }
  };

  // Chạm giữ thẻ tiếng Anh ở kiểu Nghĩa → chọn từ để nghe từ mà không chấm
  const handleOptionPointerDown = (opt) => {
    if (mode !== 'self' || current?.kind !== 'meaning_to_word' || pickedIdx !== null) return;
    longPressedRef.current = false;
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      speakText(opt.word);
    }, 380);
  };

  const handleOptionPointerUpOrLeave = () => {
    clearTimeout(longPressTimerRef.current);
  };

  // ── Chế độ Ba mẹ ôn cùng con (parent) ───────────────────────────────────
  const handleParentToggle = (nextType) => {
    setParentQType(nextType);
    saveParentQuestionType(nextType);
  };

  const handleParentGrade = (isCorrect) => {
    if (busyParent || !current) return;
    setBusyParent(true);

    const rec = onRecordWord(current.entry.word, isCorrect);
    const nextResults = [...results, { entry: current.entry, kind: parentQType, correct: isCorrect }];
    setResults(nextResults);

    if (isCorrect) {
      if (rec?.justRemembered) {
        dispatch('word_remembered', { screen: 'notebook', word: current.entry.word });
      } else {
        dispatch('answer_correct', { screen: 'notebook', word: current.entry.word, meaning: current.entry.meaning });
      }
    } else {
      dispatch('answer_wrong', { screen: 'notebook', word: current.entry.word, meaning: current.entry.meaning });
    }

    // Đọc lại từ khi Chưa đúng (cả 2 kiểu) hoặc sau khi chấm ở kiểu Ba mẹ đọc nghĩa
    const shouldSpeakAfter = !isCorrect || parentQType === 'parent_reads';
    if (shouldSpeakAfter) {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(advanceTimerRef.current);
        goNext(nextResults);
      };
      // Fallback an toàn nếu TTS không phản hồi onEnd
      advanceTimerRef.current = setTimeout(finish, 1800);
      const started = speakText(current.entry.word, { onEnd: finish });
      if (!started) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = setTimeout(finish, 350);
      }
    } else {
      // Đúng ở kiểu pet_reads: 1 chạm chuyển ngay
      goNext(nextResults);
    }
  };

  if (!current) return null;

  const activeSpeech = speech && speech.slot === 'notebook' ? speech : null;
  const isWordRememberedSpeech = activeSpeech?.id?.startsWith('nb.rem.');

  // Nội dung bong bóng của pet
  let bubbleText = '';
  if (isWordRememberedSpeech) {
    bubbleText = activeSpeech.vi;
  } else if (mode === 'self') {
    bubbleText = current.kind === 'listen_to_meaning'
      ? (activeSpeech?.vi || 'Từ này nghĩa là gì?')
      : current.entry.meaning;
  } else {
    bubbleText = parentQType === 'parent_reads'
      ? current.entry.meaning
      : (activeSpeech?.vi || `${petName} vừa đọc từ gì nhỉ?`);
  }

  return (
    <div className="nb-quiz" data-mode={mode}>
      <header className="nb-quiz-header">
        <button type="button" className="nb-icon-btn" onClick={onExit} aria-label="Thoát lượt ôn">✕</button>
        {mode === 'parent' && <span className="nb-quiz-title">Ba mẹ ôn cùng con</span>}
        <span className="nb-quiz-progress">{index + 1}/{total}</span>
      </header>

      <section className={`nb-quiz-stage${mode === 'parent' ? ' nb-quiz-stage--parent' : ''}`}>
        {pet && (
          <PetAvatar
            ref={petRef}
            petId={pet.speciesId}
            stage={(pet.evolution || 0) + 1}
            group={species?.group}
            bond={bondOf(pet.skills)}
            topSkill={topSkillOf(pet.skills)}
            mode="lesson"
            canvasBubble={false}
            fallbackSrc={evo?.image}
            alt={petName}
            className="nb-quiz-avatar"
            imgClassName="nb-quiz-avatar"
          />
        )}

        {bubbleText && (
          <div className={`nb-quiz-bubble${isWordRememberedSpeech ? ' nb-quiz-bubble--celebrate' : ''}`} role="status" aria-live="polite">
            {bubbleText}
          </div>
        )}

        {((mode === 'self' && current.kind === 'listen_to_meaning')
          || (mode === 'parent' && parentQType === 'pet_reads')) && (
          <button
            type="button"
            className="nb-listen-btn"
            onClick={() => speakText(current.entry.word)}
          >
            🔊 Nghe lại
          </button>
        )}
      </section>

      <hr className="nb-quiz-divider" />

      {mode === 'self' ? (
        <>
          <div className="nb-quiz-options">
            {current.options.map((opt, idx) => {
              const isPicked = pickedIdx === idx;
              const showResult = pickedIdx !== null;
              let cls = 'nb-option-card';
              if (showResult && opt.isCorrect) cls += ' is-correct';
              else if (showResult && isPicked && !opt.isCorrect) cls += ' is-wrong-picked';

              const label = current.kind === 'listen_to_meaning' ? opt.meaning : opt.word;
              const showEmoji = current.kind === 'listen_to_meaning'
                && opt.illustration
                && !String(opt.illustration).startsWith('/');

              return (
                <button
                  key={`${opt.word}_${idx}`}
                  type="button"
                  className={cls}
                  disabled={showResult}
                  onPointerDown={() => handleOptionPointerDown(opt)}
                  onPointerUp={handleOptionPointerUpOrLeave}
                  onPointerLeave={handleOptionPointerUpOrLeave}
                  onPointerCancel={handleOptionPointerUpOrLeave}
                  onClick={() => handlePickOption(opt, idx)}
                >
                  {showEmoji && <span className="nb-option-emo" aria-hidden="true">{opt.illustration}</span>}
                  <span>{label}</span>
                </button>
              );
            })}
            {current.kind === 'meaning_to_word' && !waitingNext && (
              <div className="nb-option-hint">Chạm giữ một thẻ để nghe phát âm</div>
            )}
          </div>

          {waitingNext && (
            <div className="nb-next-bar">
              <button type="button" className="nb-primary-btn" style={{ width: '100%' }} onClick={() => goNext(results)}>
                Tiếp
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {index === 0 && (
            <div className="nb-parent-guide">
              <div>
                {parentQType === 'pet_reads'
                  ? `${petName} đọc từ. Con nói nghĩa, ba mẹ bấm Đúng hoặc Chưa đúng.`
                  : `Ba mẹ đọc nghĩa trên bong bóng. Con nói từ tiếng Anh, ba mẹ bấm chấm.`}
              </div>
              <div className="nb-parent-toggle" role="group" aria-label="Cách ba mẹ hỏi">
                <button
                  type="button"
                  className={`nb-toggle-chip${parentQType === 'pet_reads' ? ' is-active' : ''}`}
                  onClick={() => handleParentToggle('pet_reads')}
                >
                  {petName} đọc từ
                </button>
                <button
                  type="button"
                  className={`nb-toggle-chip${parentQType === 'parent_reads' ? ' is-active' : ''}`}
                  onClick={() => handleParentToggle('parent_reads')}
                >
                  Ba mẹ đọc nghĩa
                </button>
              </div>
            </div>
          )}

          <div className="nb-parent-card">
            {parentQType === 'pet_reads' ? (
              <>
                <div className="nb-parent-prompt">{current.entry.word}</div>
                <div className="nb-parent-sep" />
                <div className="nb-parent-answer-label">Đáp án</div>
                <div className="nb-parent-answer">{current.entry.meaning}</div>
              </>
            ) : (
              <>
                <div className="nb-parent-prompt">{current.entry.meaning}</div>
                <div className="nb-parent-sep" />
                <div className="nb-parent-answer-label">Đáp án tiếng Anh</div>
                <div className="nb-parent-answer">{current.entry.word}</div>
              </>
            )}
          </div>

          <div className="nb-parent-actions">
            <button
              type="button"
              className="nb-btn-wrong"
              disabled={busyParent}
              onClick={() => handleParentGrade(false)}
            >
              ✕ Chưa đúng
            </button>
            <button
              type="button"
              className="nb-btn-correct"
              disabled={busyParent}
              onClick={() => handleParentGrade(true)}
            >
              ✓ Đúng
            </button>
          </div>
        </>
      )}
    </div>
  );
}
