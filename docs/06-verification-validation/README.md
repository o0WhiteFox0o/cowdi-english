# 06 — Kiểm chứng & Thẩm định (Verification & Validation)

Chuẩn áp dụng: **ISO/IEC/IEEE 29119-3**, **IEEE 1012**, **IEEE 730**.
Biểu mẫu: [STP](../templates/STP-TEMPLATE.md) · [Test Report](../templates/TEST-REPORT-TEMPLATE.md) · [Bug Report](../templates/BUG-REPORT-TEMPLATE.md).

<!-- file-index -->
## Tài liệu trong thư mục

> Sinh tự động từ [REG-DOCUMENTS](../00-general/REG-DOCUMENTS.md) bằng `npm run docs:update` — **sửa ở REG-DOCUMENTS, không sửa ở đây**.
> Chữ viết tắt: [GLO-ABBREVIATIONS](../00-general/GLO-ABBREVIATIONS.md).

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái |
|---|---|---|---|---|---|
| STP | **Kế hoạch kiểm thử tổng thể**, tiêu chí Go/No-Go | [STP-COWDI-v1.0.md](STP-COWDI-v1.0.md) | COWDI | 1.0 | Approved |
| RPT | Kiểm tra nội dung 206 bài học (+3 bài golden) | [RPT-LESSON-CONTENT-2026-11-24.md](RPT-LESSON-CONTENT-2026-11-24.md) | LESSON | — | Approved |
| RPT | Rà soát ngân hàng câu hỏi (2.829 câu, 0 lỗi cứng) | [RPT-QUESTION-AUDIT-2026-11-26.md](RPT-QUESTION-AUDIT-2026-11-26.md) | QUESTION | — | Approved |
| RPT | Độ phủ dữ liệu Hệ thống Màn học (209 bài) | [RPT-SCREEN-COVERAGE-2026-11-27.md](RPT-SCREEN-COVERAGE-2026-11-27.md) | SCREEN | — | Approved |
| RPT | **Sửa luồng mời bạn & pet khởi đầu (335/335 test PASS)** | [RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md](RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md) | FRIENDS, GACHA, PET | — | Approved · chờ UAT máy thật |
| RPT | **Sửa màn Mới học (Starter), vá Boss Legendary & F-08 + E2E 11 màn F (12/12 PASS)** | [RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md](RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md) | SCREEN, QUESTION, STORY | — | Approved |
| RPT | **Mô phỏng cân bằng Chiến đấu v2** (+6 CSV, bảng Excel) | [balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md](balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md) · [Excel](balance-v2/ECONOMY-ELEMENT-BALANCE-SHEET-v2.xlsx) | ECONOMY | — | Approved |
| RPT | Đánh giá dự án (24/04/2026) | [RPT-EVALUATION-2026-04-24.md](RPT-EVALUATION-2026-04-24.md) | COWDI | — | Approved |
| RPT | Cơ chế tính điểm (23/04/2026) | [RPT-SCORING-2026-04-23.md](RPT-SCORING-2026-04-23.md) | LESSON | — | Superseded một phần bởi SDD-ECONOMY-BATTLE-v2.1 |
