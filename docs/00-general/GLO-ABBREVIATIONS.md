# GLO-ABBREVIATIONS — Bảng từ viết tắt & mã ký hiệu của dự án Cowdi English

| Mục | Giá trị |
|---|---|
| Loại tài liệu | GLO — Thuật ngữ (tài liệu sống) · Chuẩn tham chiếu ISO/IEC/IEEE 24765 (từ vựng kỹ thuật phần mềm) |
| Chức năng | `FT-15 DOCS` — Tài liệu & quản trị dự án |
| Chủ sở hữu | Sonny (Product Owner) |
| Cập nhật gần nhất | 2026-11-28 · Sonny + Claude Code — tạo mới khi tái cấu trúc tài liệu |
| Quy tắc | [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) §5: **chữ viết tắt nào xuất hiện trong tài liệu mà chưa có ở đây thì phải thêm vào đây trong cùng commit** |

> **Cách dùng:** gặp chữ viết tắt lạ → bấm `Ctrl/Cmd + F` trong file này. Thuật ngữ nghiệp vụ (Sữa, Gem, Ải, Màn…) xem [GLO-GENERAL](GLO-GENERAL.md). Tên key trong code (Việt ↔ Anh) xem [GLO-ECONOMY-BATTLE-VI-EN](GLO-ECONOMY-BATTLE-VI-EN.md).

---

## 1. Mã loại tài liệu (chữ đứng đầu tên file)

Đọc tên file theo mẫu `<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>-v<phiên bản>.md`. Chữ đầu tiên luôn là **loại tài liệu**:

| Mã | Tiếng Anh | Nghĩa tiếng Việt: tài liệu này trả lời câu hỏi gì? | Chuẩn | Thư mục |
|---|---|---|---|---|
| `OVW` | Overview | Dự án là gì, tổng quan | ISO/IEC/IEEE 15289 | 00 |
| `DOCP` | Documentation Plan | **Quy tắc viết, đặt tên và cập nhật tài liệu** | ISO/IEC/IEEE 15289 | 00 |
| `REG` | Register | Danh mục / sổ đăng ký (danh sách tài liệu, chức năng, ảnh, icon…) | ISO/IEC/IEEE 15289 | 00, 05 |
| `GLO` | Glossary | Bảng thuật ngữ, viết tắt | ISO/IEC/IEEE 24765 | 00 |
| `GDE` | Guide | **Hướng dẫn làm việc gì đó** từng bước (cài đặt, build, deploy, dùng admin…) | ISO/IEC/IEEE 26514 | 05, 07 |
| `SPMP` | Software Project Management Plan | Kế hoạch dự án / kế hoạch một đợt nâng cấp | IEEE 16326 | 01 |
| `SCMP` | Software Configuration Management Plan | Quy tắc Git, nhánh, phiên bản, phát hành, sao lưu | IEEE 828 | 01 |
| `PROC` | Procedure | Quy trình: thứ tự các bước / giai đoạn phải làm | ISO/IEC/IEEE 12207 | 01, 02 |
| `STRAT` | Strategy | Chiến lược sản phẩm, tăng trưởng | — | 01 |
| `LOG` | Progress Log | Bảng tiến độ toàn dự án, quyết định mở, rủi ro | IEEE 16326 | 01 |
| `CHG` | Change Log | **Nhật ký thay đổi theo chức năng**: ngày nào, ai, làm gì | IEEE 828 (status accounting) | 01/changelog |
| `TASK` | Task Plan / Checklist | Danh sách việc cần làm để triển khai một chức năng | IEEE 16326 | 05, gốc repo |
| `PROMPT` | AI Prompt Package | Gói lệnh giao việc cho trợ lý AI (Claude Code, Gemini, Antigravity) | — | 01, 04, 05 |
| `SRS` | Software Requirements Specification | **Cần làm gì** (yêu cầu, luật nghiệp vụ) | ISO/IEC/IEEE 29148 | 02 |
| `RTM` | Requirements Traceability Matrix | Yêu cầu nào → thiết kế nào → code nào → test nào | ISO/IEC/IEEE 29148 | 02 |
| `SAD` | Software Architecture Description | Kiến trúc tổng thể hệ thống | ISO/IEC/IEEE 42010 | 03 |
| `ADR` | Architecture Decision Record | Ghi lại 1 quyết định kiến trúc và lý do | ISO/IEC/IEEE 42010 | 03/adr |
| `SDD` | Software Design Description | **Làm như thế nào** (thiết kế chức năng, công thức, màn hình, dữ liệu) | IEEE 1016 | 04 |
| `ERD` | Entity Relationship Diagram | Thiết kế cơ sở dữ liệu (bảng, quan hệ) | IEEE 1016 (data view) | 04 |
| `WRD` | Web Relationship Diagram | Sơ đồ trang web, điều hướng, phân hệ | IEEE 1016 (interface view) | 04 |
| `STD` | Standard | **Quy chuẩn bắt buộc** (code, mỹ thuật, nội dung, văn phong) | ISO/IEC/IEEE 12207 | 05 |
| `CHK` | Checklist | Danh sách kiểm tra khi duyệt / nghiệm thu | ISO/IEC/IEEE 29119 | 05 |
| `TPL` | Template | Mẫu điền sẵn (mẫu brief bài học, mẫu tài liệu) | — | 05, templates |
| `STP` | Software Test Plan | Kế hoạch kiểm thử | ISO/IEC/IEEE 29119-3 | 06 |
| `STR` | Software Test Report | Báo cáo kết quả kiểm thử | ISO/IEC/IEEE 29119-3 | 06 |
| `RPT` | Report | Báo cáo chụp hiện trạng tại một ngày (khảo sát, đánh giá, rà soát) | — | 00, 03, 05, 06, 08 |
| `RN` | Release Notes | Ghi chú phát hành: bản này có gì mới | ISO/IEC/IEEE 12207 | 07 |
| `REF` | Reference | Tài liệu tham khảo, nghiên cứu, phương án chỉ để đối chiếu | — | 09, 04 |
| `CR` | Change Request | Phiếu đề xuất thay đổi phạm vi | IEEE 828 | 01 |

