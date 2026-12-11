# REG-DOCUMENTS — Sổ đăng ký toàn bộ tài liệu (Document Register)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | REG — Sổ đăng ký (tài liệu sống) · ISO/IEC/IEEE 15289 |
| Chức năng | `FT-15 DOCS` |
| Chủ sở hữu | Sonny (PO) |
| Cập nhật gần nhất | 2026-12-05 · Sonny + Antigravity — đăng ký `RN-v2.2-2026-12-05.md`, `CHECKLIST-PHAN-HE-2026-12-05.md`, các spec Sổ tay từ hiện hành (`v3.0`, `v3.2-ADDENDUM`, `v3.3-PET`) và đánh dấu **Đã thay thế** cho `v1.0`, `v2.0`, `v3.1-ADDENDUM` |
| Quy tắc | [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) |

> - Mỗi file tài liệu = 1 dòng. Tạo / đổi tên / đổi phiên bản / đổi trạng thái → **sửa dòng tương ứng trong cùng commit**.
> - Cột **Chức năng** dùng mã ở [REG-FEATURES](REG-FEATURES.md). Cột **Tên cũ** để tra link lịch sử (bảng đổi tên đầy đủ: [DOCP §11](DOCP-COWDI-v2.0.md)).
> - Ngày & người sửa nội dung gần nhất của từng file: [CHG-INDEX §2](../01-project-management/changelog/CHG-INDEX.md) (tự động từ Git).
> - Trạng thái: `Draft` đang viết · `Review` chờ góp ý · `Approved` được dùng làm căn cứ · `Superseded` có bản mới thay, chỉ tham khảo · `Obsolete` hết hiệu lực · `Done` (TASK) đã làm xong.

---

## 00 — Tổng quan, quy tắc & danh mục

| Loại | Tài liệu (đọc là hiểu) | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| README | Trang chủ kho mã nguồn: giới thiệu, cách chạy, cổng vào tài liệu | [README.md](../../README.md) | COWDI | sống | Approved | — |
| README | Mục lục tài liệu `docs/` | [docs/README.md](../README.md) | DOCS | sống | Approved | — |
| DOCP | **Quy tắc viết, đặt tên và cập nhật tài liệu** | [DOCP-COWDI-v2.0.md](DOCP-COWDI-v2.0.md) | DOCS | 2.0 | Approved | DOCP-COWDI-v1.1.md |
| GDE | **Hướng dẫn quản lý tài liệu cho PM mới: nhịp ngày/tuần, 10 tình huống, mẫu lệnh giao AI** | [GDE-DOCS-MANAGEMENT-v1.0.md](GDE-DOCS-MANAGEMENT-v1.0.md) | DOCS | 1.0 | Review | (mới 2026-11-29) |
| GDE | **Hướng dẫn thành viên mới: đọc gì, tìm ở đâu** | [GDE-ONBOARDING-NEW-MEMBER.md](GDE-ONBOARDING-NEW-MEMBER.md) | DOCS | sống | Approved | (mới 2026-11-28) |
| REG | Sổ đăng ký tài liệu (file này) | [REG-DOCUMENTS.md](REG-DOCUMENTS.md) | DOCS | sống | Approved | DOCUMENT-REGISTER.md |
| REG | **Danh mục 15 chức năng & hồ sơ tài liệu từng chức năng** | [REG-FEATURES.md](REG-FEATURES.md) | DOCS | sống | Approved | (mới 2026-11-28) |
| GLO | **Bảng từ viết tắt & mã ký hiệu** | [GLO-ABBREVIATIONS.md](GLO-ABBREVIATIONS.md) | DOCS | sống | Approved | (mới 2026-11-28) |
| GLO | Thuật ngữ nghiệp vụ chung (Sữa, Gem, Ải, Màn, Pet…) | [GLO-GENERAL.md](GLO-GENERAL.md) | DOCS | sống | Approved | GLOSSARY.md |
| GLO | Thuật ngữ Việt ↔ Anh ↔ key code của Kinh tế & Chiến đấu v2.1 | [GLO-ECONOMY-BATTLE-VI-EN.md](GLO-ECONOMY-BATTLE-VI-EN.md) | ECONOMY | sống | Approved | GLOSSARY-VI-EN.md (gốc repo, đã xoá vì trùng) |
| OVW | Tổng quan dự án bản 05/2026 | [OVW-COWDI-v1.0.md](OVW-COWDI-v1.0.md) | COWDI | 1.0 | Superseded một phần bởi `README.md` | PROJECT-OVERVIEW.md |
| RPT | Báo cáo tiêu chuẩn công nghệ (09/2026) | [RPT-TECH-STANDARDS-2026-09.md](RPT-TECH-STANDARDS-2026-09.md) · [PDF](RPT-TECH-STANDARDS-2026-09.pdf) | OPS | — | Approved | STANDARDS-REPORT-v01 |

