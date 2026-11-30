# PROMPT-OPS-ERD-V3-UPGRADE-v1.0 — Cập nhật bộ tài liệu từ ERD v2.2 lên ERD v3.1

| Mục | Giá trị |
|---|---|
| Loại tài liệu | PROMPT — Lệnh giao việc cho AI |
| Chức năng | `FT-14 OPS` · `FT-15 DOCS` |
| Phiên bản · Trạng thái | 1.0 · Review |
| Chủ sở hữu · Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-30 · Sonny + Claude — bản đầu |
| Người nhận | Gemini / Antigravity |
| Tệp đi kèm | `ERD-COWDI-v3.1.drawio` (51 trang) · `ERD-COWDI-v3.1.md` (bản chữ) |

---

## 0. Bối cảnh — đọc trước

Bạn đang hiểu cơ sở dữ liệu theo **ERD v2.2** (`docs/04-design/ERD-COWDI-v2.2.drawio`, 12 trang). Bản đó đã cũ. **ERD v3.1** thay thế toàn bộ. Bản mới đối chiếu với code ở commit `5664dfc` (30/11/2026) và phủ đủ 34 bảng, chia thành 12 chức năng. Mỗi chức năng có 4 bản: Khái niệm, Chi tiết thực thể, Logic, Vật lý.

Trước khi làm, đọc hết `ERD-COWDI-v3.1.md`, nhất là:
- §1 Thay đổi so với v2.2
- §3 Phát hiện trong code
- §4 Ma trận quyền ghi
- §5 Quy tắc dữ liệu
- §7 Lộ trình
- §8 Câu hỏi chờ chốt

Từ nay, khi bàn về dữ liệu thì lấy **v3.1 làm căn cứ, không dùng v2.2 nữa**.

**Trạng thái của v3.1 là `Review`.** Nhóm sẽ họp chốt Q1–Q8, sau đó PO mới chuyển sang `Approved`. Trong lúc chờ:
- Các bảng mới ✦ (`lesson_attempts`, `wallet_balances`, `pet_instances`…) và phần DDL ở §6 **chỉ là thiết kế**.
- Không tạo migration, không chạy SQL, không sửa code server cho các bảng này.

---

## 1. Nhiệm vụ A — Cập nhật tài liệu (làm ngay)

Làm đúng theo `docs/00-general/GDE-DOCS-MANAGEMENT-v1.0.md` và `DOCP-COWDI-v2.0.md`. Đổi tên và chuyển file **chỉ dùng `git mv`**, không xoá file.

1. **Đặt file mới**
   - `docs/04-design/ERD-COWDI-v3.1.drawio` — chép nguyên file đi kèm, **không sửa nội dung bản vẽ**.
   - `docs/04-design/ERD-COWDI-v3.1.md` — chép nguyên file đi kèm. Chỉ sửa link tương đối nếu bị gãy.

2. **Lưu trữ bản cũ**
   ```bash
   git mv docs/04-design/ERD-COWDI-v2.2.drawio docs/_archive/superseded/ERD-COWDI-v2.2.drawio
   ```
   Không chuyển `ERD-COWDI-v1.0.md`, file Excel v1.0 và ảnh `cowdi-erd-physical-v1.0.*`: các file này vẫn để tra lịch sử, chỉ đổi trạng thái trong sổ đăng ký.

3. **`docs/00-general/REG-DOCUMENTS.md`**
   - Dòng ERD v2.2: đổi link sang `../_archive/superseded/ERD-COWDI-v2.2.drawio`, trạng thái thành `Superseded bởi ERD v3.1`.
   - Dòng ERD v1.0: trạng thái thành `Superseded bởi ERD v3.1`.
   - Thêm 3 dòng mới, trạng thái `Review` (**không ghi `Approved`**):
     - ERD v3.1 (drawio)
     - ERD v3.1 (md)
     - Prompt này: `docs/05-implementation/PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md`
   - Sửa dòng “Cập nhật gần nhất” ở đầu file.

4. **`docs/04-design/README.md`**: dòng ERD trỏ sang `ERD-COWDI-v3.1.md` và `ERD-COWDI-v3.1.drawio`, phiên bản 3.1, trạng thái Review.

5. **Sửa link cũ**
   - Chạy `grep -rn "ERD-COWDI-v2.2\|ERD-COWDI-v1.0" docs src server shared TASK.md`.
   - Sửa các link **đang dùng làm căn cứ** (SDD, SRS, GDE, README) sang v3.1.
   - **Không sửa** link trong `changelog/`, `RPT-*` và `_archive/`, vì đó là lịch sử.

