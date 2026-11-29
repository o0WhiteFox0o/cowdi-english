# RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29 — Sửa luồng mời bạn: người mới chọn Cowdi hoặc Quay pet

| Mục | Giá trị |
|---|---|
| Loại tài liệu | RPT — Báo cáo thực hiện & kiểm chứng · ISO/IEC/IEEE 29119 |
| Chức năng | `FT-12 FRIENDS` (liên quan `FT-08 GACHA`, `FT-02 PET`) |
| Phiên bản · Trạng thái | Báo cáo chụp ngày 2026-11-29 · Code xong, chờ deploy & UAT máy thật |
| Chủ sở hữu | Sonny (PO) + Claude Code |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-29 · Sonny + Claude Code — Thực hiện trọn gói giao việc, 335/335 test PASS, đóng gói `deploy.zip` |
| Tài liệu liên quan | Gói giao việc [PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0](../05-implementation/PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md) · [SRS-FRIENDS-v1.1](../02-requirements/SRS-FRIENDS-v1.1.md) · [CHG-FRIENDS](../01-project-management/changelog/CHG-FRIENDS.md) · [GDE-DEPLOY-PRODUCTION](../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) |

> **Tóm tắt 1 dòng:** "Pet khởi đầu là gì" giờ do **server** quyết định. Một mã/QR mời dùng cho **nhiều** người mới, không hết hạn; mỗi người mới (qua thiệp *hoặc* QR mã bạn bè) đều được chọn **🐮 Nhận Cowdi** hoặc **🎰 Quay pet khởi đầu**; người tự đăng ký vẫn nhận Cowdi như cũ; giới hạn *thưởng* người mời giữ nguyên.

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-29 | Sonny + Claude Code | Bản đầu: thực hiện gói giao việc, kết quả test, hướng dẫn deploy & UAT |

---

## 1. Hôm nay đã làm gì (theo lỗi gốc N1–N6)

| Lỗi | Trước | Sau khi sửa |
|---|---|---|
| **N1** QR mã bạn bè | `/friends?add=CODE` chỉ kết bạn, client tự tạo Cowdi | QR "Mã bạn bè & QR" đổi thành `/i/<mã cá nhân>`. Link cũ `/friends?add=` vẫn chạy: người mới đủ điều kiện được chuyển sang `/i/<mã>` để chọn pet; người cũ kết bạn như trước |
| **N2** Nhiều người quét 1 thiệp | Thiệp dùng 1 lần, người thứ 2 lỗi → Cowdi | Bảng mới `invite_claims`: 1 mã nhận được cho **không giới hạn** người; mỗi tài khoản chỉ được mời 1 lần (`UNIQUE claimed_by`) |
| **N3** Hết hạn 7 ngày, 5/ngày, 20/tuần | Bị chặn tạo / nhận thiệp hết hạn | Mã cá nhân **không hết hạn**; bỏ giới hạn 5/ngày, 20/tuần; thiệp có lời nhắn hết hạn sau 30 ngày |
| **N4** Mở trong Zalo/Facebook | Mất `cowdi_pending_invite` khi đổi trình duyệt | Mã mời đi theo OAuth `state` (`/auth/google?invite=CODE` → `/auth-callback?token=…&invite=CODE`); server giữ trạng thái "chờ chọn pet". `/i/:code` phát hiện webview Zalo/FB/Messenger → hộp "Mở bằng Chrome/Safari" + nút **Sao chép link** |
| **N5** Đã có Cowdi tự tạo rồi mới chọn Quay | Vừa Cowdi vừa pet quay | Chọn Quay ⇒ server **xoá Cowdi tự tạo chưa nuôi** + gỡ Khăn Bạn Đầu Tiên, ghi `user_progress.starter_locked='pull'`; `PUT /api/pet-data` chặn client đẩy Cowdi cũ lên lại; client **thay** pet data bằng bản server (không merge) |
| **N6** Nhận lỗi → treo "Đang tải pet..." | Treo tới khi F5, F5 ra Cowdi | Claim tách 2 bước (ghi nhận → chọn pet, idempotent). Tab Pet rỗng hiện màn **"Chọn pet đầu tiên"** (nút về `/i/<mã>` hoặc Thử lại / Nhận Cowdi) |