## 01 — Quản lý dự án (IEEE 16326 · IEEE 828)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| LOG | **Bảng điều khiển tiến độ toàn dự án** (workstream, quyết định chờ, rủi ro, nhật ký mốc) | [LOG-PROGRESS.md](../01-project-management/LOG-PROGRESS.md) | COWDI | sống | Approved | — |
| CHK | **Checklist kiểm kê các phân hệ Cowdi English (chốt 05/12/2026)** | [CHECKLIST-PHAN-HE-2026-12-05.md](../01-project-management/CHECKLIST-PHAN-HE-2026-12-05.md) | COWDI | 2026-12-05 | Approved | (mới 2026-12-05) |
| TASK | **Kế hoạch sản xuất 6.000 ảnh Flashcard B01–B07 & Handoff đa thiết bị** | [TASK-FLASHCARD-ART-BATCH-2026-12.md](../05-implementation/TASK-FLASHCARD-ART-BATCH-2026-12.md) | VOCAB, FLASHCARD | 2026-12-11 | Active | (mới 2026-12-11) |
| CHG | **Nhật ký thay đổi theo ngày toàn dự án** + tài liệu sửa gần nhất (tự động) | [changelog/CHG-INDEX.md](../01-project-management/changelog/CHG-INDEX.md) | DOCS | sống | Approved | (mới 2026-11-28) |
| CHG | Nhật ký thay đổi từng chức năng (15 file `CHG-<MÃ>.md`) | [changelog/](../01-project-management/changelog/CHG-INDEX.md) | từng FT | sống | Approved | (mới 2026-11-28) |
| TASK | **Checklist Kinh tế v2 GĐ0–GĐ9 + quyết định đã chốt `D1–D17`** | [TASK.md](../../TASK.md) | ECONOMY, ARENA, GACHA | sống | Approved (GĐ0–4 xong, GĐ5–6 gần xong) | — |
| SCMP | **Quản lý cấu hình: nhánh Git, SemVer, luật MySQL 5.6+, sao lưu** | [SCMP-COWDI-v1.0.md](../01-project-management/SCMP-COWDI-v1.0.md) | OPS | 1.0 | Approved | SCMP-COWDI-v0.1.md |
| PROC | Quy trình & thứ tự 9 giai đoạn triển khai Kinh tế v2 | [PROC-ECONOMY-V2-ROLLOUT.md](../01-project-management/PROC-ECONOMY-V2-ROLLOUT.md) | ECONOMY | sống | Approved | QUY-TRINH-TRIEN-KHAI-KINH-TE-V2.md |
| PROMPT | Cách giao việc Kinh tế v2 cho Claude Code & Antigravity | [PROMPT-ECONOMY-V2-CLAUDE-CODE.md](../01-project-management/PROMPT-ECONOMY-V2-CLAUDE-CODE.md) | ECONOMY | sống | Approved | PROMPT-CLAUDE-CODE-KINH-TE-V2.md |
| PROMPT | **Lệnh giao Antigravity triển khai Sảnh Đấu trường 3 Đối thủ (OMG3Q) & Đánh Boss mốc sát thương** | [PROMPT-ARENA-CHALLENGE-BOARD-BOSS-v1.0.md](../01-project-management/PROMPT-ARENA-CHALLENGE-BOARD-BOSS-v1.0.md) | ARENA | 1.0 | Approved | (mới 2026-12-04) |
| SPMP | **Kế hoạch Lộ trình 3 nhóm & Chuẩn nội dung v2** | [SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0.md](../01-project-management/SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0.md) | PATH, LESSON | 1.0 | Approved | — |
| SPMP | Kế hoạch Kinh tế & Nuôi pet bản đầu | [SPMP-ECONOMY-PET-v1.0.md](../01-project-management/SPMP-ECONOMY-PET-v1.0.md) | ECONOMY | 1.0 | Superseded một phần bởi SDD-ECONOMY-BATTLE-v2.1 | IMPLEMENT-COWDI-PLAN-V1.0.md |
| STRAT | Chiến lược tăng người dùng qua chia sẻ | [STRAT-GROWTH-v1.0.md](../01-project-management/STRAT-GROWTH-v1.0.md) | FRIENDS | 1.0 | Approved | GROWTH-STRATEGY-2026-05.md |
| STRAT | Chiến thuật khuyến khích chia sẻ không làm phiền | [STRAT-SHARE-TACTICS-v1.0.md](../01-project-management/STRAT-SHARE-TACTICS-v1.0.md) | FRIENDS | 1.0 | Approved | SHARE-TACTICS-2026-05.md |

## 02 — Yêu cầu: cần làm gì (ISO/IEC/IEEE 29148)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| SRS | Yêu cầu phần mềm toàn hệ thống (bản Word) | [SRS-COWDI-v1.0.docx](../02-requirements/SRS-COWDI-v1.0.docx) | COWDI | 1.0 | Approved | Cowdi_SRS_v1.0.docx |
| SRS | **Yêu cầu bài học 3 cấp (Starter / Intermediate / Exam)** | [SRS-LESSON-3-LEVELS-v1.0.md](../02-requirements/SRS-LESSON-3-LEVELS-v1.0.md) | LESSON, PATH | 1.0 | Approved | LESSON-REQUIREMENTS-3-LEVELS.md |
| SRS | **Luật thi đấu Đấu trường PvP** (cập nhật Bản sao số bạn bè 2026-12-03) | [SRS-ARENA-PVP-RULES-v1.0.md](../02-requirements/SRS-ARENA-PVP-RULES-v1.0.md) | ARENA | 1.0.1 | Review | — |
| PROC | Quy trình nghiệp vụ triển khai Đấu trường PvP (cập nhật Bản sao số bạn bè 2026-12-03) | [PROC-ARENA-PVP-WORKFLOW-v1.0.md](../02-requirements/PROC-ARENA-PVP-WORKFLOW-v1.0.md) | ARENA | 1.0.1 | Review | — |
| PROC | **Kiểm toán & quy trình ghép cặp Đấu trường (2 tầng Bản sao số bạn bè + Ghost Bot)** | [PROC-ARENA-MATCHMAKING-v1.1.md](../02-requirements/PROC-ARENA-MATCHMAKING-v1.1.md) | ARENA | 1.1.1 | Review | — |
| PROC | **Quy trình Sảnh Đấu trường mới: Chọn 3 Đối thủ (OMG3Q, 5 làm mới/ngày) & Đánh Boss theo mốc sát thương 30/60/100%** | [PROC-ARENA-CHALLENGE-BOARD-v1.0.md](../02-requirements/PROC-ARENA-CHALLENGE-BOARD-v1.0.md) | ARENA | 1.0 | Approved | Đã triển khai 2026-12-04 |
| SRS | **Yêu cầu Bạn bè & Thưởng mời bạn** (OG, QR, chống gian lận, thăm pet, lộ trình, Bản sao số bạn bè) | [SRS-FRIENDS-v1.1.md](../02-requirements/SRS-FRIENDS-v1.1.md) | FRIENDS | 1.1.2 | Approved + cập nhật `FR-VIS-04` | 04-design/SRS-FRIENDS-v1.1.md |
| RTM | **Ma trận truy vết: yêu cầu → thiết kế → code → test** | [RTM-COWDI.md](../02-requirements/RTM-COWDI.md) | COWDI | sống | Approved | TRACEABILITY-MATRIX.md |

