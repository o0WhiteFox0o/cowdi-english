// src/components/learn/CowdiWordCard.jsx — Thẻ từ Cowdi khổ A6 (105:148) dùng chung cho Phần A & Phần B (/w/:key)
import { useState, useEffect, useRef } from 'react';
import Icon from '../Icon';
import { PetAvatar } from '../../pet-rig/PetAvatar';
import { COWDI_IMAGES } from '../../data/pets';
import { resolveWordImage, resolveWordCardArt } from '../../utils/imageOverrides';
import { resolveCardTopicStyle } from '../../data/config/cardTopics';
import { toCardKey } from '../../../shared/card-key.js';
import cardKeys from '../../../shared/card-keys.json';
import { CORRECT_REMEMBER_THRESHOLD, SEEN_REMEMBER_THRESHOLD, isWordRemembered } from '../../../shared/notebook-core.js';
import './flashcard.css';

/**
 * Thẻ từ Cowdi 2 mặt tỉ lệ 105:148 (khổ A6).
 * Mặt trước: chip chủ đề + nút loa (≥44px), hình minh họa lớn (không có nhân vật Cowdi), từ tự co, "Cowdi English".
 * Mặt sau: từ + hình nhỏ, phiên âm · từ loại, nghĩa (#B4600E), Cowdi nói câu ví dụ + nút nghe câu, trạng thái sổ tay (chỉ đọc).
 */
