# CHG-PET — Nhật ký thay đổi: Pet: bộ sưu tập, hình ảnh, chuyển động, Pet Director

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-08` · `PET` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-08](../../00-general/REG-FEATURES.md#ft-08) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-26 | Sonny | Pet Director V2 GĐ 1–2: lõi điều phối, PetStage đồng hành cạnh bài học, 240+ câu thoại, gỡ `CowdiChat` | `6774126` → `5278843`, [SDD-PET-DIRECTOR-v1.1](../../04-design/SDD-PET-DIRECTOR-v1.1.md) |
| 2026-11-25 | Sonny | Sửa ảnh động 404 bằng hậu tố `/raw`; gợi ý cắt/vẽ lại sprite | `eb40fb3`, `95e8078` |
| 2026-11-24 | Sonny | **Pet Motion**: trình chỉnh động tác & rig, studio vẽ bộ phận, `PetAvatar` trên 6 trang; tab Xem trước; nâng cấp thành Quản lý Pet (CRUD + upload 5 ảnh) | `d02a77c`, `4d3dfc1`, `82356f1`, [SDD-PET-MOTION](../../04-design/SDD-PET-MOTION.md) |
| 2026-11-23 | Trần Trọng Phúc | Icon chỉ số chiến đấu & kỹ năng pet | `2435f90` |
| 2026-03 → 2026-05 | Sonny, Larry Ng | Hệ thống pet 15 loài, bổ sung ảnh các loài (Bamboo, Storm, Draco, Pumpkin, Foxie…) | `5d4b5df`, … |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **49** · Từ **2026-03-14** đến **2026-12-05** · Người đóng góp: Sonny (32), Larry Ng (16), Trần Trọng Phúc (1)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-05 | Sonny | Nội dung | update 26 pet lines per Sonny review (keep reviewed: false) | `cc8cb83` |
| 2026-12-05 | Sonny | — | Sổ tay từ (v3.0 + v3.2 + Addendum v3.3 — Ôn cùng pet) | `8014445` |
| 2026-11-26 | Sonny | Tài liệu | sync SDD v1.1.1, TASK-PET-DIRECTOR, LOG-PROGRESS, REG-DOCUMENTS, RTM and TASK.md | `4648d29` |
| 2026-11-26 | Sonny | Sửa lỗi | balance centered card layouts and span lesson step footer full-width | `5278843` |
| 2026-11-26 | Sonny | Sửa lỗi | move PetStage into V2 companion layout beside lesson content and remove redundant speak banner | `ae761cb` |
| 2026-11-25 | Sonny | Tính năng | add PathPet, migrate Home/Pet/Duel, add StudyPreviewTab toggle and remove CowdiChat legacy code (Package D) | `ee49eba` |
| 2026-11-25 | Sonny | Nội dung | add 240+ Cowdi lines for Phase 2 and neutralize common.js (Package E) | `7b25f65` |
| 2026-11-25 | Sonny | Tính năng | integrate PetStage in Lesson/PictureLesson/Practice and remove CowdiChat (Package C) | `c93e950` |
| 2026-11-25 | Sonny | Tính năng | add canvasBubble option and unified tap support for Pet Director (Package B) | `f7df4d7` |
| 2026-11-25 | Sonny | Tính năng | add pure JS core, LineDB starter, storage and unit tests (Package A) | `6774126` |
| 2026-11-25 | Sonny | Tài liệu | add SDD v1.1, survey report, plan and mockups | `edccdaf` |
| 2026-11-25 | Sonny | Tính năng | add one-click original/body sprite picker on Add Part bar | `95e8078` |
| 2026-11-25 | Sonny | Tính năng | fix API image 404 via /raw, add pet sprite cut/redraw suggestions & POSIX deploy.zip | `eb40fb3` |
| 2026-11-24 | Sonny | — | activePetId is not defined trên /pet | `1b0400b` |
| 2026-11-24 | Sonny | Tài liệu | add SDD-PET-MANAGEMENT-v1.0 and update pet & deploy guides | `d6f55e7` |
| 2026-11-24 | Sonny | Tính năng | upgrade /admin/pet-motion to Pet Management with CRUD and 5-stage upload | `82356f1` |
| 2026-11-24 | Sonny | Tính năng | add design-based image size specs and in-browser WebP optimizer | `a6e87a7` |
| 2026-11-24 | Sonny | Tính năng | add admin read-only study preview tab (5.8) | `4d3dfc1` |
| 2026-11-24 | Sonny | — | finish Pet motion | `4f42fd9` |
| 2026-11-24 | Sonny | Tính năng | integrate admin pet motion editor, approval workflow, studio part painter, and learner PetAvatar runtime | `d02a77c` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | add battle stat icons and skill icons from icon_pet for combat and base stats | `2435f90` |
| 2026-05-14 | Sonny | — | upload design pet | `fdc54ff` |
| 2026-05-14 | Sonny | — | update Pet-image-Guide | `71461ad` |
| 2026-05-13 | Sonny | — | upload pet | `60d55e4` |
| 2026-05-06 | Sonny | — | Pumpkin pet | `b5bef3e` |
| 2026-05-05 | Sonny | — | update Draco 512x512 px | `d5b48da` |
| 2026-05-05 | Sonny | — | Draco Pet | `b476e62` |
| 2026-04-23 | Larry Ng | — | Foxie | `ee91453` |
| 2026-04-23 | Larry Ng | — | ginseng_pingu | `89852ac` |
| 2026-04-23 | Larry Ng | — | update_image_size_pet | `0fbead1` |
| 2026-04-19 | Sonny | — | update storm pet | `32b31c5` |
| 2026-04-17 | Larry Ng | — | Update Storm image | `42ac431` |
| 2026-04-08 | Larry Ng | — | public Leafy image | `5d925b0` |
| 2026-04-08 | Larry Ng | — | public leo image | `152c18e` |
| 2026-04-08 | Larry Ng | — | Flippy_image | `a0dc2f2` |
| 2026-04-07 | Larry Ng | — | bamboo puplic | `9f7d356` |
| 2026-04-07 | Larry Ng | — | Delete dist-prod/assets/images/pets/Bamboo | `ba1208d` |
| 2026-04-07 | Larry Ng | — | Create Bamboo | `c3e287a` |
| 2026-04-07 | Larry Ng | — | Image_Bamboo | `4d9a4b0` |
| 2026-04-07 | Larry Ng | — | Delete Bamboo_Super.webp | `85241b8` |
| 2026-04-07 | Larry Ng | — | Delete Bamboo_Legendary.webp | `f0e01f8` |
| 2026-04-07 | Larry Ng | — | Delete Bamboo_Junior.webp | `4ce8cda` |
| 2026-04-07 | Larry Ng | — | Delete Bamboo_Egg.webp | `78a4430` |
| 2026-04-07 | Larry Ng | — | Delete Bamboo_Baby.webp | `a190ce6` |
| 2026-03-30 | Sonny | — | update Ginseng | `72b3090` |
| 2026-03-24 | Sonny | — | update pet | `9da4d70` |
| 2026-03-23 | Sonny | — | Add pet information | `4df2009` |
| 2026-03-19 | Sonny | — | upload pet | `d7be1a4` |
| 2026-03-14 | Sonny | Tính năng | Pet system - 15 pets, collection, shop, leaderboard, mini-games | `5d4b5df` |
<!-- AUTO:END -->