## 03 — Kiến trúc (ISO/IEC/IEEE 42010)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| RPT | Tiêu chuẩn IEEE & so sánh với NestJS (09/2026) | [RPT-IEEE-NESTJS-2026-09.md](../03-architecture/RPT-IEEE-NESTJS-2026-09.md) · [PDF](../03-architecture/RPT-IEEE-NESTJS-2026-09.pdf) | OPS | — | Approved | IEEE-AND-NESTJS-REPORT-v01 |
| RPT | Đánh giá an toàn bảo mật (09/2026) | [RPT-SECURITY-2026-09.md](../03-architecture/RPT-SECURITY-2026-09.md) · [PDF](../03-architecture/RPT-SECURITY-2026-09.pdf) | OPS | — | Approved | SECURITY-REPORT-v01 |
| ADR | Thư mục quyết định kiến trúc (chưa có bản ghi nào) | [adr/](../03-architecture/adr/) | — | — | Dùng mẫu `ADR-TEMPLATE.md` | — |

## 04 — Thiết kế: làm thế nào (IEEE 1016)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| SDD | Thiết kế toàn hệ thống (bản Word) | [SDD-COWDI-v1.0.docx](../04-design/SDD-COWDI-v1.0.docx) | COWDI | 1.0 | Approved | Cowdi_SDD_v1.0.docx |
| ERD | Thiết kế cơ sở dữ liệu (bảng & quan hệ) | [ERD-COWDI-v1.0.md](../04-design/ERD-COWDI-v1.0.md) · [Excel](../04-design/Cowdi_English_Physical_ERD_v1.0.xlsx) | OPS | 1.0 | Superseded bởi ERD v3.1 | — |
| ERD | **Thiết kế cơ sở dữ liệu toàn hệ thống v3.1 (bản chữ: 12 chức năng × 4 bản, 34 bảng, lỗ hổng H1–H7, lộ trình M0–M4)** | [ERD-COWDI-v3.1.md](../04-design/ERD-COWDI-v3.1.md) | OPS | 3.1 | Review | — |
| ERD | **Sơ đồ cơ sở dữ liệu toàn hệ thống v3.1 (bản vẽ draw.io 51 trang: 12 chức năng × 4 bản)** | [ERD-COWDI-v3.1.drawio](../04-design/ERD-COWDI-v3.1.drawio) | OPS | 3.1 | Review | (thay ERD v2.2) |
| WRD | Sơ đồ trang web & phân hệ | [WRD-COWDI-v1.0.md](../04-design/WRD-COWDI-v1.0.md) | PLATFORM | 1.0 | Approved | WEB-RELATIONSHIP-DIAGRAM-v1.0.md |
| SDD | **Kinh tế & Chiến đấu v2.1 — nguồn sự thật hiện hành** | [SDD-ECONOMY-BATTLE-v2.1.md](../04-design/SDD-ECONOMY-BATTLE-v2.1.md) | ECONOMY, ARENA | 2.1 | Approved | ECONOMY-BATTLE-V2-IMPLEMENTATION.md |
| SDD | Đặc tả chiến đấu pet v2 (bản Word gốc) | [SDD-PET-BATTLE-SPEC-v2.0.docx](../04-design/SDD-PET-BATTLE-SPEC-v2.0.docx) | ARENA | 2.0 | Superseded bởi v2.1 khi mâu thuẫn | Dac-ta-chien-dau-pet-Cowdi-v2.docx |
| SDD | Thiết kế cửa hàng v2: Giữ nhịp, Gem theo unit, Đá nguyên tố | [economy-v2/SDD-ECONOMY-SHOP-ITEMS-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-SHOP-ITEMS-v2.0.md) | ECONOMY | 2.0 | Approved | de-xuat-vat-pham-cua-hang-v2.md |
| SDD | Thiết kế đồ trang trí: nền & hào quang | [economy-v2/SDD-ECONOMY-COSMETICS-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-COSMETICS-v2.0.md) | ECONOMY | 2.0 | Approved | de-xuat-trang-tri-nen-hao-quang.md |
| SDD | Lộ trình kiếm tiền & gói trả phí (mô phỏng) | [economy-v2/SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md) | ECONOMY | 2.0 | Approved | lo-trinh-kiem-tien-v2.md |
| SDD | Nhận xét & tinh chỉnh hệ tương khắc pet | [economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md](../04-design/economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md) | ECONOMY | 1.0 | Approved | 04-design/nhan-xet-he-thong-tuong-khac.md |
| PROMPT | Lệnh cho AI chạy mô phỏng cân bằng hệ tương khắc (GĐ2) | [economy-v2/PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md](../04-design/economy-v2/PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md) | ECONOMY | 2.0 | Approved | lenh-claude-code-2-can-bang-he-tuong-khac.md |
| SDD | Thiết kế Đấu trường & quà tặng (vé, LP, mùa, rương) | [economy-v2/SDD-ARENA-REWARDS-v2.0.md](../04-design/economy-v2/SDD-ARENA-REWARDS-v2.0.md) | ARENA | 2.0 | Approved | de-xuat-dau-truong-va-qua-tang.md |
| SDD | **Thiết kế Gacha v2** (50 Gem/vé, thẻ tặng pet, quay khởi đầu) | [economy-v2/SDD-GACHA-v2.1.md](../04-design/economy-v2/SDD-GACHA-v2.1.md) | GACHA | 2.1 | Approved | de-xuat-gacha-v2.md |
| SDD | Thưởng mời bạn & điều chỉnh Gacha (bỏ Bụi sao, quà trùng) | [economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md](../04-design/economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md) | GACHA, FRIENDS | 0.3 | Approved (đã đồng bộ vào SDD-GACHA-v2.1) | REFERRAL-GACHA-TICKET.md |
| REF | Phương án Bạn bè & mời qua Zalo/FB (chỉ tham khảo) | [economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md](../04-design/economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md) | FRIENDS | 0.1 | Reference (kỹ thuật thay bởi SRS-FRIENDS v1.1) | FRIENDS-REFERRAL-PLAN-tham-khao.md |
| SDD | **Lộ trình học 3 nhóm (Mới học · Trung bình · Luyện thi) & migration** | [SDD-LEARNING-GROUPS-v2.0.md](../04-design/SDD-LEARNING-GROUPS-v2.0.md) | PATH | 2.0 | Approved | GEMINI-LEARNING-GROUPS.md |
| SDD | **Hệ thống Màn học: màn T/F, trộn 6 màn, sao ★ & Sữa, dẫn nhập, admin** | [SDD-SCREEN-SYSTEM-v1.0.md](../04-design/SDD-SCREEN-SYSTEM-v1.0.md) | SCREEN | 1.0 | Approved (Đợt 1–4b gộp `main`) | STD-SCREEN-SYSTEM-v1.0.md |
| SDD | Kịch bản dẫn nhập Mùa 2 (`int-u1 → int-u3`): 3 tập, 12 bài × 6 màn, Boss C5 | [SDD-STORY-S2-INTRO-U1-U3-v1.0.md](../04-design/SDD-STORY-S2-INTRO-U1-U3-v1.0.md) | STORY | 1.0 | Superseded bởi SDD-STORY-S2-INTRO-v2.0 | KICH-BAN-DAN-NHAP-MUA2-U1-U3-v1.0.md |
| SDD | **Kịch bản dẫn nhập Mùa 2 "Trò chuyện" (trọn 10 tập, 39 bài, 234 câu dẫn theo STD-STORY-VOICE v1.1)** | [SDD-STORY-S2-INTRO-v2.0.md](../04-design/SDD-STORY-S2-INTRO-v2.0.md) | STORY | 2.0 | Approved | KICH-BAN-DAN-NHAP-MUA2-v2.0.md |
| SDD | **Flashcard v1.4: tự đọc, loa trên thẻ, điểm nhớ** | [SDD-FLASHCARD-AUDIO-UX-v1.4.md](../04-design/SDD-FLASHCARD-AUDIO-UX-v1.4.md) · [Demo](../04-design/flashcard-mockups/flashcard-demo.html) | FLASHCARD | 1.4 | Approved (gộp `main` `74535c1`) | — |
| SDD | **Khung chuyển động pet & PetRig** (Pet Motion) | [SDD-PET-MOTION.md](../04-design/SDD-PET-MOTION.md) | PET | sống | Approved | docs/PET-MOTION.md |
| SDD | **Quản lý Pet (thêm/sửa/upload) & UI không cuộn** | [SDD-PET-MANAGEMENT-v1.0.md](../04-design/SDD-PET-MANAGEMENT-v1.0.md) | PET, PLATFORM | 1.0 | Approved | — |
| SDD | **Pet Director V2: pet phản ứng theo việc học, sân khấu pet** | [SDD-PET-DIRECTOR-v1.1.md](../04-design/SDD-PET-DIRECTOR-v1.1.md) · [Mockups](../04-design/pet-director-mockups/) | PET | 1.1.1 | Approved (GĐ 1–2 đã triển khai) | PET-DIRECTOR-INTEGRATION.md (gói zip) |
| SDD | Game design nuôi pet bản đầu | [SDD-GAME-PET-v1.0.md](../04-design/SDD-GAME-PET-v1.0.md) | PET | 1.0 | Superseded một phần (tiến hoá, chỉ số) | GAME-DESIGN.md |
| SDD | Roadmap tương tác pet | [SDD-PET-INTERACTION-v1.0.md](../04-design/SDD-PET-INTERACTION-v1.0.md) · [PDF](../04-design/SDD-PET-INTERACTION-v1.0.pdf) | PET | 1.0 | Approved | PET-INTERACTION-REDESIGN |
| SDD | Thiết kế lại XP | [SDD-XP-REDESIGN-v1.0.md](../04-design/SDD-XP-REDESIGN-v1.0.md) | LESSON | 1.0 | Superseded một phần (ví XP → Sữa) | XP-REDESIGN-2026-05.md |
| SDD | Duel kiểu Pokémon bản đầu | [SDD-DUEL-BATTLE-v1.0.md](../04-design/SDD-DUEL-BATTLE-v1.0.md) | ARENA | 1.0 | Superseded một phần (công thức trận) | DUEL-BATTLE-DESIGN.md |
| SDD | Gửi trứng pet cho bạn (Invite) | [SDD-INVITE-v1.0.md](../04-design/SDD-INVITE-v1.0.md) | FRIENDS | 1.0 | Approved | INVITE-FEATURE-DESIGN.md |
| SDD | Chia sẻ không làm phiền | [SDD-SHARE-v1.0.md](../04-design/SDD-SHARE-v1.0.md) | FRIENDS | 1.0 | Approved | SHARE-FEATURE-DESIGN.md |
| SDD | **Tiện ích trình duyệt Cowdi Dict: dịch nhanh kiểu DDict, Mẹo nhớ Cowdi & đồng bộ Sổ từ** | [SDD-COWDI-DICT-v1.0.md](../04-design/SDD-COWDI-DICT-v1.0.md) | FLASHCARD, PLATFORM | 1.0 | Approved | — |

