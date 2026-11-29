import { createPortal } from 'react-dom';
import Icon from '../../components/Icon';

export default function HowToEarnSheet({ open, onClose }) {
  if (!open) return null;

  return createPortal(
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
      onClick={onClose}
    >
      <div
        className="bg-white w-100 shadow d-flex flex-column"
        style={{
          maxWidth: '560px',
          maxHeight: 'min(85dvh, 720px)',
          borderRadius: '20px',
          overflow: 'hidden',
          animation: 'cowdiSlideUp 0.22s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header cố định */}
        <div className="d-flex justify-content-between align-items-center px-3 px-md-4 pt-3 pb-2 border-bottom flex-shrink-0">
          <div className="d-flex align-items-center gap-2">
            <span className="fs-4">💡</span>
            <h3 className="shop-sheet-title mb-0">Cách kiếm tài nguyên</h3>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-light rounded-circle p-1"
            onClick={onClose}
            aria-label="Đóng"
            style={{ width: '32px', height: '32px' }}
          >
            ✕
          </button>
        </div>

        {/* Nội dung cuộn bên trong khung */}
        <div className="px-3 px-md-4 py-3 flex-grow-1" style={{ overflowY: 'auto' }}>

        {/* 1. Sữa */}
        <div className="mb-4">
          <div className="d-flex align-items-center gap-2 mb-2">
            <Icon name="res_milk" size={22} />
            <h6 className="fw-bold text-primary mb-0">Sữa — Học tập &amp; Giữ nhịp</h6>
          </div>
          <p className="text-muted small mb-2">
            Dùng để tiến hoá pet và mua vật phẩm giữ nhịp chuỗi học.
          </p>
          <div className="list-group list-group-flush small border rounded">
            {[
              { label: 'Bài học mới hoàn thành', reward: '~170 Sữa' },
              { label: 'Ôn lại bài học đã xong', reward: '1/3 Sữa (~57)' },
              { label: 'Nhiệm vụ hàng ngày', reward: '+30 Sữa / nhiệm vụ' },
              { label: 'Hoàn thành đủ 3 nhiệm vụ ngày', reward: '+75 Sữa bonus' },
              { label: 'Quiz trọn điểm (100%)', reward: '+45 Sữa' },
              { label: 'Streak 3 ngày liên tiếp', reward: '+60 Sữa' },
              { label: 'Streak 7 ngày liên tiếp', reward: '+150 Sữa' },
              { label: 'Mỗi thành tựu mới mở khoá', reward: '+90 Sữa' },
              { label: 'Khế ước 7 ngày thành công', reward: 'Lãi +150 ~ 750 Sữa (×1.5)' },
              { label: 'Giờ vàng (Đồng hồ Cowdi)', reward: '+10% Sữa (tối đa 3 bài/ngày)' },
            ].map((item, idx) => (
              <div key={idx} className="list-group-item d-flex justify-content-between align-items-center py-2 px-3">
                <span>{item.label}</span>
                <span className="fw-bold text-primary">{item.reward}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Gem */}
        <div className="mb-4">
          <div className="d-flex align-items-center gap-2 mb-2">
            <Icon name="res_gem" size={22} />
            <h6 className="fw-bold text-info mb-0">Gem — Tiến hoá, Đổi đá &amp; Gacha</h6>
          </div>
          <p className="text-muted small mb-2">
            Tài nguyên quý hiếm nhận từ các cột mốc hoàn thành bài học và unit.
          </p>
          <div className="list-group list-group-flush small border rounded">
            {[
              { label: 'Mỗi 2 bài học mới hoàn thành', reward: '+1 Gem' },
              { label: 'Hoàn thành Unit (Checkpoint)', reward: '+1 Gem' },
              { label: 'Unit đạt 100% (toàn bộ bài trọn điểm)', reward: '+2 Gem nữa' },
              { label: 'Tặng pet qua thiệp mời (khi bạn học 3 bài)', reward: '+3 Gem' },
              { label: 'Mốc mời bạn học thật (3 / 5 / 10 / 20 bạn)', reward: '1–2 Vé gacha + Danh hiệu' },
            ].map((item, idx) => (
              <div key={idx} className="list-group-item d-flex justify-content-between align-items-center py-2 px-3">
                <span>{item.label}</span>
                <span className="fw-bold text-info">{item.reward}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Đá nguyên tố */}
        <div className="mb-3">
          <div className="d-flex align-items-center gap-2 mb-2">
            <Icon name="res_stone" size={22} />
            <h6 className="fw-bold text-secondary mb-0">Đá nguyên tố — Mốc tiến hoá C4 &amp; C5</h6>
          </div>
          <p className="text-muted small mb-2">
            Vật phẩm quan trọng để đánh thức tiềm năng tối thượng của pet.
          </p>
          <div className="list-group list-group-flush small border rounded">
            {[
              { label: 'Mỗi 10 bài học mới hoàn thành', reward: '+1 Đá nguyên tố' },
              { label: 'Đổi từ Gem tại Ví tài khoản (15 Gem)', reward: '1 Đá / tuần (reset thứ Hai)' },
              { label: 'Ghép mảnh đá nguyên tố', reward: '10 Mảnh = 1 Đá' },
            ].map((item, idx) => (
              <div key={idx} className="list-group-item d-flex justify-content-between align-items-center py-2 px-3">
                <span>{item.label}</span>
                <span className="fw-bold text-secondary">{item.reward}</span>
              </div>
            ))}
          </div>
        </div>

        </div>

        {/* Footer cố định */}
        <div className="px-3 px-md-4 py-3 border-top bg-white flex-shrink-0">
          <button
            type="button"
            className="btn btn-cowdi-primary w-100 py-2"
            onClick={onClose}
          >
            Đã hiểu
          </button>
        </div>
      </div>

      <style>{`
        @keyframes cowdiSlideUp {
          from { transform: translateY(24px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>,
    document.body
  );
}
