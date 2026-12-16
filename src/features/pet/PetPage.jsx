import { useState, useMemo, useRef, useEffect } from 'react';
import { useSEO } from '../../hooks/useSEO';
import { SEO_CONFIGS } from '../../data/seo-config';
import { Link } from 'react-router-dom';
import { usePet } from '../../hooks/usePet';
import { useUser } from '../../hooks/useUser';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/Toast';
import {
  PET_REGISTRY, getEvolutionInfo, calculatePowerScore, getSkillLevel,
  getPetMood, SKILL_META, ELEMENT_COLORS, RARITY_COLORS,
  DAILY_QUESTS, SHOP_ITEMS, COWDI_IMAGES,
} from '../../data/pets';
import { CURRENCIES } from '../../../shared/game-config.js';
import { COSMETIC_MAP } from '../../../shared/cosmetics-data.js';
import PetAura from '../../components/pet/PetAura';
import { computeStats, computePowerScore, canEvolve } from '../../../shared/battle-engine.js';
import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import { usePetDirector } from '../../pet-director/DirectorContext';
import PetSpeech from '../../pet-director/PetSpeech';
import EvolutionAnimation from './EvolutionAnimation';
import InviteSheet from '../invite/InviteSheet';
import Icon, { SKILL_ICON } from '../../components/Icon';
import Emoji, { EmojiText } from '../../components/Emoji';
import { BATTLE_STAT_ICONS, SKILL_IMAGE_ICONS } from './CollectionPage';

// Bối cảnh nền sống động chất lượng cao cho các phòng/nền Kinh tế v2
const ROOM_BACKGROUND_STYLES = {
  room_beach: "linear-gradient(180deg, rgba(79, 195, 247, 0.35) 0%, rgba(255, 224, 130, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_beach.webp') center / cover no-repeat",
  room_forest: "linear-gradient(180deg, rgba(129, 199, 132, 0.35) 0%, rgba(200, 230, 201, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_forest.webp') center / cover no-repeat",
  room_volcano: "linear-gradient(180deg, rgba(239, 83, 80, 0.35) 0%, rgba(255, 205, 210, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_volcano.webp') center / cover no-repeat",
  room_bamboo: "linear-gradient(180deg, rgba(174, 213, 129, 0.35) 0%, rgba(220, 237, 200, 0.5) 100%), url('/image/icons-ui/cosmetics/bg_bamboo.webp') center / cover no-repeat",
  room_space: "linear-gradient(180deg, rgba(26, 35, 126, 0.6) 0%, rgba(40, 53, 147, 0.75) 100%), url('/image/icons-ui/cosmetics/bg_space.webp') center / cover no-repeat",
  room_ocean: "linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",
  room_deep_sea: "linear-gradient(180deg, rgba(2, 119, 189, 0.45) 0%, rgba(3, 155, 229, 0.6) 100%), url('/image/icons-ui/cosmetics/bg_ocean.webp') center / cover no-repeat",
  room_library: "url('/image/background_character/bg_library.webp') center / cover no-repeat",
  room_collection: "url('/image/background_character/bg_collection.webp') center / cover no-repeat",
  room_game_category: "url('/image/background_character/bg_game_category.webp') center / cover no-repeat",
  room_discovery: "url('/image/background_character/bg_discovery.webp') center / cover no-repeat",
  room_latest_updates: "url('/image/background_character/bg_latest_updates.webp') center / cover no-repeat",
  room_featured_events: "url('/image/background_character/bg_featured_events.webp') center / cover no-repeat",
};

