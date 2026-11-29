import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import { getEvolutionInfo, SHOP_ITEMS, PET_REGISTRY } from '../../data/pets';
import { COSMETIC_MAP } from '../../../shared/cosmetics-data.js';
import Emoji from '../Emoji';
import PetAura from './PetAura';

export default function PetPreview({
  pet,
  previewItem = null,
  previewType = 'room',
  auraOverrides = null,
  auraConfigOverride = null,
  className = '',
  style = {},
  height = 180,
}) {
  if (!pet) return null;
  const species = PET_REGISTRY[pet.speciesId];
  if (!species) return null;
  const evo = getEvolutionInfo(pet.speciesId, pet.evolution);

  // 1. Nền (Backgrounds / Rooms)
  const resolveRoomBg = (room) => {
    if (!room) return null;
    const img = room.bgImage || room.imageUrl;
    if (img) {
      return `url('${img}') center / cover no-repeat${room.bgStyle ? `, ${room.bgStyle}` : ''}`;
    }
    return room.bgStyle || null;
  };
  const isBgPreview = previewItem && (previewType === 'room' || previewItem.category === 'room' || previewItem.bgStyle || previewItem.bgImage || previewItem.imageUrl);
  let activeBg = '#f8f9fa';
  let activeRoom = null;

  if (isBgPreview) {
    activeBg = resolveRoomBg(previewItem) || '#e8f5e9';
    activeRoom = previewItem;
  } else if (pet.cosmetics?.room) {
    activeRoom = COSMETIC_MAP[pet.cosmetics.room] || SHOP_ITEMS.find((i) => i.id === pet.cosmetics.room);
    const resolved = resolveRoomBg(activeRoom);
    if (resolved) {
      activeBg = resolved;
    }
  }

  // 2. Hào quang (Effects / Auras)
  const isAuraPreview = previewItem && (previewType === 'effect' || previewItem.emoji);
  const activeAura = isAuraPreview
    ? previewItem
    : (pet.cosmetics?.effect
        ? (COSMETIC_MAP[pet.cosmetics.effect] || SHOP_ITEMS.find((i) => i.id === pet.cosmetics.effect))
        : null);

  // 3. Mũ & Trang phục đang mặc
  const activeHat = pet.cosmetics?.hat ? SHOP_ITEMS.find((i) => i.id === pet.cosmetics.hat) : null;
  const activeOutfit = pet.cosmetics?.outfit ? SHOP_ITEMS.find((i) => i.id === pet.cosmetics.outfit) : null;

  return (
    <div
      className={`pet-preview-box position-relative d-flex flex-column align-items-center justify-content-center overflow-hidden ${className}`}
      style={{
        background: activeBg,
        minHeight: `${height}px`,
        borderRadius: '16px',
        transition: 'background 0.3s ease, border-color 0.25s ease',
        boxShadow: 'inset 0 0 20px rgba(0,0,0,0.03)',
        ...style,
      }}
    >
      {/* Hiệu ứng nền nhẹ trang trí theo chủ đề nếu có */}
      {activeRoom?.id === 'room_space' && (
        <div className="position-absolute w-100 h-100 pointer-events-none opacity-25" style={{ zIndex: 1 }}>
          <span style={{ position: 'absolute', top: '10px', left: '15%' }}>✨</span>
          <span style={{ position: 'absolute', top: '25px', right: '20%' }}>⭐</span>
          <span style={{ position: 'absolute', bottom: '15px', left: '30%' }}>🌟</span>
        </div>
      )}
      {activeRoom?.id === 'room_cherry_garden' && (
        <div className="position-absolute w-100 h-100 pointer-events-none opacity-35" style={{ zIndex: 1 }}>
          <span style={{ position: 'absolute', top: '15px', left: '10%', animation: 'petPetalDrift 4s ease-in-out infinite' }}>🌸</span>
          <span style={{ position: 'absolute', top: '40px', right: '12%', animation: 'petPetalDrift 3.5s ease-in-out infinite 1s' }}>🌸</span>
        </div>
      )}

      {/* 2. Mũ đang mặc (z-index 5) */}
      {activeHat && (
        <div
          className="position-absolute"
          style={{
            top: '8px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          <Emoji e={activeHat.emoji} size={38} />
        </div>
      )}

      {/* 3. Pet Avatar + Hào quang bám quanh tâm pet (behind z-index 1, pet z-index 2, front z-index 3) */}
      <div
        className="pet-image-wrapper position-relative d-flex align-items-center justify-content-center"
        style={{ zIndex: 2, height: '140px', width: '100%' }}
      >
        {(activeAura || auraConfigOverride) && (
          <PetAura
            auraItem={activeAura}
            speciesId={pet.speciesId}
            stage={pet.evolution || 0}
            layer="behind"
            petSize={130}
            overrides={auraOverrides}
            configOverride={auraConfigOverride}
          />
        )}
        <div style={{ position: 'relative', zIndex: 2 }}>
          <PetAvatar
            petId={pet.speciesId}
            stage={(pet.evolution || 0) + 1}
            group={species.group}
            bond={bondOf(pet.skills)}
            topSkill={topSkillOf(pet.skills)}
            mode="home"
            fallbackSrc={evo?.image}
            alt={evo?.name || pet.customName || species.name}
            className="pet-character-img"
            style={{ maxHeight: '135px', maxWidth: '140px', objectFit: 'contain' }}
          />
        </div>
        {(activeAura || auraConfigOverride) && (
          <PetAura
            auraItem={activeAura}
            speciesId={pet.speciesId}
            stage={pet.evolution || 0}
            layer="front"
            petSize={130}
            overrides={auraOverrides}
            configOverride={auraConfigOverride}
          />
        )}
      </div>

      {/* 4. Trang phục đang mặc (z-index 5) */}
      {activeOutfit && (
        <div
          className="position-relative"
          style={{
            zIndex: 5,
            marginTop: '-10px',
            pointerEvents: 'none',
          }}
        >
          <Emoji e={activeOutfit.emoji} size={26} />
        </div>
      )}

      <style>{`
        @keyframes petAuraSparkle {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.9; }
          50% { transform: translateY(-5px) scale(1.1); opacity: 1; }
        }
        @keyframes petGalaxySpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes petRainbowPulse {
          0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(1); }
          50% { opacity: 0.8; transform: translate(-50%, -50%) scale(1.08); }
        }
        @keyframes petPetalDrift {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(8px) rotate(20deg); }
        }
      `}</style>
    </div>
  );
}
