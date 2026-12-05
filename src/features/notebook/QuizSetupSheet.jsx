// Sheet chọn cách ôn (Addendum v3.3 P3):
// Chỉ còn 2 câu hỏi: "Ai ôn?" (Con ôn với {petName} · Ba mẹ ôn cùng con) và "Bao nhiêu từ?" (10 · 20 · Cả trang).
import { useState } from 'react';

export default function QuizSetupSheet({
  open,
  petName = 'Cowdi',
  pageWordCount = 0,
  onClose,
  onStart,
}) {
  const [mode, setMode] = useState('self'); // 'self' | 'parent'
  const [count, setCount] = useState(10); // 10 | 20 | 'all'

  if (!open) return null;

  const handleConfirm = () => {
    const actualCount = count === 'all' ? pageWordCount : Math.min(count, pageWordCount);
    if (actualCount <= 0) return;
    onStart({ mode, count: actualCount });
  };

  return (
    <div className="nb-sheet-backdrop" role="dialog" aria-modal="true" aria-label="Chọn cách ôn sổ tay" onClick={onClose}>
      <div className="nb-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="nb-sheet-header">
          <h3 className="nb-sheet-title">Chọn cách ôn</h3>
          <button type="button" className="nb-icon-btn" onClick={onClose} aria-label="Đóng">✕</button>
        </div>

        <div className="nb-sheet-section">
          <div className="nb-sheet-label">Ai ôn?</div>
          <div className="nb-choice-grid nb-choice-grid--2">
            <button
              type="button"
              className={`nb-choice-btn${mode === 'self' ? ' is-active' : ''}`}
              onClick={() => setMode('self')}
            >
              <span className="nb-choice-main">Con ôn với {petName}</span>
              <span className="nb-choice-sub">{petName} hỏi trắc nghiệm 3 lựa chọn</span>
            </button>
            <button
              type="button"
              className={`nb-choice-btn${mode === 'parent' ? ' is-active' : ''}`}
              onClick={() => setMode('parent')}
            >
              <span className="nb-choice-main">Ba mẹ ôn cùng con</span>
              <span className="nb-choice-sub">Con nói to, ba mẹ bấm chấm</span>
            </button>
          </div>
        </div>

        <div className="nb-sheet-section">
          <div className="nb-sheet-label">Bao nhiêu từ?</div>
          <div className="nb-choice-grid nb-choice-grid--3">
            {[
              { value: 10, label: '10 từ' },
              { value: 20, label: '20 từ' },
              { value: 'all', label: `Cả trang (${pageWordCount})` },
            ].map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                className={`nb-pill-btn${count === opt.value ? ' is-active' : ''}`}
                onClick={() => setCount(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="nb-primary-btn nb-sheet-start"
          disabled={pageWordCount <= 0}
          onClick={handleConfirm}
        >
          Bắt đầu ôn
        </button>
      </div>
    </div>
  );
}
