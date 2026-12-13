// src/features/notebook/WordDetailSheet.jsx — Thẻ từ v5.0 (§3.2, theo bản vẽ design/TheTu.dc.html)
import { useEffect, useRef, useState } from 'react';
import {
  SEEN_REMEMBER_THRESHOLD,
  isWordMayForget,
  isWordRemembered,
  normalizeWordKey,
} from '../../../shared/notebook-core.js';
import { speakWord, stopSpeaking } from '../../utils/speech';
import { getWordImage } from './wordImage';
import { getWordDetail } from './wordDetail';

function formatDayMonth(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateStr;
  return `${m[3]}/${m[2]}`;
}

function renderBoldWordSentence(sentence, word) {
  if (!sentence || !word) return sentence;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${escaped})`, 'ig');
  const parts = sentence.split(re);
  return parts.map((part, idx) =>
    part.toLowerCase() === word.toLowerCase()
      ? <strong key={idx}>{part}</strong>
      : <span key={idx}>{part}</span>
  );
}

export default function WordDetailSheet({
  entry,
  groupItems = [],
  petName = 'Cowdi',
  savedWebWords = [],
  bookPages = [],
  wordMap = null,
  onSelectEntry,
  onPracticeOne,
  onDeleteWebWord,
  onClose,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const touchStartX = useRef(null);

  const key = entry ? normalizeWordKey(entry.word) : '';
  const currentIdx = groupItems.findIndex((it) => normalizeWordKey(it?.word) === key);

  useEffect(() => {
    setMoreOpen(false);
    setImgFailed(false);
  }, [key]);

  useEffect(() => {
    if (!entry) return undefined;
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape') {
        stopSpeaking();
        onClose?.();
      } else if (ev.key === 'ArrowLeft' && currentIdx > 0) {
        stopSpeaking();
        onSelectEntry?.(groupItems[currentIdx - 1]);
      } else if (ev.key === 'ArrowRight' && currentIdx >= 0 && currentIdx < groupItems.length - 1) {
        stopSpeaking();
        onSelectEntry?.(groupItems[currentIdx + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, currentIdx, groupItems, onSelectEntry, onClose]);

  if (!entry) return null;

  const detail = getWordDetail(key, {
    savedWeb: savedWebWords,
    bookPages,
    entry,
    wordMap,
  });
  const img = getWordImage(key, { wordMap, size: 'lg' });
  const mayForget = isWordMayForget(entry);
  const remembered = isWordRemembered(entry);

  // Nguồn gần nhất (chỉ lấy 1 theo §3.2)
  let sourceText = '';
  if (detail.book?.title) sourceText = `Trong sách ${detail.book.title}`;
  else if (detail.lessons[0]?.title) sourceText = `Bài ${detail.lessons[0].title}`;
  else if (detail.web?.domain) sourceText = `Từ ${detail.web.domain}`;

  let statusText = '';
  if (mayForget) {
    const dm = formatDayMonth(entry.lastQuizDay || entry.lastSeenDay);
    statusText = `Lượt ôn ${dm || 'gần nhất'} bạn chọn chưa đúng.${sourceText ? ` ${sourceText}.` : ''}`;
  } else if (remembered) {
    const dm = formatDayMonth(entry.rememberedAt || entry.lastSeenDay);
    statusText = `Đã nhớ từ ${dm || 'hôm nay'}.${sourceText ? ` ${sourceText}.` : ''}`;
  } else {
    statusText = `Gặp ${Math.min(entry.seenCount || 1, SEEN_REMEMBER_THRESHOLD)}/${SEEN_REMEMBER_THRESHOLD} ngày.${sourceText ? ` ${sourceText}.` : ''}`;
  }

  const firstExample = detail.examples[0] || null;
  const hasMoreInfo =
    detail.altMeanings.length > 0
    || Boolean(detail.memoryTip)
    || detail.related.length > 0
    || detail.lessons.length > 0
    || Boolean(detail.web?.detail)
    || Boolean(detail.web);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 48) return;
    if (dx > 0 && currentIdx > 0) {
      stopSpeaking();
      onSelectEntry?.(groupItems[currentIdx - 1]);
    } else if (dx < 0 && currentIdx >= 0 && currentIdx < groupItems.length - 1) {
      stopSpeaking();
      onSelectEntry?.(groupItems[currentIdx + 1]);
    }
  };

  return (
    <div
      className="nb5-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Thẻ từ ${detail.word}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopSpeaking();
          onClose?.();
        }
      }}
    >
      <div
        className="nb5-sheet"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="nb5-sheet-handle" aria-hidden="true" />
        <button
          type="button"
          className="nb5-sheet-close"
          aria-label="Đóng"
          onClick={() => {
            stopSpeaking();
            onClose?.();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#46603e" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className={`nb5-sheet-art${mayForget ? ' is-forget' : ''}`}>
          {img.kind !== 'letter' && img.src && !imgFailed ? (
            <img
              src={img.src}
              alt={detail.meaning || detail.word}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="nb5-sheet-letter" aria-hidden="true">
              {img.letter || detail.word.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div className="nb5-sheet-head">
          <h2 className="nb5-sheet-word">{detail.word}</h2>
          {detail.phonetic && <div className="nb5-sheet-ipa">{detail.phonetic}</div>}
          <div className="nb5-sheet-meaning">
            {detail.meaning || 'Chưa có nghĩa trong Cowdi'}
          </div>
        </div>

        <div className="nb5-sheet-audio">
          <button
            type="button"
            className="nb5-audio-btn"
            onClick={() => speakWord(detail.word, 0.9)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 10v4h4l5 4V6L8 10z" />
              <path d="M16 9a4 4 0 0 1 0 6" />
            </svg>
            <span>Nghe</span>
          </button>
          <button
            type="button"
            className="nb5-audio-btn"
            onClick={() => speakWord(detail.word, 0.6)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v4l3 2" />
            </svg>
            <span>Chậm</span>
          </button>
        </div>

        {firstExample && (
          <div className="nb5-sheet-example">
            <div className="nb5-sheet-example-en">
              “{renderBoldWordSentence(firstExample.en, detail.word)}”
            </div>
            {firstExample.vi && (
              <div className="nb5-sheet-example-vi">{firstExample.vi}</div>
            )}
          </div>
        )}

        <div className={`nb5-sheet-status${mayForget ? ' is-forget' : remembered ? ' is-done' : ''}`}>
          {mayForget && <span className="nb5-status-dot" aria-hidden="true" />}
          <span>
            {mayForget && <strong>Có thể quên · </strong>}
            {statusText}
          </span>
        </div>

        <button
          type="button"
          className="nb5-sheet-cta"
          onClick={() => {
            stopSpeaking();
            onPracticeOne?.(entry);
          }}
        >
          Ôn từ này cùng {petName}
        </button>

        {hasMoreInfo && (
          <div className="nb5-sheet-more-wrap">
            <button
              type="button"
              className="nb5-sheet-more-btn"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              {moreOpen ? 'Thu gọn' : 'Xem thêm'}
            </button>

            {moreOpen && (
              <div className="nb5-sheet-more-body">
                {detail.altMeanings.length > 0 && (
                  <div className="nb5-more-row">
                    <div className="nb5-more-label">Nghĩa khác</div>
                    <div>{detail.altMeanings.join(' · ')}</div>
                  </div>
                )}
                {detail.memoryTip && (
                  <div className="nb5-more-row">
                    <div className="nb5-more-label">Mẹo nhớ</div>
                    <div>{detail.memoryTip}</div>
                  </div>
                )}
                {detail.related.length > 0 && (
                  <div className="nb5-more-row">
                    <div className="nb5-more-label">Từ liên quan</div>
                    <div>{detail.related.join(', ')}</div>
                  </div>
                )}
                {detail.lessons.length > 0 && (
                  <div className="nb5-more-row">
                    <div className="nb5-more-label">Bài học có từ này</div>
                    <div>{detail.lessons.map((l) => l.title).join(' · ')}</div>
                  </div>
                )}
                {(detail.web?.detail?.defs?.length > 0 || detail.web?.detail?.alt?.length > 0) && (
                  <div className="nb5-more-row">
                    <div className="nb5-more-label">Nghĩa tham khảo</div>
                    {detail.web.detail.alt?.length > 0 && (
                      <div>{detail.web.detail.alt.join(' · ')}</div>
                    )}
                    {(detail.web.detail.defs || []).map((d, i) => (
                      <div key={i}>
                        {d.pos ? `(${d.pos}) ` : ''}{d.vi}
                        {d.example ? ` — ${d.example}` : ''}
                      </div>
                    ))}
                  </div>
                )}
                {detail.web && typeof onDeleteWebWord === 'function' && (
                  <button
                    type="button"
                    className="nb5-delete-web-btn"
                    onClick={() => onDeleteWebWord(detail.word)}
                  >
                    Xoá khỏi sổ
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
