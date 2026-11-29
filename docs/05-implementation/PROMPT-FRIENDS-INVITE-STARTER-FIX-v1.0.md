# PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0 — Sửa luồng mời bạn: người mới chọn Cowdi hoặc Quay pet

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROMPT — Gói giao việc cho AI (kèm thiết kế sửa lỗi) |
| Chức năng | `FT-12 FRIENDS` (liên quan `FT-11 GACHA`, `FT-08 PET`) |
| Phiên bản · Trạng thái | 1.0 · ✅ Đã thực hiện 2026-11-29 |
| Chủ sở hữu | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-29 · Sonny + Claude Code — Lưu vào repo (tên gốc `GEMINI-INVITE-STARTER-FIX.md`) và đánh dấu đã làm |
| Tài liệu liên quan | [SRS-FRIENDS-v1.1](../02-requirements/SRS-FRIENDS-v1.1.md) · [TASK-FRIENDS](TASK-FRIENDS.md) · Báo cáo thực hiện [RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29](../06-verification-validation/RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md) · [CHG-FRIENDS](../01-project-management/changelog/CHG-FRIENDS.md) |

> **Kết quả thực hiện:** xem [RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29](../06-verification-validation/RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md) — gồm các điểm làm khác/bổ sung so với bản giao việc này (mục 3 của báo cáo).

Người giao: Sonny · Người làm (dự kiến): Gemini → thực tế: Claude Code · Ngày giao: 29/11/2026
Liên quan: `REFERRAL-GACHA-TICKET.md` (v0.3), `SRS-FRIENDS-v1.1.md`, `GEMINI-FRIENDS.md` (nay là [TASK-FRIENDS](TASK-FRIENDS.md))

---

## 0. Vấn đề

Người mới được mời qua QR hầu như **chỉ nhận Cowdi**, không thấy lựa chọn "Quay pet khởi đầu".
Ví dụ thực tế 28/11: bạn được mời vào app đã có Cowdi, mở Máy Quay Gacha thấy 0 vé. Ở máy khác, tab Pet treo ở màn "Đang tải pet...".

Server **đã hỗ trợ đúng** cả 2 lựa chọn (`claimInviteStarter` trong `server/utils/gacha-manager.js`). Lỗi nằm ở chỗ: lựa chọn chỉ có trên trang `/i/:code`, và nhiều đường vào app đi vòng qua trang này hoặc mất trang này giữa chừng.

## 1. Nguyên nhân gốc (đã đối chiếu code, commit `543ac5f`)

| # | Đường đi của người mới | Điều xảy ra | Vị trí code |
|---|---|---|---|
| N1 | Quét **QR mã bạn bè** (Bạn bè → Mã bạn bè & QR) | Link `/friends?add=CODE` chỉ kết bạn, **không có bước chọn pet**. Tài khoản mới không có pet → client tự tạo Cowdi | `FriendsPage.jsx:131`, `usePet.jsx` `ensureInitialPet()` |
| N2 | Nhiều người quét **cùng 1 thiệp** (gửi QR vào nhóm Zalo) | Thiệp chỉ dùng **1 lần**. Người thứ 2 trở đi bị lỗi "Thiệp đã được người khác nhận" → về trang chủ → Cowdi | `invites.js` claim: `WHERE code = ? AND claimed_by IS NULL` |
| N3 | Thiệp hết hạn 7 ngày; người gửi bị chặn 5 thiệp/ngày, 20/tuần | Bị chặn tạo thiệp hoặc người nhận gặp thiệp hết hạn → Cowdi | `game-config.js` `INVITE_REWARDS.EXPIRY_DAYS/DAILY/WEEKLY` |
| N4 | Mở QR trong **trình duyệt Zalo/Facebook** | Google chặn đăng nhập trong webview. Người dùng mở cowdi.net bằng Chrome/Safari → `localStorage` khác → mất `cowdi_pending_invite` → Cowdi | `InvitePage.jsx:38` (mã mời chỉ lưu ở localStorage) |
| N5 | Đã mở cowdi.net trước (đã có Cowdi tự tạo, 0 bài) rồi mới bấm thiệp và chọn Quay | Server cộng thêm pet quay vào **bên cạnh** Cowdi. Client `mergePetData` hợp nhất collection nên Cowdi không bao giờ mất → vừa Cowdi vừa pet quay | `gacha-manager.js` `claimInviteStarter`, `usePet.jsx` `mergePetData` |
| N6 | Nhận thiệp bị lỗi | `InvitePage` xoá `cowdi_pending_invite` nhưng collection vẫn rỗng; `ensureInitialPet` chỉ chạy lúc tải → tab Pet treo "Đang tải pet..." cho tới khi F5, F5 thì ra Cowdi | `InvitePage.jsx:77`, `PetPage.jsx:153` |

