# REG-FEATURES — Danh mục Chức năng & Hồ sơ tài liệu theo chức năng

| Mục | Giá trị |
|---|---|
| Loại tài liệu | REG — Sổ đăng ký (tài liệu sống) · ISO/IEC/IEEE 15289 (record) + IEEE 828 (configuration item) |
| Chức năng | `FT-15 DOCS` |
| Chủ sở hữu | Sonny (Product Owner) |
| Cập nhật gần nhất | 2026-12-04 · Trần Trọng Phúc + Antigravity — cập nhật hồ sơ `FT-10 ARENA` & `FT-12 FRIENDS` (Bản sao số & Boss) và gộp `FT-14 OPS` ERD v3.1 |
| Quy tắc | [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) §3 (mã chức năng) và §7 (nhật ký) |

> **Dùng file này khi:** muốn biết một chức năng gồm những tài liệu nào, ai phụ trách, đang ở trạng thái gì, và đã phát triển ra sao.
> - Danh sách **mọi file** tài liệu → [REG-DOCUMENTS](REG-DOCUMENTS.md).
> - **Ngày nào ai làm gì** (toàn dự án) → [CHG-INDEX](../01-project-management/changelog/CHG-INDEX.md).
> - Tiến độ & quyết định đang chờ → [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md).

---

## 1. Bảng tổng hợp

Đọc mỗi dòng theo thứ tự: **Yêu cầu (SRS) → Thiết kế (SDD) → Kế hoạch (TASK/SPMP) → Kiểm thử/Báo cáo (RPT/STP) → Hướng dẫn/Phát hành (GDE/RN)**.

| ID | Mã file | Chức năng | Người đóng góp chính (theo Git) | Workstream | Trạng thái 2026-11-28 | Nhật ký |
|---|---|---|---|---|---|---|
| `FT-01` | `PLATFORM` | Nền tảng, giao diện chung, tài khoản | Sonny, Larry Ng, Trần Trọng Phúc | — | 🚀 Production | [CHG-PLATFORM](../01-project-management/changelog/CHG-PLATFORM.md) |
| `FT-02` | `PATH` | Lộ trình học, 3 nhóm người học, kiểm tra đầu vào | Sonny, Trần Trọng Phúc | WS-5 | 🚀 Production | [CHG-PATH](../01-project-management/changelog/CHG-PATH.md) |
| `FT-03` | `LESSON` | Bài học, nội dung, ôn tập, mini game | Sonny | WS-5 | 🟡 54/221 bài đạt chuẩn v2 | [CHG-LESSON](../01-project-management/changelog/CHG-LESSON.md) |
| `FT-04` | `QUESTION` | Chất lượng ngân hàng câu hỏi | Sonny | WS-9 | ✅ 0 lỗi cứng / 2.829 câu | [CHG-QUESTION](../01-project-management/changelog/CHG-QUESTION.md) |
| `FT-05` | `SCREEN` | Hệ thống Màn học (T/F, trộn 6 màn, sao ★) | Sonny | WS-11 | 🚀 Bật cho mọi người 2026-11-28 · Đợt 4c chờ 2 tuần dữ liệu | [CHG-SCREEN](../01-project-management/changelog/CHG-SCREEN.md) |
| `FT-06` | `STORY` | Kịch bản dẫn nhập, lời dẫn, cốt truyện | Sonny | WS-11b | 🟡 Code xong `int-u1..u3` · chờ ảnh & UAT | [CHG-STORY](../01-project-management/changelog/CHG-STORY.md) |
| `FT-07` | `FLASHCARD` | Flashcard, từ vựng, điểm nhớ | Sonny | WS-10 | ✅ Gộp `main` · chờ UAT thiết bị thật | [CHG-FLASHCARD](../01-project-management/changelog/CHG-FLASHCARD.md) |
| `FT-08` | `PET` | Pet, ảnh pet, Pet Motion, Pet Director | Sonny, Larry Ng | WS-2, WS-8 | 🚀 Production | [CHG-PET](../01-project-management/changelog/CHG-PET.md) |
| `FT-09` | `ECONOMY` | Ví Sữa/Gem/Đá, cửa hàng, streak, đồ trang trí | Trần Trọng Phúc, Sonny | WS-1 (GĐ0–4) | 🚀 GĐ0–4 xong | [CHG-ECONOMY](../01-project-management/changelog/CHG-ECONOMY.md) |
| `FT-10` | `ARENA` | Đấu trường PvP & Duel | Trần Trọng Phúc, Sonny | WS-1 (GĐ5) | 🟡 Code xong · chờ Mùa 0 thử nghiệm | [CHG-ARENA](../01-project-management/changelog/CHG-ARENA.md) |
| `FT-11` | `GACHA` | Gacha & quay pet | Trần Trọng Phúc | WS-1 (GĐ6–7) | 🟡 GĐ6 lõi xong · GĐ7 chờ `DEC-03..05` | [CHG-GACHA](../01-project-management/changelog/CHG-GACHA.md) |
| `FT-12` | `FRIENDS` | Bạn bè, mời bạn, chia sẻ | Sonny | WS-7 | ✅ Xong Bước 0–7 + sửa luồng mời 2026-11-29 · chờ deploy & UAT máy thật | [CHG-FRIENDS](../01-project-management/changelog/CHG-FRIENDS.md) |
| `FT-13` | `ART` | Mỹ thuật, icon, ảnh minh hoạ | Sonny, Larry Ng | WS-6 | 🟡 Chuẩn xong · đang thay ảnh (170 ảnh P1) | [CHG-ART](../01-project-management/changelog/CHG-ART.md) |
| `FT-14` | `OPS` | Build, cơ sở dữ liệu, deploy, PWA | Sonny, Trần Trọng Phúc | WS-3 | 🚀 Ổn định · cần cron backup (RK-006) | [CHG-OPS](../01-project-management/changelog/CHG-OPS.md) |
| `FT-15` | `DOCS` | Tài liệu & quản trị dự án | Sonny, Trần Trọng Phúc | WS-4 | ✅ Tái cấu trúc v2.0 ngày 2026-11-28 | [CHG-DOCS](../01-project-management/changelog/CHG-DOCS.md) |

