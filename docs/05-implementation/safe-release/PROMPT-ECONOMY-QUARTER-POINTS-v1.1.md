# GEMINI — Điểm Chăm theo quý & Quà khích lệ (Quarter Points)

> **Làm sau** `GEMINI-SAFE-RELEASE-STAFF-GATE.md` và `GEMINI-MINIGAME-FRIEND-COPY.md`.
> Thiết kế gốc: tài liệu “Cowdi — Kịch bản Điểm Chăm theo quý & Quà khích lệ” (Sonny đã duyệt 2026-12-02).
> Repo: `o0WhiteFox0o/cowdi-english`

---

## 0. Phạm vi

- Mỗi quý (theo giờ Việt Nam, Q1 = 01/01–31/03…) người học tích **Điểm Chăm** từ học và hoạt động. Vượt mốc nào nhận quà mốc đó ngay.
- **Mốc tuyệt đối, không xếp hạng toàn app.** Chỉ so trong nhóm bạn bè (hiện bậc, không hiện số điểm) và so với chính mình.
- **Chỉ quà trong app + giấy khen PDF.** Không có quà hiện vật, không có yếu tố may rủi gắn với tiền/hiện vật thật.
- Bật bằng cờ `quarterPoints` trong `shared/feature-flags.js`. Chạy thử nội bộ (admin) trước, mở cho mọi người từ **01/01/2027**.

**KHÔNG sửa:** `battle-engine.js`, công thức Sữa/Gem hiện có, giá shop, tỉ lệ gacha. Quà quý **cộng thêm** qua ledger, không đổi luật cũ.

---

## 1. Dữ liệu

Migration mới `server/db/migrate-quarter-points.sql` (idempotent):

```sql
CREATE TABLE IF NOT EXISTS quarter_points_ledger (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  quarter_id  CHAR(7) NOT NULL,            -- '2027-Q1'
  source      VARCHAR(32) NOT NULL,        -- lesson_new | lesson_star_up | review | active_day | streak7 | minigame | invite_done | review_boost
  points      INT NOT NULL,
  ref_id      VARCHAR(96) NOT NULL,        -- khóa chống ghi trùng, ví dụ 'lesson:s1-hello' / 'day:2027-01-05'
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_qpl (user_id, quarter_id, source, ref_id),
  INDEX idx_qpl_user_q (user_id, quarter_id)
);
CREATE TABLE IF NOT EXISTS quarter_rewards_claimed (
  user_id INT UNSIGNED NOT NULL, quarter_id CHAR(7) NOT NULL, reward_key VARCHAR(48) NOT NULL,
  claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, quarter_id, reward_key)
);
```

Tổng điểm quý = `SUM(points)` theo `(user_id, quarter_id)`. Không lưu cột tổng riêng (tránh lệch); cache trong bộ nhớ nếu cần.

---

## 2. Nguồn điểm (`server/utils/quarter-points.js`)

Một hàm `awardQuarterPoints(userId, source, refId, ctx)` gọi từ **server**, tại chỗ sự kiện đã được chấm (không nhận điểm từ client). `INSERT IGNORE` theo khóa duy nhất.

| source | Gọi ở đâu | Điểm | Giới hạn |
|---|---|---|---|
| `lesson_new` | khi ghi `user_lesson_first_completions` | `20 × W[cefr] × starMul` (1★ 0.6 · 2★ 0.8 · 3★ 1.0) | — |
| `lesson_star_up` | khi số sao tốt nhất của bài tăng | chênh lệch theo công thức trên | mỗi bài tối đa tới 3★ |
| `review` | hoàn thành lại bài đã học | 5 | 30/ngày (60 trong tuần ôn ×2) |
| `active_day` | sự kiện học/ôn đầu tiên trong ngày | 10 | 1/ngày, `ref_id = day:YYYY-MM-DD` |
| `streak7` | mỗi lần chuỗi ngày học liên tiếp chạm bội số của 7 | 30 | — |
| `minigame` | `POST /api/minigame/:id/finish` (cả mode `practice` và `friend_copy`) | 2, +1 nếu thắng | 20/ngày |
| `invite_done` | khi bạn được mời hoàn thành bài thứ 3 và qua luật chống lạm dụng mời bạn hiện có | 50 | 5 bạn/quý |