Ngoài ra: Máy Quay Gacha hiện banner **"🎁 Bạn có 1 lượt quay pet khởi đầu miễn phí →"** khi người dùng còn lượt chờ chọn (3.5).

## 2. Thay đổi kỹ thuật

### 2.1. Cơ sở dữ liệu (tự chạy khi server khởi động — idempotent, an toàn MySQL 5.5/5.6)

| Thay đổi | Ghi chú |
|---|---|
| `invites.is_personal TINYINT(1)` | 1 = mã cá nhân |
| `invites.creator_seen_at DATETIME NULL` | **Bổ sung:** cập nhật mỗi lần người mời mở mã, để chống gian lận "trùng IP/thiết bị trong 24h" vẫn có tác dụng với mã cá nhân tạo từ lâu |
| `invites.expires_at` cho phép `NULL` | Mã cá nhân không hết hạn |
| `user_progress.starter_locked VARCHAR(16)` | `'pull'` = đã chọn Quay, không nhận lại Cowdi |
| Bảng `invite_claims` | Như thiết kế; `rewarded_at` dùng `DATETIME` thay `TIMESTAMP` cho tương thích MySQL 5.5 |
| Migration `invites → invite_claims` | `INSERT IGNORE … SELECT` từ các thiệp đã có người nhận. Thiệp cũ không lưu lựa chọn pet được ghi `starter_choice='legacy'` để **không bị hỏi chọn lại** |

Chạy tay (không bắt buộc): `node scripts/run-invite-claims-migration.js`.

### 2.2. API

| Endpoint | Mới/Sửa | Mô tả |
|---|---|---|
| `GET /api/invites/mine/personal` | Mới | Lấy/tạo mã cá nhân `{ code, url }` |
| `POST /api/invites` | Sửa | Bỏ giới hạn số lượt; không có lời nhắn ⇒ trả luôn mã cá nhân; có lời nhắn ⇒ thiệp 30 ngày |
| `GET /api/invites/:code` | Sửa | Trả thêm `personal`, `sender_id`; `claimed` luôn `false` (mã dùng nhiều lần) |
| `POST /api/invites/:code/claim` | Sửa | Bước 1: ghi `invite_claims` + kết bạn. Vẫn nhận `starterChoice` để tương thích. Lỗi: `OWN_INVITE` (400), `ALREADY_INVITED` (409), `NOT_ELIGIBLE` (409), hết hạn (410) |
| `POST /api/invites/:code/befriend` | Mới | Người không đủ điều kiện: gửi lời mời kết bạn tới người mời (3.4) |
| `GET /api/friends/:friendCode/personal-invite` | Mới | Cho link cũ `/friends?add=` |
| `GET /api/starter/status` | Mới | `{ hasPet, eligible, reason, claimCode, pendingInvite, choiceMade }` |
| `POST /api/starter/choose` | Mới | Bước 2, **idempotent** + khoá nguyên tử (`starter_choice='pending'`) nên 2 request đồng thời cũng chỉ quay 1 lần |
| `POST /api/starter/default` | Mới | Cowdi cho người tự đăng ký; từ chối nếu có lời mời đang chờ chọn |
| `PUT /api/pet-data` | Sửa | Chặn Cowdi khi `starter_locked='pull'`; **bổ sung:** không cho client xoá trắng bộ sưu tập, giữ pet quay khởi đầu (`source='starter_pull'`) nếu client gửi bản cũ |

**Tài khoản mới** (3.3) = chưa có `invite_claims` **và** 0 bài **và** tạo ≤ 7 ngày.