> **Tên người:** "Sonny" gộp các tên Git `Nguyen Hong Son`, `Sonny`, `o0WhiteFox0o` (cùng một người). Bảng đổi tên Git → tên hiển thị nằm trong [`scripts/docs/gen-feature-changelog.mjs`](../../scripts/docs/gen-feature-changelog.mjs) (biến `PEOPLE`) — **thêm nhân sự mới vào đó**. Nhiều commit của Sonny được viết cùng trợ lý AI (Claude Code / Antigravity / Gemini).

---

## 2. Hồ sơ từng chức năng

<a id="ft-01"></a>
### FT-01 · PLATFORM — Nền tảng, giao diện chung & tài khoản
- **Là gì:** khung ứng dụng React + Vite + Express, đăng nhập Google OAuth, khung sách `BookShell`, menu, trang Tài khoản, HUD tài nguyên, đồng bộ tiến trình `PUT /api/progress`.
- **Code chính:** `src/components/`, `src/pages/`, `src/hooks/useUser.jsx`, `server/routes/`, `server/index.js`.
- **Tài liệu:** Tổng quan [OVW-COWDI-v1.0](OVW-COWDI-v1.0.md) · Yêu cầu [SRS-COWDI-v1.0.docx](../02-requirements/SRS-COWDI-v1.0.docx) · Thiết kế [SDD-COWDI-v1.0.docx](../04-design/SDD-COWDI-v1.0.docx), [WRD-COWDI-v1.0](../04-design/WRD-COWDI-v1.0.md) · Quy chuẩn [STD-CODING-v1.0](../05-implementation/STD-CODING-v1.0.md) · Rà lỗi [GDE-SYSTEM-AUDIT-BUGS-v1.0](../05-implementation/GDE-SYSTEM-AUDIT-BUGS-v1.0.md) · SEO [RPT-SEO-2026-09](../08-reports/RPT-SEO-2026-09.md)

