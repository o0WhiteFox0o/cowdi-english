# GEMINI — Quyền riêng tư theo Luật Bảo vệ dữ liệu cá nhân 2025 (Privacy PDPL)

> **Làm sau** 3 spec trong gói `cowdi-safe-release`. Có thể làm song song với `GEMINI-QUARTER-POINTS.md`.
> Repo: `o0WhiteFox0o/cowdi-english` · Ngày: 2026-12-02
>
> ⚠️ Nội dung chính sách ở mục 2 là **bản nháp kỹ thuật – sản phẩm**, không phải tư vấn pháp lý. Các chỗ `[[...]]` Sonny điền. Nên nhờ luật sư đọc lại trước khi đăng.

---

## 0. Căn cứ và khoảng trống hiện tại

**Căn cứ:**
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**, hiệu lực 01/01/2026.
- **Nghị định 356/2025/NĐ-CP** hướng dẫn Luật (thay Nghị định 13/2023), hiệu lực 01/01/2026.
- **Nghị định 330/2026/NĐ-CP** xử phạt vi phạm (an ninh mạng, bảo vệ dữ liệu cá nhân), phạt tối đa đến 3 tỷ đồng.

**Những điểm luật áp vào Cowdi:**

| Yêu cầu | Nội dung | Cowdi hiện tại |
|---|---|---|
| Quyền chủ thể (Luật Điều 4) | Được biết; đồng ý / không đồng ý / rút đồng ý; xem, sửa; yêu cầu cung cấp, xóa, hạn chế, phản đối xử lý; khiếu nại; yêu cầu áp dụng biện pháp bảo vệ | Chỉ có xóa từ trong sổ từ. **Thiếu** xem/tải dữ liệu, rút đồng ý, xóa tài khoản |
| Sự đồng ý (NĐ 356) | Rõ ràng, kiểm chứng được; lưu thời điểm và nội dung đồng ý; **cấm ô đánh dấu sẵn** và chỉ dẫn gây nhầm lẫn | **Chưa có** màn đồng ý, chưa lưu bằng chứng |
| Trẻ em (Luật Điều 24) | Người đại diện theo pháp luật thực hiện quyền thay trẻ; **công bố** thông tin đời tư của trẻ từ đủ 7 tuổi cần đồng ý của **cả trẻ và người đại diện**; phải ngừng xử lý khi rút đồng ý | **Chưa có** luồng phụ huynh. Tính năng bạn bè đang hiện tên/ảnh Google cho người khác |
| Thời hạn xử lý yêu cầu (NĐ 356) | Phản hồi trong 2 ngày làm việc. Thực hiện: xem/sửa/cung cấp 10 ngày; rút đồng ý/hạn chế/phản đối 15 ngày; xóa 20 ngày (gia hạn 1 lần) | Chưa có quy trình |
| Thông báo vi phạm (Luật Điều 23) | Báo cơ quan chuyên trách (A05, Bộ Công an) chậm nhất **72 giờ** kể từ khi phát hiện | Chưa có quy trình |
| DPO, đánh giá tác động (DPIA/CTIA) | Doanh nghiệp nhỏ/khởi nghiệp được miễn 5 năm từ 01/01/2026; doanh nghiệp siêu nhỏ miễn hoàn toàn. **Mất miễn trừ** nếu xử lý dữ liệu nhạy cảm hoặc tích lũy ≥ 100.000 chủ thể dữ liệu | Cần theo dõi số tài khoản |
| Chính sách công khai | Trang `/privacy` hiện chỉ nói về tiện ích Cowdi Dict và Google OAuth | **Thiếu** phần lớn nội dung |