## 2. Mã chức năng (chữ thứ hai trong tên file)

Danh mục đầy đủ, người phụ trách và chuỗi tài liệu của từng chức năng: [REG-FEATURES](REG-FEATURES.md).

| Mã ID | Mã trong tên file | Chức năng |
|---|---|---|
| `FT-01` | `PLATFORM` | Nền tảng, giao diện chung (BookShell, menu), tài khoản, đăng nhập |
| `FT-02` | `PATH` | Lộ trình học, 3 nhóm người học, kiểm tra đầu vào |
| `FT-03` | `LESSON` | Bài học, nội dung, ôn tập, mini game |
| `FT-04` | `QUESTION` | Chất lượng ngân hàng câu hỏi |
| `FT-05` | `SCREEN` | Hệ thống Màn học (màn T/F, trộn 6 màn, sao ★) |
| `FT-06` | `STORY` | Kịch bản dẫn nhập, lời dẫn, cốt truyện theo mùa |
| `FT-07` | `FLASHCARD` | Flashcard, từ vựng, điểm nhớ |
| `FT-08` | `PET` | Pet: bộ sưu tập, ảnh, chuyển động (Pet Motion), Pet Director |
| `FT-09` | `ECONOMY` | Kinh tế: ví Sữa/Gem/Đá, cửa hàng, streak, đồ trang trí |
| `FT-10` | `ARENA` | Đấu trường PvP & Duel |
| `FT-11` | `GACHA` | Gacha & quay pet |
| `FT-12` | `FRIENDS` | Bạn bè, mời bạn, chia sẻ |
| `FT-13` | `ART` | Mỹ thuật, icon, ảnh minh hoạ |
| `FT-14` | `OPS` | Build, cơ sở dữ liệu, deploy, PWA |
| `FT-15` | `DOCS` | Tài liệu & quản trị dự án |
| — | `COWDI` | Tài liệu nói về **toàn hệ thống**, không riêng chức năng nào (vd `SCMP-COWDI-v1.0.md`) |

## 3. Mã định danh dùng trong tài liệu (ID)

