// Bìa sổ tay từ + Trang tháng (Addendum v3.3 P1, P2, P3).
import { useEffect, useRef, useState } from 'react';
import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import { PET_REGISTRY, getEvolutionInfo } from '../../data/pets';
import { usePetDirector } from '../../pet-director/DirectorContext';
import PetSpeech from '../../pet-director/PetSpeech';
import {
  isWordRemembered,
  isWordMayForget,
  pickTapWord,
  todayDateStr,
} from './notebookStore';

function formatMonthLabel(monthKey) {
  if (!monthKey || !monthKey.includes('-')) return monthKey || '';
  const [y, m] = monthKey.split('-');
  return `Tháng ${Number(m)}/${y}`;
}

export default function NotebookCover({
  pet,
  entries,
  monthGroups,
  selectedMonth,
  onSelectMonth,
  summary,
  onOpenSetup,
  onAddQuickWord,
}) {
  const { register, dispatch, speech, speakText } = usePetDirector();
  const petRef = useRef(null);
  const recentTapRef = useRef([]);
  const enteredRef = useRef(false);

  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const species = pet ? PET_REGISTRY[pet.speciesId] : null;
  const evo = species ? getEvolutionInfo(pet.speciesId, pet.evolution) : null;
  const petName = pet?.customName || species?.name || 'Cowdi';

  // Đăng ký slot 'notebook' cho PetDirector
  useEffect(() => {
    if (!pet) return undefined;
    return register('notebook', petRef);
  }, [pet, register]);

  // P1: Pet nói đúng 1 câu khi vào màn bìa sổ theo tình trạng sổ
  useEffect(() => {
    if (!pet || enteredRef.current) return;
    enteredRef.current = true;
    dispatch('notebook_enter', {
      screen: 'notebook',
      notebookState: summary.notebookState,
      mayForget: summary.mayForget,
      remembered: summary.remembered,
      nextMilestone: summary.nextMilestone,
      toMilestone: summary.toMilestone,
    });
  }, [pet, dispatch, summary]);

  // P2: Chạm pet trên bìa → đọc 1 từ Đã nhớ ngẫu nhiên kèm nghĩa, không lặp trong 10 lần chạm gần nhất
  const handleTapPet = () => {
    const rememberedEntries = entries.filter((e) => isWordRemembered(e));
    if (rememberedEntries.length === 0) {
      dispatch('notebook_enter', {
        screen: 'notebook',
        notebookState: summary.notebookState,
        mayForget: summary.mayForget,
        remembered: summary.remembered,
        nextMilestone: summary.nextMilestone,
        toMilestone: summary.toMilestone,
      });
      return;
    }
    const { entry, nextRecent } = pickTapWord(rememberedEntries, recentTapRef.current);
    recentTapRef.current = nextRecent;
    if (!entry) return;

    speakText(entry.word);
    dispatch('notebook_tap_word', {
      screen: 'notebook',
      word: entry.word,
      meaning: entry.meaning,
    });
  };

  const activeSpeech = speech && speech.slot === 'notebook' ? speech : null;
  const currentGroup = monthGroups.find((g) => g.monthKey === selectedMonth) || monthGroups[0] || null;
  const pageItems = currentGroup?.items || [];
  const today = todayDateStr();

  const handleSubmitWord = (e) => {
    e.preventDefault();
    const w = newWord.trim();
    const m = newMeaning.trim();
    if (!w || !m) return;
    onAddQuickWord(w, m);
    setNewWord('');
    setNewMeaning('');
    setShowAddForm(false);
  };

  return (
    <div className="nb-cover">
      <header className="nb-cover-hero">
        <div className="nb-cover-pet-col">
          {pet && (
            <button
              type="button"
              className="nb-pet-tap-area"
              onClick={handleTapPet}
              aria-label={`Chạm ${petName} để nghe một từ đã nhớ`}
            >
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
                className="nb-cover-avatar"
                imgClassName="nb-cover-avatar"
              />
            </button>
          )}
          <span className="nb-pet-hint">Chạm {petName} để ôn nhanh</span>
        </div>

        <div className="nb-cover-info-col">
          <div className="nb-cover-stats">
            <div className="nb-stat-card nb-stat-card--remembered">
              <div className="nb-stat-num">{summary.remembered}</div>
              <div className="nb-stat-label">Đã nhớ</div>
            </div>
            <div className="nb-stat-card">
              <div className="nb-stat-num">{summary.learning}</div>
              <div className="nb-stat-label">Đang học</div>
            </div>
            <div className="nb-stat-card">
              <div className="nb-stat-num">{summary.mayForget}</div>
              <div className="nb-stat-label">Sắp quên</div>
            </div>
          </div>

          <div className="nb-cover-milestone">
            Mốc tiếp theo: <strong>{summary.nextMilestone} từ</strong> (còn {summary.toMilestone})
          </div>

          {activeSpeech && (
            <div className="nb-cover-speech">
              <PetSpeech speech={activeSpeech} placement="right" />
            </div>
          )}
        </div>
      </header>

      <div className="nb-cover-actions">
        <button
          type="button"
          className="nb-primary-btn"
          disabled={pageItems.length === 0}
          onClick={() => onOpenSetup(pageItems)}
        >
          Ôn cùng {petName} ({pageItems.length} từ)
        </button>
        <button
          type="button"
          className="nb-secondary-btn"
          onClick={() => setShowAddForm((v) => !v)}
        >
          {showAddForm ? 'Đóng' : '+ Thêm từ'}
        </button>
      </div>

      {showAddForm && (
        <form className="nb-add-form" onSubmit={handleSubmitWord}>
          <input
            type="text"
            className="nb-input"
            placeholder="Từ tiếng Anh (vd: harvest)"
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            required
          />
          <input
            type="text"
            className="nb-input"
            placeholder="Nghĩa tiếng Việt (vd: thu hoạch)"
            value={newMeaning}
            onChange={(e) => setNewMeaning(e.target.value)}
            required
          />
          <button type="submit" className="nb-primary-btn nb-add-submit">Lưu vào sổ</button>
        </form>
      )}

      {monthGroups.length > 0 && (
        <div className="nb-month-tabs" role="tablist" aria-label="Trang theo tháng">
          {monthGroups.map((g) => (
            <button
              key={g.monthKey}
              type="button"
              role="tab"
              aria-selected={g.monthKey === currentGroup?.monthKey}
              className={`nb-month-tab${g.monthKey === currentGroup?.monthKey ? ' is-active' : ''}`}
              onClick={() => onSelectMonth(g.monthKey)}
            >
              {formatMonthLabel(g.monthKey)} ({g.items.length})
            </button>
          ))}
        </div>
      )}

      {pageItems.length === 0 ? (
        <div className="nb-empty">
          <p>Sổ tay chưa có từ nào. Bạn hãy học bài mới hoặc bấm &ldquo;+ Thêm từ&rdquo; để bắt đầu nhé!</p>
        </div>
      ) : (
        <ul className="nb-word-list">
          {pageItems.map((item) => {
            const rem = isWordRemembered(item);
            const forget = isWordMayForget(item, today);
            const badge = forget
              ? { text: 'Sắp quên', cls: 'is-warn' }
              : rem
                ? { text: 'Đã nhớ', cls: 'is-ok' }
                : { text: 'Đang ôn', cls: 'is-learning' };

            return (
              <li key={item.word} className="nb-word-row">
                <button
                  type="button"
                  className="nb-word-speak"
                  onClick={() => speakText(item.word)}
                  aria-label={`Nghe từ ${item.word}`}
                >
                  🔊
                </button>
                <div className="nb-word-main">
                  <div className="nb-word-en">
                    {item.illustration && !String(item.illustration).startsWith('/') && (
                      <span className="nb-word-emo" aria-hidden="true">{item.illustration} </span>
                    )}
                    {item.word}
                    {item.pos && <span className="nb-word-pos">({item.pos})</span>}
                  </div>
                  <div className="nb-word-vi">{item.meaning}</div>
                </div>
                <span className={`nb-badge ${badge.cls}`}>{badge.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
