# 05 — Triển khai mã (Implementation)

Hướng dẫn cài đặt, build, PWA, tài nguyên hình ảnh, nội dung từ vựng. Quy ước code: [STD-CODING-v1.0.md](STD-CODING-v1.0.md).

<!-- file-index -->
## Tài liệu trong thư mục

> Sinh tự động từ [REG-DOCUMENTS](../00-general/REG-DOCUMENTS.md) bằng `npm run docs:update` — **sửa ở REG-DOCUMENTS, không sửa ở đây**.
> Chữ viết tắt: [GLO-ABBREVIATIONS](../00-general/GLO-ABBREVIATIONS.md).

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái |
|---|---|---|---|---|---|
| STD | Quy ước lập trình | [STD-CODING-v1.0.md](STD-CODING-v1.0.md) | PLATFORM | 1.0 | Approved |
| GDE | Cài đặt Google OAuth + MySQL trên máy | [GDE-SETUP-v1.0.md](GDE-SETUP-v1.0.md) | OPS | 1.0 | Approved |
| GDE | Build dự án | [GDE-BUILD-v1.0.md](GDE-BUILD-v1.0.md) | OPS | 1.0 | Approved |
| GDE | Triển khai & dùng PWA | [GDE-PWA-v1.0.md](GDE-PWA-v1.0.md) | OPS | 1.0 | Approved |
| GDE | **Rà soát & phát hiện lỗi hệ thống trước khi deploy** | [GDE-SYSTEM-AUDIT-BUGS-v1.0.md](GDE-SYSTEM-AUDIT-BUGS-v1.0.md) | PLATFORM | 1.0 | Approved |
| GDE | Hệ thống từ vựng | [GDE-VOCABULARY-v1.0.md](GDE-VOCABULARY-v1.0.md) | FLASHCARD | 1.0 | Approved |
| GDE | **Xuất bản Cowdi Dict lên Chrome Web Store & Edge Add-ons** | [GDE-COWDI-DICT-PUBLISH-v1.0.md](GDE-COWDI-DICT-PUBLISH-v1.0.md) | PLATFORM, FLASHCARD | 1.0 | Approved |
| GDE | **Cách dùng trang admin chỉnh động tác pet `/admin/pet-motion`** | [GDE-PET-MOTION-ADMIN.md](GDE-PET-MOTION-ADMIN.md) | PET | sống | Approved |
| GDE | Cấu trúc ảnh pet WebP & danh mục 22 pet | [GDE-PET-IMAGES-v1.0.md](GDE-PET-IMAGES-v1.0.md) | PET, ART | 1.0 | Superseded một phần bởi STD-ART-STYLE-v1.1 |
| REG | Danh mục tài nguyên hình ảnh | [REG-IMAGE-CATALOG.md](REG-IMAGE-CATALOG.md) | ART | sống | Approved |
| REG | **Danh mục icon UI thay emoji** (+ CSV prompt) | [REG-UI-ICONS.md](REG-UI-ICONS.md) · [CSV](REG-UI-ICONS-PROMPTS.csv) | ART | sống | Ready to Assign |
| REG | **Danh mục ảnh card Ôn tập, Mini game, chủ đề từ vựng** (+ CSV) | [REG-PRACTICE-CARD-ARTWORK.md](REG-PRACTICE-CARD-ARTWORK.md) · [CSV](REG-PRACTICE-CARD-ARTWORK.csv) | ART | sống | Approved |
| RPT | Khảo sát code Bước 0 — Bạn bè | [RPT-FRIENDS-SURVEY.md](RPT-FRIENDS-SURVEY.md) | FRIENDS | — | Approved |
| TASK | **Kế hoạch 8 bước Bạn bè & Thưởng mời bạn** | [TASK-FRIENDS.md](TASK-FRIENDS.md) | FRIENDS | 2.0 | Done (gộp `main`) |
| PROMPT | **Sửa luồng mời bạn: người mới chọn Cowdi hoặc Quay pet** | [PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md](PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md) | FRIENDS, GACHA, PET | 1.0 | Done (2026-11-29) |
| PROMPT | **Cập nhật bộ tài liệu & quy tắc làm việc từ ERD v2.2 lên ERD v3.1** | [PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md](PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md) | OPS, DOCS | 1.0 | Review |
| RPT | Khảo sát code Bước 0 — Pet Director V2 | [RPT-PET-DIRECTOR-SURVEY.md](RPT-PET-DIRECTOR-SURVEY.md) | PET | — | Approved |
| TASK | **Kế hoạch Pet Director V2 (Gói A–E)** | [TASK-PET-DIRECTOR.md](TASK-PET-DIRECTOR.md) | PET | 1.1 | Done (gộp `main`) |
| RPT | Khảo sát code Bước 0 — Flashcard v1.4 | [RPT-FLASHCARD-SURVEY.md](RPT-FLASHCARD-SURVEY.md) | FLASHCARD | — | Approved |
| TASK | **Kế hoạch Flashcard v1.4 (PR A–C)** | [TASK-FLASHCARD-v1.4.md](TASK-FLASHCARD-v1.4.md) | FLASHCARD | 1.4 | Done (gộp `main`) |
| TASK | **Kế hoạch gói Âm thanh: howler.js + giọng đọc Kokoro (PR A0–A5), kết quả Bước 0, nghiệm thu N1–N15** | [audio/VOICE-PLAN.md](audio/VOICE-PLAN.md) | PLATFORM, FLASHCARD | sống | In Progress (A0 + A2a code xong, chờ UAT N15) |
| PROMPT | Giao AI: howler.js + giọng đọc dựng sẵn Kokoro (spec gốc) | [audio/specs/GEMINI-VOICE-HOWLER-KOKORO.md](audio/specs/GEMINI-VOICE-HOWLER-KOKORO.md) | PLATFORM, FLASHCARD | 1.0 | Approved (bổ sung bởi Addendum v1.1) |
| PROMPT | Bổ sung v1.1: trả lời Bước 0, thứ tự PR chốt, iOS/SW/`voice_miss`, N13–N15 | [audio/specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md](audio/specs/GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1.md) | PLATFORM, FLASHCARD | 1.1 | Approved |
| STD | **Audio Design Bible: 5 trụ cột, kiến trúc 4 bus, leitmotif pet, Fog Filter, bản đồ âm thanh, prompt Lyria** | [audio/specs/AUDIO-DESIGN-BIBLE.md](audio/specs/AUDIO-DESIGN-BIBLE.md) | PLATFORM, PET, STORY | 1.0 | Approved |
| PROMPT | Giao AI: chọn và tích hợp SFX + ambience từ thư viện có giấy phép | [audio/specs/GEMINI-SFX-INTEGRATION.md](audio/specs/GEMINI-SFX-INTEGRATION.md) | PLATFORM | 1.0 | Approved (chưa làm) |
| PROMPT | Giao AI: Safe Release — khoá tính năng PvP cho staff, ẩn tên thật, sửa SEO (A0 âm thanh dùng §2.1 + §3.1) | [audio/specs/GEMINI-SAFE-RELEASE-STAFF-GATE.md](audio/specs/GEMINI-SAFE-RELEASE-STAFF-GATE.md) | ARENA, PLATFORM | 1.0 | Approved (§2.1 + §3.1 đã làm; phần còn lại chưa làm) |
| RPT | Khảo sát code Bước 0 — Hệ thống Màn học | [RPT-SCREEN-SYSTEM-SURVEY.md](RPT-SCREEN-SYSTEM-SURVEY.md) | SCREEN | — | Approved |
| TASK | **Kế hoạch Hệ thống Màn học 4 đợt (`WS-11`)** | [TASK-SCREEN-SYSTEM.md](TASK-SCREEN-SYSTEM.md) | SCREEN | 1.2 | In Progress (Đợt 1–4b xong; 4c chờ 2 tuần chạy thật) |
| PROMPT | **Gói giao việc Màn học cho AI: README + Đợt 1–4 + Phụ lục Đợt 3** | [screen-system/README.md](screen-system/README.md) · [P1](screen-system/PROMPT-SCREEN-SYSTEM-PHASE1.md) · [P2](screen-system/PROMPT-SCREEN-SYSTEM-PHASE2.md) · [P3](screen-system/PROMPT-SCREEN-SYSTEM-PHASE3.md) · [P3-Phụ lục](screen-system/PROMPT-SCREEN-SYSTEM-PHASE3-ADDENDUM.md) · [P4](screen-system/PROMPT-SCREEN-SYSTEM-PHASE4.md) | SCREEN | 1.3 | Approved |
| PROMPT | Gói giao việc cho AI: Kịch bản Mùa 2 | [screen-system/PROMPT-STORY-S2-INTRO.md](screen-system/PROMPT-STORY-S2-INTRO.md) | STORY | 1.0 | Approved |
| PROMPT | Gói giao việc cho AI: Story dự phòng khi bài chưa có story | [screen-system/PROMPT-STORY-FALLBACK.md](screen-system/PROMPT-STORY-FALLBACK.md) | STORY | 1.0 | Approved |
| PROMPT | **Gói giao việc cho AI: Áp bản vá Giọng văn Mùa 2 v1.1 + Dàn NPC động (`npc_cast`)** | [screen-system/PROMPT-STORY-VOICE-NPC-v1.0.md](screen-system/PROMPT-STORY-VOICE-NPC-v1.0.md) | STORY | 1.0 | Approved |
| STD | **Chuẩn bảo mật chặt cho gói Phát hành an toàn (10 luật AppSec & PDPL)** | [safe-release/STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md](safe-release/STD-OPS-SAFE-RELEASE-SECURITY-v1.2.md) | OPS, PLATFORM, ARENA, FRIENDS | 1.2 | Review |
| PROMPT | **Gói Phát hành an toàn (EdTech): Staff Gate, Bản sao Mini Game, Điểm Chăm, PDPL 2025** | [safe-release/README.md](safe-release/README.md) · [Staff Gate](safe-release/PROMPT-PLATFORM-STAFF-GATE-v1.1.md) · [Friend Copy](safe-release/PROMPT-ARENA-MINIGAME-FRIEND-COPY-v1.1.md) · [Quarter Points](safe-release/PROMPT-ECONOMY-QUARTER-POINTS-v1.1.md) · [Privacy PDPL](safe-release/PROMPT-OPS-PRIVACY-PDPL-v1.1.md) | PLATFORM, ARENA, ECONOMY, OPS | 1.1 | Review |
| TASK | **Kế hoạch Kịch bản dẫn nhập Mùa 2** | [TASK-STORY-INTRO-S2.md](TASK-STORY-INTRO-S2.md) | STORY | 1.0 | In Progress (code Bước 0–5 xong, chờ UAT & ảnh) |
| STD | **Chuẩn mỹ thuật toàn dự án (Art Bible v1.1 + Art Kit)** | [art/STD-ART-STYLE-v1.1.md](art/STD-ART-STYLE-v1.1.md) · [art/README](art/README.md) · [art-spec.json](art/art-spec.json) | ART | 1.1 | Approved |
| GDE | Cách dùng bộ chuẩn mỹ thuật & Art Kit | [art/GDE-ART-WORKFLOW-v1.1.md](art/GDE-ART-WORKFLOW-v1.1.md) | ART | 1.1 | Approved |
| CHK | Checklist thay ảnh & kiểm tra khung UI | [art/CHK-ART-UI-AUDIT.md](art/CHK-ART-UI-AUDIT.md) | ART | sống | Approved |
| CHK | **Danh sách ảnh cần vẽ cho Kịch bản Mùa 2** | [art/CHK-STORY-S2-IMAGES.md](art/CHK-STORY-S2-IMAGES.md) | ART, STORY | 1.0 | Ready to Assign |
| PROMPT | **170 prompt vẽ ảnh AI hàng loạt đợt P1** (+ CSV) | [art/PROMPT-ART-BATCH-P1.md](art/PROMPT-ART-BATCH-P1.md) · [CSV](art/PROMPT-ART-BATCH-P1.csv) | ART | 1.0 | Ready to Assign |
| PROMPT | Khối prompt mỹ thuật dùng lại | [art/prompts/PROMPT-ART-BLOCKS.md](art/prompts/PROMPT-ART-BLOCKS.md) | ART | 1.1 | Approved |
| GDE | Hướng dẫn tạo ảnh AI cho Flashcard | [art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md](art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md) | ART, FLASHCARD | 1.0 | Approved |
| STD | **Chuẩn nội dung bài học 3 cấp** | [content/STD-LESSON-CONTENT-v1.0.md](content/STD-LESSON-CONTENT-v1.0.md) | LESSON | 1.0 | Approved |
| STD | **Chuẩn chất lượng câu hỏi trắc nghiệm** (5 luật cứng, 14 mã kiểm tra) | [content/STD-QUESTION-QUALITY-v1.0.md](content/STD-QUESTION-QUALITY-v1.0.md) | QUESTION | 1.0 | Approved |
| STD | Chuẩn văn phong lời dẫn & hội thoại Mở ải (`lesson.story`) | [content/STD-STORY-WRITING-STYLE-v1.0.md](content/STD-STORY-WRITING-STYLE-v1.0.md) | STORY | 1.0 | Approved (bổ sung bởi STD-STORY-VOICE v1.1) |
| STD | Chuẩn giọng văn câu dẫn truyện v1.1 & mô hình dàn NPC quản lý động (`npc_cast`) | [content/STD-STORY-VOICE-v1.1.md](content/STD-STORY-VOICE-v1.1.md) | STORY | 1.1 | Superseded bởi v2.0 (giữ mục 4 NPC) |
| STD | **Chuẩn giọng văn sách giáo khoa tiểu học cho lời dẫn truyện (`STD-STORY-VOICE v2.0`)** | [content/STD-STORY-VOICE-v2.0.md](content/STD-STORY-VOICE-v2.0.md) | STORY | 2.0 | Approved |
| PROMPT | Giao AI rà soát câu hỏi | [content/PROMPT-QUESTION-QA.md](content/PROMPT-QUESTION-QA.md) | QUESTION | 1.0 | Approved |
| PROMPT | Giao AI soạn / nâng cấp bài học | [content/PROMPT-LESSON-CONTENT.md](content/PROMPT-LESSON-CONTENT.md) | LESSON | sống | Approved |
| GDE | Đối chiếu bài v2 với UI hiện tại & 10 việc sửa UI `U1–U10` | [content/GDE-LESSON-UI-MAPPING.md](content/GDE-LESSON-UI-MAPPING.md) | LESSON | sống | Approved |
| CHK | Checklist duyệt bài học | [content/CHK-LESSON-REVIEW.md](content/CHK-LESSON-REVIEW.md) | LESSON | sống | Approved |
| TPL | Mẫu brief bài học 3 cấp + brief theo unit | [content/README](content/README.md) · [STARTER](content/TPL-STARTER.md) · [INTERMEDIATE](content/TPL-INTERMEDIATE.md) · [EXAM](content/TPL-EXAM.md) · [briefs/](content/briefs/int-u1.md) | LESSON | 1.0 | Approved |
