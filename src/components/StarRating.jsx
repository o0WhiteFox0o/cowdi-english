/**
 * StarRating — Component hiển thị 1–3 sao dùng chung cho Bản đồ lộ trình (size="sm")
 * và Màn tổng kết bài học (size="lg").
 * Dùng đúng hình ngôi sao kawaii có viền đậm của dự án (/image/icons-ui/unit_08_cup_vang.png),
 * nền trong suốt, 2 trạng thái rõ ràng: đầy (vàng rực) và rỗng (xám mờ giữ nguyên viền).
 */
const STAR_IMG = '/image/icons-ui/unit_08_cup_vang.png';

export default function StarRating({
  count = 0,
  total = 3,
  size = 'sm',
  animate = false,
  className = '',
}) {
  const safeCount = Math.max(0, Math.min(total, Math.round(Number(count) || 0)));
  const px = size === 'lg' ? 42 : size === 'md' ? 24 : 20;
  const gap = size === 'lg' ? 10 : size === 'md' ? 4 : 3;

  return (
    <span
      className={`cowdi-stars cowdi-stars--${size}${className ? ` ${className}` : ''}`}
      aria-label={`Đạt ${safeCount} trên ${total} sao`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
        lineHeight: 1,
        background: 'transparent',
      }}
    >
      {Array.from({ length: total }, (_, idx) => {
        const lit = idx + 1 <= safeCount;
        return (
          <img
            key={idx}
            src={STAR_IMG}
            width={px}
            height={px}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={`cowdi-star-svg${lit ? ' is-earned' : ' is-empty'}${animate && lit ? ' is-pop' : ''}`}
            style={{
              display: 'block',
              objectFit: 'contain',
              flexShrink: 0,
              userSelect: 'none',
              filter: lit
                ? 'drop-shadow(0 1px 2px rgba(217, 119, 6, 0.35))'
                : 'grayscale(1) brightness(1.15) opacity(0.32)',
              transition: 'filter 0.2s ease, transform 0.2s ease',
            }}
          />
        );
      })}
    </span>
  );
}
