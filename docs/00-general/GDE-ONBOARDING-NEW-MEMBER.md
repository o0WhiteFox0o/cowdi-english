# GDE-ONBOARDING-NEW-MEMBER — Hướng dẫn cho thành viên mới: đọc gì, tìm ở đâu

| Mục | Giá trị |
|---|---|
| Loại tài liệu | GDE — Hướng dẫn · ISO/IEC/IEEE 26514 |
| Chức năng | `FT-15 DOCS` |
| Dành cho | Dev, QA, nội dung, mỹ thuật, PM mới vào dự án |
| Chủ sở hữu | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-28 · Sonny + Claude Code — tạo mới |

## 1. Ngày đầu tiên (khoảng 1 giờ đọc)

| # | Đọc | Để biết | Thời gian |
|---|---|---|---|
| 1 | [README.md gốc](../../README.md) | Cowdi English là gì, chạy dự án thế nào | 10 phút |
| 2 | [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) — chỉ cần đọc "Tóm tắt 30 giây", §2, §8 | Cách đặt tên tài liệu và commit | 10 phút |
| 3 | [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md) và [GLO-GENERAL](GLO-GENERAL.md) | Các chữ viết tắt & thuật ngữ (Sữa, Gem, Ải, Màn, T-01, F-01, GĐ, WS…) | 15 phút |
| 4 | [REG-FEATURES](REG-FEATURES.md) | 15 chức năng của sản phẩm, ai phụ trách, tài liệu nào | 10 phút |
| 5 | [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) §1–§3 | Đang làm gì, còn chờ quyết định gì | 10 phút |
| 6 | [GDE-SETUP-v1.0](../05-implementation/GDE-SETUP-v1.0.md) → [GDE-BUILD-v1.0](../05-implementation/GDE-BUILD-v1.0.md) | Cài đặt máy, chạy `npm run dev`, `npm test` | thực hành |

## 2. Theo vai trò

| Vai trò | Đọc thêm |
|---|---|
| **Lập trình viên** | [STD-CODING-v1.0](../05-implementation/STD-CODING-v1.0.md) · [SCMP-COWDI-v1.0](../01-project-management/SCMP-COWDI-v1.0.md) (nhánh Git, luật MySQL 5.6 RK-005) · [GDE-SYSTEM-AUDIT-BUGS-v1.0](../05-implementation/GDE-SYSTEM-AUDIT-BUGS-v1.0.md) · hồ sơ chức năng được giao trong [REG-FEATURES](REG-FEATURES.md) |
| **Kiểm thử (QA)** | [STP-COWDI-v1.0](../06-verification-validation/STP-COWDI-v1.0.md) · [RTM-COWDI](../02-requirements/RTM-COWDI.md) · [templates/BUG-REPORT-TEMPLATE](../templates/BUG-REPORT-TEMPLATE.md) |
| **Nội dung bài học** | [STD-LESSON-CONTENT-v1.0](../05-implementation/content/STD-LESSON-CONTENT-v1.0.md) · [STD-QUESTION-QUALITY-v1.0](../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md) · [STD-STORY-WRITING-STYLE-v1.0](../05-implementation/content/STD-STORY-WRITING-STYLE-v1.0.md) · [CHK-LESSON-REVIEW](../05-implementation/content/CHK-LESSON-REVIEW.md) |
| **Mỹ thuật** | [STD-ART-STYLE-v1.1](../05-implementation/art/STD-ART-STYLE-v1.1.md) · [GDE-ART-WORKFLOW-v1.1](../05-implementation/art/GDE-ART-WORKFLOW-v1.1.md) · việc đang chờ: [PROMPT-ART-BATCH-P1](../05-implementation/art/PROMPT-ART-BATCH-P1.md), [CHK-STORY-S2-IMAGES](../05-implementation/art/CHK-STORY-S2-IMAGES.md) |
| **Vận hành / deploy** | [GDE-DEPLOY-PRODUCTION-v1.0](../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) · [templates/DEPLOYMENT-CHECKLIST-TEMPLATE](../templates/DEPLOYMENT-CHECKLIST-TEMPLATE.md) |
| **PM / PO** | **Bắt đầu từ [GDE-DOCS-MANAGEMENT-v1.0](GDE-DOCS-MANAGEMENT-v1.0.md)** (nhịp làm việc & tình huống) · [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) · [TASK.md](../../TASK.md) (quyết định `D1–D17`) · [CHG-INDEX](../01-project-management/changelog/CHG-INDEX.md) |

## 3. Câu hỏi thường gặp: "Tôi muốn biết… thì mở file nào?"

| Câu hỏi | Mở |
|---|---|
| File tên `XXX-…` là loại gì? | [GLO-ABBREVIATIONS §1](GLO-ABBREVIATIONS.md) |
| Chức năng X gồm tài liệu nào, code ở đâu? | [REG-FEATURES §2](REG-FEATURES.md) |
| Ngày Y ai làm gì? | [CHG-INDEX §3](../01-project-management/changelog/CHG-INDEX.md) |
| Chức năng X phát triển qua những mốc nào? | `changelog/CHG-<MÃ>.md` §1, ví dụ [CHG-ARENA](../01-project-management/changelog/CHG-ARENA.md) |
| Tài liệu Z ai sửa lần cuối? | Bảng đầu file Z, hoặc [CHG-INDEX §2](../01-project-management/changelog/CHG-INDEX.md) |
| Hai tài liệu nói khác nhau, tin cái nào? | [DOCP §4](DOCP-COWDI-v2.0.md) — `D` trong TASK.md > Approved mới hơn > hỏi PO |
| Link cũ bị gãy (tên file cũ)? | [DOCP §11 Bảng đổi tên](DOCP-COWDI-v2.0.md) |
| Còn đang chờ quyết định gì? | [LOG-PROGRESS §3](../01-project-management/LOG-PROGRESS.md) |
| Rủi ro / lỗi tồn đọng? | [LOG-PROGRESS §4](../01-project-management/LOG-PROGRESS.md) |
| Yêu cầu này đã test chưa? | [RTM-COWDI](../02-requirements/RTM-COWDI.md) |

## 4. Trước khi commit lần đầu
1. Đặt tên nhánh `feat/<chức-năng>-<việc>` (xem [SCMP](../01-project-management/SCMP-COWDI-v1.0.md)).
2. Commit theo mẫu `feat(<mã chức năng>): …` ([DOCP §8](DOCP-COWDI-v2.0.md)).
3. Báo PO thêm tên Git của bạn vào biến `PEOPLE` trong `scripts/docs/gen-feature-changelog.mjs` để nhật ký hiện đúng tên.
4. Sửa tài liệu → làm đủ checklist [DOCP §9](DOCP-COWDI-v2.0.md).
