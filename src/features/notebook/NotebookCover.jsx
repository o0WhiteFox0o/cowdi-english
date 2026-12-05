// Bìa sổ tay từ (Addendum v3.2 + v3.3 P1, P2, P3):
// - Pet đứng cạnh số Đã nhớ, nói 1 câu khi vào, chạm pet đọc 1 từ Đã nhớ kèm nghĩa
// - Dòng "Lần dò gần nhất", nút mở Sheet Thành tích, danh sách thẻ trang tháng (chạm mở chi tiết tháng)
// - Không có nút "+ Thêm từ" (từ vào sổ tự động từ bài học & Cowdi Dict).
import { useEffect, useRef } from 'react';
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
import { formatMonthLabel } from './MonthDetailView';

function formatLastQuizLine(lastQuiz) {
  if (!lastQuiz || !lastQuiz.at) return 'Lần dò gần nhất: Chưa có lượt dò nào';
  const d = new Date(lastQuiz.at);
  const dateLabel = Number.isNaN(d.getTime())
    ? String(lastQuiz.at).slice(0, 10)
    : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const modeLabel = lastQuiz.mode === 'parent' ? 'Ba mẹ ôn cùng con' : 'Con tự ôn';
  const scorePart = typeof lastQuiz.score === 'number' && typeof lastQuiz.total === 'number'
    ? ` · ${lastQuiz.score}/${lastQuiz.total} đúng`
    : '';
  return `Lần dò gần nhất: ${dateLabel} (${modeLabel}${scorePart})`;
}

export default function NotebookCover({
  pet,
  entries,
  monthGroups,
  summary,
  lastQuiz,
  onOpenSetup,
  onOpenMonth,
  onOpenMilestones,
}) {
  const { register, dispatch, speech, speakText } = usePetDirector();
  const petRef = useRef(null);
  const recentTapRef = useRef([]);
  const enteredRef = useRef(false);

  const species = pet ? PET_REGISTRY[pet.speciesId] : null;
  const evo = species ? getEvolutionInfo(pet.speciesId, pet.evolution) : null;
  const petName = pet?.customName || species?.name || 'Cowdi';

  useEffect(() => {
    if (!pet) return undefined;
    return register('notebook', petRef);
  }, [pet, register]);

  // P1: Pet nói đúng 1 câu khi vào bìa sổ theo tình trạng sổ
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
  const today = todayDateStr();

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
              <div className="nb-stat-num">{summary.seen}</div>
              <div className="nb-stat-label">Đã gặp</div>
            </div>
            <div className="nb-stat-card">
              <div className="nb-stat-num">{summary.mayForget}</div>
              <div className="nb-stat-label">Có thể quên</div>
            </div>
          </div>

          <button
            type="button"
            className="nb-milestone-link"
            onClick={onOpenMilestones}
          >
            🏆 Mốc tiếp theo: <strong>{summary.nextMilestone} từ</strong> (còn {summary.toMilestone}) ›
          </button>

          <div className="nb-last-quiz-line">{formatLastQuizLine(lastQuiz)}</div>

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
          disabled={entries.length === 0}
          onClick={() => onOpenSetup(entries)}
        >
          Ôn cùng {petName} ({entries.length} từ)
        </button>
        <button
          type="button"
          className="nb-secondary-btn"
          onClick={onOpenMilestones}
        >
          🏆 Thành tích
        </button>
      </div>

      {monthGroups.length === 0 ? (
        <div className="nb-empty">
          <p>Sổ tay chưa có từ nào. Khi bạn học bài trên Cowdi hoặc tra từ trên web, từ sẽ tự động vào sổ nhé!</p>
        </div>
      ) : (
        <section className="nb-month-section" aria-label="Các trang theo tháng">
          <h3 className="nb-section-title">Các trang theo tháng</h3>
          <div className="nb-month-grid">
            {monthGroups.map((g) => {
              const remCount = g.items.filter((i) => isWordRemembered(i)).length;
              const forgetCount = g.items.filter((i) => isWordMayForget(i, today)).length;
              return (
                <button
                  key={g.monthKey}
                  type="button"
                  className="nb-month-card"
                  onClick={() => onOpenMonth(g.monthKey)}
                >
                  <div className="nb-month-card-top">
                    <span className="nb-month-card-name">{formatMonthLabel(g.monthKey)}</span>
                    <span className="nb-month-card-total">{g.items.length} từ ›</span>
                  </div>
                  <div className="nb-month-card-stats">
                    <span className="nb-badge is-ok">Đã nhớ {remCount}</span>
                    {forgetCount > 0 && (
                      <span className="nb-badge is-warn">Có thể quên {forgetCount}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
