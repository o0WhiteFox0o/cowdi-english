import { useState, useEffect, useRef, useCallback } from 'react';
import { speakWord, stopSpeaking } from '../../utils/speech';
import { useAutoSpeak, readAutoSpeak, writeAutoSpeak } from './useAutoSpeak';
import { useUserOptional } from '../../hooks/useUser';
import {
  recordSeen,
  todayDateStr,
  normalizeWordKey,
  isWordRemembered,
  SEEN_REMEMBER_THRESHOLD,
  CORRECT_REMEMBER_THRESHOLD,
} from '../../../shared/notebook-core.js';
import CowdiWordCard from './CowdiWordCard';
import './flashcard.css';

const SWIPE_THRESHOLD = 50;
const DEFAULT_DOT_COLOR = '#D3D1C7';
const DEFAULT_DOT_LABEL = 'Chưa gặp';

/** Dòng trạng thái Sổ tay từ trên mặt sau thẻ (chỉ đọc). null nếu từ chưa có trong sổ. */
export function notebookLineFor(notebook, word) {
  const entry = notebook?.entries?.[normalizeWordKey(word)];
  if (!entry) return null;
  if (isWordRemembered(entry)) return 'Đã nhớ ✓';
  const seen = Math.min(Number(entry.seenCount) || 1, SEEN_REMEMBER_THRESHOLD);
  const correct = Number(entry.correctCount) || 0;
  return `Đã gặp ${seen}/${SEEN_REMEMBER_THRESHOLD}${correct > 0 ? ` · Đúng ${correct}/${CORRECT_REMEMBER_THRESHOLD}` : ''}`;
}

/**
 * Component Flashcard dùng chung cho LessonDetailPage và VocabularyPage.
 * GEMINI-FLASHCARD-QR v1.0 (Phần A) + SDD-FLASHCARD-AUDIO-UX (F1, F4).
 * Hai nút "Chưa nhớ / Nhớ rồi" chỉ đổi thứ tự trong lượt, KHÔNG ghi điểm nhớ vào sổ tay.
 */