export default function CowdiWordCard({
  card,
  flipped = false,
  onFlip = null,
  onTouchStart = null,
  onTouchEnd = null,
  onSpeakWord = null,
  onSpeakExample = null,
  wordSpeaking = false,
  exampleSpeaking = false,
  autoHint = false,
  fallbackIcon = null,
  topicId = null,
  subtopicId = null,
  topicLabel = null,
  notebookEntry = null,
  activePet = null,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [, setMediaVersion] = useState(0);
  const petRef = useRef(null);

  useEffect(() => {
    const onMediaChange = () => setMediaVersion((v) => v + 1);
    window.addEventListener('cowdi-image-override-changed', onMediaChange);
    return () => window.removeEventListener('cowdi-image-override-changed', onMediaChange);
  }, []);

  const wordText = String(card?.word || '').trim();
  const key = card?.cardKey || toCardKey(wordText);
  const keyMeta = key ? cardKeys[key] : null;

  // Ưu tiên ảnh truyền trực tiếp -> Admin override -> ảnh thẻ tĩnh WebP 2 cỡ (/cards/)
  const art = resolveWordCardArt(wordText);
  const overrideOrDirect = card?.image || card?.img || resolveWordImage(wordText);
  const useResponsiveArt = Boolean(art && (!overrideOrDirect || overrideOrDirect === art.src));
  const cardImgSrc = useResponsiveArt ? art.src : overrideOrDirect;

  useEffect(() => {
    setImgFailed(false);
  }, [wordText, cardImgSrc]);

  // Kích hoạt hoạt ảnh miệng nói trên PetAvatar khi đang đọc ví dụ
  useEffect(() => {
    if (exampleSpeaking) {
      petRef.current?.emit?.('speak');
    }
  }, [exampleSpeaking]);

  if (!card) return null;

  const resolvedTopic = resolveCardTopicStyle({
    topicId: topicId || card.topic || keyMeta?.topic,
    subtopicId: subtopicId || card.subtopic || keyMeta?.subtopic,
    topicLabel: topicLabel || card.topicLabel,
  });

  // Chuẩn hoá ví dụ chính
  const examples = Array.isArray(card.examples) && card.examples.length > 0
    ? card.examples
    : card.example
      ? [{ en: card.example, vi: card.exampleVi || '' }]
      : [];
  const primaryEx = examples[0] || null;
  const illus = card.illustration || fallbackIcon;

  // Chữ tự co theo độ dài từ (spec §2.3)
  const chars = Math.max(wordText.length, 3);
  const isMultiline = wordText.includes(' ') && wordText.length > 11;

  // Trạng thái sổ tay theo công thức v5.0 (chỉ đọc, ẩn nếu chưa có trong sổ)
  const hasNotebook = Boolean(notebookEntry && typeof notebookEntry === 'object');
  const isMastered = isWordRemembered(notebookEntry) || Boolean(notebookEntry?.mastered || notebookEntry?.status === 'mastered');
  const seenCount = notebookEntry?.seenCount ?? 0;
  const correctCount = notebookEntry?.correctCount ?? 0;

  const petId = activePet?.petId || activePet?.id || 'cowdi';
  const petStage = activePet?.stage || 1;
  const petFallback = activePet?.fallbackSrc || COWDI_IMAGES.baby;

  return (
    <div
      className="fc-card-shell"
      style={{ '--card-accent': resolvedTopic.color }}
      role="button"
      tabIndex={0}
      aria-label={
        flipped
          ? `Mặt sau thẻ ${wordText}, chạm để lật lại`
          : `Thẻ từ ${wordText}, chạm để lật`
      }
      onClick={() => onFlip?.()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFlip?.();
        }
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className={`fc-card-inner${flipped ? ' is-flipped' : ''}`}>
        {/* ── MẶT TRƯỚC: không có nhân vật Cowdi, không có nghĩa tiếng Việt ── */}
        <div className="fc-face fc-face--front">
          <div className="fc-paper fc-paper--front">
            <div className="fc-front-top">
              <span className="fc-topic-chip">{resolvedTopic.label}</span>
              <button
                type="button"
                className={`fc-audio-btn fc-audio-btn--front${wordSpeaking ? ' is-speaking' : ''}${autoHint ? ' is-hint' : ''}`}
                aria-label={`Nghe phát âm từ ${wordText}`}
                title="Nghe phát âm"
                onClick={(e) => {
                  e.stopPropagation();
                  onSpeakWord?.(e);
                }}
              >
                <Icon name="sound" size={18} />
              </button>
            </div>

            <div className="fc-art-stage">
              {cardImgSrc && !imgFailed ? (
                <img
                  src={cardImgSrc}
                  srcSet={useResponsiveArt ? art.srcSet : undefined}
                  sizes={useResponsiveArt ? '(max-width: 480px) 300px, 480px' : undefined}
                  alt={wordText}
                  className="fc-art-img"
                  loading="eager"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="fc-art-monogram" aria-hidden="true">
                  {wordText.charAt(0).toUpperCase() || '?'}
                </div>
              )}
            </div>

            <div className="fc-front-bottom">
              <h2
                className={`fc-word${isMultiline ? ' is-multiline' : ''}`}
                style={{ '--chars': chars }}
              >
                {wordText}
              </h2>
              <span className="fc-brand-foot">Cowdi English</span>
            </div>
          </div>
        </div>

        {/* ── MẶT SAU: từ + hình nhỏ, phiên âm, nghĩa cam đậm, Cowdi nói câu ví dụ ── */}
        <div className="fc-face fc-face--back">
          <div className="fc-paper fc-paper--back">
            <div className="fc-back-head">
              <div className="fc-back-title-col">
                <div
                  className={`fc-back-word${isMultiline ? ' is-multiline' : ''}`}
                  style={{ '--chars': chars }}
                >
                  {wordText}
                </div>
                {(card.phonetic || card.pos || card.partOfSpeech) && (
                  <div className="fc-back-meta">
                    {card.phonetic && <span className="fc-phonetic">{card.phonetic}</span>}
                    {card.phonetic && (card.pos || card.partOfSpeech) && (
                      <span className="fc-meta-dot" aria-hidden="true">·</span>
                    )}
                    {(card.pos || card.partOfSpeech) && (
                      <span className="fc-pos">{card.pos || card.partOfSpeech}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="fc-back-thumb">
                {cardImgSrc && !imgFailed ? (
                  <img
                    src={useResponsiveArt ? art.sm : cardImgSrc}
                    alt=""
                    aria-hidden="true"
                    className="fc-back-thumb-img"
                    loading="lazy"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <span className="fc-back-monogram" aria-hidden="true">
                    {wordText.charAt(0).toUpperCase() || '?'}
                  </span>
                )}
              </div>
            </div>

            {card.meaning && <h3 className="fc-meaning">{card.meaning}</h3>}

            {primaryEx && primaryEx.en && (
              <div className="fc-cowdi-example">
                <div className="fc-cowdi-row">
                  <div className="fc-cowdi-avatar" aria-hidden="true">
                    <PetAvatar
                      ref={petRef}
                      petId={petId}
                      stage={petStage}
                      fallbackSrc={petFallback}
                      alt="Cowdi"
                      className="fc-pet-avatar"
                      canvasBubble={false}
                    />
                  </div>
                  <div className="fc-speech-bubble">
                    <div className="fc-example-en">{primaryEx.en}</div>
                    {primaryEx.vi && <div className="fc-example-vi">{primaryEx.vi}</div>}
                  </div>
                </div>
                <button
                  type="button"
                  className={`fc-example-audio-btn${exampleSpeaking ? ' is-speaking' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSpeakExample?.(e, primaryEx.en);
                  }}
                >
                  <Icon name="sound" size={16} />
                  <span>Nghe Cowdi đọc câu</span>
                </button>
              </div>
            )}

            {hasNotebook && (
              <div className="fc-notebook-foot" aria-label="Trạng thái sổ tay">
                {isMastered ? (
                  <span className="fc-nb-mastered">Đã nhớ ✓</span>
                ) : (
                  <>
                    <span>Đã gặp {seenCount}/{SEEN_REMEMBER_THRESHOLD}</span>
                    <span>Đúng {correctCount}/{CORRECT_REMEMBER_THRESHOLD}</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
