// src/features/card/WordCardPage.jsx — Trang quét thẻ QR / chạm NFC: /w/:key
// Theo GEMINI — Thẻ từ Cowdi trên web + Quét thẻ QR v1.0 (Phần B)

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { ALL_LESSONS } from '../../data/lessons/index.js';
import { VOCAB_TOPICS } from '../../data/vocab-topics.js';
import { speakWord, stopSpeaking } from '../../utils/speech';
import CowdiWordCard from '../../components/learn/CowdiWordCard';
import cardKeys from '../../../shared/card-keys.json';
import { resolveCardKey, toCardKey } from '../../../shared/card-key.js';
import {
  recordSeen,
  todayDateStr,
  normalizeWordKey,
  isWordRemembered,
} from '../../../shared/notebook-core.js';
import {
  addPendingCardWord,
  consumePendingCardWords,
  saveCardReturnTo,
  todayIsoDate,
} from './pendingCardWords';
import './wordCardPage.css';

const API = import.meta.env.VITE_API_URL || '';

function buildClientCardLookup() {
  const byKey = new Map();
  for (const lesson of ALL_LESSONS) {
    for (const v of lesson.vocabulary || []) {
      const k = toCardKey(v.word);
      if (!k) continue;
      if (!byKey.has(k)) {
        byKey.set(k, {
          ...v,
          cardKey: k,
          topic: lesson.category || undefined,
          lessonId: lesson.id,
        });
      }
    }
  }
  for (const topic of VOCAB_TOPICS) {
    for (const sub of topic.subtopics || []) {
      for (const w of sub.words || []) {
        const k = toCardKey(w.word);
        if (!k) continue;
        const prev = byKey.get(k);
        if (prev) {
          byKey.set(k, {
            ...w,
            ...prev,
            phonetic: prev.phonetic || w.phonetic,
            pos: prev.pos || w.pos,
            examples: prev.examples?.length ? prev.examples : w.examples,
            example: prev.example || w.example,
            exampleVi: prev.exampleVi || w.exampleVi,
            illustration: prev.illustration || w.illustration,
            topic: prev.topic || topic.id,
            subtopic: prev.subtopic || sub.id,
          });
        } else {
          byKey.set(k, {
            ...w,
            cardKey: k,
            topic: topic.id,
            subtopic: sub.id,
          });
        }
      }
    }
  }
  return byKey;
}

let cachedLookup = null;
function getClientCardLookup() {
  if (!cachedLookup) cachedLookup = buildClientCardLookup();
  return cachedLookup;
}

