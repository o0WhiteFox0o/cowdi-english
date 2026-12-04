import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { useToast } from '../../components/layout/Toast';

/**
 * Bộ thẻ "Từ đã lưu khi đọc Web (Cowdi Dict)" trên trang Ôn tập (/review).
 * Cho phép xem lại câu ngữ cảnh thực tế, xoá từ đã thuộc và lật Flashcard ôn tập (cập nhật SRS + thưởng Sữa qua server).
 */
export default function SavedWebWordsCard({ onSpeak }) {
  const { user, authFetch } = useAuth();
  const { userData, reviewWord, claimServerReward, addXP } = useUser();
  const showToast = useToast();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Chế độ lật thẻ Flashcard ngay tại chỗ
  const [deckOpen, setDeckOpen] = useState(false);
  const [deckIdx, setDeckIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [rememberedCount, setRememberedCount] = useState(0);

  const fetchSavedWords = useCallback(async () => {
    if (!user) {
      setItems([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch('/api/dict/saved?limit=200&offset=0');
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
        setTotal(Number(data.total || 0));
      }
    } catch {
      // ignore network error
    } finally {
      setLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    fetchSavedWords();
  }, [fetchSavedWords]);

  async function handleDelete(wordId) {
    try {
      const res = await authFetch(`/api/dict/saved/${encodeURIComponent(wordId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems((prev) => prev.filter((x) => x.wordId !== wordId));
        setTotal((t) => Math.max(0, t - 1));
      }
    } catch {
      // ignore
    }
  }

  function startDeckReview() {
    if (items.length === 0) return;
    setDeckIdx(0);
    setFlipped(false);
    setRememberedCount(0);
    setDeckOpen(true);
    if (onSpeak) onSpeak(items[0].word);
  }

  function handleGradeCard(quality) {
    const current = items[deckIdx];
    if (!current) return;
    reviewWord(current.word, quality);

    const nextRemembered = rememberedCount + (quality >= 3 ? 1 : 0);
    const deckLimit = Math.min(items.length, 20);

    if (deckIdx + 1 < deckLimit) {
      const nextWord = items[deckIdx + 1];
      setRememberedCount(nextRemembered);
      setDeckIdx(deckIdx + 1);
      setFlipped(false);
      if (onSpeak && nextWord) onSpeak(nextWord.word);
    } else {
      setDeckOpen(false);
      const totalReviewed = deckIdx + 1;
      const xp = totalReviewed * 6 + nextRemembered * 2;
      if (typeof claimServerReward === 'function') {
        claimServerReward('review', `dict_rev_${Date.now()}`, {
          score: nextRemembered,
          isPerfect: nextRemembered === totalReviewed,
        }).then((r) => {
          if (!r) addXP(xp);
        });
      }
      if (typeof showToast === 'function') {
        showToast(`Đã ôn xong ${totalReviewed} từ lưu từ Web!`, 'success');
      }
    }
  }

  function getWordSrsBadge(word) {
    const srs = userData?.srsData?.[word] || userData?.srsData?.[word?.toLowerCase?.()];
    if (!srs) {
      return { label: 'Mới lưu', bg: '#f3f4f6', color: '#4b5563' };
    }
    if ((srs.repetitions || 0) >= 3 && (srs.interval || 0) >= 7) {
      return { label: 'Đã thuộc', bg: '#dcfce7', color: '#166534' };
    }
    if ((srs.repetitions || 0) > 0) {
      return { label: 'Đang nhớ', bg: '#fef3c7', color: '#92400e' };
    }
    return { label: 'Cần ôn', bg: '#fee2e2', color: '#991b1b' };
  }

  if (!user) {
    return (
      <div className="card shadow-sm mb-4" style={{ borderRadius: 16, border: '1px solid #fde68a', background: '#fffdf7' }}>
        <div className="card-body d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div className="d-flex align-items-center gap-3">
            <img
              src="/assets/images/logo/MiniLogoCowdi.svg"
              alt="Cowdi Dict"
              style={{ width: 40, height: 40 }}
            />
            <div>
              <h6 className="fw-bold mb-1">Sổ từ lưu khi đọc Web (Cowdi Dict)</h6>
              <p className="text-muted small mb-0">
                Đăng nhập Cowdi để đồng bộ tối đa 5.000 từ vựng bạn lưu từ tiện ích trình duyệt Cowdi Dict về đây ôn tập.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const deckSlice = items.slice(0, 20);
  const currentCard = deckSlice[deckIdx];

  const filtered = search.trim()
    ? items.filter((item) => {
        const kw = search.trim().toLowerCase();
        return (
          item.word.toLowerCase().includes(kw) ||
          item.meaningVi.toLowerCase().includes(kw) ||
          (item.contextSentence || '').toLowerCase().includes(kw)
        );
      })
    : items;

  return (
    <div
      className="card shadow-sm mb-4"
      style={{ borderRadius: 16, border: '1.5px solid #fcd34d', background: '#ffffff' }}
    >
      <div className="card-body p-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <img
              src="/assets/images/logo/MiniLogoCowdi.svg"
              alt="Cowdi Dict"
              style={{ width: 32, height: 32 }}
            />
            <div>
              <h5 className="fw-bold mb-0" style={{ fontSize: '1.1rem' }}>
                Từ đã lưu khi đọc Web ({total})
              </h5>
              <small className="text-muted">
                Thu thập qua tiện ích trình duyệt Cowdi Dict kèm câu ngữ cảnh thực tế
              </small>
            </div>
          </div>

          {items.length > 0 && !deckOpen && (
            <button
              type="button"
              className="btn btn-warning fw-bold text-dark btn-sm px-3 py-2"
              style={{ borderRadius: 10 }}
              onClick={startDeckReview}
            >
              Ôn Flashcard ({Math.min(items.length, 20)} từ)
            </button>
          )}
        </div>

        {/* Khung lật thẻ Flashcard ngay tại chỗ */}
        {deckOpen && currentCard && (
          <div
            className="p-4 mb-3 text-center"
            style={{
              borderRadius: 14,
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1px solid #fde68a',
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="badge bg-warning text-dark">
                Thẻ {deckIdx + 1} / {deckSlice.length}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setDeckOpen(false)}
              >
                Đóng
              </button>
            </div>

            <h3 className="fw-bold mb-1" style={{ color: '#111827' }}>
              {currentCard.word}
            </h3>
            {currentCard.phonetic && (
              <div className="text-muted mb-2">{currentCard.phonetic}</div>
            )}
            <button
              type="button"
              className="btn btn-sm btn-light border mb-3"
              onClick={() => onSpeak && onSpeak(currentCard.word)}
            >
              Nghe phát âm
            </button>

            {!flipped ? (
              <div>
                {currentCard.contextSentence && (
                  <p className="fst-italic text-secondary small mb-3">
                    "{currentCard.contextSentence}"
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-cowdi-primary px-4"
                  onClick={() => setFlipped(true)}
                >
                  Lật xem nghĩa
                </button>
              </div>
            ) : (
              <div>
                <div className="fs-5 fw-bold text-dark mb-2">
                  {currentCard.pos ? `[${currentCard.pos}] ` : ''}
                  {currentCard.meaningVi}
                </div>
                {currentCard.contextSentence && (
                  <p className="fst-italic text-secondary small mb-3">
                    "{currentCard.contextSentence}"
                    {currentCard.sourceDomain ? ` — (${currentCard.sourceDomain})` : ''}
                  </p>
                )}
                <div className="d-flex justify-content-center gap-2 flex-wrap">
                  <button
                    type="button"
                    className="btn btn-outline-danger px-3"
                    onClick={() => handleGradeCard(1)}
                  >
                    Chưa nhớ (ôn sớm)
                  </button>
                  <button
                    type="button"
                    className="btn btn-success px-4 fw-bold"
                    onClick={() => handleGradeCard(4)}
                  >
                    Đã nhớ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="text-muted small py-2">Đang tải sổ từ...</div>
        ) : items.length === 0 ? (
          <div className="text-muted small py-2">
            Bạn chưa lưu từ nào từ tiện ích <strong>Cowdi Dict</strong>. Khi đọc báo tiếng Anh trên trình duyệt, hãy double-click vào từ mới và bấm <strong>Lưu</strong> để cất từ kèm câu ví dụ về đây nhé!
          </div>
        ) : (
          <>
            {items.length > 5 && (
              <input
                type="text"
                className="form-control form-control-sm mb-3"
                placeholder="Tìm từ hoặc câu ngữ cảnh đã lưu..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}

            <div
              style={{ maxHeight: 320, overflowY: 'auto' }}
              className="d-flex flex-column gap-2"
            >
              {filtered.slice(0, 50).map((item) => {
                const st = getWordSrsBadge(item.word);
                return (
                  <div
                    key={item.wordId}
                    className="p-2 px-3 border rounded-3 d-flex justify-content-between align-items-start gap-2"
                    style={{ background: '#fafafa' }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <strong className="text-dark">{item.word}</strong>
                        {item.phonetic && (
                          <span className="text-muted small">{item.phonetic}</span>
                        )}
                        <span
                          className="badge"
                          style={{
                            background: st.bg,
                            color: st.color,
                            fontWeight: 600,
                            fontSize: '0.7rem',
                          }}
                        >
                          {st.label}
                        </span>
                      </div>
                      <div className="small text-dark mt-1">
                        {item.pos ? <strong className="text-primary">[{item.pos}] </strong> : null}
                        {item.meaningVi}
                      </div>
                      {item.contextSentence && (
                        <div className="small text-muted fst-italic mt-1">
                          "{item.contextSentence}"
                          {item.sourceDomain ? ` · ${item.sourceDomain}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-sm btn-light border"
                        title="Nghe phát âm"
                        onClick={() => onSpeak && onSpeak(item.word)}
                      >
                        Nghe
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-light border text-danger"
                        title="Xoá khỏi sổ từ"
                        onClick={() => handleDelete(item.wordId)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