### 2.3. Thưởng người mời (D4 — giữ nguyên giới hạn)
`invite-rewards.js` đọc/ghi `invite_claims`. Giới hạn +3 Gem × 10 người/tháng và 3 vé/tháng giữ nguyên. **Sửa thêm:** `ref_id` thưởng Gem đổi thành `<mã>:<id người nhận>` — nếu giữ `ref_id = mã` thì với mã cá nhân dùng nhiều lần, khoá `UNIQUE (user_id, currency, reason, ref_id)` của `wallet_ledger` sẽ chặn thưởng từ người thứ 2 trở đi.

### 2.4. Client

| File | Thay đổi |
|---|---|
| `src/hooks/usePet.jsx` | Không tự tạo Cowdi cho người đã đăng nhập; bộ sưu tập rỗng ⇒ hỏi `/api/starter/status` → về `/i/<mã>` hoặc `POST /api/starter/default`. Không đẩy bộ sưu tập rỗng lên server. Bỏ Cowdi tạm chỉ có ở máy này khi server đã có pet khác. Thêm `replacePetData`, `starterState`, `resolveStarter` |
| `src/pages/InvitePage.jsx` | Luồng 2 bước; tự ghi nhận lời mời khi đủ điều kiện; màn người cũ (nút Kết bạn), màn chính người mời (nút chia sẻ); cảnh báo webview; nút Thử lại khi lỗi mạng; F5 sau khi chọn hiện lại đúng kết quả |
| `src/hooks/useAuth.jsx`, `src/pages/AuthCallbackPage.jsx` | `loginWithGoogle(code)` gửi mã qua OAuth; callback ưu tiên `invite` trên URL |
| `src/features/pet/PetPage.jsx` | Màn "Chọn pet đầu tiên" thay cho treo "Đang tải pet..." |
| `src/features/invite/InviteSheet.jsx` | Mặc định mã cá nhân; lời nhắn tuỳ chọn (gửi kèm link & in lên ảnh thiệp) |
| `src/pages/FriendsPage.jsx` | QR → `/i/<mã cá nhân>`; xử lý link cũ `?add=` |
| `src/features/gacha/GachaPage.jsx` | Banner lượt quay khởi đầu |
| `shared/game-config.js` | Bỏ `DAILY_INVITE_LIMIT`, `WEEKLY_INVITE_LIMIT`, `EXPIRY_DAYS`; thêm `CARD_EXPIRY_DAYS: 30`, `NEW_ACCOUNT_MAX_AGE_DAYS: 7` |

File mới phía server: `server/utils/invite-claims.js`, `server/routes/starter.js`, `server/utils/oauth-invite-state.js`, `scripts/run-invite-claims-migration.js`.

## 3. Điểm làm khác / bổ sung so với gói giao việc

1. `creator_seen_at` (mục 2.1) — để cờ `flagged` vẫn chạy với mã cá nhân.
2. `ref_id` thưởng Gem theo từng người nhận (mục 2.3) — nếu không sửa thì D4 bị hỏng ngầm: người mời chỉ nhận Gem từ người đầu tiên.
3. Thiệp cũ không có lựa chọn ⇒ `starter_choice='legacy'` (không bị hỏi lại).
4. `PUT /api/pet-data` không cho xoá trắng bộ sưu tập và giữ pet quay khởi đầu.
5. Trang `/i/:code` **tự ghi nhận** lời mời (bước 1) ngay khi tài khoản mới đăng nhập mở link, không đợi bấm nút — để F5 / đổi trình duyệt / lỗi mạng giữa chừng không mất lượt chọn.
6. Người không đủ điều kiện kết bạn qua endpoint mới `POST /api/invites/:code/befriend` (client không cần biết mã bạn bè của người mời).

## 4. Kết quả kiểm thử

- **`npm test`: 335/335 PASS** (310 cũ + 24 mới trong `server/tests/invite-starter-fix.test.mjs` + 1 test T8 mới trong `friends-rewards.test.mjs`). 3 file test cũ (`friends-core`, `friends-rewards`, `friends-privacy-events`) đã cập nhật fake DB theo `invite_claims`.
- **`npm run build:prod`: PASS** (prebuild kiểm bài học 0 lỗi, PWA precache 391 file).
- **Chưa chạy E2E trên DB thật:** máy làm việc không có MySQL. Cần UAT trên server sau deploy (mục 6).