- `W[cefr]` dùng chung map với `MINIGAME_COPY.CEFR_WEIGHT` (A1 1 · A2 1.5 · B1 2.25 · B2 3.4 · C1 5 · C2 7.5). Tách ra `shared/learning-score.js` để cả hai tính năng dùng chung.
- Ngày và quý tính theo `Asia/Ho_Chi_Minh`.
- **Tuần ôn ×2:** cấu hình `review_boost_week` (ngày bắt đầu) cho từng quý; trong tuần đó `review` được ×2 cả điểm lẫn trần.

Mọi hằng số đặt trong `QUARTER_POINTS` ở `shared/game-config.js`. Đây là số chạy thử, Sonny chỉnh sau.

---

## 3. Bậc và quà

```js
QUARTER_POINTS.TIERS = [
  { key: 'seed',    name: 'Hạt giống',     min: 300 },
  { key: 'sprout',  name: 'Mầm xanh',      min: 800 },
  { key: 'seedling',name: 'Lá mạ',         min: 1500 },
  { key: 'bloom',   name: 'Lúa trổ bông',  min: 2500 },
  { key: 'harvest', name: 'Mùa vàng',      min: 4000 },
];
```

Quà mỗi bậc (cộng dồn, nhận ngay khi vượt mốc, ghi `quarter_rewards_claimed` để không nhận 2 lần):

| Bậc | Quà |
|---|---|
| Hạt giống | 50 Sữa · khung biệt danh của quý |
| Mầm xanh | 1 đá nguyên tố · hiệu ứng phòng của quý |
| Lá mạ | 30 Gem · 1 vé gacha · phụ kiện pet của quý |
| Lúa trổ bông | 2 đá nguyên tố · phòng/cảnh nền của quý |
| Mùa vàng | danh hiệu “Mùa vàng Qx/yyyy” viền vàng cạnh biệt danh · hiệu ứng pet phát sáng của quý |

- Sữa/Gem/đá/vé: cộng qua hàm ví sẵn có (`grantMilkLedger`… trong `server/utils/wallet.js`), `reason = 'quarter_reward'`.
- Đồ trang trí của quý: tạo bản ghi trong `shop_cosmetics` với `currency = 'season'`, `unlock_rule = {"quarter":"2027-Q1","tier":"seedling"}`, ghi vào `owned_cosmetics` khi đạt. **Không bán lại** sau khi quý kết thúc.
- **Ảnh đồ trang trí chưa có:** dùng ảnh tạm (placeholder) có nhãn `TODO-ART`, liệt kê trong báo cáo để Sonny vẽ theo Art Bible.
- Danh hiệu/khung biệt danh: hiển thị cạnh biệt danh ở mọi nơi biệt danh xuất hiện (dùng chung component với `FriendCopyName` nếu có thể).

---

## 4. Danh hiệu đặc biệt (chạy lúc chốt quý)

Job `server/jobs/quarter-close.js` chạy **00:15 ngày đầu quý mới** (giờ VN), xử lý quý vừa kết thúc, idempotent:

| Danh hiệu | Điều kiện | Quà |
|---|---|---|
| Tiến bộ vượt bậc | điểm quý ≥ 1.5 × quý trước và ≥ 800 | huy hiệu “Tiến bộ” của quý · 1 vé gacha |
| Nhóm bạn cùng tiến | thuộc một nhóm ≥ 3 người là bạn bè của nhau (đôi một) cùng đạt Mầm xanh | phụ kiện nhóm của quý |
| Giấy khen | đạt từ Hạt giống | mở nút tải giấy khen PDF |