## 05 — Triển khai: quy chuẩn, hướng dẫn, kế hoạch (ISO/IEC/IEEE 12207 · 26514)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| STD | Quy ước lập trình | [STD-CODING-v1.0.md](../05-implementation/STD-CODING-v1.0.md) | PLATFORM | 1.0 | Approved | CODING-STANDARDS.md |
| GDE | Cài đặt Google OAuth + MySQL trên máy | [GDE-SETUP-v1.0.md](../05-implementation/GDE-SETUP-v1.0.md) | OPS | 1.0 | Approved | SETUP.md |
| GDE | Build dự án | [GDE-BUILD-v1.0.md](../05-implementation/GDE-BUILD-v1.0.md) | OPS | 1.0 | Approved | BUILD.md |
| GDE | Triển khai & dùng PWA | [GDE-PWA-v1.0.md](../05-implementation/GDE-PWA-v1.0.md) | OPS | 1.0 | Approved | PWA-GUIDE.md |
| GDE | **Rà soát & phát hiện lỗi hệ thống trước khi deploy** | [GDE-SYSTEM-AUDIT-BUGS-v1.0.md](../05-implementation/GDE-SYSTEM-AUDIT-BUGS-v1.0.md) | PLATFORM | 1.0 | Approved | — |
| GDE | Hệ thống từ vựng | [GDE-VOCABULARY-v1.0.md](../05-implementation/GDE-VOCABULARY-v1.0.md) | FLASHCARD | 1.0 | Approved | VOCABULARY.md |
| GDE | **Xuất bản Cowdi Dict lên Chrome Web Store & Edge Add-ons** | [GDE-COWDI-DICT-PUBLISH-v1.0.md](../05-implementation/GDE-COWDI-DICT-PUBLISH-v1.0.md) | PLATFORM, FLASHCARD | 1.0 | Approved | — |
| GDE | **Cách dùng trang admin chỉnh động tác pet `/admin/pet-motion`** | [GDE-PET-MOTION-ADMIN.md](../05-implementation/GDE-PET-MOTION-ADMIN.md) | PET | sống | Approved | docs/HUONG-DAN-CHINH-DONG-TAC-PET.md |
| GDE | Cấu trúc ảnh pet WebP & danh mục 22 pet | [GDE-PET-IMAGES-v1.0.md](../05-implementation/GDE-PET-IMAGES-v1.0.md) | PET, ART | 1.0 | Superseded một phần bởi STD-ART-STYLE-v1.1 | PET-IMAGE-GUIDE.md |
| REG | Danh mục tài nguyên hình ảnh | [REG-IMAGE-CATALOG.md](../05-implementation/REG-IMAGE-CATALOG.md) | ART | sống | Approved | IMAGE_CATALOG.md |
| REG | **Danh mục icon UI thay emoji** (+ CSV prompt) | [REG-UI-ICONS.md](../05-implementation/REG-UI-ICONS.md) · [CSV](../05-implementation/REG-UI-ICONS-PROMPTS.csv) | ART | sống | Ready to Assign | — |
| REG | **Danh mục ảnh card Ôn tập, Mini game, chủ đề từ vựng** (+ CSV) | [REG-PRACTICE-CARD-ARTWORK.md](../05-implementation/REG-PRACTICE-CARD-ARTWORK.md) · [CSV](../05-implementation/REG-PRACTICE-CARD-ARTWORK.csv) | ART | sống | Approved | — |
| RPT | Khảo sát code Bước 0 — Bạn bè | [RPT-FRIENDS-SURVEY.md](../05-implementation/RPT-FRIENDS-SURVEY.md) | FRIENDS | — | Approved | — |
| TASK | **Kế hoạch 8 bước Bạn bè & Thưởng mời bạn** | [TASK-FRIENDS.md](../05-implementation/TASK-FRIENDS.md) | FRIENDS | 2.0 | Done (gộp `main`) | — |
| PROMPT | **Sửa luồng mời bạn: người mới chọn Cowdi hoặc Quay pet** | [PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md](../05-implementation/PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md) | FRIENDS, GACHA, PET | 1.0 | Done (2026-11-29) | GEMINI-INVITE-STARTER-FIX.md |
| PROMPT | **Cập nhật bộ tài liệu & quy tắc làm việc từ ERD v2.2 lên ERD v3.1** | [PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md](../05-implementation/PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md) | OPS, DOCS | 1.0 | Review | (mới 2026-11-30) |
| RPT | Khảo sát code Bước 0 — Pet Director V2 | [RPT-PET-DIRECTOR-SURVEY.md](../05-implementation/RPT-PET-DIRECTOR-SURVEY.md) | PET | — | Approved | — |
| TASK | **Kế hoạch Pet Director V2 (Gói A–E)** | [TASK-PET-DIRECTOR.md](../05-implementation/TASK-PET-DIRECTOR.md) | PET | 1.1 | Done (gộp `main`) | — |
| RPT | Khảo sát code Bước 0 — Flashcard v1.4 | [RPT-FLASHCARD-SURVEY.md](../05-implementation/RPT-FLASHCARD-SURVEY.md) | FLASHCARD | — | Approved | — |
| TASK | **Kế hoạch Flashcard v1.4 (PR A–C)** | [TASK-FLASHCARD-v1.4.md](../05-implementation/TASK-FLASHCARD-v1.4.md) | FLASHCARD | 1.4 | Done (gộp `main`) | — |
| TASK | **Kế hoạch gói Âm thanh: howler.js + giọng đọc Kokoro (PR A0–A5), kết quả Bước 0, nghiệm thu N1–N15** | [audio/VOICE-PLAN.md](../05-implementation/audio/VOICE-PLAN.md) | PLATFORM, FLASHCARD | sống | In Progress (A0 + A2a code xong, chờ UAT N15) | (mới 2026-12-03) |
| PROMPT | Giao AI: howler.js + giọng đọc dựng sẵn Kokoro (spec gốc) | [audio/specs/GEMINI-VOICE-HOWLER-KOKORO.md](../05-implementation/audio/specs/GEMINI-VOICE-HOWLER-KOKORO.md) | PLATFORM, FLASHCARD | 1.0 | Approved (bổ sung bởi Addendum v1.1) | (mới 2026-12-03) |
| PROMPT | Bổ sung v1.1: trả lời Bước 0, thứ tự PR chốt, iOS/SW/`voice_miss`, N13–N15 | [audio/specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md](../05-implementation/audio/specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md) | PLATFORM, FLASHCARD | 1.1 | Approved | (mới 2026-12-03) |
| STD | **Audio Design Bible: 5 trụ cột, kiến trúc 4 bus, leitmotif pet, Fog Filter, bản đồ âm thanh, prompt Lyria** | [audio/specs/AUDIO-DESIGN-BIBLE.md](../05-implementation/audio/specs/AUDIO-DESIGN-BIBLE.md) | PLATFORM, PET, STORY | 1.0 | Approved | claude/AUDIO-DESIGN-BIBLE.md (chép vào repo 2026-12-03) |
| PROMPT | Giao AI: chọn và tích hợp SFX + ambience từ thư viện có giấy phép | [audio/specs/GEMINI-SFX-INTEGRATION.md](../05-implementation/audio/specs/GEMINI-SFX-INTEGRATION.md) | PLATFORM | 1.0 | Approved (chưa làm) | claude/GEMINI-SFX-INTEGRATION.md (chép vào repo 2026-12-03) |
| PROMPT | Giao AI: Safe Release — khoá tính năng PvP cho staff, ẩn tên thật, sửa SEO (A0 âm thanh dùng §2.1 + §3.1) | [audio/specs/GEMINI-SAFE-RELEASE-STAFF-GATE.md](../05-implementation/audio/specs/GEMINI-SAFE-RELEASE-STAFF-GATE.md) | ARENA, PLATFORM | 1.0 | Approved (§2.1 + §3.1 đã làm; phần còn lại chưa làm) | claude/GEMINI-SAFE-RELEASE-STAFF-GATE.md (chép vào repo 2026-12-03) |
| RPT | Khảo sát code Bước 0 — Hệ thống Màn học | [RPT-SCREEN-SYSTEM-SURVEY.md](../05-implementation/RPT-SCREEN-SYSTEM-SURVEY.md) | SCREEN | — | Approved | — |
| TASK | **Kế hoạch Hệ thống Màn học 4 đợt (`WS-11`)** | [TASK-SCREEN-SYSTEM.md](../05-implementation/TASK-SCREEN-SYSTEM.md) | SCREEN | 1.2 | In Progress (Đợt 1–4b xong; 4c chờ 2 tuần chạy thật) | — |
| PROMPT | **Gói giao việc Màn học cho AI: README + Đợt 1–4 + Phụ lục Đợt 3** | [screen-system/README.md](../05-implementation/screen-system/README.md) · [P1](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE1.md) · [P2](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE2.md) · [P3](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE3.md) · [P3-Phụ lục](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE3-ADDENDUM.md) · [P4](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE4.md) | SCREEN | 1.3 | Approved | GEMINI-SCREEN-SYSTEM-PHASE1..4.md, GEMINI-PHASE3-ADDENDUM.md |
| PROMPT | Gói giao việc cho AI: Kịch bản Mùa 2 | [screen-system/PROMPT-STORY-S2-INTRO.md](../05-implementation/screen-system/PROMPT-STORY-S2-INTRO.md) | STORY | 1.0 | Approved | GEMINI-STORY-INTRO-S2.md |
| PROMPT | Gói giao việc cho AI: Story dự phòng khi bài chưa có story | [screen-system/PROMPT-STORY-FALLBACK.md](../05-implementation/screen-system/PROMPT-STORY-FALLBACK.md) | STORY | 1.0 | Approved | GEMINI-STORY-FALLBACK.md |
| PROMPT | **Gói giao việc cho AI: Áp bản vá Giọng văn Mùa 2 v1.1 + Dàn NPC động (`npc_cast`)** | [screen-system/PROMPT-STORY-VOICE-NPC-v1.0.md](../05-implementation/screen-system/PROMPT-STORY-VOICE-NPC-v1.0.md) | STORY | 1.0 | Approved | GEMINI-APPLY-STORY-NPC.md |
| STD | **Chuẩn bảo mật chặt cho gói Phát hành an toàn (10 luật AppSec & PDPL)** | [safe-release/STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md](../05-implementation/safe-release/STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md) | OPS, PLATFORM, ARENA, FRIENDS | 1.2 | Review | (mới 2026-12-03) |
| PROMPT | **Gói Phát hành an toàn (EdTech): Staff Gate, Bản sao Mini Game, Điểm Chăm, PDPL 2025** | [safe-release/README.md](../05-implementation/safe-release/README.md) · [Staff Gate](../05-implementation/safe-release/PROMPT-PLATFORM-STAFF-GATE-v1.1.md) · [Friend Copy](../05-implementation/safe-release/PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md) · [Quarter Points](../05-implementation/safe-release/PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md) · [Privacy PDPL](../05-implementation/safe-release/PROMPT-OPS-PRIVACY-PDPL-v1.1.md) | PLATFORM, ARENA, ECONOMY, OPS | 1.1 | Review | GEMINI-SAFE-RELEASE-STAFF-GATE.md, GEMINI-MINIGAME-FRIEND-COPY.md, GEMINI-QUARTER-POINTS.md, GEMINI-PRIVACY-PDPL-2025.md |
| TASK | **Kế hoạch Kịch bản dẫn nhập Mùa 2** | [TASK-STORY-INTRO-S2.md](../05-implementation/TASK-STORY-INTRO-S2.md) | STORY | 1.0 | In Progress (code Bước 0–5 xong, chờ UAT & ảnh) | — |
| STD | **Chuẩn mỹ thuật toàn dự án (Art Bible v1.1 + Art Kit)** | [art/STD-ART-STYLE-v1.1.md](../05-implementation/art/STD-ART-STYLE-v1.1.md) · [art/README](../05-implementation/art/README.md) · [art-spec.json](../05-implementation/art/art-spec.json) | ART | 1.1 | Approved | — |
| GDE | Cách dùng bộ chuẩn mỹ thuật & Art Kit | [art/GDE-ART-WORKFLOW-v1.1.md](../05-implementation/art/GDE-ART-WORKFLOW-v1.1.md) | ART | 1.1 | Approved | — |
| CHK | Checklist thay ảnh & kiểm tra khung UI | [art/CHK-ART-UI-AUDIT.md](../05-implementation/art/CHK-ART-UI-AUDIT.md) | ART | sống | Approved | — |
| CHK | **Danh sách ảnh cần vẽ cho Kịch bản Mùa 2** | [art/CHK-STORY-S2-IMAGES.md](../05-implementation/art/CHK-STORY-S2-IMAGES.md) | ART, STORY | 1.0 | Ready to Assign | — |
| PROMPT | **170 prompt vẽ ảnh AI hàng loạt đợt P1** (+ CSV) | [art/PROMPT-ART-BATCH-P1.md](../05-implementation/art/PROMPT-ART-BATCH-P1.md) · [CSV](../05-implementation/art/PROMPT-ART-BATCH-P1.csv) | ART | 1.0 | Ready to Assign | PROMPT-ANH-AI-HANG-LOAT-P1.md (đăng ký bổ sung 2026-11-28) |
| PROMPT | Khối prompt mỹ thuật dùng lại | [art/prompts/PROMPT-ART-BLOCKS.md](../05-implementation/art/prompts/PROMPT-ART-BLOCKS.md) | ART | 1.1 | Approved | AI_PROMPT_BLOCKS.md |
| GDE | Hướng dẫn tạo ảnh AI cho Flashcard | [art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md](../05-implementation/art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md) | ART, FLASHCARD | 1.0 | Approved | 04-design/HUONG-DAN-TAO-ANH-FLASHCARD-AI.md (đăng ký bổ sung 2026-11-28) |
| STD | **Chuẩn nội dung bài học 3 cấp** | [content/STD-LESSON-CONTENT-v1.0.md](../05-implementation/content/STD-LESSON-CONTENT-v1.0.md) | LESSON | 1.0 | Approved | — |
| STD | **Chuẩn chất lượng câu hỏi trắc nghiệm** (5 luật cứng, 14 mã kiểm tra) | [content/STD-QUESTION-QUALITY-v1.0.md](../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md) | QUESTION | 1.0 | Approved | — |
| STD | Chuẩn văn phong lời dẫn & hội thoại Mở ải (`lesson.story`) | [content/STD-STORY-WRITING-STYLE-v1.0.md](../05-implementation/content/STD-STORY-WRITING-STYLE-v1.0.md) | STORY | 1.0 | Approved (bổ sung bởi STD-STORY-VOICE v1.1) | 04-design/HUONG-DAN-VAN-PHONG-LOI-DAN.md (đăng ký bổ sung 2026-11-28) |
| STD | Chuẩn giọng văn câu dẫn truyện v1.1 & mô hình dàn NPC quản lý động (`npc_cast`) | [content/STD-STORY-VOICE-v1.1.md](../05-implementation/content/STD-STORY-VOICE-v1.1.md) | STORY | 1.1 | Superseded bởi v2.0 (giữ mục 4 NPC) | (2026-11-29) |
| STD | **Chuẩn giọng văn sách giáo khoa tiểu học cho lời dẫn truyện (`STD-STORY-VOICE v2.0`)** | [content/STD-STORY-VOICE-v2.0.md](../05-implementation/content/STD-STORY-VOICE-v2.0.md) | STORY | 2.0 | Approved | (mới 2026-12-03) |
| PROMPT | Giao AI rà soát câu hỏi | [content/PROMPT-QUESTION-QA.md](../05-implementation/content/PROMPT-QUESTION-QA.md) | QUESTION | 1.0 | Approved | GEMINI-QUESTION-QA.md |
| PROMPT | Giao AI soạn / nâng cấp bài học | [content/PROMPT-LESSON-CONTENT.md](../05-implementation/content/PROMPT-LESSON-CONTENT.md) | LESSON | sống | Approved | PROMPT-GEMINI-CONTENT.md |
| GDE | Đối chiếu bài v2 với UI hiện tại & 10 việc sửa UI `U1–U10` | [content/GDE-LESSON-UI-MAPPING.md](../05-implementation/content/GDE-LESSON-UI-MAPPING.md) | LESSON | sống | Approved | MAP-CURRENT-UI.md |
| CHK | Checklist duyệt bài học | [content/CHK-LESSON-REVIEW.md](../05-implementation/content/CHK-LESSON-REVIEW.md) | LESSON | sống | Approved | — |
| TPL | Mẫu brief bài học 3 cấp + brief theo unit | [content/README](../05-implementation/content/README.md) · [STARTER](../05-implementation/content/TPL-STARTER.md) · [INTERMEDIATE](../05-implementation/content/TPL-INTERMEDIATE.md) · [EXAM](../05-implementation/content/TPL-EXAM.md) · [briefs/](../05-implementation/content/briefs/int-u1.md) | LESSON | 1.0 | Approved | — |