| Mẫu | Nghĩa | Ví dụ | Tra ở đâu |
|---|---|---|---|
| `FT-xx` | Mã chức năng | `FT-05` = Hệ thống Màn học | [REG-FEATURES](REG-FEATURES.md) |
| `WS-x` | Workstream — mảng công việc lớn đang theo dõi tiến độ | `WS-11` = Hệ thống Màn học 4 Đợt | [LOG-PROGRESS §1](../01-project-management/LOG-PROGRESS.md) |
| `GĐx` | Giai đoạn x của lộ trình Kinh tế v2 (GĐ0 → GĐ9) | `GĐ5` = Đấu trường | [TASK.md](../../TASK.md) |
| `GĐ A–E` | Giai đoạn A–E của Lộ trình 3 nhóm | `GĐ D` = GroupPicker, PlacementTest | [SPMP-UPGRADE-CONTENT-LEARNING-GROUPS](../01-project-management/SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0.md) |
| `Đợt 1–4c` | Đợt triển khai của Hệ thống Màn học | `Đợt 4b` = F-07, F-10, F-11 | [TASK-SCREEN-SYSTEM](../05-implementation/TASK-SCREEN-SYSTEM.md) |
| `Bước 0–7` | Bước triển khai trong một TASK (Bước 0 luôn là khảo sát code, không sửa) | `Bước 0` Bạn bè | file `TASK-*` tương ứng |
| `Dxx` | Quyết định **đã chốt** của PO (ưu tiên cao nhất khi tài liệu mâu thuẫn) | `D12` = bỏ Coins | [TASK.md §Quyết định đã chốt](../../TASK.md) |
| `DEC-xx` | Quyết định **đang chờ** PO chốt | `DEC-03` = tỉ lệ pet giới hạn | [LOG-PROGRESS §3](../01-project-management/LOG-PROGRESS.md) |
| `RK-xxx` | Risk / Issue — rủi ro hoặc lỗi tồn đọng | `RK-005` = MySQL < 5.6.5 | [LOG-PROGRESS §4](../01-project-management/LOG-PROGRESS.md) |
| `FR-xxx` / `NFR-xx` | Functional / Non-Functional Requirement — yêu cầu chức năng / phi chức năng | `NFR-06` | file `SRS-*`, [RTM](../02-requirements/RTM-COWDI.md) |
| `DS-xxx` | Design item — mục thiết kế | — | file `SDD-*` |
| `TC-xxx` / `AT-xx` | Test Case / Acceptance Test — ca kiểm thử / kiểm thử nghiệm thu | `AT-11` = kiểm tra riêng tư | [STP](../06-verification-validation/STP-COWDI-v1.0.md), file `SRS-*` |
| `U-x`, `S-x` | Ca UAT trên thiết bị thật (Flashcard v1.4) | `U-1..12` | [TASK-FLASHCARD](../05-implementation/TASK-FLASHCARD-v1.4.md) |
| `ADR-xxx` | Quyết định kiến trúc | — | [03-architecture/adr/](../03-architecture/adr/) |
| `CR-xxx` | Phiếu yêu cầu thay đổi | — | [CHANGE-REQUEST-TEMPLATE](../templates/CHANGE-REQUEST-TEMPLATE.md) |
| `U1–U10` | 10 đầu việc sửa UI bài học v2 | `U8` = ExamReading chia đôi màn | [GDE-LESSON-UI-MAPPING](../05-implementation/content/GDE-LESSON-UI-MAPPING.md) |
| `Q0–Q6` | 7 bước rà soát chất lượng câu hỏi | `Q3` = `shared/question-rules.js` | [STD-QUESTION-QUALITY](../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md) |
| `Q1–Q13` (Màn học) | Câu hỏi/quyết định trong buổi chốt Hệ thống Màn học | `Q13` = công thức sao ★ & Sữa | [SDD-SCREEN-SYSTEM](../04-design/SDD-SCREEN-SYSTEM-v1.0.md) |
| `Q-LEN`, `Q-POS`… | Mã lỗi/cảnh báo của bộ kiểm tra câu hỏi (validator) | `Q-POS` = đáp án đúng dồn 1 vị trí | [STD-QUESTION-QUALITY §validator](../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md) |
| `ART-01..08` | Đầu việc thay ảnh mỹ thuật | — | [CHK-ART-UI-AUDIT](../05-implementation/art/CHK-ART-UI-AUDIT.md) |
| `PR A–C` | Pull Request A/B/C của Flashcard v1.4 | `PR B` = điểm nhớ | [TASK-FLASHCARD](../05-implementation/TASK-FLASHCARD-v1.4.md) |
| `Gói A–E` | 5 gói việc của Pet Director V2 | `Gói C` = PetStage | [TASK-PET-DIRECTOR](../05-implementation/TASK-PET-DIRECTOR.md) |
| `H5`, `H6`, `H7`… | Mục rủi ro/điểm nóng trong SPMP Lộ trình 3 nhóm | — | [SPMP-UPGRADE-CONTENT-LEARNING-GROUPS](../01-project-management/SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0.md) |
| `G10`… | Đầu việc trong SPMP nội dung v2 | `G10` = media Starter | như trên |