<a id="ft-02"></a>
### FT-02 · PATH — Lộ trình học, 3 nhóm người học & kiểm tra đầu vào
- **Là gì:** chia người học thành Mới học / Trung bình / Luyện thi; GroupPicker; bài test `/placement`; bản đồ lộ trình; luật thưởng Gem theo unit.
- **Code chính:** `src/data/config/groups.js`, `src/data/config/units.js`, `src/data/path.js`, `src/features/placement/`, `src/pages/LearningPathPage.jsx`, `scripts/run-learning-groups-migration.js`.
- **Tài liệu:** Yêu cầu [SRS-LESSON-3-LEVELS-v1.0](../02-requirements/SRS-LESSON-3-LEVELS-v1.0.md) · Thiết kế [SDD-LEARNING-GROUPS-v2.0](../04-design/SDD-LEARNING-GROUPS-v2.0.md) · Kế hoạch [SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0](../01-project-management/SPMP-UPGRADE-CONTENT-LEARNING-GROUPS-v1.0.md)

<a id="ft-03"></a>
### FT-03 · LESSON — Bài học, nội dung & ôn tập
- **Là gì:** 221 bài học (Starter, Trung bình, IELTS, TOEIC, B1, B2); chuẩn nội dung v2; trang Ôn tập & Mini game.
- **Code chính:** `src/data/lessons/`, `src/features/lesson/`, `src/data/quiz/`, `scripts/validate-lessons.mjs`.
- **Tài liệu:** Yêu cầu [SRS-LESSON-3-LEVELS-v1.0](../02-requirements/SRS-LESSON-3-LEVELS-v1.0.md) · Quy chuẩn [STD-LESSON-CONTENT-v1.0](../05-implementation/content/STD-LESSON-CONTENT-v1.0.md) · Đối chiếu UI [GDE-LESSON-UI-MAPPING](../05-implementation/content/GDE-LESSON-UI-MAPPING.md) · Giao AI soạn bài [PROMPT-LESSON-CONTENT](../05-implementation/content/PROMPT-LESSON-CONTENT.md) · Duyệt bài [CHK-LESSON-REVIEW](../05-implementation/content/CHK-LESSON-REVIEW.md) · Mẫu [content/README](../05-implementation/content/README.md) · Báo cáo [RPT-LESSON-CONTENT-2026-11-24](../06-verification-validation/RPT-LESSON-CONTENT-2026-11-24.md) · Tham khảo [REF-BRAIN-MEMORY](../09-references/REF-BRAIN-MEMORY.md) · Cũ: [SDD-XP-REDESIGN-v1.0](../04-design/SDD-XP-REDESIGN-v1.0.md), [RPT-SCORING-2026-04-23](../06-verification-validation/RPT-SCORING-2026-04-23.md)

<a id="ft-04"></a>
### FT-04 · QUESTION — Chất lượng ngân hàng câu hỏi
- **Là gì:** 5 luật cứng + 14 mã kiểm tra tự động cho câu trắc nghiệm; chặn build nếu có lỗi cứng.
- **Code chính:** `shared/question-rules.js`, `scripts/validate-lessons.mjs --questions`.
- **Tài liệu:** Quy chuẩn [STD-QUESTION-QUALITY-v1.0](../05-implementation/content/STD-QUESTION-QUALITY-v1.0.md) · Giao AI rà soát [PROMPT-QUESTION-QA](../05-implementation/content/PROMPT-QUESTION-QA.md) · Báo cáo [RPT-QUESTION-AUDIT-2026-11-26](../06-verification-validation/RPT-QUESTION-AUDIT-2026-11-26.md)

