import { useEffect, useCallback } from 'react';
import Icon from '../Icon';
import PictureVisual from './PictureVisual';
import { getQuestionStimulus, formatWrongPetFeedback } from './pictureQuestionGuard';
import { speakWord, stopSpeaking } from '../../utils/speech';
import './picture-question.css';

/**
 * PictureQuestionCard — Component câu hỏi dùng chung cho:
 * 1. Kiểm tra Unit nhóm Mới học (LearningPathPage)
 * 2. PictureLesson bước 4 (Mẫu câu) & bước 6 (Thử thách)
 * 3. F-06 Boss biến thể `picture`
 *
 * Hỗ trợ đủ 3 dạng nhóm Mới học: `listen-pick-image`, `image-pick-word`, `pattern-fill`.
 * Tuân thủ P0.1, P0.2, D6:
 * - Hình stimulus >= 120px ở Kiểm tra Unit / Thử thách (tùy chỉnh `visualSize`, >= 96px ở F-06).
 * - Tối đa 3 lựa chọn; `listen-pick-image` vẽ HÌNH từ `choiceWords`, tự phát âm + nút 🔁.
 * - Phản hồi sai: 1 dòng pet "Đây là **frog** — con ếch", tự đọc từ đích, tô xanh đáp án đúng tại chỗ, nút "Tiếp →" ở action bar (không đè Stage).
 */
export default function PictureQuestionCard({
  question,
  picked = null,
  onPick,
  onNext,
  nextLabel = 'Tiếp →',
  visualSize = 120,
  compact = false,
  ttsRate = 0.8,
  muted = false,
  autoPlayAudio = true,
  showWrongActionBar = true,
  petAvatarSrc = '/assets/images/logo/MiniLogoCowdi.svg',
}) {
  const q = question;
  const st = getQuestionStimulus(q);
  const kind = q?.kind || q?.type || '';
  const isListenImage = kind === 'listen-pick-image';
  const isPatternFill = kind === 'pattern-fill';
  const hasAnswered = picked !== null && picked !== undefined;
  const isWrong = hasAnswered && picked !== q?.correct;

  const playAudio = useCallback((text, audioUrl = null) => {
    if (muted) return;
    if (audioUrl && typeof Audio !== 'undefined') {
      try {
        const a = new Audio(audioUrl);
        a.play().catch(() => {
          if (text) speakWord(text, { rate: ttsRate, lang: 'en-US' }).catch(() => {});
        });
        return;
      } catch { /* fallback */ }
    }
    if (text) {
      speakWord(text, { rate: ttsRate, lang: 'en-US' }).catch(() => {});
    }
  }, [muted, ttsRate]);

  // Tự phát âm khi hiện câu nghe (listen-pick-image)
  useEffect(() => {
    if (!q || !autoPlayAudio || muted) return undefined;
    if (!isListenImage) return undefined;
    if (!st.audioText && !st.audioUrl) return undefined;
    const t = setTimeout(() => playAudio(st.audioText, st.audioUrl), 220);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [q, isListenImage, st.audioText, st.audioUrl, autoPlayAudio, muted, playAudio]);

  // Khi trả lời sai: tự đọc lại từ đích (P0.1.4)
  useEffect(() => {
    if (!q || !isWrong || muted) return undefined;
    const fb = formatWrongPetFeedback(q);
    if (!fb.speakText) return undefined;
    const t = setTimeout(() => {
      playAudio(fb.speakText, q?.promptWord?.audio || null);
    }, 260);
    return () => clearTimeout(t);
  }, [q, isWrong, muted, playAudio]);

  if (!q) return null;

  const options = Array.isArray(q.options) ? q.options : [];
  const choiceWords = Array.isArray(q.choiceWords) ? q.choiceWords : [];
  const wrongFeedback = isWrong ? formatWrongPetFeedback(q) : null;

  const filledPatternEn = isPatternFill && q.patternEn
    ? q.patternEn.replace('___', hasAnswered ? (q.promptWord?.word || options[q.correct] || '___') : '___')
    : q.question;

  return (
    <div className={`pic-q-wrap${compact ? ' is-compact' : ''}`}>
      {/* Thẻ kích thích (hình / âm thanh / câu mẫu) */}
      <div className="pic-q-stage">
        {!isListenImage && (
          <div className="pic-q-visual-box" data-testid="picture-stimulus">
            <PictureVisual wordObj={q.promptWord} stimulus={st} size={visualSize} />
          </div>
        )}

        {isPatternFill ? (
          <div className="pic-q-prompt-block">
            <div className="pic-q-pattern-en">{filledPatternEn}</div>
            {q.patternVi && <div className="pic-q-pattern-vi">{q.patternVi}</div>}
          </div>
        ) : (
          <div className="pic-q-prompt-block">
            <div className="pic-q-prompt-text">{q.question}</div>
            {isListenImage && (st.audioText || st.audioUrl) && (
              <button
                type="button"
                className="btn btn-cowdi-primary pic-q-replay-btn"
                onClick={() => playAudio(st.audioText, st.audioUrl)}
                aria-label="Nghe lại từ"
              >
                <span aria-hidden="true">🔁</span>
                <Icon name="sound" size={20} />
                <span>Nghe lại</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lưới lựa chọn (tối đa 3 lựa chọn cho Starter) */}
      <div
        className={`pic-q-options${isListenImage ? ' is-image-grid' : ' is-word-grid'}${options.length === 3 ? ' has-three' : ''}`}
        role="group"
        aria-label="Các lựa chọn"
      >
        {options.map((opt, idx) => {
          const isCorrectOpt = idx === q.correct;
          const isPickedOpt = picked === idx;
          let stateCls = '';
          if (hasAnswered) {
            if (isCorrectOpt) stateCls = ' is-correct';
            else if (isPickedOpt) stateCls = ' is-wrong';
            else stateCls = ' is-dim';
          }
          const cw = choiceWords[idx];
          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnswered}
              className={`pic-q-opt${stateCls}`}
              onClick={() => onPick?.(idx)}
            >
              {isListenImage && cw ? (
                <div className="pic-q-opt-visual">
                  <PictureVisual wordObj={cw} size={compact ? 56 : 72} />
                </div>
              ) : (
                <span className="pic-q-opt-word">{opt}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Thanh hành động phản hồi sai (nằm trong grid row auto, không đè lựa chọn) */}
      {showWrongActionBar && isWrong && wrongFeedback && (
        <div className="pic-q-action-bar is-wrong fade-in" role="status" aria-live="polite">
          <div className="pic-q-pet-feedback">
            <img src={petAvatarSrc} alt="" className="pic-q-pet-ico" />
            <span className="pic-q-pet-line">
              {wrongFeedback.prefix}
              <strong>{wrongFeedback.word}</strong>
              {wrongFeedback.meaning ? ` — ${wrongFeedback.meaning}` : ''}
            </span>
          </div>
          {typeof onNext === 'function' && (
            <button
              type="button"
              className="btn btn-cowdi-primary pic-q-next-btn"
              onClick={onNext}
            >
              {nextLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
