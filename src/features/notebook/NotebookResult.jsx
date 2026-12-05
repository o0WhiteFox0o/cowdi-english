// Màn kết quả lượt ôn Sổ tay từ (Addendum v3.3 P6, mục 4.1 & 5).
import { useEffect, useRef } from 'react';
import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import { PET_REGISTRY, getEvolutionInfo } from '../../data/pets';
import { usePetDirector } from '../../pet-director/DirectorContext';
import PetSpeech from '../../pet-director/PetSpeech';

export default function NotebookResult({
  pet,
  mode = 'self',
  score = 0,
  total = 0,
  wrongEntries = [],
  milestoneReached = null,
  rememberedCount = 0,
  skillAwards = [],
  onRetryWrong,
  onBackToCover,
}) {
  const { register, dispatch, speech } = usePetDirector();
  const petRef = useRef(null);
  const announcedRef = useRef(false);

  const species = pet ? PET_REGISTRY[pet.speciesId] : null;
  const evo = species ? getEvolutionInfo(pet.speciesId, pet.evolution) : null;
  const petName = pet?.customName || species?.name || 'Cowdi';

  useEffect(() => {
    if (!pet) return undefined;
    return register('notebook', petRef);
  }, [pet, register]);

  useEffect(() => {
    if (!pet || announcedRef.current) return;
    announcedRef.current = true;

    if (milestoneReached) {
      // P6: vượt mốc thành tích → động tác skill_level_up + câu "Mình với bạn đã nhớ {n} từ!"
      dispatch('notebook_milestone', {
        screen: 'notebook',
        remembered: rememberedCount,
      });
    } else {
      dispatch('notebook_done', {
        screen: 'notebook',
        score,
        total,
        by: mode,
      });
    }
  }, [pet, dispatch, milestoneReached, rememberedCount, score, total, mode]);

  const activeSpeech = speech && speech.slot === 'notebook' ? speech : null;

  return (
    <div className="nb-result">
      {pet && (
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
      )}

      {activeSpeech && <PetSpeech speech={activeSpeech} placement="bottom" />}

      <div className="nb-result-score">
        {score}/{total} từ đúng
      </div>

      {milestoneReached && (
        <div className="nb-result-milestone">
          🏆 Đạt mốc {milestoneReached} từ Đã nhớ!
        </div>
      )}

      {skillAwards.length > 0 && (
        <div className="nb-cover-milestone">
          {petName} vừa nhận thêm điểm kỹ năng từ lượt ôn này!
        </div>
      )}

      <div className="nb-result-actions">
        {wrongEntries.length > 0 && (
          <button type="button" className="nb-primary-btn" onClick={onRetryWrong}>
            Dò lại từ sai ({wrongEntries.length} từ)
          </button>
        )}
        <button type="button" className="nb-secondary-btn" onClick={onBackToCover}>
          Về bìa sổ
        </button>
      </div>
    </div>
  );
}