<a id="ft-05"></a>
### FT-05 · SCREEN — Hệ thống Màn học
- **Là gì:** mỗi bài học chơi thành 6 màn; 8 màn T (sách) + 11 màn F (trò chơi); luật trộn theo nhóm; sao ★ & Sữa; trang admin `/admin/screens`; thống kê ẩn danh.
- **Code chính:** `src/features/lesson/screens/`, `src/data/config/screens.js`, `shared/lesson-stars.js`, `shared/screen-scenarios.js`, `src/admin/screens/`, `server/routes/screens.js`.
- **Tài liệu:** Thiết kế [SDD-SCREEN-SYSTEM-v1.0](../04-design/SDD-SCREEN-SYSTEM-v1.0.md) · Gói giao việc 4 đợt [screen-system/README](../05-implementation/screen-system/README.md) (`PROMPT-SCREEN-SYSTEM-PHASE1..4`) · Khảo sát [RPT-SCREEN-SYSTEM-SURVEY](../05-implementation/RPT-SCREEN-SYSTEM-SURVEY.md) · Kế hoạch [TASK-SCREEN-SYSTEM](../05-implementation/TASK-SCREEN-SYSTEM.md) · Báo cáo [RPT-SCREEN-COVERAGE-2026-11-27](../06-verification-validation/RPT-SCREEN-COVERAGE-2026-11-27.md), [RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28](../06-verification-validation/RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md)

<a id="ft-06"></a>
### FT-06 · STORY — Kịch bản dẫn nhập & cốt truyện
- **Là gì:** lời dẫn & hội thoại Mở ải (`lesson.story`), Boss vùng, dàn NPC quản lý động (`npc_cast`, `/admin/npc`), Mùa 2 trọn 10 tập (`int-u1 → int-u10`, 39 bài), cơ chế dự phòng khi bài chưa có story.
- **Code chính:** `src/features/lesson/story/`, `shared/story-season2.js`, `shared/story-defaults.js`, `shared/regions.js`, `shared/human-cast.js`, `server/routes/npcCast.js`, `src/admin/npc/NpcCastPage.jsx`, `scripts/validate-levels.mjs`.
- **Tài liệu:** Thiết kế [SDD-STORY-S2-INTRO-v2.0](../04-design/SDD-STORY-S2-INTRO-v2.0.md) (thay [U1-U3 v1.0](../04-design/SDD-STORY-S2-INTRO-U1-U3-v1.0.md)) · Giọng văn & NPC [STD-STORY-VOICE-v1.1](../05-implementation/content/STD-STORY-VOICE-v1.1.md), [STD-STORY-WRITING-STYLE-v1.0](../05-implementation/content/STD-STORY-WRITING-STYLE-v1.0.md) · Giao AI [PROMPT-STORY-VOICE-NPC-v1.0](../05-implementation/screen-system/PROMPT-STORY-VOICE-NPC-v1.0.md), [PROMPT-STORY-S2-INTRO](../05-implementation/screen-system/PROMPT-STORY-S2-INTRO.md), [PROMPT-STORY-FALLBACK](../05-implementation/screen-system/PROMPT-STORY-FALLBACK.md) · Kế hoạch [TASK-STORY-INTRO-S2](../05-implementation/TASK-STORY-INTRO-S2.md) · Ảnh cần vẽ [CHK-STORY-S2-IMAGES](../05-implementation/art/CHK-STORY-S2-IMAGES.md)

<a id="ft-07"></a>
### FT-07 · FLASHCARD — Flashcard & từ vựng
- **Là gì:** thẻ từ tự đọc khi chuyển thẻ, loa trên thẻ, điểm nhớ từng từ đồng bộ server (`user_progress.word_progress`).
- **Code chính:** `src/features/vocab/` (gồm `wordProgress.js`), `src/utils/speech.js`, `scripts/run-word-progress-migration.js`.
- **Tài liệu:** Thiết kế [SDD-FLASHCARD-AUDIO-UX-v1.4](../04-design/SDD-FLASHCARD-AUDIO-UX-v1.4.md) · Khảo sát [RPT-FLASHCARD-SURVEY](../05-implementation/RPT-FLASHCARD-SURVEY.md) · Kế hoạch [TASK-FLASHCARD-v1.4](../05-implementation/TASK-FLASHCARD-v1.4.md) · Hệ thống từ vựng [GDE-VOCABULARY-v1.0](../05-implementation/GDE-VOCABULARY-v1.0.md) · Ảnh AI cho flashcard [GDE-ART-FLASHCARD-AI-IMAGES-v1.0](../05-implementation/art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md)
- **Lưu ý nhật ký:** Flashcard v1.4 được gộp bằng 1 commit lớn (`74535c1`) nên CHG chỉ có ít dòng — chi tiết xem TASK-FLASHCARD.

