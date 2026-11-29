# CHG-SCREEN — Nhật ký thay đổi: Hệ thống Màn học (màn T/F, trộn 6 màn)

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-05` · `SCREEN` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-05](../../00-general/REG-FEATURES.md#ft-05) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-28 | Sonny + Antigravity | Sửa màn Mới học Starter (`P0/P1`, `D1–D7`, Focus mode, nav 1 tab, đưa 12 bài S1–S3 vào 6 màn F), khôi phục Boss `F-06` nguyên bản + sửa hiện đúng Pet Legendary & hệ nguyên tố, vá lỗi treo cuối màn `F-08` + popup hoàn thành, chạy E2E Chrome thật **12/12 PASS** | `5bb8756`, `0187025`, `96c2646`, `2569604`, [RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28](../../06-verification-validation/RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md) |
| 2026-11-28 | Sonny | Lưu tiến trình 6 màn để học tiếp đúng màn đang dở; sửa mic/TTS trên điện thoại (F-04, F-10, T-06, F-05) | `6d26243`, `7569da9` |
| 2026-11-28 | Sonny | **Go-Live**: bật `screenSystemV1` mặc định cho toàn bộ người dùng (giữ công tắc tắt khẩn cấp) | `21fd56b` |
| 2026-11-28 | Sonny | Đợt 4a + 4b: đủ 11/11 màn F (F-02, F-04, F-05, F-07, F-10, F-11), thống kê ẩn danh, schema v1.1 | `3002163`, `0afddee`, gộp `1cbc9fb`, `285ba12` |
| 2026-11-27 | Sonny | Đợt 3: 5 màn F đầu, sao ★ & Sữa (Q13), Khách quen, Kho dẫn nhập, zero-scroll 360×640 | `57f2c04`, `27c84ff` |
| 2026-11-27 | Sonny | Đợt 1 (registry, bộ trộn 6 màn, màn T-01..T-08) + Đợt 2 (API cấu hình, `/admin/screens` 6 tab) | `597d303`, `d356bed` |
| 2026-11-27 | Sonny | Nhận gói đặc tả 4 đợt, khảo sát Bước 0, lập kế hoạch | `ecbfbcd`, [SDD-SCREEN-SYSTEM](../../04-design/SDD-SCREEN-SYSTEM-v1.0.md), [TASK-SCREEN-SYSTEM](../../05-implementation/TASK-SCREEN-SYSTEM.md) |
| Kế tiếp | — | Đợt 4c: chạy thật ≥ 2 tuần rồi tinh chỉnh trọng số theo thống kê | — |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **22** · Từ **2026-11-27** đến **2026-11-28** · Người đóng góp: Sonny (22)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-28 | Sonny | Tài liệu | add beginner screens & E2E report and sync docs registries & changelogs | `543ac5f` |
| 2026-11-28 | Sonny | Sửa lỗi | fix end-of-screen freeze, clarify pass goal with completion modal, and rebuild deploy.zip | `2569604` |
| 2026-11-28 | Sonny | Sửa lỗi | fix checkpoint, pattern-fill, focus mode and bring picture lessons into friendly screens | `5bb8756` |
| 2026-11-28 | Sonny | Sửa lỗi | persist 6-screen progress in localStorage to resume at current screen + retry current screen | `6d26243` |
| 2026-11-28 | Sonny | Sửa lỗi | add onend interim scoring, TTS/mic watchdogs & stop controls across F-04/F-10/T-06/F-05/Practice/Vocab | `7569da9` |
| 2026-11-28 | Sonny | Tính năng | arena battlefield in F-06, fix white-on-white btn & 404 region art, 5-format placement test | `e6cdb04` |
| 2026-11-28 | Sonny | Sửa lỗi | declare region before resolveLessonStory useMemo (TDZ crash) & rebuild deploy.zip | `a1c11ea` |
| 2026-11-28 | Sonny | Tính năng | manual pace & example audio button on F-01, left pet guidance on landscape | `bd1cdab` |
| 2026-11-28 | Sonny | Tính năng | enable screenSystemV1 by default for public rollout and add go-live script | `21fd56b` |
| 2026-11-28 | Sonny | — | Update quan ly sceen | `d7c5302` |
| 2026-11-28 | Sonny | Tài liệu | sync WS-11 progress, decisions and Phase 3-4b milestones on main | `572e2da` |
| 2026-11-28 | Sonny | Tính năng | implement phase 4b (F-07, F-10, F-11, schema v1.1 & int-u1..u3 data) | `0afddee` |
| 2026-11-28 | Sonny | Tính năng | implement phase 4a (F-02, F-04, F-05, scenarios & anonymous stats) | `3002163` |
| 2026-11-28 | Sonny | Sửa lỗi | container-query zero-scroll 360x640, popup confirmations, rename F-03 | `27c84ff` |
| 2026-11-28 | Sonny | Sửa lỗi | use users.display_name in screen-config-manager and sync isAdmin via /api/me | `ec426bf` |
| 2026-11-27 | Sonny | Tính năng | implement Phase 3 friendly screens, stars Q13, guest words, skillsHit & intros | `57f2c04` |
| 2026-11-27 | Sonny | Bảo trì | sync Phase 2 merge docs and fix MatrixTab unit.lessons lookup for Phase 3 prep | `d9c0ac7` |
| 2026-11-27 | Sonny | Sửa lỗi | match T-08 wrong-answer grammar tip to current sentence's grammarIndex | `fde24bd` |
| 2026-11-27 | Sonny | Tính năng | implement Phase 2 server config APIs, ScreenConfigProvider and /admin/screens (6 tabs) | `d356bed` |
| 2026-11-27 | Sonny | Tái cấu trúc | reuse existing BookShell, PetStage (.pd-lesson-layout) and tab card layouts in ScreenHost & T-01..T-08 | `4740bad` |
| 2026-11-27 | Sonny | Tính năng | implement Phase 1 registry, 6-screen mixer, 7 Focus screens (T-01..T-08), GrammarSheet and sync | `597d303` |
| 2026-11-27 | Sonny | Tài liệu | import 4-phase Screen System specs, survey and task plan | `ecbfbcd` |
<!-- AUTO:END -->