6. **`docs/01-project-management/LOG-PROGRESS.md`**
   - **§3 Open Decisions:** thêm các mục `DEC-10` đến `DEC-16` cho Q1, Q2, Q3, Q4, Q6, Q7, Q8 của ERD v3.1 §8. Q5 đã chốt ở D15 nên không thêm. Mỗi dòng giữ nguyên câu hỏi và đề xuất; trạng thái `🟡 Chờ họp nhóm`.
   - **§4 Risk register:**
     - Thêm `RK-013` H2: client tự tạo pet. Mức **Cao**.
     - Thêm `RK-014` H5: chi tiêu không khoá dòng. Mức Trung bình.
     - Thêm `RK-015` A2: thiếu migration `streak_shields`. Mức Trung bình.
     - Thêm `RK-016`: 21/32 bảng thiếu FK tới `users`. Mức Trung bình.
     - Cập nhật `RK-004` để trỏ tới lộ trình M1–M3 của ERD v3.1.
     - Mô tả và biện pháp lấy từ ERD v3.1 §3, §7. Nếu đã có mã trùng thì dùng số kế tiếp.
   - **§5 Nhật ký:** thêm 1 dòng mốc “ERD v3.1 thay v2.2 (Review)”.

7. **`docs/01-project-management/changelog/CHG-OPS.md` mục 1:** thêm 1 dòng ngày 2026-11-30. **Không sửa** khối `AUTO`.

8. **Commit**
   - Commit: `docs(ops): ERD v3.1 thay v2.2 — 12 chức năng × 4 bản, đăng ký tài liệu & rủi ro`
   - Sau đó chạy `npm run docs:update` và commit kết quả.

---

## 2. Nhiệm vụ B — Quy tắc làm việc từ nay (ghi nhớ, áp dụng cho mọi task sau)

Thay hiểu biết cũ từ v2.2 bằng các điểm sau:

| Chủ đề | v2.2 (cũ) | v3.1 (mới) |
|---|---|---|
| Nguồn Sữa | `total_xp` + ledger | `wallet_balances` + `wallet_ledger`, chỉ ghi qua `postLedger()` *(khi M1 xong)* |
| Sao, bài đã qua | JSON trong `user_progress` | `lesson_progress` tính từ `lesson_attempts` *(khi M2 xong)* |
| Pet | JSON `pet_data.collection` | `pet_instances` + bảng con *(khi M3 xong)* |
| Lộ trình | D1–D5 | M0–M4 + D5 |
| Phạm vi | 12 trang, theo miền | 12 chức năng × 4 bản, 51 trang |

**Luật áp dụng ngay, kể cả khi M0–M4 chưa làm.** Dùng khi bạn được giao task chạm tới ví, pet, bài học hoặc DB:

1. **Không thêm đường ghi mới đi ngược v3.1:**
   - không thêm chỗ client gửi số Sữa/XP lên server;
   - không thêm field vào `pet_data.collection`;
   - không cho client tạo pet hay cộng điểm kỹ năng.

   Nếu task bắt buộc phải làm vậy, dừng lại và hỏi PO.
2. **Bảng mới** phải có `user_id INT UNSIGNED` và `FOREIGN KEY … REFERENCES users(id)` kèm `ON DELETE` rõ ràng. Kiểu cột người dùng là `INT UNSIGNED`, không dùng `INT` có dấu.
3. **Cột mới** phải có file migration trong `server/db/` kèm script chạy idempotent. Không để SQL ở dạng chú thích, không `ALTER TABLE` rải rác trong code chạy lúc khởi động.
4. **Lý do ghi ví mới** phải thêm vào `LEDGER_REASONS` (`shared/game-config.js`) trong cùng commit.
5. **Không dùng kiểu cột `JSON`.** Dùng `LONGTEXT` (RK-005).
6. **Có lệch giữa code và ERD v3.1** thì ghi vào báo cáo của task và hỏi PO. **Không tự sửa file drawio.**

---

## 3. Nhiệm vụ C — KHÔNG làm (chờ PO duyệt v3.1)

- Tạo hoặc chạy migration cho các bảng ✦ của v3.1. Không chạy các câu `ALTER` sửa `wallet_ledger`, `arena_matches`.
- Thêm FK hàng loạt hoặc dọn dữ liệu mồ côi (M0). Việc này cần sao lưu DB production trước và cần PO đồng ý.
- Sửa `PUT /api/progress`, `PUT /api/pet-data`, `getWallet`, evolve, gacha theo v3.1.
- Đổi trạng thái bất kỳ tài liệu nào sang `Approved`.

Sau khi họp, PO sẽ giao M0, M1… thành từng prompt riêng.

---

## 4. Nghiệm thu

Trả lời lại PO bằng một báo cáo ngắn trong khung chat (nhiệm vụ này chỉ sửa tài liệu nên không cần file `RPT`), gồm:

- [ ] Danh sách file đã thêm, chuyển, sửa (đường dẫn đầy đủ).
- [ ] Kết quả `grep "ERD-COWDI-v2.2"` sau khi sửa: chỉ còn trong `changelog/`, `RPT-*`, `_archive/`.
- [ ] Các mã `DEC-xx`, `RK-xx` đã dùng.
- [ ] `npm run docs:update` chạy không lỗi; hash 2 commit.
- [ ] Chỗ nào làm khác prompt, kèm lý do.
- [ ] Tóm tắt 5 dòng: bạn hiểu v3.1 khác v2.2 ở đâu. PO dùng phần này để kiểm bạn đã cập nhật đúng hiểu biết.