<a id="ft-08"></a>
### FT-08 · PET — Pet, ảnh, chuyển động & Pet Director
- **Là gì:** 23 loài × 5 cấp; Pet Motion (cắt bộ phận, tạo động tác trong `/admin/pet-motion`); Quản lý Pet (thêm/sửa/upload); Pet Director (pet phản ứng theo việc học, `PetStage`).
- **Code chính:** `src/data/pets.js`, `src/pet-rig/`, `src/pet-director/`, `src/admin/`, `tools/`.
- **Tài liệu:** Game design [SDD-GAME-PET-v1.0](../04-design/SDD-GAME-PET-v1.0.md) · Tương tác [SDD-PET-INTERACTION-v1.0](../04-design/SDD-PET-INTERACTION-v1.0.md) · Chuyển động [SDD-PET-MOTION](../04-design/SDD-PET-MOTION.md) · Quản lý [SDD-PET-MANAGEMENT-v1.0](../04-design/SDD-PET-MANAGEMENT-v1.0.md) · Director [SDD-PET-DIRECTOR-v1.1](../04-design/SDD-PET-DIRECTOR-v1.1.md), [RPT-PET-DIRECTOR-SURVEY](../05-implementation/RPT-PET-DIRECTOR-SURVEY.md), [TASK-PET-DIRECTOR](../05-implementation/TASK-PET-DIRECTOR.md) · Hướng dẫn admin [GDE-PET-MOTION-ADMIN](../05-implementation/GDE-PET-MOTION-ADMIN.md) · Ảnh pet [GDE-PET-IMAGES-v1.0](../05-implementation/GDE-PET-IMAGES-v1.0.md)

<a id="ft-09"></a>
### FT-09 · ECONOMY — Kinh tế
- **Là gì:** ví 4 loại qua sổ cái (`wallet_ledger`), bỏ Coins, cửa hàng Giữ nhịp, streak server, đồ trang trí, tiến hoá pet, hệ tương khắc.
- **Code chính:** `shared/game-config.js`, `shared/battle-engine.js`, `shared/cosmetics-data.js`, `server/utils/wallet.js`, `server/routes/shop.js`, `src/pages/ShopPage.jsx`.
- **Tài liệu:** **Nguồn sự thật** [SDD-ECONOMY-BATTLE-v2.1](../04-design/SDD-ECONOMY-BATTLE-v2.1.md) + quyết định `D1–D17` trong [TASK.md](../../TASK.md) · Quy trình 9 giai đoạn [PROC-ECONOMY-V2-ROLLOUT](../01-project-management/PROC-ECONOMY-V2-ROLLOUT.md) · Giao AI [PROMPT-ECONOMY-V2-CLAUDE-CODE](../01-project-management/PROMPT-ECONOMY-V2-CLAUDE-CODE.md) · Bộ đề xuất [economy-v2/](../04-design/economy-v2/README.md) (cửa hàng, trang trí, kiếm tiền, tương khắc) · Thuật ngữ [GLO-ECONOMY-BATTLE-VI-EN](GLO-ECONOMY-BATTLE-VI-EN.md) · Mô phỏng [RPT-ECONOMY-BALANCE-SIM-2026-11-23](../06-verification-validation/balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md) · Phát hành [RN-v2.1-2026-11-24](../07-deployment-operations/RN-v2.1-2026-11-24.md) · Cũ: [SPMP-ECONOMY-PET-v1.0](../01-project-management/SPMP-ECONOMY-PET-v1.0.md)