**Kết luận:** quyết định "pet khởi đầu là gì" đang nằm ở **client + localStorage**, trong khi nó phải do **server** giữ.

## 2. Quyết định của Sonny (29/11/2026)

- D1. Ưu tiên người mới: **không giới hạn số lượng mời**. Một QR dùng được cho nhiều người mới.
- D2. Người mới đến qua **bất kỳ** QR/link nào của người mời (thiệp hoặc mã bạn bè) đều được chọn: **Nhận Cowdi** hoặc **Quay pet khởi đầu**.
- D3. Người tự đăng ký (không qua ai mời) vẫn nhận Cowdi tự động như cũ.
- D4. **Giữ** giới hạn *phần thưởng* của người mời (10 người/tháng được +3 Gem, tối đa 3 vé gacha/tháng). Bỏ giới hạn *số lượt mời*, không bỏ giới hạn *thưởng*, để không ai cày thưởng bằng tài khoản ảo.

## 3. Thiết kế sửa

### 3.1. Mã mời cá nhân dùng nhiều lần (sửa N1, N2, N3)

**DB** (thêm vào phần ensure schema, idempotent như `ensureGachaSchema`):

```sql
ALTER TABLE invites ADD COLUMN is_personal TINYINT(1) NOT NULL DEFAULT 0;
-- expires_at cho phép NULL (mã cá nhân không hết hạn)
ALTER TABLE invites MODIFY expires_at DATETIME NULL;

CREATE TABLE IF NOT EXISTS invite_claims (
  id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code               VARCHAR(12)  NOT NULL,
  sender_id          INT UNSIGNED NOT NULL,
  claimed_by         INT UNSIGNED NOT NULL,
  claimed_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  claim_ip           VARCHAR(64)  DEFAULT NULL,
  claim_device_hash  VARCHAR(128) DEFAULT NULL,
  flagged            TINYINT(1)   NOT NULL DEFAULT 0,
  starter_choice     VARCHAR(16)  DEFAULT NULL,   -- 'cowdi' | 'pull' | NULL (chưa chọn)
  starter_species    VARCHAR(32)  DEFAULT NULL,
  rewarded_sender    TINYINT(1)   NOT NULL DEFAULT 0,
  rewarded_at        TIMESTAMP NULL DEFAULT NULL,
  UNIQUE KEY uq_claim_user (claimed_by),          -- mỗi tài khoản chỉ được mời 1 lần
  INDEX idx_claim_sender (sender_id, rewarded_sender),
  INDEX idx_claim_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Migration dữ liệu cũ:** copy các dòng `invites` có `claimed_by IS NOT NULL` sang `invite_claims` (giữ `rewarded_sender`, `starter_choice`, `starter_species`, `flagged`). Sau đó mọi đọc/ghi claim và thưởng đi qua `invite_claims`. Cột `claimed_by` của `invites` để nguyên, không dùng nữa.

**API:**
- `GET /api/invites/mine/personal` (auth): trả mã cá nhân của user, chưa có thì tạo (`is_personal=1`, `expires_at=NULL`). Trả `{ code, url: '/i/CODE' }`.
- `POST /api/invites`: **bỏ** kiểm tra 5/ngày, 20/tuần (xoá `DAILY_INVITE_LIMIT`, `WEEKLY_INVITE_LIMIT` khỏi config). Thiệp có lời nhắn vẫn tạo được, cũng dùng nhiều lần, hết hạn 30 ngày.
- `POST /api/invites/:code/claim`:
  - Bỏ điều kiện thiệp chỉ 1 người nhận. Thay bằng `INSERT INTO invite_claims ...`; trùng `uq_claim_user` → trả `{ ok:true, already:true }` nếu cùng code, ngược lại 409 "Tài khoản này đã được mời rồi".
  - Mã cá nhân bỏ qua kiểm tra hết hạn.
  - Giữ: không tự nhận mã của mình; chỉ tài khoản mới (định nghĩa ở 3.3); gắn `flagged` khi trùng IP/thiết bị trong 24h (chỉ ảnh hưởng thưởng).
  - Tạo kết bạn tự động như cũ.
- `invite-rewards.js`: đổi toàn bộ truy vấn `FROM invites WHERE claimed_by = ?`, `UPDATE invites SET rewarded_sender`, thống kê `claimed_count/activated_count` sang `invite_claims`. Logic mốc và giới hạn thưởng/tháng **giữ nguyên** (D4).

**Client:**
- `InviteSheet.jsx`: mặc định hiện **mã cá nhân** (QR, link, ảnh thiệp). Không cần bấm "tạo thiệp" mỗi lần. Lời nhắn riêng là tuỳ chọn.
- `FriendsPage.jsx` (QR mã bạn bè): QR đổi thành link `/i/<mã cá nhân>`. Một QR làm được cả hai việc: người mới thì chọn pet, người cũ thì kết bạn (3.4).
- Link cũ `/friends?add=CODE` vẫn chạy: nếu tài khoản đang đăng nhập **đủ điều kiện người mới** → gọi `GET /api/friends/:friendCode/personal-invite` lấy mã cá nhân của chủ mã bạn bè → chuyển sang `/i/<mã>`. Không đủ điều kiện → kết bạn như cũ.

### 3.2. Server giữ trạng thái "chờ chọn pet khởi đầu" (sửa N4, N6)

- Mã mời đi theo **OAuth `state`**, không chỉ ở localStorage:
  - `loginWithGoogle(inviteCode?)` → `/auth/google?invite=CODE`. Server đưa `invite` vào tham số `state` của Google OAuth, nhận lại ở `/auth/google/callback`, redirect `/auth-callback?token=...&invite=CODE`.
  - `AuthCallbackPage`: ưu tiên `invite` trên URL, sau đó mới tới localStorage.
- Endpoint mới `GET /api/starter/status` (auth) trả:
  ```json
  { "hasPet": false, "eligible": true, "pendingInvite": "ABCD2345" | null, "choiceMade": null | "cowdi" | "pull" }
  ```
  `pendingInvite` = claim đã có trong `invite_claims` nhưng `starter_choice IS NULL`.
- Tách claim thành 2 bước để không mất lựa chọn giữa chừng:
  1. `POST /api/invites/:code/claim` (không cần `starterChoice`): ghi `invite_claims`, kết bạn.
  2. `POST /api/starter/choose { choice: 'cowdi' | 'pull' }`: chỉ chạy khi có claim mà `starter_choice IS NULL`. Gọi `claimInviteStarter`, cập nhật `invite_claims.starter_choice/starter_species`. **Idempotent**: gọi lại trả kết quả cũ, không quay lần 2.
  - Vẫn chấp nhận `starterChoice` trong body của claim để tương thích (gọi bước 2 ngay).
- `POST /api/starter/default` (auth): cấp Cowdi **chỉ khi** collection rỗng và không có claim đang chờ. Idempotent. Dùng cho người tự đăng ký.

**Client (`usePet.jsx`):**
- `ensureInitialPet` **không tự tạo Cowdi cho user đã đăng nhập** nữa. Khi đăng nhập và collection rỗng → gọi `GET /api/starter/status`:
  - `pendingInvite` có giá trị → điều hướng `/i/<code>` (màn chọn pet).
  - Không có → gọi `POST /api/starter/default`, dùng pet server trả về.
- Khách chưa đăng nhập: giữ Cowdi tạo tạm ở local như cũ (chỉ để xem thử), **không** đẩy lên server khi đăng nhập nếu tài khoản có claim chờ chọn.
- `PetPage.jsx`: collection rỗng thì hiện màn "Chọn pet đầu tiên" (nút về `/i/<code>` hoặc nhận Cowdi), **không** để treo "Đang tải pet...".

**Trình duyệt trong app (N4):** `InvitePage` phát hiện webview Zalo/Facebook/Messenger (`/Zalo|FBAN|FBAV|FB_IAB|Messenger/i` trên `navigator.userAgent`). Nếu đúng, trước nút đăng nhập hiện hộp: "Mở bằng Chrome/Safari để đăng nhập Google" + nút **Sao chép link** (link `/i/CODE`). Nhờ 3.2, mở link ở trình duyệt khác vẫn giữ được mã mời.

### 3.3. Định nghĩa "tài khoản mới" và xử lý Cowdi tự tạo (sửa N5)

Tài khoản **đủ điều kiện được mời** khi đồng thời:
- chưa có dòng nào trong `invite_claims`;
- `lessons_completed = 0` (như hiện tại);
- tài khoản tạo chưa quá **7 ngày**.

Nếu tài khoản đã có Cowdi tự tạo (`source='starter'`, `evolution=0`, `totalXpEarned=0`, không có pet nào khác) mà chọn **Quay**:
- Server **xoá Cowdi đó** khỏi `pet_data.collection`, gỡ "Khăn Bạn Đầu Tiên" nếu có, rồi thêm pet quay được, đặt pet đó làm `activePetId`. Đúng thiết kế: chọn quay là bỏ quyền nhận Cowdi.
- Ghi `user_progress.starter_locked = 'pull'` (cột mới, VARCHAR(16) NULL).
- `PUT /api/pet-data`: nếu `starter_locked='pull'` thì **bỏ qua** mọi pet `speciesId='cowdi'` có `source` là `'starter'` hoặc không có `source` mà DB không có sẵn. Chặn client đẩy Cowdi cũ trong localStorage lên lại.
- Client sau khi chọn: **thay** collection bằng `pet_data` server trả về (không merge với local) và ghi đè localStorage của user.

Cowdi có XP hoặc đã tiến hoá thì **không** xoá. Trường hợp này tài khoản không còn đủ điều kiện "mới" (sẽ có ≥1 bài) nên không xảy ra trong thực tế; vẫn chặn ở server cho chắc.

### 3.4. Trang `/i/:code` cho người không đủ điều kiện

- User đã đăng nhập, không đủ điều kiện → **không** hiện 2 nút chọn pet. Hiện thẻ người mời + nút **"Kết bạn với <tên>"** (dùng API kết bạn hiện có). Câu giải thích: "Quà pet khởi đầu chỉ dành cho tài khoản mới. Bạn vẫn có thể kết bạn và học cùng nhau!"
- User là chính người mời → hiện "Đây là mã mời của bạn" + nút chia sẻ.

### 3.5. Chữ hiển thị (xưng "bạn")

- Nút 1: **🐮 Nhận Cowdi**, phụ: "Kèm phụ kiện Khăn Bạn Đầu Tiên".
- Nút 2: **🎰 Quay pet khởi đầu**, phụ: "1 lượt miễn phí · không nhận Cowdi".
- Sửa câu ở `GachaPage`: người vừa vào app thường tưởng Máy Quay Gacha là nơi nhận lượt quay khởi đầu. Khi user có claim `starter_choice IS NULL`, GachaPage hiện banner "Bạn có 1 lượt quay pet khởi đầu miễn phí →" dẫn về `/i/<code>`.

## 4. Kiểm thử bắt buộc

| # | Kịch bản | Kết quả đúng |
|---|---|---|
| T1 | 3 tài khoản mới quét **cùng 1 QR** | Cả 3 đều thấy 2 lựa chọn; cả 3 được kết bạn với người mời |
| T2 | Người mới quét **QR mã bạn bè** cũ `/friends?add=` | Được chuyển sang màn chọn pet |
| T3 | Mở QR trong Zalo → copy link → mở bằng Chrome → đăng nhập | Vẫn tới màn chọn pet, không tự nhận Cowdi |
| T4 | Đã mở cowdi.net (có Cowdi tạm, 0 bài) → bấm link mời → chọn Quay | Chỉ còn pet quay được; F5 và đăng nhập máy khác Cowdi **không quay lại** |
| T5 | Bấm chọn 2 lần / F5 giữa chừng | Chỉ quay 1 lần; kết quả giữ nguyên |
| T6 | Tài khoản đã học ≥1 bài mở link mời | Không có nút chọn pet; có nút kết bạn |
| T7 | Người tự đăng ký (không link mời) | Nhận Cowdi như cũ |
| T8 | Người mời có 15 người học thật trong tháng | +3 Gem chỉ cho 10 người đầu; vé gacha tối đa 3/tháng (giới hạn thưởng giữ nguyên) |
| T9 | Nhận thiệp lỗi mạng | Không treo "Đang tải pet..."; có nút thử lại |
| T10 | Thiệp cũ còn hạn tạo trước bản sửa | Vẫn nhận được; dữ liệu thưởng cũ không mất |

Viết unit test cho: định nghĩa đủ điều kiện (3.3), `POST /api/starter/choose` idempotent, `PUT /api/pet-data` chặn Cowdi khi `starter_locked='pull'`, migration `invites → invite_claims`.

## 5. Kiểm tra dữ liệu thật trước khi sửa (Sonny chạy)

```sql
-- Thiệp Sonny đã gửi: ai nhận, chọn gì
SELECT code, claimed_by, claimed_at, starter_choice, starter_species, expires_at
  FROM invites WHERE sender_id = <ID_CUA_SONNY> ORDER BY created_at DESC;

-- Sự kiện nhận thiệp gần đây (starterChoice = null nghĩa là nhận mà chưa chọn pet)
SELECT user_id, props, created_at FROM app_events
 WHERE name = 'invite_claimed' ORDER BY created_at DESC LIMIT 30;
```
Nếu bạn được mời **không có dòng nào** ở đây thì họ vào qua N1 (QR mã bạn bè) hoặc N4 (mất mã khi đổi trình duyệt).

## 6. Không làm trong đợt này

- Nhiệm vụ sự kiện lấy lại Cowdi cho người đã chọn Quay (thiết kế sau, Q4).
- Đổi tỉ lệ bể khởi đầu 50/30/13/5/2.
- Cấp bù lượt quay cho tài khoản đã lỡ nhận Cowdi trước bản sửa: chỉ làm nếu Sonny yêu cầu (có thể làm script admin riêng).