Quà của job hiện trong hộp thư/thông báo trong app lần mở kế tiếp.

---

## 5. Giấy khen PDF

- `GET /api/quarter/:quarterId/certificate.pdf` — chỉ chủ tài khoản tải được.
- Nội dung: logo Cowdi, tên quý, **tên do phụ huynh nhập** (ô nhập trước khi tải; không lấy `display_name` Google), bậc đạt, số bài mới, số từ đã học, số ngày học, danh hiệu đặc biệt nếu có, chữ ký “Thầy Sơn”, mã xác minh ngắn.
- Khổ A4 ngang, in được, cỡ chữ thân ≥ 11pt. Thêm nút “Chia sẻ qua Zalo” (Web Share API, fallback tải về).

---

## 6. Giao diện

- **Trang chủ:** thẻ “Mùa học Qx/yyyy”: bậc hiện tại, thanh tới bậc kế, số ngày còn lại, câu gợi ý cụ thể (“Còn 2 bài nữa là lên Mầm xanh”) — tính từ bảng nguồn điểm. Không cuộn trong thẻ.
- **Trang “Mùa học”** (`/season`): 5 bậc dạng hành trình cây lúa, quà từng bậc (đã nhận/chưa), lịch sử điểm theo tuần, so với quý trước của chính mình.
- **Tab Bạn bè:** bậc quý của từng bạn (biệt danh + biểu tượng bậc), **không** hiện số điểm.
- **`/student-ranking`:** đổi sang chỉ hiện trong nhóm bạn bè, theo bậc quý. Không còn danh sách toàn app.
- **Khu phụ huynh** (nếu chưa có, đặt trong `/account`): xem điểm chi tiết theo nguồn và tải giấy khen.
- Chữ xưng “bạn”. Không dùng: xếp hạng, top, đấu, hạ gục, game.

---

## 7. Thông báo

- Dùng `push_subscriptions` sẵn có. Chỉ gửi: khai mùa (tuần 1), báo giữa mùa (tuần 7), nhắc nước rút khi còn ≤ 2 bài tới mốc kế (tối đa 2 lần trong 2 tuần cuối), tổng kết.
- **Giờ yên lặng 21:00–07:00 giờ VN: không gửi push.**
- Tối đa 1 push Điểm Chăm / ngày / người.

---

## 8. Admin

`/admin/quarter` (bọc `RequireAdmin`): xem phân bố điểm quý (số người ở mỗi bậc), xem/sửa ngày tuần ôn ×2, chạy thử job chốt quý ở chế độ dry-run, cộng/trừ điểm thủ công có ghi lý do (vào ledger với `source = 'admin_adjust'`).

---

## 9. Nghiệm thu

- [ ] Điểm chỉ phát sinh từ server; gửi lặp cùng sự kiện không cộng 2 lần.
- [ ] Trần ngày của `review`, `minigame` và trần quý của `invite_done` đúng; tuần ôn ×2 đúng.
- [ ] Vượt mốc → nhận quà ngay, đúng một lần; đổi quý → điểm về 0, đồ quý cũ vẫn còn trong kho.
- [ ] Job chốt quý chạy lại nhiều lần không phát quà trùng.
- [ ] Không có danh sách xếp hạng toàn app; bạn bè chỉ thấy bậc, không thấy số điểm.
- [ ] Giấy khen không chứa tên Google; người khác không tải được giấy khen của mình.
- [ ] Không push trong 21:00–07:00.
- [ ] Không đổi công thức kinh tế cũ, `battle-engine.js`, giá shop, gacha.

## 10. Báo cáo khi xong

File đã sửa/thêm; danh sách ảnh `TODO-ART`; ước tính điểm của 3 tài khoản thử (học nhẹ/đều/nhiều) sau 1 tuần dữ liệu; mọi chỗ còn phân vân (liệt kê, không tự quyết).