## 06 — Kiểm chứng & thẩm định (ISO/IEC/IEEE 29119 · IEEE 1012)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| STP | **Kế hoạch kiểm thử tổng thể**, tiêu chí Go/No-Go | [STP-COWDI-v1.0.md](../06-verification-validation/STP-COWDI-v1.0.md) | COWDI | 1.0 | Approved | STP-COWDI-v0.1.md |
| RPT | Kiểm tra nội dung 206 bài học (+3 bài golden) | [RPT-LESSON-CONTENT-2026-11-24.md](../06-verification-validation/RPT-LESSON-CONTENT-2026-11-24.md) | LESSON | — | Approved | — |
| RPT | Rà soát ngân hàng câu hỏi (2.829 câu, 0 lỗi cứng) | [RPT-QUESTION-AUDIT-2026-11-26.md](../06-verification-validation/RPT-QUESTION-AUDIT-2026-11-26.md) | QUESTION | — | Approved | — |
| RPT | Độ phủ dữ liệu Hệ thống Màn học (209 bài) | [RPT-SCREEN-COVERAGE-2026-11-27.md](../06-verification-validation/RPT-SCREEN-COVERAGE-2026-11-27.md) | SCREEN | — | Approved | — |
| RPT | **Sửa luồng mời bạn & pet khởi đầu (335/335 test PASS)** | [RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md](../06-verification-validation/RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md) | FRIENDS, GACHA, PET | — | Approved · chờ UAT máy thật | — |
| RPT | **Sửa màn Mới học (Starter), vá Boss Legendary & F-08 + E2E 11 màn F (12/12 PASS)** | [RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md](../06-verification-validation/RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md) | SCREEN, QUESTION, STORY | — | Approved | — |
| RPT | **Mô phỏng cân bằng Chiến đấu v2** (+6 CSV, bảng Excel) | [balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md](../06-verification-validation/balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md) · [Excel](../06-verification-validation/balance-v2/ECONOMY-ELEMENT-BALANCE-SHEET-v2.xlsx) | ECONOMY | — | Approved | BALANCE-REPORT-v2.md; Excel cũ "Cowdi — v2 Cân bằng hệ tương khắc.xlsx" |
| RPT | Đánh giá dự án (24/04/2026) | [RPT-EVALUATION-2026-04-24.md](../06-verification-validation/RPT-EVALUATION-2026-04-24.md) | COWDI | — | Approved | EVALUATION-2026-04.md |
| RPT | Cơ chế tính điểm (23/04/2026) | [RPT-SCORING-2026-04-23.md](../06-verification-validation/RPT-SCORING-2026-04-23.md) | LESSON | — | Superseded một phần bởi SDD-ECONOMY-BATTLE-v2.1 | SCORING-REPORT.md |