| # | Kịch bản | Tự động | Ghi chú |
|---|---|---|---|
| T1 | 3 tài khoản mới quét cùng 1 QR | ✅ test HTTP | Cả 3 nhận, cả 3 thành bạn với người mời, cả 3 có `pendingInvite` |
| T2 | QR mã bạn bè cũ `/friends?add=` | ⏳ UAT | Logic ở `FriendsPage` |
| T3 | Zalo → copy link → Chrome → đăng nhập | ✅ test `state` · ⏳ UAT | Cần thử máy thật |
| T4 | Có Cowdi tạm → chọn Quay | ✅ test | Cowdi bị xoá, `starter_locked`, `PUT` chặn Cowdi cũ |
| T5 | Bấm 2 lần / F5 | ✅ test | Tuần tự & đồng thời: chỉ 1 lượt quay |
| T6 | Đã học ≥1 bài | ✅ test | 409 `NOT_ELIGIBLE`, không ghi claim; UI hiện nút Kết bạn |
| T7 | Tự đăng ký | ✅ test | `POST /api/starter/default` cấp Cowdi, gọi lại idempotent |
| T8 | Nhiều người học thật / tháng | ✅ test mới | 12 người cùng 1 mã cá nhân → +3 Gem đúng 10 lần, mỗi lần `ref_id` riêng; vé ≤ 3/tháng |
| T9 | Lỗi mạng khi nhận | ⏳ UAT | Có nút Thử lại ở `/i/` và tab Pet |
| T10 | Thiệp cũ còn hạn | ✅ test | Nhận được kèm `starterChoice`; migration giữ `rewarded_sender` / `flagged` |

## 5. Deploy

`deploy.zip` đã đóng gói lại (**50.84 MB**, 665 file, 0 file cấm, đường dẫn POSIX; thêm `server/routes/starter.js`, `server/utils/invite-claims.js`, `server/utils/oauth-invite-state.js`, `scripts/run-invite-claims-migration.js`).

1. Upload `deploy.zip` lên `/www/wwwroot/cowdi.net/` (aaPanel File Manager) → giải nén **ghi đè** → xoá `deploy.zip`.
2. `pm2 restart all` (hoặc Restart Node project trong aaPanel). Log phải có `✅ invite_claims schema sẵn sàng`.
   - Nếu log báo `⚠️ ensureInviteClaimsSchema`, chạy tay: `node scripts/run-invite-claims-migration.js`.
3. Mở https://cowdi.net, `Ctrl+Shift+R`.

Kiểm tra nhanh DB sau deploy:
```sql
SELECT COUNT(*) FROM invite_claims;                 -- ≥ số thiệp cũ đã có người nhận
SELECT code, is_personal, expires_at FROM invites WHERE is_personal = 1 LIMIT 5;
```

## 6. Việc còn lại (UAT máy thật)

- [ ] T2: tài khoản Google mới quét QR mã bạn bè **in từ bản cũ** (`/friends?add=`) → phải tới màn chọn pet.
- [ ] T3: mở QR trong Zalo → thấy hộp cảnh báo → Sao chép link → mở Chrome → đăng nhập → tới màn chọn pet, **không** tự có Cowdi.
- [ ] T4: chọn Quay → F5 → đăng nhập máy khác → chỉ còn pet quay được.
- [ ] T9: tắt mạng lúc bấm chọn → có thông báo + bấm lại được, không mất lượt.
- [ ] Mời 2 người cùng 1 QR, cả 2 học đủ 3 bài / 2 ngày → người mời nhận **+3 Gem × 2** (kiểm tra sửa `ref_id`).

## 7. Không làm trong đợt này (theo gói giao việc §6)
Nhiệm vụ lấy lại Cowdi cho người đã chọn Quay · đổi tỉ lệ bể khởi đầu · cấp bù lượt quay cho tài khoản đã lỡ nhận Cowdi trước bản sửa.
