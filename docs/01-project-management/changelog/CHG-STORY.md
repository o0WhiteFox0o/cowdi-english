# CHG-STORY — Nhật ký thay đổi: Kịch bản dẫn nhập & cốt truyện

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-06` · `STORY` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-06](../../00-general/REG-FEATURES.md#ft-06) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-28 | Sonny | `lesson.story` là nguồn sự thật cho lời dẫn; ban hành chuẩn văn phong; cập nhật 12 bài + 3 bài golden | `373dcce`, [STD-STORY-WRITING-STYLE](../../05-implementation/content/STD-STORY-WRITING-STYLE-v1.0.md) |
| 2026-11-28 | Sonny | Thiết kế lại StageIntro (hero, lưới tuyến 2 dòng, thanh Boss); tách dữ liệu story/hội thoại/cảnh/boss vùng; TTS en-US | `f7c7841`, `0b22edd` |
| 2026-11-28 | Sonny | Nạp Kịch bản Mùa 2 (`int-u1 → int-u3`) và Story Fallback; hiện "Boss: Legendary <tên>" | `01200af`, `6cbbe61`, [SDD-STORY-S2-INTRO](../../04-design/SDD-STORY-S2-INTRO-U1-U3-v1.0.md) |
| Kế tiếp | — | UAT máy thật `int-u1..u3`; mỹ thuật bàn giao 9 ảnh ưu tiên (6 NPC + 3 nền vùng) | [CHK-STORY-S2-IMAGES](../../05-implementation/art/CHK-STORY-S2-IMAGES.md) |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **10** · Từ **2026-11-28** đến **2026-12-03** · Người đóng góp: Sonny (10)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-03 | Sonny | Sửa lỗi | pick a Vietnamese voice explicitly, skip vi when the device has none (V4/F2); hide StageIntro vi speaker; fix npm test glob | `f2ec843` |
| 2026-11-30 | Sonny | Kiểm thử | read int-u1..u3 story from SEASON2_LESSONS in screen-system-p3 test | `ab0e286` |
| 2026-11-30 | Sonny | Tài liệu | cập nhật chuẩn giọng văn Mùa 2 v1.1, kịch bản v2.0, ERD v2.2 và sổ đăng ký | `d52e72e` |
| 2026-11-30 | Sonny | Tính năng | giọng văn Mùa 2 v1.1 + dàn NPC quản lý động (npc_cast) | `1e7a407` |
| 2026-11-28 | Sonny | Sửa lỗi | render real Legendary pet from storyBoss.pet_id with true element & non-blocking mist | `96c2646` |
| 2026-11-28 | Sonny | Tính năng + Tài liệu | use lesson.story as source of truth, add project style guide & update 12 lessons + 3 golden templates | `373dcce` |
| 2026-11-28 | Sonny | Sửa lỗi | separate story/dialogue/scene/region-boss data, en-US TTS, stable shuffle & validate:levels | `0b22edd` |
| 2026-11-28 | Sonny | Tính năng | redesign StageIntro hero, 2-line route grid, boss bar & yellow CTA (U1-U8) | `f7c7841` |
| 2026-11-28 | Sonny | Sửa lỗi | show Boss: Legendary <name> on RouteHeader and F06FogBoss | `6cbbe61` |
| 2026-11-28 | Sonny | — | update Story | `01200af` |
<!-- AUTO:END -->