## 07 — Deploy & vận hành (ISO/IEC/IEEE 12207)

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| GDE | **Sổ tay deploy production aaPanel + MySQL 5.6+** (rollback, sự cố) | [GDE-DEPLOY-PRODUCTION-v1.0.md](../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) | OPS | 1.0 | Approved | — |
| GDE | Deploy Push Notification & Background Sync | [GDE-DEPLOY-PUSH-v1.0.md](../07-deployment-operations/GDE-DEPLOY-PUSH-v1.0.md) | OPS | 1.0 | Approved | DEPLOY-PUSH.md |
| RN | Ghi chú phát hành v2.1 (Kinh tế v2 GĐ1–3 + Pet Motion) | [RN-v2.1-2026-11-24.md](../07-deployment-operations/RN-v2.1-2026-11-24.md) | ECONOMY, PET | 2.1 | Approved | — |
| RN | **Ghi chú phát hành v2.2 (Sổ tay từ v3.0/v3.2/v3.3 + 13 file từ vựng + Nhãn độ tuổi)** | [RN-v2.2-2026-12-05.md](../07-deployment-operations/RN-v2.2-2026-12-05.md) | VOCAB, PET, OPS | 2.2 | Approved | (mới 2026-12-05) |

## 08 — Báo cáo

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| RPT | Phân tích & roadmap (17/03/2026) | [RPT-ROADMAP-2026-03-17.md](../08-reports/RPT-ROADMAP-2026-03-17.md) | COWDI | — | Approved | REPORT.md |
| RPT | Tổng quan dự án (27/04/2026) | [RPT-PROJECT-2026-04-27.md](../08-reports/RPT-PROJECT-2026-04-27.md) | COWDI | — | Approved | PROJECT-REPORT-2026-04-27.md |
| RPT | Tổng kết việc đã làm 24–26/11: Cửa hàng, Pet, Ví (Trần Trọng Phúc + Antigravity) | [RPT-ECONOMY-SHOP-PET-WALLET-WORK-2026-11-26.md](../08-reports/RPT-ECONOMY-SHOP-PET-WALLET-WORK-2026-11-26.md) | ECONOMY | — | Approved | RPT-CONG-VIEC-SHOP-PET-WALLET-2026-11-26.md (đăng ký bổ sung 2026-11-28) |
| RPT | Chiến lược SEO (09/2026) | [RPT-SEO-2026-09.md](../08-reports/RPT-SEO-2026-09.md) · [PDF](../08-reports/RPT-SEO-2026-09.pdf) | PLATFORM | — | Approved | SEO-REPORT-v01 |

