import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import PictureVisual from '../../../../components/learn/PictureVisual';
import { isPictureLesson } from '../pictureAdapter';
import { areVisuallyAmbiguous } from '../../../../../shared/question-rules';
import { speakWord, stopSpeaking as cancelSpeech } from '../../../../utils/speech';
import { getWordId } from '../../../vocab/wordProgress';
import { getScreenTitle } from '../../../../../shared/screen-scenarios';
import { createRng } from '../seededRandom';
import FriendlyFrame from './FriendlyFrame';
import ScreenActionModal from '../ScreenActionModal';
import {
  createMemoryDeck,
  initMemoryState,
  flipMemoryCard,
  clearMemoryMismatch,
  summarizeMemoryState,
} from './f08Logic';

const TARGET_PAIRS = 6;
const PICTURE_MAX_PAIRS = 4;

/**
 * F-08 Lật cặp đồng cỏ (slot 'read' — PHASE3 §2 F-08 + P1.2 picture variant).
 * - Chuẩn: 6 cặp (12 thẻ, lưới 3×4) EN ↔ nghĩa VI.
 * - Biến thể `picture`: tối đa 4 cặp (8 thẻ, lưới 2×4) EN ↔ hình minh hoạ cho 360×640.
 */
export default function F08MemoryPairs({
  lesson,
  variant = null,
  rules,
  seed = 1,
  muted = false,
  play,
  onEvent,
  onDone,
  extra = {},
}) {
  const isPicture = variant === 'picture' || isPictureLesson(lesson);
  const startTimeRef = useRef(Date.now());
  const defaultRate = rules?.ttsRate || 0.85;
  const mismatchTimerRef = useRef(null);
  const doneCalledRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const initialCards = useMemo(() => {
    const rng = createRng(seed + 808);
    const vocab = (lesson?.vocabulary || []).filter((v) => v?.word && v?.meaning);
    const guest = isPicture ? null : ((extra.guestWords || [])[0] || null);

    const shuffledVocab = [...vocab];
    for (let i = shuffledVocab.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffledVocab[i], shuffledVocab[j]] = [shuffledVocab[j], shuffledVocab[i]];
    }

    const maxPairs = isPicture ? PICTURE_MAX_PAIRS : TARGET_PAIRS;
    const pickedVocab = [];
    for (const v of shuffledVocab) {
      if (pickedVocab.length >= (guest ? maxPairs - 1 : maxPairs)) break;
      if (isPicture && pickedVocab.some((chosen) => areVisuallyAmbiguous(chosen, v))) continue;
      pickedVocab.push(v);
    }

    const pairs = pickedVocab.map((v, idx) => ({
      pairId: `l-${idx}-${getWordId(v)}`,
      wordId: getWordId(v),
      word: v.word,
      meaning: v.meaning,
      image: v.image || null,
      emoji: v.emoji || v.illustration || null,
      swatch: v.swatch || null,
      audio: v.audio || null,
      isGuest: false,
    }));
    if (guest && pairs.length < maxPairs) {
      pairs.push({
        pairId: `g-0-${getWordId(guest)}`,
        wordId: getWordId(guest),
        word: guest.word,
        meaning: guest.meaning,
        image: guest.image || null,
        emoji: guest.emoji || guest.illustration || null,
        swatch: guest.swatch || null,
        audio: guest.audio || null,
        isGuest: true,
      });
    }
    return createMemoryDeck(pairs, rng, { pictureMode: isPicture });
  }, [lesson?.vocabulary, extra.guestWords, seed, isPicture]);

  const totalPairs = Math.floor(initialCards.length / 2);
  const [mem, setMem] = useState(() => initMemoryState(initialCards));
  const [completedOpen, setCompletedOpen] = useState(false);
  const [petText, setPetText] = useState(
    isPicture
      ? `Ghép đủ ${totalPairs} cặp chữ với đúng hình để qua màn nhé!`
      : `Ghép đủ ${totalPairs} cặp từ tiếng Anh với nghĩa để qua màn nhé!`
  );
  const [petTone, setPetTone] = useState('neutral');

  const allMatched = totalPairs > 0 && mem.matchedPairIds.length >= totalPairs;

  useEffect(() => () => {
    clearTimeout(mismatchTimerRef.current);
    cancelSpeech();
  }, []);

  const finishScreen = useCallback((finalState) => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    clearTimeout(mismatchTimerRef.current);
    cancelSpeech();
    const summary = summarizeMemoryState(finalState);
    onDoneRef.current?.({
      code: 'F-08',
      slot: 'read',
      total: summary.total,
      firstTryCorrect: summary.firstTryCorrect,
      guestTotal: summary.guestTotal,
      guestCorrect: summary.guestCorrect,
      durationMs: Date.now() - startTimeRef.current,
    });
  }, []);

  const handleTileClick = (card) => {
    const res = flipMemoryCard(mem, card.id);
    if (res.outcome === 'ignore') return;
    setMem(res.state);

    if (card.side === 'en' && !muted) {
      speakWord(card.text, { rate: defaultRate, lang: 'en-US' }).catch(() => {});
    }

    if (res.outcome === 'first') {
      onEvent?.('item_shown', {
        itemId: card.id,
        wordIds: [card.wordId],
        skill: 'read',
      });
    } else if (res.outcome === 'match') {
      play?.('correct');
      setPetTone('good');
      const enWord = card.side === 'en' ? card.text : res.state.cards.find((c) => c.pairId === card.pairId && c.side === 'en')?.text;
      const justFinished = totalPairs > 0 && res.state.matchedPairIds.length >= totalPairs;
      setPetText(
        justFinished
          ? `🎉 Xuất sắc! Đã ghép đủ ${totalPairs}/${totalPairs} cặp từ vựng rồi!`
          : `Ghép chuẩn rồi! “${enWord}” = ${card.meaning}.`,
      );
      onEvent?.('item_correct', {
        itemId: card.pairId,
        wordIds: [card.wordId],
        word: card.text,
        meaning: card.meaning,
        skill: 'read',
        isGuest: card.isGuest,
      });
      if (justFinished) {
        setCompletedOpen(true);
      }
    } else if (res.outcome === 'mismatch') {
      play?.('wrong');
      setPetTone('hint');
      if (res.state.consecutiveWrong >= 2) {
        const enCard = res.state.cards.find((c) => c.pairId === card.pairId && c.side === 'en');
        setPetText(`Mẹo nhỏ: “${enCard?.text || card.text}” có nghĩa là “${card.meaning}” nha!`);
      } else {
        setPetText('Chưa khớp cặp rồi, nhớ kỹ vị trí hai thẻ này nhé!');
      }
      onEvent?.('item_wrong', {
        itemId: card.pairId,
        wordIds: [card.wordId],
        skill: 'read',
        isGuest: card.isGuest,
      });
      clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = setTimeout(() => {
        setMem((prev) => clearMemoryMismatch(prev));
      }, 900);
    }
  };

  return (
    <FriendlyFrame
      skill="read"
      title={getScreenTitle('F-08', extra?.region, 'Ghép cặp từ vựng')}
      code="F-08"
      counter={`${mem.matchedPairIds.length}/${totalPairs} cặp`}
      petText={petText}
      petTone={petTone}
    >
      <div className={`ff-f08-grid${isPicture ? ' ff-f08-grid--picture' : ''}`} role="grid" aria-label={isPicture ? 'Lưới 8 thẻ lật cặp chữ và hình' : 'Lưới 12 thẻ lật cặp'}>
        {mem.cards.map((card) => {
          const isMatched = mem.matchedPairIds.includes(card.pairId);
          const isFlipped = mem.flippedIds.includes(card.id) || isMatched;
          const isWrong = mem.pendingMismatch && mem.flippedIds.includes(card.id);
          let cls = 'ff-f08-tile ff-tap-btn';
          if (card.side === 'en') cls += ' is-en';
          if (card.side === 'pic') cls += ' is-pic';
          if (isFlipped) cls += ' is-flipped';
          if (isMatched) cls += ' is-matched';
          if (isWrong) cls += ' is-wrong';

          return (
            <button
              key={card.id}
              type="button"
              className={cls}
              disabled={isMatched || mem.pendingMismatch}
              onClick={() => handleTileClick(card)}
              aria-pressed={isFlipped}
            >
              {isFlipped ? (
                card.side === 'pic' ? (
                  <PictureVisual wordObj={card} size={46} />
                ) : (
                  <span>
                    {card.isGuest && !isMatched && (
                      <span className="d-block" style={{ fontSize: '0.62rem', color: '#8A5A00' }}>🌿 khách quen</span>
                    )}
                    {card.text}
                  </span>
                )
              ) : (
                <span aria-hidden="true" style={{ fontSize: '1.35rem' }}>🌿</span>
              )}
            </button>
          );
        })}
      </div>

      {allMatched && !completedOpen && (
        <div className="d-flex justify-content-center mt-2">
          <button
            type="button"
            className="btn btn-cowdi-primary ff-tap-btn"
            style={{ minBlockSize: 42, padding: '0 20px' }}
            onClick={() => finishScreen(mem)}
          >
            Sang màn tiếp theo →
          </button>
        </div>
      )}

      <ScreenActionModal
        open={completedOpen}
        title="Hoàn thành ghép cặp!"
        tone="success"
        primaryLabel="Sang màn tiếp theo →"
        onPrimary={() => finishScreen(mem)}
      >
        Bạn đã ghép xong đủ <strong>{totalPairs}/{totalPairs}</strong> cặp từ vựng!
      </ScreenActionModal>
    </FriendlyFrame>
  );
}
