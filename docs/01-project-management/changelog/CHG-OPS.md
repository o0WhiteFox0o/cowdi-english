# CHG-OPS — Nhật ký thay đổi: Build, cơ sở dữ liệu, deploy & PWA

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-14` · `OPS` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-14](../../00-general/REG-FEATURES.md#ft-14) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-30 | Sonny + Antigravity | Ban hành ERD v3.1 (Review, 12 chức năng × 4 bản, 51 trang) thay ERD v2.2; lưu trữ v2.2 vào `_archive/superseded/`; bổ sung `DEC-10..16` và `RK-013..16` | [ERD-COWDI-v3.1](../../04-design/ERD-COWDI-v3.1.md) · [PROMPT](../../05-implementation/PROMPT-OPS-ERD-V3-UPGRADE-v1.0.md) |
| 2026-11-28 | Sonny | Đóng gói lại `deploy.zip` nhiều lần trong ngày cho StageIntro, mobile speech, học tiếp màn dở | `06c4b4e`, `b30cac7`, `e9f6e7c` |
| 2026-11-27 | Trần Trọng Phúc | Tương thích MySQL 5.5/5.6 cho `arena_profiles`; PWA fallback `index.html` | `f24d43b`, `d5ed60e` |
| 2026-11-24 | Sonny | Migration Kinh tế v2 chạy trên production; vá MySQL < 5.6.5 (RK-005); `deploy.ps1` chuẩn POSIX | `e3f3c36`, [GDE-DEPLOY-PRODUCTION](../../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md) |
| 2026-04-27 | Sonny | PWA bản đầu | `5c02d5b`, [GDE-PWA](../../05-implementation/GDE-PWA-v1.0.md) |
| 2026-03-16 | Sonny | Deploy lần đầu lên `cowdi.net` | `4ea0ae4` |
| Kế tiếp | — | Cron sao lưu hằng ngày `server/storage/` + DB (RK-006) | — |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **31** · Từ **2026-03-15** đến **2026-12-03** · Người đóng góp: Sonny (27), Trần Trọng Phúc (4)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-03 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with Vietnamese voice fix (+verify-deploy.mjs) | `2310dbc` |
| 2026-12-03 | Sonny | Sửa lỗi | ship scripts/verify-deploy.mjs in deploy.zip and run it from site root | `1b7514d` |
| 2026-12-03 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with unified speak() (PR-A0 + PR-A2a) | `d52e12c` |
| 2026-12-03 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with Boss fix & STD-STORY-VOICE v2.0 | `1f51672` |
| 2026-12-01 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with Cowdi Dict sync & privacy page | `0cc111f` |
| 2026-11-30 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with Gacha pity/10-pull, Arena Socket.IO & Story/NPC | `ddc5b55` |
| 2026-11-30 | Sonny | Tài liệu | ERD v3.1 thay v2.2 — 12 chức năng × 4 bản, đăng ký tài liệu & rủi ro | `a13528f` |
| 2026-11-30 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip for story voice v1.1 + npc_cast | `5664dfc` |
| 2026-11-29 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip for invite starter fix | `2a0971b` |
| 2026-11-29 | Trần Trọng Phúc | Sửa lỗi | handle disconnect/unauthorized toast, add useRealtimeDegraded & socket.io deploy check | `dc61daa` |
| 2026-11-28 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip for beginner screens fix | `71ec345` |
| 2026-11-28 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with session resume, map/summary UI fixes & art prompt docs | `e9f6e7c` |
| 2026-11-28 | Sonny | Bảo trì | rebuild dist-prod & deploy.zip with mobile speech/reading fix | `b30cac7` |
| 2026-11-28 | Sonny | Bảo trì | update deploy.zip (746 files, 50.86 MB) | `4bc0f75` |
| 2026-11-28 | Sonny | Bảo trì | build dist-prod and package deploy.zip for StageIntro & lesson.story v2 | `06c4b4e` |
| 2026-11-28 | Sonny | Sửa lỗi | avoid 404 probes for undrawn region images, link 6 room bg images & rebuild deploy.zip | `338a9b7` |
| 2026-11-27 | Trần Trọng Phúc | Sửa lỗi | add precached index.html fallback for SPA navigation routes | `d5ed60e` |
| 2026-11-27 | Trần Trọng Phúc | Sửa lỗi | support MySQL 5.5/5.6 single CURRENT_TIMESTAMP column in arena_profiles | `f24d43b` |
| 2026-11-26 | Sonny | Bảo trì | remove unused duplicate src/data/quiz-bank-extra.js | `c10fd5d` |
| 2026-11-24 | Sonny | Bảo trì | restore Node 22 compatible test globs in package.json | `0220ea6` |
| 2026-11-24 | Trần Trọng Phúc | Bảo trì | ensure cross-platform test glob compatibility without shell quote issues | `17dda32` |
| 2026-11-24 | Sonny | Sửa lỗi | allow single TIMESTAMP default for MySQL 5.5/5.6 in streak migration and add scripts/package.json | `e3f3c36` |
| 2026-11-24 | Sonny | Sửa lỗi | guard optional available_xp and checkpoint_scores columns in run-v2-migration | `ea9903b` |
| 2026-11-24 | Sonny | Sửa lỗi | ensure MySQL 5.6 compatibility for v2 migrations and cross-platform test glob | `d57f593` |
| 2026-11-24 | Sonny | Sửa lỗi | use LONGTEXT instead of JSON in migrate-pet-motion.sql for MySQL 5.6 compatibility | `a8c9860` |
| 2026-11-24 | Sonny | Bảo trì | exclude raw seed pets from PWA precache and support production seed path | `4d676cd` |
| 2026-04-28 | Sonny | — | điều chỉnh hiệu năng. | `2d46c2e` |
| 2026-04-27 | Sonny | — | upload PWA | `5c02d5b` |
| 2026-03-17 | Sonny | — | fix lỗi server | `08ee8c8` |
| 2026-03-16 | Sonny | — | deploy cowdi.net | `4ea0ae4` |
| 2026-03-15 | Sonny | — | deployhost | `d47ea10` |
<!-- AUTO:END -->