## 4. Mã màn học, cấp độ và nội dung

| Mã | Nghĩa |
|---|---|
| `T-01..T-08` | **Màn Tập trung (Focus)** — màn học dạng sách: T-01 Từ vựng · T-02 Flashcard · T-03 Ngữ pháp · T-04 Đoạn văn · T-05 Nghe câu · T-06 Nói theo · T-07 Quiz · T-08 Viết câu |
| `F-01..F-11` | **Màn Thân thiện (Friendly)** — màn học dạng trò chơi: F-01 Gặp từ trình chiếu · F-02 Ghép chữ lên đò · F-03 Nghe nhận diện từ · F-04 Gọi pet vượt suối · F-05 Săn chữ trong sương · F-06 Boss sương mù · F-07 Chợ nổi · F-08 Lật cặp đồng cỏ · F-09 Đò chở câu · F-10 Trò chuyện với Ông Tư · F-11 Đúng hay sai |
| `C1–C5` (pet) | 5 cấp tiến hoá của pet: C1 Trứng → C2 Baby → C3 Junior → C4 Super → C5 Legendary |
| `A1, A2, B1, B2, C1, C2` (trình độ) | Bậc trình độ ngoại ngữ theo khung **CEFR** (Common European Framework of Reference). Chú ý: `C1/C2` trình độ khác `C1–C5` cấp pet — xem ngữ cảnh |
| `S1–S3` | Unit Starter (nhóm Mới học) 1–3 |
| `int-u1..u10` | Unit 1–10 của lộ trình Trung bình (Intermediate) |
| `contentVersion: 2` / "v2" | Bài học đạt chuẩn nội dung v2 ([STD-LESSON-CONTENT](../05-implementation/content/STD-LESSON-CONTENT-v1.0.md)) |
| `IELTS`, `TOEIC` | Hai kỳ thi tiếng Anh quốc tế; tên lộ trình Luyện thi |
| `BD`, `TG`, `VS` | Biến thể tên màn theo vùng trong `shared/screen-scenarios.js` (xem [SDD-SCREEN-SYSTEM](../04-design/SDD-SCREEN-SYSTEM-v1.0.md)) |
| `S2` / Mùa 2 | Mùa cốt truyện thứ 2 (Kịch bản dẫn nhập `int-u1 → int-u3`) |

## 5. Chỉ số trò chơi

| Mã | Nghĩa |
|---|---|
| `HP` | Hit Points — máu |
| `ATK` | Attack — tấn công |
| `DEF` | Defense — phòng thủ |
| `AGI` | Agility — nhanh nhẹn |
| `crit` | Critical hit — đòn chí mạng |
| `LP` | League Points — điểm xếp hạng Đấu trường (6 bậc Đồng → Cao thủ) |
| `PvP` | Player versus Player — người đấu với người |
| `AI` (trong Đấu trường) | Đối thủ máy / Ghost Bot |
| `XP` | Experience Points — điểm kinh nghiệm (đã thay phần ví bằng Sữa từ Kinh tế v2) |
| `HUD` | Heads-Up Display — thanh hiển thị tài nguyên/máu trên màn hình |
| `NPC` | Non-Player Character — nhân vật do máy điều khiển (vd Ông Tư) |
| `RNG` | Random Number Generator — bộ sinh số ngẫu nhiên (gacha) |
| `pity` | Bảo hiểm gacha: đảm bảo trúng sau N lượt |

## 6. Kỹ thuật & công cụ

