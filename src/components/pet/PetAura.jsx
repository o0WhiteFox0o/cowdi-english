import { useMemo } from 'react';
import { COSMETIC_MAP, resolveAuraConfig } from '../../../shared/cosmetics-data.js';
import Emoji from '../Emoji';

/**
 * Hiển thị hào quang bám quanh tâm thú cưng:
 * - layer="behind" (z-index: 1): vòng sáng + hạt phía sau pet.
 * - layer="front" (z-index: 3): vài hạt bay ngang trước mặt khi aura.layer === 'both'.
 * Tôn trọng prefers-reduced-motion: chỉ giữ vòng sáng tĩnh.
 */
export default function PetAura({
  effectId = null,
  auraItem = null,
  speciesId = 'cowdi',
  stage = 0,
  layer = 'behind', // 'behind' | 'front'
  petSize = 140,
  overrides = null,
  configOverride = null,
}) {
  const rawItem = auraItem || (effectId ? COSMETIC_MAP[effectId] : null);
  const fallbackItem = rawItem?.id ? COSMETIC_MAP[rawItem.id] : null;
  const item = fallbackItem
    ? { ...fallbackItem, ...rawItem, aura: rawItem?.aura || fallbackItem.aura }
    : rawItem;
  const ringImg = item?.auraRingImage || fallbackItem?.auraRingImage || null;

  const cfg = useMemo(() => {
    if (!item && !configOverride) return null;
    const base = resolveAuraConfig(item, speciesId, stage, overrides);
    const merged = configOverride ? { ...base, ...configOverride } : base;
    // Luôn chia hạt ra cả lớp trước & sau pet (trừ kiểu glow) để hào quang nổi bật rõ trên mọi nền phòng
    if (merged.type !== 'glow' && merged.layer !== 'both') {
      return { ...merged, layer: 'both' };
    }
    return merged;
  }, [item, speciesId, stage, overrides, configOverride]);

  if (!cfg) return null;
  if (layer === 'front' && cfg.layer !== 'both') return null;

  const particleImg = cfg.image || item?.iconImage || fallbackItem?.iconImage || null;

  const count = Math.max(1, Math.min(16, Number(cfg.count) || 6));
  const radiusPx = Math.round(petSize * (Number(cfg.radius) || 0.62));
  const ringSizePx = Math.round(petSize * 1.92);
  const durationSec = Math.max(1.2, 6 / Math.max(0.25, Number(cfg.speed) || 1));
  const particleSize = Math.max(20, Math.round(petSize * 0.19));
  const spinRing = cfg.type === 'orbit' || cfg.type === 'ring' || item?.id === 'effect_galaxy_spin' || item?.id === 'effect_golden_dragon' || item?.id === 'effect_leaves' || item?.id === 'effect_cherry_petals';

  // Chia hạt cho lớp sau & lớp trước (nếu layer === 'both')
  const indices = [];
  for (let i = 0; i < count; i++) {
    const isFrontParticle = cfg.layer === 'both' && i % 3 === 0;
    if ((layer === 'front' && isFrontParticle) || (layer === 'behind' && !isFrontParticle)) {
      indices.push(i);
    }
  }

  const centerStyle = {
    left: `${50 + (Number(cfg.offsetX) || 0) * 100}%`,
    top: `${50 + (Number(cfg.offsetY) || 0) * 100}%`,
    transform: `translate(-50%, -50%) scale(${Number(cfg.scale) || 1})`,
    opacity: Number(cfg.opacity ?? 0.85),
    zIndex: layer === 'front' ? 3 : 1,
    pointerEvents: 'none',
  };

  return (
    <div
      className={`pet-aura-layer pet-aura-${layer} pet-aura-type-${cfg.type || 'orbit'}`}
      style={centerStyle}
      aria-hidden="true"
    >
      {/* Vòng sáng nền + Ảnh Vòng Hào Quang vẽ riêng (chỉ vẽ ở lớp behind) */}
      {layer === 'behind' && (
        <>
          <div
            className="pet-aura-glow"
            style={{
              width: `${Math.round(radiusPx * 2.0)}px`,
              height: `${Math.round(radiusPx * 2.0)}px`,
              background: `radial-gradient(circle, ${cfg.glowColor || 'rgba(255,215,0,0.42)'} 0%, transparent 72%)`,
              borderColor: 'transparent',
              animationDuration: `${durationSec}s`,
            }}
          />
          {ringImg && (
            <img
              src={ringImg}
              alt=""
              className={`pet-aura-ring-art ${spinRing ? 'is-spin' : 'is-breathe'}`}
              style={{
                width: `${ringSizePx}px`,
                height: `${ringSizePx}px`,
                animationDuration: spinRing ? `${Math.max(12, durationSec * 3.2)}s` : `${Math.max(2.6, durationSec * 0.75)}s`,
              }}
            />
          )}
        </>
      )}

      {/* Các hạt bay quanh tâm pet (đẩy rộng ra 2 bên khi rơi/bay để không bị thân Pet che) */}
      {cfg.type !== 'glow' && indices.map((i) => {
        const angleDeg = (360 / count) * i;
        const angleRad = (angleDeg * Math.PI) / 180;
        let x = Math.round(Math.cos(angleRad) * radiusPx);
        if ((cfg.type === 'fall' || cfg.type === 'rise') && Math.abs(x) < radiusPx * 0.48) {
          x = Math.round((x >= 0 ? 1 : -1) * radiusPx * 0.68);
        }
        const y = Math.round(Math.sin(angleRad) * radiusPx * (cfg.type === 'ring' ? 0.84 : 0.92));
        const delay = `${((i / count) * -durationSec).toFixed(2)}s`;

        return (
          <span
            key={i}
            className="pet-aura-particle"
            style={{
              '--aura-x': `${x}px`,
              '--aura-y': `${y}px`,
              '--aura-r': `${radiusPx}px`,
              '--aura-angle': `${angleDeg}deg`,
              animationDuration: `${durationSec}s`,
              animationDelay: delay,
            }}
          >
            {particleImg ? (
              <img
                src={particleImg}
                alt=""
                style={{ width: particleSize, height: particleSize, objectFit: 'contain' }}
              />
            ) : (
              <Emoji e={cfg.emoji || item?.emoji || '✨'} size={particleSize} />
            )}
          </span>
        );
      })}

      <style>{`
        .pet-aura-layer {
          position: absolute;
          width: 0;
          height: 0;
          pointer-events: none;
        }
        .pet-aura-glow {
          position: absolute;
          left: 0;
          top: 0;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          border: 2px solid transparent;
          animation: petAuraGlowPulse 3s ease-in-out infinite;
        }
        .pet-aura-ring-art {
          position: absolute;
          left: 0;
          top: 0;
          transform: translate(-50%, -50%);
          object-fit: contain;
          pointer-events: none;
          filter: drop-shadow(0 2px 10px rgba(0,0,0,0.08));
        }
        .pet-aura-ring-art.is-spin {
          animation: petAuraSpin 18s linear infinite;
        }
        .pet-aura-ring-art.is-breathe {
          animation: petAuraGlowPulse 3.2s ease-in-out infinite;
        }
        .pet-aura-type-ring .pet-aura-glow {
          border-style: dashed;
          animation: petAuraSpin 10s linear infinite;
        }
        .pet-aura-particle {
          position: absolute;
          left: 0;
          top: 0;
          transform: translate(calc(-50% + var(--aura-x)), calc(-50% + var(--aura-y)));
          filter: drop-shadow(0 2px 6px rgba(0,0,0,0.16));
        }
        .pet-aura-type-orbit .pet-aura-particle,
        .pet-aura-type-ring .pet-aura-particle {
          animation: petAuraOrbit linear infinite;
        }
        .pet-aura-type-rise .pet-aura-particle {
          animation: petAuraRise ease-in-out infinite;
        }
        .pet-aura-type-fall .pet-aura-particle {
          animation: petAuraFall ease-in-out infinite;
        }
        @keyframes petAuraGlowPulse {
          0%, 100% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.72; }
          50% { transform: translate(-50%, -50%) scale(1.06); opacity: 1; }
        }
        @keyframes petAuraSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes petAuraOrbit {
          from {
            transform: translate(-50%, -50%) rotate(var(--aura-angle)) translateX(var(--aura-r)) rotate(calc(-1 * var(--aura-angle)));
          }
          to {
            transform: translate(-50%, -50%) rotate(calc(var(--aura-angle) + 360deg)) translateX(var(--aura-r)) rotate(calc(-1 * (var(--aura-angle) + 360deg)));
          }
        }
        @keyframes petAuraRise {
          0% { transform: translate(calc(-50% + var(--aura-x) * 0.7), calc(-50% + var(--aura-r) * 0.7)) scale(0.8); opacity: 0; }
          25% { opacity: 0.95; }
          80% { opacity: 0.9; }
          100% { transform: translate(calc(-50% + var(--aura-x) * 0.85), calc(-50% - var(--aura-r) * 0.85)) scale(1.05); opacity: 0; }
        }
        @keyframes petAuraFall {
          0% { transform: translate(calc(-50% + var(--aura-x) * 0.85), calc(-50% - var(--aura-r) * 0.85)) rotate(-12deg); opacity: 0; }
          25% { opacity: 0.95; }
          80% { opacity: 0.9; }
          100% { transform: translate(calc(-50% + var(--aura-x) * 0.65), calc(-50% + var(--aura-r) * 0.85)) rotate(16deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          /* Không ẩn hào quang khi điện thoại bật Tiết kiệm pin — giữ hạt & vòng sáng hiển thị dịu */
          .pet-aura-particle { animation-duration: 9s !important; opacity: 0.9 !important; }
          .pet-aura-glow { opacity: 0.85 !important; }
        }
      `}</style>
    </div>
  );
}
