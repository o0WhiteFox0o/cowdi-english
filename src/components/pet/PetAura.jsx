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
  const item = auraItem || (effectId ? COSMETIC_MAP[effectId] : null);

  const cfg = useMemo(() => {
    if (!item && !configOverride) return null;
    const base = resolveAuraConfig(item, speciesId, stage, overrides);
    return configOverride ? { ...base, ...configOverride } : base;
  }, [item, speciesId, stage, overrides, configOverride]);

  if (!cfg) return null;
  if (layer === 'front' && cfg.layer !== 'both') return null;

  const count = Math.max(1, Math.min(16, Number(cfg.count) || 6));
  const radiusPx = Math.round(petSize * (Number(cfg.radius) || 0.62));
  const durationSec = Math.max(1.2, 6 / Math.max(0.25, Number(cfg.speed) || 1));
  const particleSize = Math.max(16, Math.round(petSize * 0.16));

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
      {/* Vòng sáng nền (chỉ vẽ ở lớp behind) */}
      {layer === 'behind' && (
        <div
          className="pet-aura-glow"
          style={{
            width: `${Math.round(radiusPx * 1.9)}px`,
            height: `${Math.round(radiusPx * 1.9)}px`,
            background: `radial-gradient(circle, ${cfg.glowColor || 'rgba(255,215,0,0.42)'} 0%, transparent 70%)`,
            borderColor: cfg.type === 'ring' ? (cfg.glowColor || 'rgba(255,215,0,0.55)') : 'transparent',
            animationDuration: `${durationSec}s`,
          }}
        />
      )}

      {/* Các hạt bay quanh tâm pet */}
      {cfg.type !== 'glow' && indices.map((i) => {
        const angleDeg = (360 / count) * i;
        const angleRad = (angleDeg * Math.PI) / 180;
        const x = Math.round(Math.cos(angleRad) * radiusPx);
        const y = Math.round(Math.sin(angleRad) * radiusPx * (cfg.type === 'ring' ? 0.82 : 0.9));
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
            {cfg.image ? (
              <img
                src={cfg.image}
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
          .pet-aura-particle { display: none !important; }
          .pet-aura-glow { animation: none !important; opacity: 0.85 !important; }
        }
      `}</style>
    </div>
  );
}