export default function PetPage() {
  useSEO(SEO_CONFIGS['/pet']);
  const { petData, getActivePetWithDecay, feedPet, renamePet, useFood, completeDailyQuest, addCoins, evolvePet, starterState, resolveStarter } = usePet();
  const { userData, refreshWallet } = useUser();
  const { user, authFetch } = useAuth();
  const [serverCosmetics, setServerCosmetics] = useState({ map: {}, overrides: null });

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    authFetch('/api/shop/cosmetics')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok) {
          const items = [...(data.backgrounds || []), ...(data.effects || [])];
          setServerCosmetics({
            map: Object.fromEntries(items.map((it) => [it.id, it])),
            overrides: data.auraOverrides || null,
          });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, authFetch]);
  const showToast = useToast();
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [evolving, setEvolving] = useState(false);
  const petAvatarRef = useRef(null);
  const { register, dispatch, speech } = usePetDirector();

  useEffect(() => {
    const unregister = register('pet', petAvatarRef);
    dispatch('screen_enter', { screen: 'pet' });
    return unregister;
  }, [register, dispatch]);

  // Evolution animation flow:
  //  evoEvent = { stage: 'animation' | 'result', oldEvo, newEvo, petName }
  const [evoEvent, setEvoEvent] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharePrefill, setSharePrefill] = useState('');

  const activePet = getActivePetWithDecay();
  const activePetId = petData.activePetId || activePet?.instanceId || 'cowdi_1';
  const species = activePet ? PET_REGISTRY[activePet.speciesId] : null;
  const evolution = activePet && species ? getEvolutionInfo(activePet.speciesId, activePet.evolution) : null;
  const nextEvo = species && evolution ? species.evolutions[evolution.stage + 1] || null : null;
  const battleStats = activePet ? computeStats(activePet) : null;
  const power = activePet ? computePowerScore(activePet) : 0;
  const mood = activePet ? getPetMood(activePet.needs) : 'happy';
  const petSpeech = speech && speech.slot === 'pet' ? speech : null;

  const walletForEvo = userData.wallet || { milk: userData.availableXP || 0, gem: 0, stone: 0 };
  const evoCheck = activePet ? canEvolve(activePet, walletForEvo) : { ok: false, checks: [] };

  async function handleEvolve() {
    if (!evoCheck.ok || evolving || !petData.activePetId) return;
    setEvolving(true);
    try {
      const res = await evolvePet(petData.activePetId);
      if (res.ok) {
        if (refreshWallet) await refreshWallet();
        setEvoEvent({
          stage: 'animation',
          oldEvo: evolution,
          newEvo: nextEvo,
          petName: activePet.customName,
        });
        showToast('Tiến hóa thành công! 🎉', 'success');
      } else {
        showToast(res.error || 'Tiến hóa thất bại.', 'danger');
      }
    } catch {
      showToast('Lỗi mạng khi tiến hóa.', 'danger');
    } finally {
      setEvolving(false);
    }
  }

  function openShareForEvo() {
    if (!evoEvent) return;
    const msg = `Cowdi của mình vừa tiến hóa thành ${evoEvent.newEvo?.name || 'pet mới'}! 🎉\nHọc tiếng Anh chung cho vui nha 🐾`;
    setSharePrefill(msg);
    setEvoEvent(null);
    setShareOpen(true);
  }

  // Daily quests with completion check
  const dailyStatus = useMemo(() => {
    return DAILY_QUESTS.map((q) => ({
      ...q,
      done: petData.dailyQuests.completed.includes(q.id),
      canClaim: q.check(userData) && !petData.dailyQuests.completed.includes(q.id),
    }));
  }, [petData.dailyQuests, userData]);

  const allDailyDone = dailyStatus.every((q) => q.done);

  // Food items owned
  const ownedFood = useMemo(() =>
    SHOP_ITEMS.filter((i) => i.category === 'food' && petData.ownedItems.includes(i.id)),
  [petData.ownedItems]);

  // Phát sự kiện tiến hoá khi cấp tiến hoá của pet tăng hoặc animation tiến hoá kích hoạt
  const prevEvoRef = useRef(activePet?.evolution);
  useEffect(() => {
    if (!activePet) return;
    if (prevEvoRef.current != null && activePet.evolution > prevEvoRef.current) {
      dispatch('evolve_ok', { stage: activePet.evolution + 1 });
    }
    prevEvoRef.current = activePet.evolution;
  }, [activePet?.evolution, dispatch]);

  useEffect(() => {
    if (evoEvent?.stage === 'animation' && evoEvent.newEvo) {
      const nextStage = (evoEvent.newEvo.stage ?? (activePet?.evolution || 0)) + 1;
      dispatch('evolve_ok', { stage: nextStage });
    }
  }, [evoEvent, dispatch]);

  function handleFeedFood(item) {
    if (!item || !activePet) return;
    if (useFood(item.id)) {
      dispatch('feed');
      showToast(`${activePet.customName} rất thích ${item.name}!`, 'success');
    }
  }

  if (!activePet || !species) {
    const emptyCollection = Object.keys(petData.collection || {}).length === 0;
    if (user && emptyCollection) {
      return <FirstPetScreen starterState={starterState} onRetry={() => resolveStarter()} />;
    }
    return (
      <div className="text-center py-5 fade-in">
        <div style={{ fontSize: '5rem' }} className="emoji-big"><Icon name="egg" size={96} /></div>
        <h2 className="fw-bold mt-3">Đang tải pet...</h2>
      </div>
    );
  }

  function handleRename() {
    if (nameInput.trim()) {
      renamePet(petData.activePetId, nameInput.trim());
    }
    setRenaming(false);
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="fw-bold">
          <span className="me-2"><Icon name="paw" size={32} /></span>Pet của bạn
        </h2>
      </div>

      {/* Pet Display Card */}
      <div className="pet-display-card mb-4">
        {/* Pet Stage with Image */}
        {(() => {
          const roomId = activePet?.cosmetics?.room;
          const roomCosmetic = roomId
            ? (serverCosmetics.map[roomId] || COSMETIC_MAP[roomId] || SHOP_ITEMS.find((i) => i.id === roomId))
            : null;
          const effectId = activePet?.cosmetics?.effect;
          const effectCosmetic = effectId
            ? (serverCosmetics.map[effectId] || COSMETIC_MAP[effectId] || SHOP_ITEMS.find((i) => i.id === effectId))
            : null;
          const roomImg = roomCosmetic?.bgImage || roomCosmetic?.imageUrl;
          const customBg = (roomId && ROOM_BACKGROUND_STYLES[roomId])
            || (roomImg ? `url('${roomImg}') center / cover no-repeat${roomCosmetic?.bgStyle ? `, ${roomCosmetic.bgStyle}` : ''}` : null)
            || roomCosmetic?.bgStyle
            || (roomId === 'room_beach' ? ROOM_BACKGROUND_STYLES.room_beach : undefined);
          return (
            <div
              className={`pet-stage-container ${mood} ${customBg ? 'has-custom-bg' : ''}`}
              style={{
                background: customBg ? customBg : undefined,
                transition: 'background 0.3s ease',
              }}
            >
              {/* Hat */}
              {activePet.cosmetics?.hat && (
                <div className="pet-hat-img"><Emoji e={SHOP_ITEMS.find(i => i.id === activePet.cosmetics.hat)?.emoji || ''} size={42} /></div>
              )}

              {/* Pet Avatar + Hào quang bám quanh tâm pet */}
              <div className="pet-image-wrapper position-relative d-inline-flex align-items-center justify-content-center">
                {effectId && (
                  <PetAura
                    effectId={effectId}
                    auraItem={effectCosmetic}
                    speciesId={activePet.speciesId}
                    stage={activePet.evolution || 0}
                    layer="behind"
                    petSize={150}
                    overrides={serverCosmetics.overrides}
                  />
                )}
                <div style={{ position: 'relative', zIndex: 2 }}>
                  <PetAvatar
                    ref={petAvatarRef}
                    petId={activePet.speciesId}
                    stage={(activePet.evolution || 0) + 1}
                    group={species.group}
                    bond={bondOf(activePet.skills)}
                    topSkill={topSkillOf(activePet.skills)}
                    mode="home"
                    canvasBubble={false}
                    fallbackSrc={evolution?.image}
                    alt={evolution?.name || activePet.customName}
                    className="pet-character-img"
                    onClip={(evt) => evt === 'tap' && dispatch('pet_tap')}
                  />
                </div>
                {effectId && (
                  <PetAura
                    effectId={effectId}
                    auraItem={effectCosmetic}
                    speciesId={activePet.speciesId}
                    stage={activePet.evolution || 0}
                    layer="front"
                    petSize={150}
                    overrides={serverCosmetics.overrides}
                  />
                )}
              </div>

              {/* Outfit */}
              {activePet.cosmetics?.outfit && (
                <div className="pet-outfit-badge"><Emoji e={SHOP_ITEMS.find(i => i.id === activePet.cosmetics.outfit)?.emoji || ''} size={28} /></div>
              )}

              {/* Mood indicator */}
              <div className="pet-mood-indicator">
                <Icon name={mood === 'happy' ? 'smile' : mood === 'sad' ? 'sad' : 'sick'} size={26} />
              </div>
            </div>
          );
        })()}

        {/* Pet Info Section */}
        <div className="pet-info-section">
          {/* Name */}
          <div className="pet-name-area">
            {renaming ? (
              <div className="d-flex justify-content-center gap-2">
                <input
                  type="text" className="form-control form-control-sm pet-name-input"
                  value={nameInput} onChange={(e) => setNameInput(e.target.value)}
                  maxLength={20} autoFocus onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                />
                <button className="btn btn-sm btn-cowdi-primary" onClick={handleRename}>✓</button>
              </div>
            ) : (
              <h3 className="pet-name">
                {activePet.customName}
                <button className="btn btn-sm btn-link text-muted ms-1" onClick={() => { setRenaming(true); setNameInput(activePet.customName); }} title="Đổi tên"><Icon name="pencil" size={16} /></button>
              </h3>
            )}
          </div>

          {/* Badges */}
          <div className="pet-badges">
            <span className="pet-badge" style={{ background: ELEMENT_COLORS[species.element]?.bg, color: ELEMENT_COLORS[species.element]?.text }}>
              {ELEMENT_COLORS[species.element]?.name}
            </span>
            <span className="pet-badge" style={{ background: RARITY_COLORS[species.rarity]?.bg, color: RARITY_COLORS[species.rarity]?.text }}>
              {RARITY_COLORS[species.rarity]?.name}
            </span>
            <span className="pet-badge pet-badge-power"><Icon name="bolt" size={14} /> {power}</span>
          </div>

          <div className="pet-evolution-label">{evolution?.name || 'Trứng'}</div>

          {/* Bong bóng thoại Pet Director */}
          <div style={{ maxWidth: 320, margin: '8px auto 0', minHeight: 44 }}>
            {petSpeech ? (
              <PetSpeech speech={petSpeech} placement="top" />
            ) : (
              <div className="text-muted small">
                Chạm vào {activePet.customName} để chơi cùng nha!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Chỉ số chiến đấu v2 */}
      {battleStats && (
        <div className="pet-section-card mb-3">
          <div className="pet-section-header">
            <span className="pet-section-icon"><Icon name="bolt" size={22} /></span>
            <span>Chỉ số chiến đấu</span>
            <span className="badge bg-primary ms-auto">Lực chiến: {power}</span>
          </div>
          <div className="row g-2 text-center">
            <div className="col-6 col-sm-3">
              <div className="p-2 border rounded bg-light d-flex flex-column align-items-center">
                <img src={BATTLE_STAT_ICONS.hp} alt="HP" style={{ width: 24, height: 24, objectFit: 'contain' }} className="mb-1" />
                <div className="small text-muted fw-bold">HP</div>
                <div className="fs-5 fw-bold text-success">{battleStats.hp}</div>
              </div>
            </div>
            <div className="col-6 col-sm-3">
              <div className="p-2 border rounded bg-light d-flex flex-column align-items-center">
                <img src={BATTLE_STAT_ICONS.atk} alt="ATK" style={{ width: 24, height: 24, objectFit: 'contain' }} className="mb-1" />
                <div className="small text-muted fw-bold">ATK</div>
                <div className="fs-5 fw-bold text-danger">{battleStats.atk}</div>
              </div>
            </div>
            <div className="col-6 col-sm-3">
              <div className="p-2 border rounded bg-light d-flex flex-column align-items-center">
                <img src={BATTLE_STAT_ICONS.def} alt="DEF" style={{ width: 24, height: 24, objectFit: 'contain' }} className="mb-1" />
                <div className="small text-muted fw-bold">DEF</div>
                <div className="fs-5 fw-bold text-primary">{battleStats.def.toFixed(1)}</div>
              </div>
            </div>
            <div className="col-6 col-sm-3">
              <div className="p-2 border rounded bg-light d-flex flex-column align-items-center">
                <img src={BATTLE_STAT_ICONS.agi} alt="AGI" style={{ width: 24, height: 24, objectFit: 'contain' }} className="mb-1" />
                <div className="small text-muted fw-bold">AGI</div>
                <div className="fs-5 fw-bold text-warning">{battleStats.agi.toFixed(1)}</div>
              </div>
            </div>
          </div>
          <div className="small text-muted text-center mt-2">
            Sát thương chí mạng: <span className="fw-bold">×{battleStats.critMult.toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Evolution Progress & Evolve Button (v2) */}
      {nextEvo ? (
        <div className="pet-section-card mb-3">
          <div className="pet-section-header">
            <span className="pet-section-icon"><Icon name="sparkle" size={22} /></span>
            <span>Tiến hóa tiếp theo: {nextEvo.name}</span>
          </div>
          <div className="pet-evo-preview d-flex align-items-center gap-3 mb-3">
            {nextEvo.image ? (
              <img src={nextEvo.image} alt={nextEvo.name} className="pet-evo-next-img" style={{ width: 64, height: 64, objectFit: 'contain' }} />
            ) : (
              <span className="pet-evo-next-emoji"><Emoji e={nextEvo.emoji} size={48} /></span>
            )}
            <div>
              <div className="fw-bold fs-5">{nextEvo.name}</div>
              <div className="small text-muted">Cấp {evolution?.stage ?? 0} → Cấp {(evolution?.stage ?? 0) + 1}</div>
            </div>
          </div>

          <div className="mb-3">
            <div className="small fw-bold text-muted mb-2">Điều kiện tiến hóa:</div>
            <div className="d-flex flex-column gap-2">
              {evoCheck.checks.map((chk, idx) => (
                <div key={idx} className="d-flex justify-content-between align-items-center small p-2 rounded border bg-light">
                  <span className="d-inline-flex align-items-center gap-1">
                    {chk.key === 'milk' && <><Icon name="res_milk" size={18} /> Sữa</>}
                    {chk.key === 'gem' && <><Icon name="res_gem" size={18} /> Gem</>}
                    {chk.key === 'stone' && <><Icon name="res_stone" size={18} /> Đá nguyên tố</>}
                    {chk.key === 'totalSkills' && <><Icon name="ui_library" size={18} /> Tổng điểm 4 kỹ năng</>}
                    {chk.kind === 'skill' && <><Icon name="target" size={18} /> Kỹ năng {chk.key}</>}
                  </span>
                  <span className={chk.ok ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                    {chk.have} / {chk.need} {chk.ok ? '✓' : '✗'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className={`btn w-100 py-2 fw-bold ${evoCheck.ok ? 'btn-success' : 'btn-secondary'}`}
            disabled={!evoCheck.ok || evolving}
            onClick={handleEvolve}
          >
            {evolving ? 'Đang tiến hóa...' : evoCheck.ok ? <><Icon name="tab_cosmetics" size={18} className="me-1" /> Tiến hóa ngay!</> : 'Chưa đủ điều kiện'}
          </button>
        </div>
      ) : (
        <div className="pet-section-card mb-3 text-center py-3">
          <span className="badge bg-warning text-dark fs-6 d-inline-flex align-items-center gap-1"><Icon name="ui_crown" size={18} /> Pet đã đạt cấp tối đa</span>
        </div>
      )}

      {/* Needs bars */}
      <div className="pet-section-card mb-3">
        <div className="pet-section-header">
          <span className="pet-section-icon"><Icon name="heart" size={22} /></span>
          <span>Trạng thái</span>
        </div>
        <div className="pet-needs-grid">
          {[
            { key: 'energy', icon: '🍎', label: 'Năng lượng', color: '#4CAF50', gradient: 'linear-gradient(90deg, #66BB6A, #43A047)' },
            { key: 'happiness', icon: '😊', label: 'Vui vẻ', color: '#FFC107', gradient: 'linear-gradient(90deg, #FFD54F, #FFC107)' },
            { key: 'health', icon: '💤', label: 'Sức khỏe', color: '#EF5350', gradient: 'linear-gradient(90deg, #EF5350, #E53935)' },
            { key: 'knowledge', icon: '📚', label: 'Kiến thức', color: '#AB47BC', gradient: 'linear-gradient(90deg, #CE93D8, #AB47BC)' },
          ].map((need) => (
            <div key={need.key} className="pet-need-item">
              <div className="pet-need-icon"><Emoji e={need.icon} size={26} /></div>
              <div className="pet-need-info">
                <div className="pet-need-label">
                  <span>{need.label}</span>
                  <span className={activePet.needs[need.key] < 30 ? 'pet-need-critical' : ''}>
                    {activePet.needs[need.key]}%
                  </span>
                </div>
                <div className="pet-need-bar">
                  <div className="pet-need-fill" style={{
                    width: `${activePet.needs[need.key]}%`,
                    background: activePet.needs[need.key] < 30 ? '#EF5350' : need.gradient,
                  }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
        {ownedFood.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
            {ownedFood.map((item) => (
              <button
                key={item.id}
                type="button"
                className="btn btn-sm btn-outline-cowdi d-inline-flex align-items-center gap-1"
                onClick={() => handleFeedFood(item)}
              >
                <Emoji e={item.emoji} size={16} /> Cho ăn {item.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Skills */}
      <div className="pet-section-card mb-3">
        <div className="pet-section-header">
          <span className="pet-section-icon"><Icon name="chart" size={22} /></span>
          <span>Kỹ năng</span>
        </div>
        <div className="pet-skills-grid">
          {Object.entries(SKILL_META).map(([key, meta]) => {
            const val = activePet.skills[key] || 0;
            const lvl = getSkillLevel(val);
            return (
              <div className="pet-skill-card" key={key} style={{ '--skill-color': meta.color }}>
                <div className="pet-skill-icon">
                  {SKILL_IMAGE_ICONS[key] ? (
                    <img src={SKILL_IMAGE_ICONS[key]} alt={meta.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
                  ) : (
                    <Icon name={SKILL_ICON[key]} size={30} />
                  )}
                </div>
                <div className="pet-skill-level">Lv.{lvl}</div>
                <div className="pet-skill-name">{meta.name}</div>
                <div className="pet-skill-bar">
                  <div className="pet-skill-fill" style={{ width: `${Math.min(100, (val % 50) * 2)}%` }}></div>
                </div>
                <div className="pet-skill-pts">{val} pts</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Quests */}
      <div className="pet-section-card mb-3">
        <div className="pet-section-header">
          <span className="pet-section-icon"><Icon name="clipboard" size={22} /></span>
          <span>Nhiệm vụ hàng ngày</span>
          {allDailyDone && <span className="pet-badge-done">Hoàn thành!</span>}
        </div>
        {dailyStatus.map((q) => (
          <div key={q.id} className={`pet-quest-item ${q.done ? 'done' : ''}`}>
            <span className="pet-quest-check"><Icon name={q.done ? 'check' : 'square'} size={20} /></span>
            <div className="pet-quest-info">
              <div className="pet-quest-title">{q.title}</div>
              <div className="pet-quest-desc">{q.desc}</div>
            </div>
            {q.canClaim ? (
              <button className="pet-quest-claim" onClick={() => completeDailyQuest(q.id)}>
                +{q.reward} <Icon name="res_milk" size={15} className="ms-1" /> Sữa
              </button>
            ) : (
              <span className="pet-quest-reward">+{q.reward} <Icon name="res_milk" size={15} /></span>
            )}
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="pet-quick-actions">
        <Link to={user?.is_admin ? "/lessons" : "/"} className="pet-action-card">
          <div className="pet-action-icon"><Icon name="grad" size={36} /></div>
          <div className="pet-action-label">Học bài</div>
          <div className="pet-action-hint">+<Icon name="apple" size={12} /> +Skills</div>
        </Link>
        <Link to="/practice" className="pet-action-card">
          <div className="pet-action-icon"><Icon name="gamepad" size={36} /></div>
          <div className="pet-action-label">Luyện tập</div>
          <div className="pet-action-hint">+<Icon name="smile" size={12} /> +Skills</div>
        </Link>
        <Link to="/collection" className="pet-action-card">
          <div className="pet-action-icon"><Icon name="box" size={36} /></div>
          <div className="pet-action-label">Bộ sưu tập</div>
          <div className="pet-action-hint">{Object.keys(petData.collection).length}/{Object.keys(PET_REGISTRY).length} pet</div>
        </Link>
        <Link to={`/shop?from=pet&pet=${petData.activePetId || ''}`} className="pet-action-card">
          <div className="pet-action-icon"><Icon name="bag" size={36} /></div>
          <div className="pet-action-label">Cửa hàng</div>
          <div className="pet-action-hint"><Icon name="res_milk" size={16} className="me-1" /> {(userData.wallet?.milk || userData.availableXP || 0).toLocaleString('vi-VN')}</div>
        </Link>
      </div>

      {/* Pokemon-style evolution animation */}
      {evoEvent?.stage === 'animation' && (
        <EvolutionAnimation
          oldEvo={evoEvent.oldEvo}
          newEvo={evoEvent.newEvo}
          petName={evoEvent.petName}
          onComplete={() => setEvoEvent((e) => e ? { ...e, stage: 'result' } : e)}
          onSkip={()    => setEvoEvent((e) => e ? { ...e, stage: 'result' } : e)}
        />
      )}

      {/* Evolution result modal with share */}
      {evoEvent?.stage === 'result' && (
        <div className="cowdi-evo-result-overlay" role="dialog">
          <div className="cowdi-evo-result-card">
            <div className="cowdi-evo-result-title"><Icon name="party" size={24} /> {evoEvent.petName} vừa tiến hóa!</div>
            <div className="cowdi-evo-result-pet">
              {evoEvent.newEvo?.image ? (
                <img src={evoEvent.newEvo.image} alt={evoEvent.newEvo.name} />
              ) : (
                <span style={{ fontSize: '6rem' }} className="emoji-big"><Emoji e={evoEvent.newEvo?.emoji || '✨'} size={96} /></span>
              )}
            </div>
            <div className="cowdi-evo-result-name">{evoEvent.newEvo?.name}</div>
            <div className="cowdi-evo-result-actions">
              <button type="button" className="btn btn-cowdi-primary fw-bold" onClick={openShareForEvo}>
                <Icon name="gift" size={18} /> Khoe & mời bạn
              </button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => setEvoEvent(null)}>
                Đóng
              </button>
            </div>
          </div>
          <style>{`
            .cowdi-evo-result-overlay {
              position: fixed; inset: 0; z-index: 1201;
              background: rgba(10, 6, 20, 0.78);
              display: flex; align-items: center; justify-content: center;
              padding: 20px;
              animation: cowdiEvoResultIn 0.3s ease-out;
            }
            @keyframes cowdiEvoResultIn { from { opacity: 0; } to { opacity: 1; } }
            .cowdi-evo-result-card {
              background: linear-gradient(180deg, #fff 0%, #fff7e3 100%);
              border-radius: 20px;
              padding: 28px 24px;
              max-width: 360px; width: 100%;
              text-align: center;
              box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 0 4px rgba(255,215,100,0.4);
              animation: cowdiEvoResultPop 0.45s cubic-bezier(.2,1.4,.4,1);
            }
            @keyframes cowdiEvoResultPop {
              0%   { transform: scale(0.7) translateY(20px); opacity: 0; }
              100% { transform: scale(1) translateY(0); opacity: 1; }
            }
            .cowdi-evo-result-title {
              font-size: 1.15rem; font-weight: 700; color: #6a3d00;
              margin-bottom: 14px;
            }
            .cowdi-evo-result-pet {
              width: 180px; height: 180px; margin: 0 auto 12px;
              display: flex; align-items: center; justify-content: center;
              background: radial-gradient(circle, #fffbe4 0%, transparent 70%);
            }
            .cowdi-evo-result-pet img {
              width: 100%; height: 100%; object-fit: contain;
              filter: drop-shadow(0 6px 14px rgba(0,0,0,0.2));
              animation: cowdiEvoResultBob 2s ease-in-out infinite;
            }
            @keyframes cowdiEvoResultBob {
              0%, 100% { transform: translateY(0); }
              50%      { transform: translateY(-8px); }
            }
            .cowdi-evo-result-name {
              font-size: 1.4rem; font-weight: 800;
              background: linear-gradient(90deg, #ff8c42, #ff5e62);
              -webkit-background-clip: text; background-clip: text;
              -webkit-text-fill-color: transparent;
              margin-bottom: 18px;
            }
            .cowdi-evo-result-actions {
              display: flex; flex-direction: column; gap: 10px;
            }
            .cowdi-evo-result-actions .btn { padding: 10px 18px; border-radius: 12px; }
          `}</style>
        </div>
      )}

      {/* Share sheet (pre-filled with evolution message) */}
      <InviteSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        prefilledMessage={sharePrefill}
      />
    </div>
  );
}


// Bộ sưu tập rỗng (người mới): không treo "Đang tải pet..." mà cho chọn pet đầu tiên
function FirstPetScreen({ starterState, onRetry }) {
  const status = starterState?.status || 'idle';
  const pendingInvite = starterState?.pendingInvite;
  return (
    <div className="text-center py-5 fade-in" style={{ maxWidth: 420, margin: '0 auto' }}>
      <div style={{ fontSize: '5rem' }} className="emoji-big"><Icon name="egg" size={96} /></div>
      <h2 className="fw-bold mt-3">Chọn pet đầu tiên</h2>
      {status === 'pending' && pendingInvite ? (
        <>
          <p className="text-muted">Bạn có quà pet khởi đầu từ lời mời của bạn bè: nhận Cowdi hoặc quay 1 lượt miễn phí.</p>
          <Link to={`/i/${pendingInvite}`} className="btn btn-cowdi-primary btn-lg w-100">
            🎁 Chọn pet đầu tiên →
          </Link>
        </>
      ) : status === 'error' ? (
        <>
          <p className="text-muted">{starterState?.error || 'Không tải được pet.'}</p>
          <button type="button" className="btn btn-cowdi-primary btn-lg w-100" onClick={onRetry}>
            <Icon name="refresh" size={18} /> Thử lại
          </button>
        </>
      ) : status === 'checking' ? (
        <>
          <div className="spinner-border text-cowdi-primary my-3" role="status" />
          <p className="text-muted">Đang chuẩn bị pet cho bạn...</p>
        </>
      ) : (
        <>
          <p className="text-muted">Bạn chưa có pet nào.</p>
          <button type="button" className="btn btn-cowdi-primary btn-lg w-100" onClick={onRetry}>
            🐮 Nhận Cowdi
          </button>
        </>
      )}
    </div>
  );
}
