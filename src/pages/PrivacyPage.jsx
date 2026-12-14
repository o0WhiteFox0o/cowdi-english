/**
 * Trang Chính sách Quyền riêng tư (/privacy) — Song ngữ Việt/Anh
 * Đáp ứng yêu cầu Privacy Policy URL bắt buộc của Chrome Web Store, Edge Add-ons & Google OAuth.
 */
export default function PrivacyPage() {
  return (
    <div className="fade-in py-3" style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="card shadow-sm border-0" style={{ borderRadius: 18 }}>
        <div className="card-body p-4 p-md-5">
          <div className="d-flex align-items-center gap-3 mb-4">
            <img
              src="/assets/images/logo/MiniLogoCowdi.svg"
              alt="Cowdi English"
              style={{ width: 44, height: 44 }}
            />
            <div>
              <h2 className="fw-bold mb-0">Chính sách Quyền riêng tư (Privacy Policy)</h2>
              <small className="text-muted">
                Áp dụng cho Cowdi English Web/PWA & tiện ích trình duyệt Cowdi Dict · Cập nhật: 12/2026
              </small>
            </div>
          </div>

          <section className="mb-4">
            <h5 className="fw-bold">1. Nguyên tắc thu thập dữ liệu tối thiểu</h5>
            <p className="text-secondary mb-2">
              Cowdi English và tiện ích trình duyệt <strong>Cowdi Dict</strong> chỉ xử lý dữ liệu phục vụ trực tiếp cho mục đích tra cứu từ điển và học tiếng Anh của người dùng:
            </p>
            <ul className="text-secondary">
              <li>
                <strong>Văn bản tra cứu:</strong> Chỉ những từ hoặc đoạn văn do bạn chủ động nhấp đúp (double-click), bôi đen bấm dịch hoặc gõ vào ô tra cứu mới được gửi tới dịch vụ dịch thuật/từ điển để hiển thị nghĩa. Tiện ích <strong>không</strong> thu thập lịch sử duyệt web ngầm.
              </li>
              <li>
                <strong>Bảo vệ vùng nhạy cảm:</strong> Tiện ích tự động bỏ qua mọi ô nhập mật khẩu (<code>input[type=&quot;password&quot;]</code>).
              </li>
              <li>
                <strong>Sổ từ cá nhân:</strong> Khi bạn chưa đăng nhập, từ vựng đánh dấu lưu chỉ nằm cục bộ trong trình duyệt của bạn (<code>chrome.storage.local</code>). Khi bạn đăng nhập Cowdi English, chỉ các từ bạn chủ động bấm <em>Lưu</em>, câu ví dụ ngữ cảnh và tên miền rút gọn (ví dụ <code>bbc.com</code> — đã cắt bỏ toàn bộ đường dẫn URL và tham số truy vấn nhạy cảm) mới được đồng bộ lên tài khoản của bạn.
              </li>
              <li>
                <strong>Quét sách (OCR trên máy):</strong> Ảnh trang sách bạn chụp hoặc chọn chỉ được xử lý tạm trong bộ nhớ trên thiết bị để nhận diện chữ tiếng Anh, giải phóng ngay sau khi đọc và <strong>không bao giờ gửi lên máy chủ hay lưu vào bộ nhớ trình duyệt</strong>. Hệ thống chỉ lưu danh sách từ bạn chủ động chọn lưu vào sổ tay.
              </li>
            </ul>
          </section>

          <section className="mb-4">
            <h5 className="fw-bold">2. Tài khoản & Xác thực Google OAuth</h5>
            <p className="text-secondary mb-0">
              Khi bạn đăng nhập qua Google trên Cowdi English, hệ thống chỉ lưu định danh tài khoản Google, địa chỉ email, tên hiển thị và ảnh đại diện nhằm đồng bộ tiến độ học tập và sổ từ vựng giữa các thiết bị. Chúng tôi tuyệt đối <strong>không bán, không cho thuê và không chia sẻ</strong> dữ liệu cá nhân hay dữ liệu sổ từ của bạn cho bên thứ ba phục vụ quảng cáo.
            </p>
          </section>

          <section className="mb-4">
            <h5 className="fw-bold">3. Quyền kiểm soát & Xoá dữ liệu của người dùng</h5>
            <p className="text-secondary mb-0">
              Bạn có toàn quyền xoá từng từ đã lưu ngay trong Popup của tiện ích Cowdi Dict hoặc tại trang Ôn tập (<code>/review</code>) trên Cowdi Web, cũng như tắt tiện ích trên bất kỳ trang web nào hoặc gỡ cài đặt bất cứ lúc nào.
            </p>
          </section>

          <hr className="my-4" />

          <section>
            <h5 className="fw-bold">English Summary (For Chrome Web Store & Edge Add-ons Review)</h5>
            <ul className="text-secondary mb-0">
              <li>
                <strong>Single Purpose:</strong> Cowdi Dict provides on-demand English–Vietnamese dictionary lookup, pronunciation, and personal vocabulary saving for language learners.
              </li>
              <li>
                <strong>On-Demand Text Processing Only:</strong> Only text explicitly selected or typed by the user is sent to translation/dictionary endpoints. Browsing history and page analytics are never collected or transmitted. Password fields (<code>input[type=&quot;password&quot;]</code>) are strictly ignored.
              </li>
              <li>
                <strong>Optional Account Sync:</strong> Guest data stays locally in <code>chrome.storage.local</code>. If a user signs into Cowdi English, only user-saved words, context sentences, and stripped domain hostnames (no full URLs or query parameters) are synced to the Cowdi backend over HTTPS.
              </li>
              <li>
                <strong>No Data Sale or Ad Tracking:</strong> User data is never sold, transferred to data brokers, or used for personalized advertising.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
