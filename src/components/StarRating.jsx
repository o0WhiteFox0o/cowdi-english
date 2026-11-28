/**
 * StarRating — Component hiển thị 1–3 sao dùng chung cho Bản đồ lộ trình (size="sm")
 * và Màn tổng kết bài học (size="lg").
 * Chỉ có đúng 2 trạng thái rõ ràng: đầy (vàng #F59E0B) và rỗng (chỉ viền xám #CBD5E1).
 */
export default function StarRating({
  count = 0,
  total = 3,
  size = 'sm',
  animate = false,
  className = '',
}) {
  const safeCount = Math.max(0, Math.min(total, Math.round(Number(count) || 0)));
  const px = size === 'lg' ? 38 : size === 'md' ? 22 : 16;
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
      }}
    >
      {Array.from({ length: total }, (_, idx) => {
        const lit = idx + 1 <= safeCount;
        return (
          <svg
            key={idx}
            width={px}
            height={px}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`cowdi-star-svg${lit ? ' is-earned' : ' is-empty'}${animate && lit ? ' is-pop' : ''}`}
            style={{
              display: 'block',
              flexShrink: 0,
              filter: lit ? 'drop-shadow(0 1px 2px rgba(217, 119, 6, 0.35))' : 'none',
            }}
          >
            <path
              d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"
              fill={lit ? '#F59E0B' : 'none'}
              stroke={lit ? '#D97706' : '#CBD5E1'}
              strokeWidth={lit ? '1.6' : '1.9'}
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </span>
  );
}