## 09 — Tham khảo & biểu mẫu

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái | Tên cũ |
|---|---|---|---|---|---|---|
| REF | Cơ chế ghi nhớ của não & game học tiếng Anh | [REF-BRAIN-MEMORY.md](../09-references/REF-BRAIN-MEMORY.md) | LESSON | — | Approved | BRAIN-MEMORY-MECHANISMS.md |
| TPL | **15 biểu mẫu IEEE** (SRS, SDD, STP, RN, CR, Bug report…) | [templates/README.md](../templates/README.md) | DOCS | sống | Approved | — |

## Lưu trữ (`_archive/`)

| Tài liệu | File | Trạng thái | Ghi chú |
|---|---|---|---|
| Quy tắc tài liệu v1.1 | [superseded/DOCP-COWDI-v1.1.md](../_archive/superseded/DOCP-COWDI-v1.1.md) | Superseded | Thay bằng DOCP-COWDI-v2.0 (2026-11-28) |
| Sơ đồ cơ sở dữ liệu v2.2 (12 trang) | [superseded/ERD-COWDI-v2.2.drawio](../_archive/superseded/ERD-COWDI-v2.2.drawio) | Superseded bởi ERD v3.1 | Thay bằng ERD-COWDI-v3.1 (2026-11-30) |
| SCMP v0.1 (khung rỗng) | [superseded/SCMP-COWDI-v0.1.md](../_archive/superseded/SCMP-COWDI-v0.1.md) | Superseded | Thay bằng SCMP-COWDI-v1.0 |
| STP v0.1 (khung rỗng) | [superseded/STP-COWDI-v0.1.md](../_archive/superseded/STP-COWDI-v0.1.md) | Superseded | Thay bằng STP-COWDI-v1.0 |
| Kinh tế & Chiến đấu v2.0 | [obsolete/SDD-ECONOMY-BATTLE-v2.0.md](../_archive/obsolete/SDD-ECONOMY-BATTLE-v2.0.md) | Obsolete | Thay bằng v2.1 |
| Bản nháp hướng dẫn Kinh tế v2 (trước v2.1, thiếu mục 0.5) | [obsolete/SDD-ECONOMY-BATTLE-v2.0-DRAFT.md](../_archive/obsolete/SDD-ECONOMY-BATTLE-v2.0-DRAFT.md) | Obsolete | Tên cũ `04-design/ECONOMY-BATTLE-V2-IMPLEMENTATION.md` |
| 5 PDF trùng (`* - Copy.pdf`) | [duplicates/](../_archive/duplicates/) | Obsolete | Có thể xoá khi dọn repo |
| Spec Sổ tay từ (hiện hành): `GEMINI-SO-TAY-TU-v3.0`, `GEMINI-SO-TAY-TU-v3.2-ADDENDUM`, `GEMINI-SO-TAY-TU-v3.3-PET` | *(tài liệu nguồn bên ngoài Project)* | Approved | Bộ 3 spec chính thức dùng để triển khai Sổ tay từ (đợt 2026-12-05) |
| Spec Sổ tay từ cũ: `GEMINI-ON-NHANH-NHAT-KY-v1.0`, `GEMINI-TU-CUA-BAN-v2.0`, `GEMINI-SO-TAY-TU-v3.1-ADDENDUM` | *(tài liệu cũ trong Project)* | **Đã thay thế** | Thay thế bởi `v3.0` + `v3.2-ADDENDUM` + `v3.3-PET` |
