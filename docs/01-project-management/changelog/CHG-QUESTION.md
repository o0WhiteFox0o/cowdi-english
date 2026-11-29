# CHG-QUESTION — Nhật ký thay đổi: Chất lượng ngân hàng câu hỏi

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-04` · `QUESTION` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-04](../../00-general/REG-FEATURES.md#ft-04) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-26 | Sonny | **Q0–Q6**: chuẩn chất lượng câu hỏi v1.0, `shared/question-rules.js`, sửa 29 lỗi cứng + 159 cảnh báo, chặn build khi có lỗi cứng → 0 lỗi / 2.829 câu | `f66a981` → `8c74ea8`, [STD-QUESTION-QUALITY](../../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md), [RPT-QUESTION-AUDIT](../../06-verification-validation/RPT-QUESTION-AUDIT-2026-11-26.md) |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **5** · Từ **2026-11-26** đến **2026-11-26** · Người đóng góp: Sonny (5)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-26 | Sonny | Bảo trì | enforce hard question validator in prebuild, dedup reading distractors and sync docs (Q6) | `64738ec` |
| 2026-11-26 | Sonny | Tài liệu | add --questions audit mode and RPT-QUESTION-AUDIT-2026-11-26 (Q4) | `a0704cf` |
| 2026-11-26 | Sonny | Tính năng | add shared/question-rules.js, lexicon tables and unit tests (Q3) | `0d063e5` |
| 2026-11-26 | Sonny | Sửa lỗi | group starter distractors by category, remove duplicate emojis and switch colors to swatches (Q2) | `2aad0b6` |
| 2026-11-26 | Sonny | Sửa lỗi | support audioText autoplay, slow button and listening filter in PlacementTest (Q1) | `efc3308` |
<!-- AUTO:END -->
