import { useState, useEffect } from 'react';
import Emoji from '../Emoji';
import { resolveWordImage } from '../../utils/imageOverrides';

/**
 * PictureVisual — Bộ vẽ hình dùng chung cho nhóm Mới học (Kiểm tra Unit, PictureLesson, F-01/02/03/06/08).
 * Thứ tự ưu tiên: image (ưu tiên ảnh từ hoặc override server) → swatch (ô màu) → count (đếm N emoji) → emoji.
 */
export default function PictureVisual({
  wordObj = null,
  stimulus = null,
  size = 120,
  className = '',
}) {
  const srcObj = stimulus || wordObj || {};
  const fallbackWord = wordObj?.word || '';
  const explicitImg = srcObj.image || wordObj?.image || null;
  const resolvedImg = explicitImg || (fallbackWord ? resolveWordImage(fallbackWord) : null);
  const swatch = srcObj.swatch || wordObj?.swatch || null;
  const count = Number(srcObj.count) || 0;
  const countEmoji = srcObj.countEmoji || null;
  const countMode = srcObj.countMode || null;
  const emoji = srcObj.emoji || wordObj?.emoji || wordObj?.illustration || null;

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedImg, fallbackWord]);

  if (resolvedImg && !imgFailed) {
    return (
      <img
        src={resolvedImg}
        alt={fallbackWord || ''}
        onError={() => setImgFailed(true)}
        className={`pic-visual-img ${className}`.trim()}
        style={{
          display: 'block',
          width: size,
          height: size,
          aspectRatio: '1 / 1',
          objectFit: 'contain',
          borderRadius: Math.max(10, Math.round(size * 0.14)),
        }}
      />
    );
  }

  if (swatch) {
    return (
      <span
        role="img"
        aria-label={wordObj?.meaning || fallbackWord || 'Màu mẫu'}
        className={`pic-visual-swatch ${className}`.trim()}
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          borderRadius: Math.max(12, Math.round(size * 0.2)),
          backgroundColor: swatch,
          border: '3px solid rgba(15, 23, 42, 0.18)',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.14)',
        }}
      />
    );
  }

  // Số đếm 1–5 (s1-num-1): vẽ N bản của cùng 1 emoji (vd 🐄🐄🐄)
  if (count >= 1 && count <= 5 && countEmoji) {
    const unitSize = count <= 2
      ? Math.round(size * 0.56)
      : count <= 3
        ? Math.round(size * 0.44)
        : Math.round(size * 0.38);
    return (
      <div
        role="img"
        aria-label={`${count} hình`}
        className={`pic-visual-count ${className}`.trim()}
        style={{
          minHeight: size,
          maxWidth: Math.max(size * 2.2, 220),
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: count >= 4 ? 6 : 8,
          padding: '6px 10px',
          borderRadius: 16,
          background: '#FFFDF7',
          border: '2px solid #F0E2C4',
        }}
      >
        {Array.from({ length: count }, (_, idx) => (
          <Emoji key={idx} e={countEmoji} size={unitSize} />
        ))}
      </div>
    );
  }

  // Số 6–10 (s1-num-2): hiện emoji số (6️⃣…🔟) cỡ lớn; nếu không có emoji số thì hiện N chấm 2 hàng
  if (count >= 6 && count <= 10 && countMode === 'number-emoji' && !emoji) {
    return (
      <div
        role="img"
        aria-label={`${count} chấm`}
        className={`pic-visual-dots ${className}`.trim()}
        style={{
          minHeight: size,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
          placeItems: 'center',
          padding: 12,
          borderRadius: 16,
          background: '#FFFDF7',
          border: '2px solid #F0E2C4',
        }}
      >
        {Array.from({ length: count }, (_, idx) => (
          <span
            key={idx}
            style={{
              width: Math.max(16, Math.round(size * 0.18)),
              height: Math.max(16, Math.round(size * 0.18)),
              borderRadius: '50%',
              background: '#F59E0B',
              border: '2px solid #B45309',
            }}
          />
        ))}
      </div>
    );
  }

  if (emoji) {
    return (
      <span
        className={`pic-visual-emoji ${className}`.trim()}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          lineHeight: 1,
        }}
      >
        <Emoji e={emoji} size={Math.round(size * 0.9)} />
      </span>
    );
  }

  return null;
}
