import Icon from './Icon';

/**
 * Hiển thị biệt danh bạn bè kèm icon `friend_copy` (không dùng chữ "Bóng").
 * Dùng đồng nhất ở tấm chọn đối thủ, HUD trong ván và màn kết quả Mini Games.
 */
export default function FriendCopyName({
  nickname = 'Ẩn danh',
  size = 16,
  showTooltip = true,
  className = '',
  maxWidth = 140,
}) {
  const safeName = String(nickname || 'Ẩn danh').trim() || 'Ẩn danh';
  const tooltipText = `Bản sao do Cowdi tạo từ việc học của ${safeName}. ${safeName} không cần online.`;

  return (
    <span
      className={`d-inline-flex align-items-center gap-1 ${className}`.trim()}
      aria-label={`${safeName}, bản sao`}
      title={showTooltip ? tooltipText : undefined}
    >
      <span
        className="text-truncate"
        style={{ maxWidth, display: 'inline-block', verticalAlign: 'bottom' }}
      >
        {safeName}
      </span>
      <span
        role={showTooltip ? 'img' : undefined}
        aria-label={showTooltip ? tooltipText : undefined}
        title={showTooltip ? tooltipText : undefined}
        style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, cursor: showTooltip ? 'help' : 'default' }}
      >
        <Icon name="friend_copy" size={size} />
      </span>
    </span>
  );
}
