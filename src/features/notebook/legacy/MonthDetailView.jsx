// Trang chi tiết tháng trong Sổ tay từ (v3.2):
// Xem đầy đủ danh sách từ theo tháng, lọc theo trạng thái (Đã nhớ / Đã gặp / Có thể quên), nghe phát âm và mở ôn cả trang.
import { useMemo, useState } from 'react';
import { usePetDirector } from '../../pet-director/DirectorContext';
import {
  CORRECT_REMEMBER_THRESHOLD,
  SEEN_REMEMBER_THRESHOLD,
  isWordMayForget,
  isWordRemembered,
  todayDateStr,
} from '../notebookStore';

const SOURCE_ICON = {
  lesson: { icon: 'Bài học', label: 'Từ bài học Cowdi' },
  web: { icon: 'Web', label: 'Từ tra trên web bằng Cowdi Dict' },
  card: { icon: 'Thẻ', label: 'Từ quét thẻ Cowdi' },
};

export function formatMonthLabel(monthKey) {
  if (!monthKey || !monthKey.includes('-')) return monthKey || '';
  const [y, m] = monthKey.split('-');
  return `Tháng ${Number(m)}/${y}`;
}

export default function MonthDetailView({
  monthKey,
  items = [],
  petName = 'Cowdi',
  onBack,
  onOpenSetup,
}) {
  const { speakText } = usePetDirector();
  const [filter, setFilter] = useState('all'); // 'all' | 'remembered' | 'seen' | 'may_forget'
  const today = todayDateStr();

  const counts = useMemo(() => {
    let remembered = 0;
    let seen = 0;
    let mayForget = 0;
    for (const item of items) {
      if (isWordRemembered(item)) {
        remembered += 1;
      } else {
        seen += 1;
        if (isWordMayForget(item, today)) mayForget += 1;
      }
    }
    return { all: items.length, remembered, seen, mayForget };
  }, [items, today]);

  const filtered = useMemo(() => {
    if (filter === 'remembered') return items.filter((i) => isWordRemembered(i));
    if (filter === 'seen') return items.filter((i) => !isWordRemembered(i));
    if (filter === 'may_forget') return items.filter((i) => isWordMayForget(i, today));
    return items;
  }, [items, filter, today]);

  return (
    <div className="nb-month-detail">
      <header className="nb-month-header">
        <button type="button" className="nb-secondary-btn nb-back-btn" onClick={onBack}>
          ← Bìa sổ
        </button>
        <div className="nb-month-heading">
          <h2 className="nb-month-title">{formatMonthLabel(monthKey)}</h2>
          <div className="nb-month-sub">
            {counts.all} từ · {counts.remembered} Đã nhớ
            {counts.mayForget > 0 ? ` · ${counts.mayForget} Có thể quên` : ''}
          </div>
        </div>
      </header>

      <div className="nb-cover-actions">
        <button
          type="button"
          className="nb-primary-btn"
          disabled={items.length === 0}
          onClick={() => onOpenSetup(items)}
        >
          Ôn trang này cùng {petName} ({items.length} từ)
        </button>
      </div>

      <div className="nb-month-tabs" role="tablist" aria-label="Lọc từ trong tháng">
        {[
          { id: 'all', label: `Tất cả (${counts.all})` },
          { id: 'remembered', label: `Đã nhớ (${counts.remembered})` },
          { id: 'seen', label: `Đã gặp (${counts.seen})` },
          { id: 'may_forget', label: `Có thể quên (${counts.mayForget})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`nb-month-tab${filter === tab.id ? ' is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="nb-empty">Không có từ nào trong mục này.</div>
      ) : (
        <ul className="nb-word-list">
          {filtered.map((item) => {
            const rem = isWordRemembered(item);
            const forget = isWordMayForget(item, today);
            const badge = rem
              ? { text: 'Đã nhớ', cls: 'is-ok' }
              : forget
                ? { text: 'Có thể quên', cls: 'is-warn' }
                : { text: 'Đã gặp', cls: 'is-learning' };

            return (
              <li key={item.word} className="nb-word-row">
                <button
                  type="button"
                  className="nb-word-speak"
                  onClick={() => speakText(item.word)}
                  aria-label={`Nghe từ ${item.word}`}
                >
                  🔊
                </button>
                <div className="nb-word-main">
                  <div className="nb-word-en">
                    {item.illustration && !String(item.illustration).startsWith('/') && (
                      <span className="nb-word-emo" aria-hidden="true">{item.illustration} </span>
                    )}
                    {item.word}
                    {item.pos && <span className="nb-word-pos">({item.pos})</span>}
                  </div>
                  <div className="nb-word-vi">{item.meaning}</div>
                  <div className="nb-word-meta">
                    {SOURCE_ICON[item.source] && (
                      <span title={SOURCE_ICON[item.source].label} aria-label={SOURCE_ICON[item.source].label}>
                        {SOURCE_ICON[item.source].icon} ·{' '}
                      </span>
                    )}
                    {rem
                      ? 'Đã nhớ ✓'
                      : `Đã gặp ${Math.min(item.seenCount || 1, SEEN_REMEMBER_THRESHOLD)}/${SEEN_REMEMBER_THRESHOLD}${(item.correctCount || 0) > 0 ? ` · đúng ${item.correctCount}/${CORRECT_REMEMBER_THRESHOLD}` : ''}`}
                  </div>
                </div>
                <span className={`nb-badge ${badge.cls}`}>{badge.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
