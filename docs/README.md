# Cowdi English — Tài liệu dự án

> **Mới vào dự án?** Đọc [GDE-ONBOARDING-NEW-MEMBER](00-general/GDE-ONBOARDING-NEW-MEMBER.md) trước (khoảng 1 giờ).

## Tìm nhanh

| Tôi muốn… | Mở |
|---|---|
| Hiểu tên file `XXX-YYY-…` nghĩa là gì / tra chữ viết tắt | [GLO-ABBREVIATIONS](00-general/GLO-ABBREVIATIONS.md) |
| Xem 15 chức năng, mỗi chức năng có tài liệu nào, ai phụ trách | [REG-FEATURES](00-general/REG-FEATURES.md) |
| Biết **ngày nào, ai, cập nhật chức năng gì** | [CHG-INDEX](01-project-management/changelog/CHG-INDEX.md) |
| Xem một chức năng phát triển qua các mốc ra sao | `01-project-management/changelog/CHG-<MÃ>.md` (vd [CHG-SCREEN](01-project-management/changelog/CHG-SCREEN.md)) |
| Tiến độ toàn dự án, quyết định đang chờ, rủi ro | [LOG-PROGRESS](01-project-management/LOG-PROGRESS.md) |
| Danh sách mọi file tài liệu + phiên bản + trạng thái | [REG-DOCUMENTS](00-general/REG-DOCUMENTS.md) |
| **Quy tắc viết & cập nhật tài liệu** | [DOCP-COWDI-v2.0](00-general/DOCP-COWDI-v2.0.md) |
| **Mới làm quản lý dự án: mỗi ngày/tuần làm gì với tài liệu, gặp tình huống X thì sửa file nào** | [GDE-DOCS-MANAGEMENT-v1.0](00-general/GDE-DOCS-MANAGEMENT-v1.0.md) |
| Checklist Kinh tế v2 & quyết định đã chốt `D1–D17` | [../TASK.md](../TASK.md) |
| Deploy lên production | [GDE-DEPLOY-PRODUCTION-v1.0](07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) |

## Đọc tên file

```
SDD-ARENA-REWARDS-v2.0.md
 │    │      │       └─ phiên bản 2.0 (không có = tài liệu sống; có ngày = báo cáo chụp tại ngày đó)
 │    │      └───────── chủ đề cụ thể
 │    └──────────────── chức năng: ARENA = Đấu trường (COWDI = toàn hệ thống)
 └───────────────────── loại: SDD = thiết kế "làm thế nào"
```

Loại hay gặp: `SRS` cần làm gì · `SDD` làm thế nào · `TASK` danh sách việc · `GDE` hướng dẫn từng bước · `STD` quy chuẩn bắt buộc · `PROMPT` gói giao việc cho AI · `RPT` báo cáo · `CHK` checklist · `REG` danh mục · `LOG`/`CHG` nhật ký. Đầy đủ: [GLO-ABBREVIATIONS §1](00-general/GLO-ABBREVIATIONS.md).

## Thư mục (theo vòng đời ISO/IEC/IEEE 12207)