<a id="ft-10"></a>
### FT-10 · ARENA — Đấu trường & Duel
- **Là gì:** Đấu trường PvP: vé đấu, LP 6 bậc, ghép cặp 15s + ưu tiên Bản sao số bạn bè + Ghost Bot, phòng đấu real-time, đấu Bản sao số từ danh sách bạn, thưởng Sữa, rương tuần, kỹ năng pet tự kích hoạt.
- **Code chính:** `server/routes/arena.js`, `server/utils/arena-manager.js`, `server/utils/arena-match-service.js`, `server/realtime/`, `src/features/duel/`, `src/pages/DuelPage.jsx`, `src/styles/arena.css`.
- **Tài liệu:** Yêu cầu [SRS-ARENA-PVP-RULES-v1.0](../02-requirements/SRS-ARENA-PVP-RULES-v1.0.md) · Quy trình [PROC-ARENA-PVP-WORKFLOW-v1.0](../02-requirements/PROC-ARENA-PVP-WORKFLOW-v1.0.md), [PROC-ARENA-MATCHMAKING-v1.1](../02-requirements/PROC-ARENA-MATCHMAKING-v1.1.md) · Đề xuất thưởng [SDD-ARENA-REWARDS-v2.0](../04-design/economy-v2/SDD-ARENA-REWARDS-v2.0.md) · Kế hoạch [TASK.md §GĐ5](../../TASK.md) · Cũ: [SDD-DUEL-BATTLE-v1.0](../04-design/SDD-DUEL-BATTLE-v1.0.md)

<a id="ft-11"></a>
### FT-11 · GACHA — Gacha & quay pet
- **Là gì:** RNG server, tỉ lệ công khai, lịch sử 100 lượt, quay pet khởi đầu cho người được mời; sắp tới: vé 50 Gem, banner 3 tuần, thẻ tặng pet.
- **Tài liệu:** Thiết kế [SDD-GACHA-v2.1](../04-design/economy-v2/SDD-GACHA-v2.1.md) · Thưởng mời bạn & vé [SDD-GACHA-REFERRAL-TICKET-v0.3](../04-design/economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md) · Kế hoạch [TASK.md §GĐ6–GĐ7](../../TASK.md)

<a id="ft-12"></a>
### FT-12 · FRIENDS — Bạn bè, mời bạn & chia sẻ
- **Là gì:** link mời có ảnh OG riêng `/i/:code`, QR, chống gian lận, thưởng mời bạn, kết bạn, tìm theo email, quét QR, thăm pet, bạn trên lộ trình.
- **Code chính:** `shared/friends.js`, `server/utils/friends-manager.js`, `server/utils/invite-rewards.js`, `server/utils/invite-claims.js` (mã mời cá nhân, `invite_claims`, tài khoản mới), `server/routes/starter.js` (pet khởi đầu), `src/pages/InvitePage.jsx`, `src/pages/FriendsPage.jsx`.
- **Tài liệu:** Yêu cầu [SRS-FRIENDS-v1.1](../02-requirements/SRS-FRIENDS-v1.1.md) · Khảo sát [RPT-FRIENDS-SURVEY](../05-implementation/RPT-FRIENDS-SURVEY.md) · Kế hoạch [TASK-FRIENDS](../05-implementation/TASK-FRIENDS.md) · Thiết kế cũ [SDD-INVITE-v1.0](../04-design/SDD-INVITE-v1.0.md), [SDD-SHARE-v1.0](../04-design/SDD-SHARE-v1.0.md) · Chiến lược [STRAT-GROWTH-v1.0](../01-project-management/STRAT-GROWTH-v1.0.md), [STRAT-SHARE-TACTICS-v1.0](../01-project-management/STRAT-SHARE-TACTICS-v1.0.md) · Tham khảo [REF-FRIENDS-REFERRAL-PLAN-v0.1](../04-design/economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md) · Sửa luồng mời 2026-11-29 [PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0](../05-implementation/PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md), [RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29](../06-verification-validation/RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md)