Nguồn: [Luật 91/2025/QH15](https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Luat-Bao-ve-du-lieu-ca-nhan-2025-so-91-2025-QH15-625628.aspx) · [EY – Nghị định 356](https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/nghi-dinh-so-356-2025-nd-cp-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-bao-ve-du-lieu-ca-nhan) · [EY – Nghị định 330](https://www.ey.com/content/dam/ey-unified-site/ey-com/vi-vn/technical/tax/documents/ey-vn-decree-330-providing-sanctions-for-personal-data-protection.pdf) · [Điều 24 – trẻ em](https://hethongphapluat.com/luat-bao-ve-du-lieu-ca-nhan-2025/dieu-24) · [NHNN – quyền chủ thể](https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1)

---

## 1. Phạm vi việc cần làm

1. Thay nội dung `src/pages/PrivacyPage.jsx` bằng chính sách mới (mục 2).
2. Màn **đồng ý** lần đầu + **luồng phụ huynh** (mục 3).
3. Trang **“Dữ liệu của tôi”**: xem/tải, sửa, rút đồng ý, xóa tài khoản (mục 4).
4. **Hàng chờ yêu cầu** cho admin, có hạn xử lý (mục 5).
5. **Thời hạn lưu trữ** và job dọn dữ liệu (mục 6).
6. Tài liệu nội bộ **xử lý sự cố 72 giờ** (mục 7) — chỉ là file markdown, không phải code.

**KHÔNG sửa:** kinh tế, battle engine, gacha, shop. Không thêm thu thập dữ liệu mới (không hỏi ngày sinh, số điện thoại, CCCD).

---

## 2. Nội dung chính sách mới (`/privacy`)

Giữ layout card hiện tại. Thêm mục lục neo (anchor) ở đầu. Giữ nguyên phần **English Summary** cho Chrome Web Store ở cuối, bổ sung 2 gạch đầu dòng cuối của mục 2.13. Mọi chữ xưng “bạn”.

### 2.1. Văn bản (đưa vào trang, giữ nguyên ý; được chỉnh câu cho gọn)

**Chính sách Quyền riêng tư — Cowdi English**
Phiên bản `[[2.0]]` · Hiệu lực từ `[[01/01/2027]]`

**1. Ai chịu trách nhiệm dữ liệu của bạn**
Cowdi English (cowdi.net), ứng dụng web/PWA Cowdi và tiện ích trình duyệt Cowdi Dict do **`[[Công ty TNHH Hồng Sơn Studio]]`** vận hành (gọi là “Cowdi”), mã số thuế `[[...]]`, địa chỉ `[[...]]`. Cowdi là bên kiểm soát và xử lý dữ liệu cá nhân của bạn theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.
Liên hệ về dữ liệu cá nhân: `[[privacy@cowdi.net]]`.

**2. Trẻ em và phụ huynh**
Cowdi được thiết kế cho trẻ em học tiếng Anh cùng phụ huynh.
- Tài khoản của người **dưới 16 tuổi** phải do **cha mẹ hoặc người giám hộ** tạo và đồng ý. Phụ huynh thay con thực hiện các quyền về dữ liệu.
- Những thông tin của con mà **người khác nhìn thấy** (biệt danh, pet, bậc học trong quý) chỉ hiển thị khi **cả con (từ 7 tuổi) và phụ huynh** đồng ý. Có thể tắt bất cứ lúc nào.
- Cowdi **không** thu thập ngày sinh, địa chỉ, số điện thoại, giấy tờ tùy thân hay vị trí của trẻ.

**3. Dữ liệu Cowdi xử lý**

| Nhóm | Gồm | Dùng để | Lưu bao lâu |
|---|---|---|---|
| Tài khoản Google | Mã định danh Google, email, tên hiển thị, ảnh đại diện | Đăng nhập, đồng bộ tiến độ giữa thiết bị. **Tên và ảnh Google không hiển thị cho người dùng khác** | Đến khi xóa tài khoản |
| Hồ sơ trong app | Biệt danh, mã kết bạn, pet và vật phẩm trong app (Sữa, Gem, đồ trang trí) | Chạy ứng dụng, hiển thị cho bạn bè (nếu đồng ý) | Đến khi xóa tài khoản |
| Học tập | Bài đã học, số sao, từ đã học, câu trả lời, thời gian trả lời, chuỗi ngày học, Điểm Chăm theo quý | Chấm bài, xếp lộ trình, cân sức đối thủ trong Mini Games, giấy khen | Đến khi xóa tài khoản |
| Bạn bè | Danh sách bạn, lời mời, báo cáo vi phạm | Tính năng bạn bè, chống lạm dụng | Đến khi xóa tài khoản; báo cáo vi phạm 12 tháng |
| Thiết bị, kỹ thuật | Mã thiết bị ngẫu nhiên do app tạo, đăng ký thông báo đẩy, nhật ký sử dụng app, địa chỉ IP trong nhật ký máy chủ | Bảo mật, chống gian lận mời bạn, gửi thông báo, sửa lỗi | Nhật ký sử dụng 12 tháng; nhật ký máy chủ 90 ngày; đăng ký thông báo đến khi tắt |
| Giấy khen | Tên do phụ huynh nhập khi tải giấy khen | In giấy khen | Không lưu sau khi tạo file |
| Tiện ích Cowdi Dict | Từ/đoạn bạn chủ động tra; từ bạn bấm Lưu, câu ví dụ, tên miền rút gọn | Tra từ, sổ từ | Đến khi bạn xóa từ hoặc tài khoản |

**Không lưu:** giọng nói, hình ảnh camera, vị trí, dữ liệu sinh trắc học, thông tin thanh toán.
- **Luyện nói:** nhận dạng giọng nói do **trình duyệt** của bạn thực hiện. Một số trình duyệt (ví dụ Chrome) gửi âm thanh tới máy chủ của nhà cung cấp trình duyệt để nhận dạng. Cowdi chỉ nhận lại chữ đã nhận dạng để chấm, không nhận và không lưu âm thanh.
- **Quét mã QR kết bạn:** hình ảnh camera chỉ xử lý trên thiết bị, không gửi đi.

**4. Sự đồng ý**
- Cowdi xin đồng ý bằng màn hình riêng khi bạn bắt đầu dùng, **không có ô đánh dấu sẵn**. Cowdi lưu thời điểm và nội dung bạn đã đồng ý.
- Đồng ý **bắt buộc** để dùng app: xử lý dữ liệu tài khoản và học tập để cung cấp dịch vụ học.
- Đồng ý **tùy chọn** (không ảnh hưởng việc học): hiển thị hồ sơ cho bạn bè; nhận thông báo đẩy.
- Bạn rút lại đồng ý bất cứ lúc nào tại **Tài khoản → Dữ liệu của tôi**. Rút đồng ý bắt buộc đồng nghĩa với xóa tài khoản.

**5. Ai nhìn thấy gì**
- **Bạn bè** (người bạn đã chấp nhận kết bạn), nếu bạn đồng ý: biệt danh, hình pet, bậc học trong quý, bản sao pet trong Mini Games.
- **Bạn bè không thấy:** tên và ảnh Google, email, số bài, điểm số chi tiết, câu trả lời.
- **Phụ huynh** thấy toàn bộ dữ liệu học tập của con.
- **Đội vận hành Cowdi** chỉ truy cập khi cần hỗ trợ, sửa lỗi hoặc xử lý vi phạm.

**6. Bên thứ ba và chuyển dữ liệu**
Cowdi **không bán, không cho thuê, không dùng dữ liệu cho quảng cáo, không lập hồ sơ quảng cáo** về người dùng. Cowdi dùng các dịch vụ sau, có thể đặt máy chủ ngoài Việt Nam:

| Dịch vụ | Dữ liệu đi qua | Mục đích |
|---|---|---|
| Google (đăng nhập OAuth) | Email, tên, ảnh, mã Google | Đăng nhập |
| Google Translate API, MyMemory, dictionaryapi.dev | Từ/đoạn bạn chủ động tra (không kèm danh tính) | Dịch, tra từ |
| Google Fonts, jsDelivr, cdnjs, Cloudflare | Địa chỉ IP, thông tin trình duyệt khi tải tài nguyên | Tải phông chữ, thư viện |
| Dịch vụ thông báo đẩy của trình duyệt (Google, Apple, Mozilla…) | Mã đăng ký thông báo, nội dung thông báo | Gửi thông báo |
| Nhà cung cấp máy chủ `[[tên, quốc gia]]` | Toàn bộ dữ liệu tài khoản và học tập | Lưu trữ |

**7. Quyền của bạn và thời hạn Cowdi xử lý**

| Bạn muốn | Làm ở đâu | Cowdi phản hồi | Cowdi hoàn thành |
|---|---|---|---|
| Xem, tải dữ liệu của mình | Tài khoản → Dữ liệu của tôi → Tải dữ liệu (ngay lập tức) | — | Ngay, hoặc ≤ 10 ngày nếu gửi qua email |
| Sửa thông tin | Đổi biệt danh trong Tài khoản; thông tin khác qua email | 2 ngày làm việc | ≤ 10 ngày |
| Rút đồng ý tùy chọn, hạn chế, phản đối xử lý | Dữ liệu của tôi (công tắc) hoặc email | 2 ngày làm việc | ≤ 15 ngày (công tắc trong app có hiệu lực ngay) |
| Xóa tài khoản và dữ liệu | Dữ liệu của tôi → Xóa tài khoản, hoặc email | 2 ngày làm việc | ≤ 20 ngày |
| Khiếu nại | `[[privacy@cowdi.net]]`; hoặc cơ quan chuyên trách bảo vệ dữ liệu cá nhân (Bộ Công an) | 2 ngày làm việc | Theo quy định |

**8. Lưu trữ và xóa**
- Khi bạn yêu cầu xóa, tài khoản bị khóa ngay và bạn có **7 ngày** để hủy yêu cầu. Sau đó Cowdi xóa vĩnh viễn dữ liệu trong hệ thống chính; bản sao lưu tự hết hạn trong tối đa `[[30]]` ngày.
- Tài khoản không hoạt động **24 tháng** sẽ được báo qua email; sau 30 ngày không phản hồi, dữ liệu học tập bị xóa.
- Dữ liệu đã ẩn danh hoàn toàn (ví dụ thống kê số người đạt mỗi bậc) có thể được giữ để cải thiện bài học.

**9. Bảo mật**
Kết nối HTTPS; xác thực mọi yêu cầu bằng phiên đăng nhập; phân quyền quản trị; hạn chế số người truy cập dữ liệu; sao lưu định kỳ.

**10. Khi có sự cố dữ liệu**
Nếu phát hiện vi phạm có thể gây hại, Cowdi thông báo cơ quan chuyên trách bảo vệ dữ liệu cá nhân chậm nhất **72 giờ** kể từ khi phát hiện và thông báo người dùng bị ảnh hưởng khi cần.

**11. Cookie và lưu trữ trên trình duyệt**
Cowdi dùng cookie phiên đăng nhập và bộ nhớ trình duyệt (localStorage, IndexedDB, bộ nhớ đệm PWA) để giữ đăng nhập, lưu tiến độ ngoại tuyến và cài đặt. Cowdi **không** dùng cookie quảng cáo hoặc theo dõi của bên thứ ba.

**12. Thay đổi chính sách**
Khi có thay đổi quan trọng (thêm mục đích xử lý mới, thêm bên thứ ba), Cowdi thông báo trong app và **xin đồng ý lại** trước khi áp dụng. Các phiên bản cũ được lưu tại `[[/privacy/history]]`.

**13. Tiện ích trình duyệt Cowdi Dict**
Giữ nguyên toàn bộ nội dung mục “1. Nguyên tắc thu thập dữ liệu tối thiểu” hiện tại (văn bản tra cứu, bỏ qua ô mật khẩu, sổ từ cục bộ khi chưa đăng nhập, chỉ đồng bộ từ bạn bấm Lưu).

**English Summary** — giữ nguyên 4 gạch đầu dòng hiện có, thêm:
- **Children:** Accounts for users under 16 are created and consented to by a parent or guardian. Profile visibility to friends requires consent from both the child (aged 7+) and the parent. Google name and photo are never shown to other users.
- **Your rights:** Users can view, export, correct, withdraw consent and delete their account in-app under Account → My data. Contact: `[[privacy@cowdi.net]]`.

### 2.2. Kỹ thuật cho trang

- Nội dung chính sách đặt trong `src/data/privacy-policy.js` (export `POLICY_VERSION`, `POLICY_EFFECTIVE_DATE`, mảng section). `PrivacyPage.jsx` render từ file này. Màn đồng ý (mục 3) đọc cùng `POLICY_VERSION`.
- Hash nội dung (SHA-256 của chuỗi JSON section) tính lúc build → lưu cùng bản ghi đồng ý.
- Link “Chính sách quyền riêng tư” ở footer, màn đăng nhập, màn đồng ý, trang Tài khoản.
- `/privacy/history`: danh sách phiên bản cũ (bản 1.0 là nội dung trang hiện tại).

---

## 3. Màn đồng ý và luồng phụ huynh

### 3.1. Dữ liệu

Migration `server/db/migrate-privacy-pdpl.sql` (idempotent):

```sql
CREATE TABLE IF NOT EXISTS consent_records (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        INT UNSIGNED NOT NULL,
  purpose        VARCHAR(32) NOT NULL,   -- core | friends_visibility | push
  granted        TINYINT(1) NOT NULL,
  actor          VARCHAR(16) NOT NULL,   -- self16 | parent | child
  policy_version VARCHAR(16) NOT NULL,
  policy_hash    CHAR(64) NOT NULL,
  ui_text        TEXT NOT NULL,          -- đúng câu chữ người dùng đã thấy khi bấm
  user_agent     VARCHAR(255) DEFAULT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_consent_user (user_id, purpose, created_at)
);
-- Cột mới trên users
-- account_type ENUM('self16','child') NULL, privacy_locked_at DATETIME NULL, delete_requested_at DATETIME NULL, delete_due_at DATETIME NULL
```

Chỉ **thêm** bản ghi, không sửa/xóa (sổ bằng chứng). Trạng thái hiện tại của một mục đích = bản ghi mới nhất.

### 3.2. Luồng lần đầu (sau đăng nhập Google, trước khi vào app)

**Bước 1 — Ai sẽ học?** (2 nút lớn, không chọn sẵn)
- “Tôi từ 16 tuổi trở lên, tự học” → `account_type = self16`
- “Tôi là phụ huynh / người giám hộ, tạo tài khoản cho con” → `account_type = child`

**Bước 2 — Đồng ý** (một màn, không cuộn quá 1 màn hình; link “Đọc chính sách đầy đủ” mở `/privacy` trong tab mới)
- Tóm tắt 4 dòng: Cowdi lưu gì, dùng để làm gì, ai thấy gì, cách xóa.
- ☐ **Bắt buộc:** “Tôi đồng ý để Cowdi xử lý dữ liệu tài khoản và học tập để cung cấp dịch vụ học” (với `child`: “…dữ liệu học tập của con tôi…”). Nút Tiếp tục chỉ sáng khi đã tích.
- ☐ Tùy chọn: “Cho bạn bè thấy biệt danh, pet và bậc học”.
- ☐ Tùy chọn: “Nhận thông báo nhắc học (không gửi từ 21:00 đến 07:00)”.
- **Không ô nào được tích sẵn.** Nút “Không đồng ý” rõ ràng như nút đồng ý → đăng xuất, xóa phiên, không tạo dữ liệu học.

**Bước 3 — Chỉ với `child` và khi phụ huynh tích “Cho bạn bè thấy”:** màn ngắn dành cho **con**, chữ to, có pet nói:
“Bạn bè của bạn sẽ thấy biệt danh và pet của bạn. Bạn đồng ý không?” → “Đồng ý” / “Không”. Ghi `actor = child`. Nếu con chọn “Không” → `friends_visibility` = không (cần cả hai).

**Bước 4 — Đặt biệt danh** (gợi ý sẵn biệt danh ngẫu nhiên theo pet, không dùng tên Google).

### 3.3. Người dùng hiện có

Lần mở app đầu tiên sau khi deploy: hiện đúng luồng 3.2 (bỏ bước 4 nếu đã có biệt danh). Trước khi hoàn tất: không vào được app. Chưa có `friends_visibility` = đồng ý → ẩn người đó khỏi mọi tính năng bạn bè (bản đồ bạn bè, danh sách đối thủ Mini Games, bậc quý của bạn bè) và họ cũng không thấy bạn bè.

### 3.4. Áp vào tính năng

- `friends_visibility = false` → API bạn bè, `/api/minigame/opponents`, bậc quý bạn bè **không trả** người này; người này cũng không dùng được các tính năng đó (hiện câu hướng dẫn bật trong Dữ liệu của tôi).
- `push = false` → xóa `push_subscriptions` của người dùng, không gửi push.
- Không có `core` → không đọc/ghi dữ liệu học (middleware `requireConsent('core')` gắn sau `requireAuth` cho mọi route học tập, trừ route đồng ý, `/api/me`, và route dữ liệu cá nhân).

---

## 4. Trang “Dữ liệu của tôi” (`/account/data`)

- **Tóm tắt:** loại tài khoản, phiên bản chính sách đã đồng ý, ngày đồng ý, trạng thái từng mục đích.
- **Công tắc** `friends_visibility`, `push`: đổi là ghi `consent_records` mới, có hiệu lực ngay. Với tài khoản `child`, bật lại `friends_visibility` cần qua lại bước 3.2/3 (con đồng ý).
- **Tải dữ liệu:** `GET /api/me/export` → file JSON: hồ sơ, tiến độ học, pet và ví, bạn bè (chỉ biệt danh của bạn), lịch sử đồng ý, Điểm Chăm, sổ từ. Giới hạn 3 lần/ngày.
- **Sửa:** đổi biệt danh (đã có), các trường khác → nút “Gửi yêu cầu sửa” (tạo yêu cầu, mục 5).
- **Xóa tài khoản:** 2 bước xác nhận, gõ biệt danh để xác nhận → `delete_requested_at = now`, `delete_due_at = now + 7 ngày`, khóa đăng nhập vào app (đăng nhập lại chỉ thấy màn “Hủy yêu cầu xóa”). Job xóa thật chạy hằng ngày (mục 6).
- **Lịch sử yêu cầu:** danh sách yêu cầu đã gửi và trạng thái.

---

## 5. Hàng chờ yêu cầu cho admin

```sql
CREATE TABLE IF NOT EXISTS privacy_requests (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NULL,          -- NULL nếu đến từ email chưa khớp tài khoản
  contact      VARCHAR(191) NOT NULL,
  type         VARCHAR(24) NOT NULL,       -- access | correct | withdraw | restrict | object | delete | complaint
  detail       TEXT,
  status       VARCHAR(16) NOT NULL DEFAULT 'new',  -- new | acknowledged | done | rejected | extended
  ack_due_at   DATETIME NOT NULL,          -- +2 ngày làm việc
  done_due_at  DATETIME NOT NULL,          -- theo bảng mục 2.1 / 7
  extended     TINYINT(1) NOT NULL DEFAULT 0,
  note         TEXT,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NULL
);
```

- Hạn hoàn thành theo loại: access/correct 10 ngày; withdraw/restrict/object 15 ngày; delete 20 ngày; được gia hạn 1 lần (cộng thêm đúng số ngày tương ứng: 10/15/20).
- “Ngày làm việc” bỏ thứ Bảy, Chủ nhật (lễ Tết: bảng ngày nghỉ cấu hình trong admin).
- `/admin/privacy` (bọc `RequireAdmin`): danh sách, sắp theo hạn gần nhất, tô đỏ quá hạn, nút đổi trạng thái kèm ghi chú (ghi lịch sử). Thông báo trong khu admin khi có yêu cầu sắp tới hạn ack.
- Yêu cầu xóa tạo từ app cũng vào bảng này (status `done` khi job xóa chạy xong).

---

## 6. Lưu trữ và job dọn dữ liệu

`server/jobs/privacy-retention.js`, chạy 03:30 hằng ngày giờ VN, idempotent, có chế độ dry-run trong admin:

| Việc | Quy tắc |
|---|---|
| Xóa tài khoản đến hạn | `delete_due_at <= now` → xóa `users` và **mọi bảng có `user_id`** (progress, ví, ledger, đồ, bạn bè, lời mời, push, sổ từ, Điểm Chăm, minigame_runs, arena…). Ở bảng có tham chiếu tới người khác (`arena_matches.opponent_id`, `friendships`), xóa dòng hoặc thay bằng `NULL`. `consent_records` và `privacy_requests` của người đó: giữ **ẩn danh hóa** (bỏ `user_id`, giữ ngày + loại) để chứng minh đã xử lý. Gemini liệt kê đầy đủ các bảng trong báo cáo. |
| `app_events` | Xóa bản ghi > 12 tháng |
| `friend_reports` | Xóa > 12 tháng sau khi đã xử lý |
| `push_subscriptions` | Xóa khi push trả về 404/410, hoặc `last_used` > 6 tháng |
| Tài khoản không hoạt động | `last_seen_at` > 24 tháng → gửi email báo; sau 30 ngày không đăng nhập → tạo yêu cầu xóa và xóa như trên |
| Nhật ký máy chủ (Nginx) | Ghi vào `docs/ops/log-retention.md`: logrotate giữ 90 ngày (cấu hình aaPanel), Sonny tự áp dụng |

---

## 7. Tài liệu nội bộ: xử lý sự cố 72 giờ

Tạo `docs/ops/DATA-BREACH-RUNBOOK.md` (chỉ tài liệu), gồm:
1. Ai là người chịu trách nhiệm (Sonny) và người dự phòng.
2. Giờ 0–4: khoanh vùng, khóa truy cập, đổi khóa bí mật, giữ bằng chứng nhật ký.
3. Giờ 4–24: xác định dữ liệu, số người bị ảnh hưởng, có trẻ em không.
4. Trước giờ 72: thông báo **cơ quan chuyên trách bảo vệ dữ liệu cá nhân – Bộ Công an (A05)** theo mẫu của Nghị định 356 (Sonny tải mẫu từ văn bản gốc); nêu lý do nếu trễ.
5. Thông báo người dùng/phụ huynh bị ảnh hưởng: nội dung, khuyến nghị.
6. Lưu hồ sơ sự cố tối thiểu 5 năm sau khi khắc phục.
7. Mẫu nhật ký sự cố (bảng: thời điểm, việc làm, người làm).

---

## 8. Nghiệm thu

- [ ] `/privacy` hiển thị chính sách v2.0 đầy đủ 13 mục + English Summary; có mục lục; link có ở footer, màn đăng nhập, màn đồng ý, trang Tài khoản.
- [ ] Người dùng mới không vào được app khi chưa đồng ý mục bắt buộc; **không ô nào tích sẵn**; nút “Không đồng ý” đăng xuất và không tạo dữ liệu học.
- [ ] Tài khoản `child`: hiển thị cho bạn bè chỉ bật khi có cả bản ghi `parent` và `child` đồng ý.
- [ ] Mỗi lần đồng ý/rút đồng ý tạo một dòng `consent_records` với đúng `ui_text`, `policy_version`, `policy_hash`.
- [ ] Người dùng hiện có phải qua màn đồng ý ở lần mở đầu tiên; người chưa bật `friends_visibility` biến mất khỏi mọi tính năng bạn bè.
- [ ] Tải dữ liệu trả JSON đủ các nhóm; không chứa dữ liệu của người khác ngoài biệt danh bạn bè.
- [ ] Xóa tài khoản: khóa ngay, hủy được trong 7 ngày, sau hạn job xóa sạch mọi bảng có `user_id` (có test kiểm tra không còn dòng nào).
- [ ] `/admin/privacy` tính đúng hạn 2 ngày làm việc và hạn hoàn thành theo loại, gia hạn được đúng 1 lần.
- [ ] Job lưu trữ chạy dry-run và chạy thật đúng bảng quy tắc mục 6.
- [ ] Có `docs/ops/DATA-BREACH-RUNBOOK.md` và `docs/ops/log-retention.md`.
- [ ] Không thêm trường thu thập mới (ngày sinh, số điện thoại, CCCD).

## 9. Báo cáo khi xong

Danh sách file sửa/thêm; danh sách **toàn bộ bảng có dữ liệu người dùng** và cách job xóa xử lý từng bảng; danh sách chỗ `[[...]]` còn chờ Sonny điền; mọi chỗ còn phân vân (liệt kê, không tự quyết).