| # | Thư mục | Chứa gì | Tài liệu chính | Chuẩn |
|---|---|---|---|---|
| 00 | [00-general](00-general/) | Quy tắc, danh mục, thuật ngữ, người mới | [DOCP v2.0](00-general/DOCP-COWDI-v2.0.md) · [REG-FEATURES](00-general/REG-FEATURES.md) · [REG-DOCUMENTS](00-general/REG-DOCUMENTS.md) · [GLO-ABBREVIATIONS](00-general/GLO-ABBREVIATIONS.md) | ISO/IEC/IEEE 15289, 24765 |
| 01 | [01-project-management](01-project-management/) | Tiến độ, nhật ký thay đổi, kế hoạch, Git/phát hành | [LOG-PROGRESS](01-project-management/LOG-PROGRESS.md) · [changelog/](01-project-management/changelog/CHG-INDEX.md) · [SCMP v1.0](01-project-management/SCMP-COWDI-v1.0.md) | IEEE 16326, IEEE 828 |
| 02 | [02-requirements](02-requirements/) | Cần làm gì: yêu cầu, luật nghiệp vụ, truy vết | [RTM](02-requirements/RTM-COWDI.md) · [SRS-ARENA-PVP-RULES](02-requirements/SRS-ARENA-PVP-RULES-v1.0.md) · [SRS-FRIENDS](02-requirements/SRS-FRIENDS-v1.1.md) | ISO/IEC/IEEE 29148 |
| 03 | [03-architecture](03-architecture/) | Kiến trúc, bảo mật, quyết định kiến trúc | [RPT-SECURITY](03-architecture/RPT-SECURITY-2026-09.md) · [adr/](03-architecture/adr/) | ISO/IEC/IEEE 42010 |
| 04 | [04-design](04-design/) | Làm thế nào: thiết kế chức năng, dữ liệu, giao diện | [SDD-ECONOMY-BATTLE-v2.1](04-design/SDD-ECONOMY-BATTLE-v2.1.md) · [SDD-SCREEN-SYSTEM](04-design/SDD-SCREEN-SYSTEM-v1.0.md) · [economy-v2/](04-design/economy-v2/README.md) | IEEE 1016 |
| 05 | [05-implementation](05-implementation/) | Quy chuẩn & hướng dẫn khi làm, kế hoạch triển khai, gói giao việc AI | [STD-CODING](05-implementation/STD-CODING-v1.0.md) · [art/](05-implementation/art/README.md) · [content/](05-implementation/content/README.md) · [screen-system/](05-implementation/screen-system/README.md) | ISO/IEC/IEEE 12207, 26514 |
| 06 | [06-verification-validation](06-verification-validation/) | Kiểm thử, rà soát, mô phỏng cân bằng | [STP v1.0](06-verification-validation/STP-COWDI-v1.0.md) | ISO/IEC/IEEE 29119, IEEE 1012 |
| 07 | [07-deployment-operations](07-deployment-operations/) | Deploy, vận hành, ghi chú phát hành | [GDE-DEPLOY-PRODUCTION](07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) · [RN-v2.1](07-deployment-operations/RN-v2.1-2026-11-24.md) | ISO/IEC/IEEE 12207 |
| 08 | [08-reports](08-reports/) | Báo cáo tổng kết, roadmap, SEO | [RPT-PROJECT](08-reports/RPT-PROJECT-2026-04-27.md) | — |
| 09 | [09-references](09-references/) | Nghiên cứu, tham khảo | [REF-BRAIN-MEMORY](09-references/REF-BRAIN-MEMORY.md) | IEEE citation |
| — | [templates](templates/) | 15 biểu mẫu trống | [README](templates/README.md) | — |
| — | [_archive](_archive/) | Bản cũ đã bị thay (`superseded/`), hết hiệu lực (`obsolete/`), trùng (`duplicates/`) | [README](_archive/README.md) | — |

## Khi tài liệu nói khác nhau
1. Quyết định đã chốt `D1–D17` trong [TASK.md](../TASK.md).
2. Tài liệu `Approved` có phiên bản mới hơn trong [REG-DOCUMENTS](00-general/REG-DOCUMENTS.md).
3. Vẫn chưa rõ → ghi `DEC-xx` vào [LOG-PROGRESS §3](01-project-management/LOG-PROGRESS.md), hỏi PO, không tự đoán.

## Cập nhật tài liệu (tóm tắt — đầy đủ ở [DOCP §9](00-general/DOCP-COWDI-v2.0.md))
1. Tạo từ [templates/](templates/), đặt tên đúng mẫu, đặt đúng thư mục.
2. Điền bảng thông tin đầu file (loại, chức năng, phiên bản, chủ sở hữu, **ngày · người · sửa gì**) + Lịch sử sửa đổi.
3. Cập nhật [REG-DOCUMENTS](00-general/REG-DOCUMENTS.md), [REG-FEATURES](00-general/REG-FEATURES.md); [RTM](02-requirements/RTM-COWDI.md) nếu đổi yêu cầu.
4. Mốc quan trọng → `CHG-<MÃ>.md` §1 và [LOG-PROGRESS §5](01-project-management/LOG-PROGRESS.md).
5. Commit `docs(<mã chức năng>): …` rồi chạy `npm run docs:changelog`.