| Mã | Nghĩa |
|---|---|
| `API` | Application Programming Interface — giao diện lập trình (các đường `/api/...`) |
| `SPA` | Single Page Application — ứng dụng web một trang (React) |
| `PWA` | Progressive Web App — web cài được như app, chạy offline |
| `SW` | Service Worker — script chạy nền của PWA (cache, offline) |
| `OAuth` | Chuẩn đăng nhập uỷ quyền (đăng nhập bằng Google) |
| `OG` | Open Graph — thẻ meta để link chia sẻ lên Zalo/Facebook hiện ảnh & tiêu đề |
| `QR` | Quick Response code — mã vạch 2 chiều (mời bạn) |
| `TTS` | Text-To-Speech — máy đọc chữ thành giọng nói |
| `STT` | Speech-To-Text — nhận diện giọng nói (mic) |
| `CSS`, `JSX` | Ngôn ngữ định dạng giao diện / cú pháp React |
| `JSON`, `CSV` | Định dạng dữ liệu (JSON: cấu trúc, CSV: bảng mở bằng Excel) |
| `DB` | Database — cơ sở dữ liệu (MySQL 5.6+) |
| `CRUD` | Create, Read, Update, Delete — thêm, xem, sửa, xoá |
| `ledger` | Sổ cái giao dịch ví (`wallet_ledger`): mọi thay đổi Sữa/Gem/Đá đều ghi 1 dòng |
| `CDN` | Content Delivery Network — mạng phân phối file tĩnh |
| `SEO` | Search Engine Optimization — tối ưu tìm kiếm Google |
| `aaPanel` | Bảng điều khiển máy chủ dùng để deploy production |
| `pm2` | Trình quản lý tiến trình Node.js trên server |
| `TDZ` | Temporal Dead Zone — lỗi JavaScript dùng biến trước khi khai báo |
| `ZWJ`, `FE0F` | Ký tự ghép emoji (Zero Width Joiner) / bộ chọn kiểu emoji |
| `WebP` | Định dạng ảnh nén dùng cho toàn bộ ảnh pet/minh hoạ |
| `SemVer` | Semantic Versioning — đánh số phiên bản `MAJOR.MINOR.PATCH` |
| `P0`, `P1`… | Mức ưu tiên lỗi: P0 nghiêm trọng nhất, phải sửa ngay |
| `QC` | Quality Control — kiểm tra chất lượng (ảnh, nội dung) |
| `MCP` | Model Context Protocol — chuẩn kết nối công cụ cho trợ lý AI |

## 7. Vai trò & quy trình

| Mã | Nghĩa |
|---|---|
| `PO` | Product Owner — chủ sản phẩm, người duyệt cuối (Sonny) |
| `PM` | Project Manager — quản lý dự án |
| `BA` | Business Analyst — phân tích nghiệp vụ |
| `QA` | Quality Assurance — đảm bảo chất lượng / kiểm thử |
| `CCB` | Change Control Board — nhóm duyệt thay đổi |
| `UAT` | User Acceptance Test — người dùng thật thử nghiệm trước khi nghiệm thu |
| `V&V` | Verification & Validation — kiểm chứng (làm đúng cách) & thẩm định (làm đúng thứ) |
| `MVP` | Minimum Viable Product — bản tối thiểu dùng được |
| `KPI` | Key Performance Indicator — chỉ số đo hiệu quả |
| `RAID` | Risks, Assumptions, Issues, Dependencies — sổ rủi ro, giả định, vấn đề, phụ thuộc |
| `SLA` | Service Level Agreement — cam kết thời gian xử lý |
| `Go/No-Go` | Quyết định cho phép / không cho phép phát hành |
| `feat/…` | Tiền tố tên nhánh Git cho chức năng mới (vd `feat/arena`) |
| `IEEE` | Institute of Electrical and Electronics Engineers — tổ chức ban hành chuẩn kỹ thuật |
| `ISO/IEC` | Tổ chức Tiêu chuẩn hoá Quốc tế / Uỷ ban Kỹ thuật Điện Quốc tế |
| `SRS` (học tập) | **Spaced Repetition System** — lặp lại ngắt quãng. Khác `SRS` loại tài liệu ở §1 |

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| sống | 2026-11-28 | Sonny + Claude Code | Tạo mới: gom toàn bộ mã loại tài liệu, mã chức năng, mã ID, mã màn học, chỉ số game, kỹ thuật, vai trò |