export default function Flashcard({
  cards = [],
  ttsRate = 0.85,
  muted = false,
  fallbackIcon = null,
  topicId = null,
  subtopicId = null,
  topicLabel = null,
  nextStepLabel = null,
  onSkipStep = null,
  onComplete = null,
  onEncounter = null,
  onSpeakStart = null,
  onSpeakEnd = null,
  getCardDotInfo = null,
  getNotebookEntry = null,
  activePet = null,
  completeNotice = null,
  onStartReviewOnly = null,
  resetKey = '',
}) {
  const [deck, setDeck] = useState(() => (Array.isArray(cards) ? [...cards] : []));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(() => readAutoSpeak());
  const [manualSpeakingId, setManualSpeakingId] = useState(null);
  const touchStartX = useRef(null);
  const encounteredInSession = useRef(new Set());
  const userCtx = useUserOptional();
  const userData = userCtx?.userData;
  const updateNotebook = userCtx?.updateNotebook;

  // Reset bộ thẻ khi đổi bài / đổi nhóm / đổi chủ đề / danh sách cards thay đổi
  useEffect(() => {
    setDeck(Array.isArray(cards) ? [...cards] : []);
    setIndex(0);
    setFlipped(false);
    setManualSpeakingId(null);
    encounteredInSession.current = new Set();
  }, [resetKey, cards]);

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const card = deck[safeIndex] || null;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === deck.length - 1;

  // F1: Tự đọc khi chuyển thẻ (sau 300ms, 1 lần, không đọc khi lật thẻ)
  const { speaking: autoSpeaking, hint: autoHint } = useAutoSpeak(card?.word || '', {
    enabled: Boolean(card && autoSpeak && !muted),
    rate: ttsRate,
    delay: 300,
    onStart: onSpeakStart,
    onEnd: onSpeakEnd,
  });

  const markEncounterOnce = useCallback((targetCard) => {
    if (!targetCard) return;
    const key = normalizeWordKey(targetCard.word);
    if (!key || encounteredInSession.current.has(key)) return;
    encounteredInSession.current.add(key);
    onEncounter?.(targetCard);
    // Ghi nhận gặp từ trong sổ tay v3.2 (tối đa 1 lần/ngày/từ — recordSeen tự chặn)
    updateNotebook?.((nb) =>
      recordSeen(nb, targetCard.word, todayDateStr(), {
        meaning: targetCard.meaning || '',
        pos: targetCard.pos || targetCard.partOfSpeech || '',
        illustration: targetCard.illustration || '',
        source: 'lesson',
      }).nextState
    );
  }, [onEncounter, updateNotebook]);

  const goTo = useCallback((nextIdx) => {
    if (nextIdx < 0 || nextIdx >= deck.length) return;
    stopSpeaking();
    setManualSpeakingId(null);
    setFlipped(false);
    setIndex(nextIdx);
  }, [deck.length]);

  // Hỗ trợ phím mũi tên trái / phải trên máy tính để chuyển thẻ nhanh
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.key === 'ArrowRight' && !isLast) {
        e.preventDefault();
        goTo(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        goTo(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, safeIndex, isFirst, isLast]);

  const handleFlip = useCallback(() => {
    if (!card) return;
    setFlipped((prev) => {
      if (!prev) markEncounterOnce(card);
      return !prev;
    });
  }, [card, markEncounterOnce]);

  const handlePlayAudio = useCallback((sid, text, rate, lang = 'en-US') => {
    if (!text) return;
    stopSpeaking();
    setManualSpeakingId(sid);
    markEncounterOnce(card);
    Promise.resolve(
      speakWord(text, {
        rate,
        lang,
        onStart: () => {
          setManualSpeakingId(sid);
          onSpeakStart?.();
        },
        onEnd: () => {
          setManualSpeakingId((cur) => (cur === sid ? null : cur));
          onSpeakEnd?.();
        },
      }),
    ).catch(() => {
      setManualSpeakingId((cur) => (cur === sid ? null : cur));
      onSpeakEnd?.();
    });
  }, [card, markEncounterOnce, onSpeakStart, onSpeakEnd]);

  const handleToggleAutoSpeak = () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    writeAutoSpeak(next);
    if (!next) {
      stopSpeaking();
      setManualSpeakingId(null);
      onSpeakEnd?.();
    }
  };

  // "Chưa nhớ": đưa thẻ hiện tại về cuối bộ trong lượt này, sang thẻ kế (không ghi điểm sổ tay)
  const handleNotYet = useCallback(() => {
    if (!card) return;
    stopSpeaking();
    setManualSpeakingId(null);
    setFlipped(false);
    if (deck.length <= 1) return;
    setDeck((prev) => {
      const next = [...prev];
      const [moved] = next.splice(safeIndex, 1);
      if (moved) next.push(moved);
      return next;
    });
  }, [card, deck.length, safeIndex]);

  // "Nhớ rồi": sang thẻ kế (hoặc hoàn thành lượt); không ghi điểm sổ tay
  const handleRemembered = useCallback(() => {
    stopSpeaking();
    setManualSpeakingId(null);
    if (!isLast) {
      setFlipped(false);
      setIndex(safeIndex + 1);
      return;
    }
    onComplete?.();
  }, [isLast, safeIndex, onComplete]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD) {
      e.preventDefault();
      if (dx < 0 && !isLast) goTo(safeIndex + 1);
      else if (dx > 0 && !isFirst) goTo(safeIndex - 1);
    }
  };

  if (!card) return null;

  const wordBtnSpeaking = manualSpeakingId === 'w' || (autoSpeaking && !manualSpeakingId);
  const exampleBtnSpeaking = manualSpeakingId === 'ex';
  const notebookEntry = getNotebookEntry
    ? getNotebookEntry(card)
    : userData?.notebook?.entries?.[normalizeWordKey(card.word)] || null;
  const resolvedActivePet = activePet || (userData?.activePet
    ? { petId: userData.activePet, stage: userData.petStage || 1 }
    : null);

  return (
    <div className="fc-root">
      <div className="fc-topbar-nav">
        <button
          type="button"
          className="fc-nav-arrow"
          aria-label="Thẻ trước"
          title="Thẻ trước (←)"
          disabled={isFirst}
          onClick={() => goTo(safeIndex - 1)}
        >
          ‹
        </button>
        <div className="fc-counter" aria-live="polite">
          {safeIndex + 1} / {deck.length}
        </div>
        <button
          type="button"
          className="fc-nav-arrow"
          aria-label="Thẻ tiếp theo"
          title="Thẻ tiếp theo (→)"
          disabled={isLast}
          onClick={() => goTo(safeIndex + 1)}
        >
          ›
        </button>
      </div>

      <CowdiWordCard
        card={card}
        flipped={flipped}
        onFlip={handleFlip}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onSpeakWord={() => handlePlayAudio('w', card.word, ttsRate, 'en-US')}
        onSpeakExample={(_, exText) => handlePlayAudio('ex', exText, ttsRate, 'en-US')}
        wordSpeaking={wordBtnSpeaking}
        exampleSpeaking={exampleBtnSpeaking}
        autoHint={autoHint}
        fallbackIcon={fallbackIcon}
        topicId={topicId}
        subtopicId={subtopicId}
        topicLabel={topicLabel}
        notebookEntry={notebookEntry}
        activePet={resolvedActivePet}
      />

      {/* Khu vực hành động dưới thẻ (56px, không nhảy layout) */}
      <div className="fc-action-slot">
        {flipped ? (
          <div className="fc-selfcheck-row">
            <button
              type="button"
              className="fc-btn fc-btn--again"
              onClick={handleNotYet}
            >
              Chưa nhớ
            </button>
            <button
              type="button"
              className="fc-btn fc-btn--known"
              onClick={handleRemembered}
            >
              {isLast && nextStepLabel ? 'Nhớ rồi →' : 'Nhớ rồi'}
            </button>
          </div>
        ) : (
          <p className="fc-guess-prompt">Bé đoán nghĩa, rồi chạm thẻ để lật</p>
        )}
      </div>

      {/* Chấm tiến độ nhỏ gọn */}
      {deck.length > 1 && deck.length <= 24 && (
        <div className="fc-dots" role="tablist" aria-label="Tiến độ bộ thẻ">
          {deck.map((item, i) => {
            const info = getCardDotInfo?.(item) || {
              color: DEFAULT_DOT_COLOR,
              label: DEFAULT_DOT_LABEL,
              maybeForgotten: false,
            };
            const dotLabel = `Thẻ ${i + 1}: ${info.label}${info.maybeForgotten ? ', lâu chưa gặp' : ''}`;
            return (
              <button
                key={item.word ? `${item.word}-${i}` : i}
                type="button"
                className={`fc-dot${i === safeIndex ? ' is-current' : ''}${info.maybeForgotten ? ' is-forgotten' : ''}`}
                style={{ backgroundColor: info.color }}
                aria-label={dotLabel}
                aria-current={i === safeIndex ? 'true' : undefined}
                title={dotLabel}
                onClick={() => goTo(i)}
              />
            );
          })}
        </div>
      )}

      {/* Hàng tiện ích gọn: Tự đọc + Bỏ qua */}
      <div className="fc-util-row">
        <button
          type="button"
          className={`fc-auto-toggle${autoSpeak ? '' : ' is-off'}`}
          aria-pressed={autoSpeak}
          onClick={handleToggleAutoSpeak}
        >
          🔁 Tự đọc: {autoSpeak ? 'Bật' : 'Tắt'}
        </button>
        {nextStepLabel && onSkipStep && (
          <button
            type="button"
            className={`fc-skip-btn${isLast ? ' is-hidden' : ''}`}
            aria-hidden={isLast}
            tabIndex={isLast ? -1 : 0}
            onClick={() => {
              stopSpeaking();
              setManualSpeakingId(null);
              onSkipStep();
            }}
          >
            Bỏ qua → {nextStepLabel}
          </button>
        )}
      </div>

      {completeNotice && (
        <div className="fc-complete-banner" role="status">
          <span>{completeNotice.text}</span>
          {completeNotice.reviewCount > 0 && onStartReviewOnly && (
            <button
              type="button"
              className="fc-review-link"
              onClick={onStartReviewOnly}
            >
              Ôn {completeNotice.reviewCount} từ này
            </button>
          )}
        </div>
      )}
    </div>
  );
}
