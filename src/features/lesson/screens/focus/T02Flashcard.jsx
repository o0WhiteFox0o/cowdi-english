import { useState, useEffect, useRef, useCallback } from 'react';
import Flashcard from '../../../../components/learn/Flashcard';
import {
  orderCards,
  wordStatus as getWordMemoryStatus,
  isMaybeForgotten,
  WORD_STATUS_UI,
  getWordId,
} from '../../../vocab/wordProgress';

/**
 * T-02 Flashcard (Màn 1 — mức Tập trung).
 * Bọc component Flashcard v1.4 sẵn có, bỏ tab Nhóm và nút Hoàn thành thừa.
 */
export default function T02Flashcard({ lesson, rules, onEvent, onDone, muted, extra }) {
  const startRef = useRef(Date.now());
  const seenRef = useRef(new Set());
  const wordProgress = extra?.wordProgress || {};
  const ttsRate = rules?.ttsRate ?? 0.85;

  // A6: Xếp thứ tự bộ thẻ MỘT LẦN khi vào màn (không xếp lại giữa chừng khi wordProgress đổi)
  const [cards, setCards] = useState(() => {
    const vocab = lesson?.vocabulary || [];
    return vocab.length ? orderCards(vocab, wordProgress, rules) : [];
  });
  const prevLessonIdRef = useRef(lesson?.id);
  useEffect(() => {
    if (prevLessonIdRef.current !== lesson?.id) {
      prevLessonIdRef.current = lesson?.id;
      const vocab = lesson?.vocabulary || [];
      setCards(vocab.length ? orderCards(vocab, wordProgress, rules) : []);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id]);

  const handleEncounter = useCallback((cardObj) => {
    const wid = getWordId(cardObj);
    if (!seenRef.current.has(wid)) {
      seenRef.current.add(wid);
      onEvent?.('item_shown', {
        itemId: wid,
        wordIds: [wid],
        word: cardObj?.word,
        meaning: cardObj?.meaning,
      });
    }
  }, [onEvent]);

  const getDotInfo = useCallback((cardObj) => {
    const wid = getWordId(cardObj);
    const p = wordProgress[wid];
    const st = getWordMemoryStatus(p, rules);
    const ui = WORD_STATUS_UI[st] || WORD_STATUS_UI.new;
    return {
      status: st,
      color: ui.dot,
      label: ui.label,
      maybeForgotten: isMaybeForgotten(p, rules),
    };
  }, [wordProgress, rules]);

  return (
    <div className="d-flex flex-column align-items-center">
      <Flashcard
        cards={cards}
        ttsRate={ttsRate}
        muted={muted}
        fallbackIcon={lesson?.icon}
        nextStepLabel={null}
        onSkipStep={null}
        onEncounter={handleEncounter}
        getCardDotInfo={getDotInfo}
        onComplete={() => {
          onDone?.({
            code: 'T-02',
            slot: 'intro',
            total: cards.length,
            firstTryCorrect: cards.length,
            durationMs: Date.now() - startRef.current,
          });
        }}
        resetKey={`t02-${lesson?.id || 'x'}`}
      />
    </div>
  );
}