<a id="ft-13"></a>
### FT-13 · ART — Mỹ thuật, icon & ảnh minh hoạ
- **Là gì:** Art Bible v1.1 (flat vector, nét đen, bảng màu 55 token), bộ icon thay emoji, ảnh card ôn tập, ảnh còn thiếu.
- **Tài liệu:** Quy chuẩn [STD-ART-STYLE-v1.1](../05-implementation/art/STD-ART-STYLE-v1.1.md) · Cách dùng [GDE-ART-WORKFLOW-v1.1](../05-implementation/art/GDE-ART-WORKFLOW-v1.1.md) · Kiểm tra [CHK-ART-UI-AUDIT](../05-implementation/art/CHK-ART-UI-AUDIT.md) · Prompt vẽ [PROMPT-ART-BATCH-P1](../05-implementation/art/PROMPT-ART-BATCH-P1.md), [PROMPT-ART-BLOCKS](../05-implementation/art/prompts/PROMPT-ART-BLOCKS.md) · Danh mục [REG-IMAGE-CATALOG](../05-implementation/REG-IMAGE-CATALOG.md), [REG-UI-ICONS](../05-implementation/REG-UI-ICONS.md), [REG-PRACTICE-CARD-ARTWORK](../05-implementation/REG-PRACTICE-CARD-ARTWORK.md)

<a id="ft-14"></a>
### FT-14 · OPS — Build, cơ sở dữ liệu, deploy & PWA
- **Là gì:** build Vite, PWA, MySQL 5.6+ (luật RK-005), đóng gói `deploy.zip`, deploy aaPanel, push notification.
- **Code chính:** `vite.config*.js`, `deploy.ps1`, `nginx-spa.conf`, `server/db/`, `scripts/run-*-migration.js`.
- **Tài liệu:** Cấu hình & phát hành [SCMP-COWDI-v1.0](../01-project-management/SCMP-COWDI-v1.0.md) · Cài đặt [GDE-SETUP-v1.0](../05-implementation/GDE-SETUP-v1.0.md) · Build [GDE-BUILD-v1.0](../05-implementation/GDE-BUILD-v1.0.md) · PWA [GDE-PWA-v1.0](../05-implementation/GDE-PWA-v1.0.md) · Deploy [GDE-DEPLOY-PRODUCTION-v1.0](../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md), [GDE-DEPLOY-PUSH-v1.0](../07-deployment-operations/GDE-DEPLOY-PUSH-v1.0.md) · Dữ liệu [ERD-COWDI-v3.1](../04-design/ERD-COWDI-v3.1.md) · [draw.io](../04-design/ERD-COWDI-v3.1.drawio) (Review) · [PROMPT nâng cấp v3.1](../05-implementation/PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md) · Kiểm thử [STP-COWDI-v1.0](../06-verification-validation/STP-COWDI-v1.0.md) · Bảo mật [RPT-SECURITY-2026-09](../03-architecture/RPT-SECURITY-2026-09.md)

<a id="ft-15"></a>
### FT-15 · DOCS — Tài liệu & quản trị dự án
- **Tài liệu:** Quy tắc [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) · Người mới [GDE-ONBOARDING-NEW-MEMBER](GDE-ONBOARDING-NEW-MEMBER.md) · Danh mục [REG-DOCUMENTS](REG-DOCUMENTS.md) · Viết tắt [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md) · Tiến độ [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) · Nhật ký [changelog/](../01-project-management/changelog/CHG-INDEX.md) · Truy vết [RTM-COWDI](../02-requirements/RTM-COWDI.md) · Biểu mẫu [templates/](../templates/README.md)

---

## 3. Thêm chức năng mới
1. Thêm 1 dòng vào bảng §1 với ID kế tiếp (`FT-16`…) và mã file tiếng Anh viết hoa, ngắn, 1 từ nếu được.
2. Thêm hồ sơ ở §2 (Là gì · Code chính · Tài liệu).
3. Thêm chức năng vào mảng `FEATURES` và `SCOPE` trong `scripts/docs/gen-feature-changelog.mjs`, thêm mã vào [GLO-ABBREVIATIONS §2](GLO-ABBREVIATIONS.md).
4. Chạy `npm run docs:changelog` để tạo `CHG-<MÃ>.md`.

## Lịch sử sửa đổi
| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| sống | 2026-11-28 | Sonny + Claude Code | Tạo mới 15 chức năng `FT-01..FT-15` từ hiện trạng code, tài liệu và 273 commit |