export default function WordCardPage() {
  const { key: rawKey = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token, loginWithGoogle } = useAuth();
  const { userData, updateNotebook } = useUser();
  const recordedSeenRef = useRef('');

  const [flipped, setFlipped] = useState(false);
  const [speakingWhat, setSpeakingWhat] = useState(null);
  const [listenCount, setListenCount] = useState(0);
  const [syncedPendingCount, setSyncedPendingCount] = useState(0);
  const scanLoggedRef = useRef('');

  const via = searchParams.get('v') === 'n' ? 'nfc' : 'qr';
  const normalizedKey = String(rawKey || '').trim().toLowerCase();
  const resolved = useMemo(() => resolveCardKey(normalizedKey, cardKeys), [normalizedKey]);
  const card = useMemo(() => {
    if (!resolved) return null;
    const lookup = getClientCardLookup();
    return lookup.get(resolved.key) || {
      word: resolved.entry.word,
      cardKey: resolved.key,
      topic: resolved.entry.topic,
      subtopic: resolved.entry.subtopic,
      meaning: '',
    };
  }, [resolved]);

  const sendCardEvent = useCallback((name, props) => {
    fetch(`${API}/api/card/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name, props }),
    }).catch(() => {});
  }, [token]);

  // Reset khi chuyển sang thẻ khác
  useEffect(() => {
    setFlipped(false);
    setListenCount(0);
    setSpeakingWhat(null);
    return () => stopSpeaking();
  }, [normalizedKey]);

  // Ghi sự kiện card_scan hoặc card_scan_miss (1 lần mỗi khoá)
  useEffect(() => {
    const tag = `${normalizedKey}|${Boolean(user)}|${via}`;
    if (scanLoggedRef.current === tag) return;
    scanLoggedRef.current = tag;

    if (!resolved) {
      sendCardEvent('card_scan_miss', { key: normalizedKey });
      return;
    }

    sendCardEvent('card_scan', {
      key: resolved.key,
      loggedIn: Boolean(user),
      via,
    });

    // Nếu chưa đăng nhập, lưu tạm vào danh sách chờ để không mất khi phụ huynh quét nhiều thẻ
    if (!user) {
      addPendingCardWord(resolved.key, todayIsoDate());
    }
  }, [normalizedKey, resolved, user, via, sendCardEvent]);

  // Khi đã đăng nhập: gọi recordSeen(card, today, 'card') 1 lần + đồng bộ danh sách thẻ chờ trước đăng nhập
  useEffect(() => {
    if (!user || !resolved || !card) return;
    const tag = `${resolved.key}|${user.id || 'u'}`;
    if (recordedSeenRef.current === tag) return;
    recordedSeenRef.current = tag;

    const pending = consumePendingCardWords();
    const lookup = getClientCardLookup();
    updateNotebook?.((nb) => {
      let state = nb;
      for (const item of pending) {
        const meta = resolveCardKey(item.key, cardKeys);
        if (!meta) continue;
        const wInfo = lookup.get(meta.key);
        const wName = wInfo?.word || meta.entry.word;
        state = recordSeen(state, wName, item.scannedAt || todayDateStr(), {
          meaning: wInfo?.meaning || '',
          pos: wInfo?.pos || '',
          illustration: wInfo?.illustration || '',
          source: 'card',
        }).nextState;
      }
      state = recordSeen(state, card.word, todayDateStr(), {
        meaning: card.meaning || '',
        pos: card.pos || '',
        illustration: card.illustration || '',
        source: 'card',
      }).nextState;
      return state;
    });
    if (pending.length > 0) {
      setSyncedPendingCount(pending.length);
    }
  }, [user, resolved, card, updateNotebook]);

  const primaryExampleEn = useMemo(() => {
    if (!card) return '';
    if (Array.isArray(card.examples) && card.examples[0]?.en) return card.examples[0].en;
    return card.example || '';
  }, [card]);

  const playWordOnly = useCallback(() => {
    if (!card?.word) return;
    stopSpeaking();
    setSpeakingWhat('word');
    sendCardEvent('card_listen', { key: resolved?.key || normalizedKey, what: 'word' });
    Promise.resolve(
      speakWord(card.word, {
        rate: 0.85,
        lang: 'en-US',
        onEnd: () => setSpeakingWhat((cur) => (cur === 'word' ? null : cur)),
      })
    ).catch(() => setSpeakingWhat(null));
  }, [card, resolved, normalizedKey, sendCardEvent]);

  const playExampleOnly = useCallback((exText) => {
    const text = exText || primaryExampleEn;
    if (!text) return;
    stopSpeaking();
    setSpeakingWhat('example');
    sendCardEvent('card_listen', { key: resolved?.key || normalizedKey, what: 'example' });
    Promise.resolve(
      speakWord(text, {
        rate: 0.85,
        lang: 'en-US',
        onEnd: () => setSpeakingWhat((cur) => (cur === 'example' ? null : cur)),
      })
    ).catch(() => setSpeakingWhat(null));
  }, [primaryExampleEn, resolved, normalizedKey, sendCardEvent]);

  // Nút lớn "Nghe Cowdi đọc": lần đầu đọc từ; từ lần 2 đọc từ rồi đọc câu ví dụ (spec §3.3)
  const handleBigListenClick = useCallback(() => {
    if (!card?.word) return;
    const nextCount = listenCount + 1;
    setListenCount(nextCount);
    if (nextCount === 1 || !primaryExampleEn) {
      playWordOnly();
      return;
    }
    stopSpeaking();
    setSpeakingWhat('word');
    sendCardEvent('card_listen', { key: resolved?.key || normalizedKey, what: 'example' });
    Promise.resolve(
      speakWord(card.word, {
        rate: 0.85,
        lang: 'en-US',
        onEnd: () => {
          setSpeakingWhat('example');
          Promise.resolve(
            speakWord(primaryExampleEn, {
              rate: 0.85,
              lang: 'en-US',
              onEnd: () => setSpeakingWhat(null),
            })
          ).catch(() => setSpeakingWhat(null));
        },
      })
    ).catch(() => setSpeakingWhat(null));
  }, [card, listenCount, primaryExampleEn, playWordOnly, resolved, normalizedKey, sendCardEvent]);

  const handleSaveAndLogin = () => {
    if (!resolved) return;
    addPendingCardWord(resolved.key, todayIsoDate());
    saveCardReturnTo(resolved.key);
    sendCardEvent('card_save_click', { key: resolved.key });
    loginWithGoogle();
  };

  const activePet = userData?.activePet
    ? { petId: userData.activePet, stage: userData.petStage || 1 }
    : null;
  const notebookEntry = card
    ? userData?.notebook?.entries?.[normalizeWordKey(card.word)] || null
    : null;
  const seenCount = notebookEntry?.seenCount ?? 1;
  const remembered = isWordRemembered(notebookEntry);

  return (
    <div className="wcp-page">
      <header className="wcp-topbar">
        <div className="wcp-brand">
          <span className="wcp-brand-dot" aria-hidden="true">🐮</span>
          <span className="wcp-brand-name">Cowdi English</span>
        </div>
        <button
          type="button"
          className="wcp-close-btn"
          aria-label="Về trang chủ"
          onClick={() => {
            stopSpeaking();
            navigate('/');
          }}
        >
          ✕
        </button>
      </header>

      <main className="wcp-main">
        {!card ? (
          <div className="wcp-empty-card" role="status">
            <div className="wcp-empty-icon" aria-hidden="true">🐮</div>
            <h1 className="wcp-empty-title">Cowdi chưa biết từ này</h1>
            <p className="wcp-empty-desc">Cowdi chưa biết từ này. Bạn hãy thử quét thẻ khác.</p>
            <button
              type="button"
              className="wcp-primary-btn"
              onClick={() => navigate('/')}
            >
              Về trang chủ
            </button>
          </div>
        ) : (
          <>
            <CowdiWordCard
              card={card}
              flipped={flipped}
              onFlip={() => setFlipped((f) => !f)}
              onSpeakWord={playWordOnly}
              onSpeakExample={(_, exText) => playExampleOnly(exText)}
              wordSpeaking={speakingWhat === 'word'}
              exampleSpeaking={speakingWhat === 'example'}
              topicId={card.topic}
              subtopicId={card.subtopic}
              notebookEntry={notebookEntry}
              activePet={activePet}
            />

            <div className="wcp-controls">
              <button
                type="button"
                className="wcp-listen-btn"
                onClick={handleBigListenClick}
              >
                <span aria-hidden="true">🔊</span>
                <span>Nghe Cowdi đọc</span>
              </button>

              {user ? (
                <div className="wcp-saved-box">
                  <p className="wcp-saved-status">
                    {syncedPendingCount > 1
                      ? `Đã lưu ${syncedPendingCount} thẻ vào sổ tay · Đã gặp ${seenCount}/5`
                      : remembered
                        ? 'Đã lưu vào sổ tay · Đã nhớ ✓'
                        : `Đã lưu vào sổ tay · Đã gặp ${seenCount}/5`}
                  </p>
                  <button
                    type="button"
                    className="wcp-secondary-btn"
                    onClick={() => navigate('/review')}
                  >
                    Mở sổ tay
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="wcp-primary-btn"
                  onClick={handleSaveAndLogin}
                >
                  Lưu từ này vào sổ tay của bé
                </button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
