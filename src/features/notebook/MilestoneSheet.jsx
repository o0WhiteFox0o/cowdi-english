// Sheet Thành tích Sổ tay từ (v3.2): hiển thị toàn bộ mốc từ Đã nhớ và tiến độ tới mốc kế tiếp.
import { NOTEBOOK_MILESTONES, getNextMilestone } from './notebookStore';

export default function MilestoneSheet({ open, rememberedCount = 0, onClose }) {
  if (!open) return null;

  const { nextMilestone, toMilestone } = getNextMilestone(rememberedCount);
  const pct = nextMilestone > 0 ? Math.min(100, Math.round((rememberedCount / nextMilestone) * 100)) : 100;

  return (
    <div className="nb-sheet-backdrop" role="dialog" aria-modal="true" aria-label="Thành tích Sổ tay từ" onClick={onClose}>
      <div className="nb-sheet nb-milestone-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="nb-sheet-header">
          <h3 className="nb-sheet-title">🏆 Thành tích Sổ tay</h3>
          <button type="button" className="nb-icon-btn" onClick={onClose} aria-label="Đóng">✕</button>
        </div>

        <div className="nb-mile-progress-box">
          <div className="nb-mile-progress-head">
            <span>Đã nhớ <strong>{rememberedCount}</strong> từ</span>
            <span>Mốc tiếp theo: <strong>{nextMilestone}</strong> (còn {toMilestone})</span>
          </div>
          <div className="nb-mile-bar" aria-hidden="true">
            <div className="nb-mile-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <ul className="nb-mile-list">
          {NOTEBOOK_MILESTONES.map((m) => {
            const reached = rememberedCount >= m;
            const isNext = m === nextMilestone;
            return (
              <li
                key={m}
                className={`nb-mile-item${reached ? ' is-reached' : isNext ? ' is-next' : ''}`}
              >
                <span className="nb-mile-icon" aria-hidden="true">
                  {reached ? '🏅' : isNext ? '🎯' : '🔒'}
                </span>
                <span className="nb-mile-name">Nhớ {m} từ</span>
                <span className="nb-mile-status">
                  {reached ? 'Đã đạt' : isNext ? `Còn ${m - rememberedCount}` : 'Chưa mở'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
