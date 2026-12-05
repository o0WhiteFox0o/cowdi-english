# CHG-FLASHCARD — Nhật ký thay đổi: Flashcard & từ vựng

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-07` · `FLASHCARD` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-07](../../00-general/REG-FEATURES.md#ft-07) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-27 | Sonny | Gộp Flashcard v1.4 vào `main` (224/224 test), đóng gói deploy | `74535c1` |
| 2026-11-26 | Sonny | **Flashcard v1.4** (PR A–C): tự đọc khi chuyển thẻ, loa trên thẻ, điểm nhớ từng từ đồng bộ server (`DEC-09`) | [SDD-FLASHCARD-AUDIO-UX-v1.4](../../04-design/SDD-FLASHCARD-AUDIO-UX-v1.4.md), [TASK-FLASHCARD-v1.4](../../05-implementation/TASK-FLASHCARD-v1.4.md) |
| 2026-05-09 | Sonny | Tự đọc từ vựng (auto read) bản đầu | `eb49023` |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **20** · Từ **2026-05-09** đến **2026-12-05** · Người đóng góp: Sonny (11), Claude (9)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-05 | Claude | Nội dung | love.js — Jealous meaning covers both ghen tị and ghen tuông (E12) | `816c4d7` |
| 2026-12-05 | Claude | Nội dung | rewrite public-places.js examples (459), Bar/Pub adult lines per E18; DONE_FILES=[] — all 13 vocab files now checked | `9e113d0` |
| 2026-12-05 | Claude | Nội dung | rewrite numbers.js examples per STD-HUMAN-VOICE (462 examples), fix meanings Score, Interval, Few | `addea1b` |
| 2026-12-05 | Claude | Nội dung | rewrite countries.js examples per STD-HUMAN-VOICE E15 (453 examples, capital-city template cut 44→8), fix meanings North Korea, Chinese, Iceland | `b8c35d4` |
| 2026-12-05 | Claude | Nội dung | nature.js — keep proper noun Arctic mid-sentence (V2) | `1db8c76` |
| 2026-12-05 | Claude | Nội dung | rewrite nature.js examples per STD-HUMAN-VOICE (465 examples), fix meanings Solar, Lunar | `486b9ee` |
| 2026-12-05 | Claude | Nội dung | rewrite animals.js examples per STD-HUMAN-VOICE (462 examples), fix meanings Heron, Cub, Trout | `259574f` |
| 2026-12-05 | Claude | Nội dung | rewrite love.js examples per STD-HUMAN-VOICE E1-E18 (456 examples), fix 5 meanings (Widower, Honey, Baby, Flirty, Soulmates) | `1422db8` |
| 2026-12-05 | Claude | Kiểm thử | fix R4 shared-meaning false positive, mark S18/S19/S22 todo, add batch-2 files to DONE_FILES | `5111d68` |
| 2026-12-05 | Sonny | — | # GEMINI-VOCAB-CONTENT-RATING v1.0: Gắn nhãn độ tuổi cho từ vựng | `57922b6` |
| 2026-12-05 | Sonny | Kiểm thử | adopt canonical story-human-voice.test.js with DONE_FILES=['human.js','sports.js','eating.js'] | `8ecb5d2` |
| 2026-12-05 | Sonny | Nội dung | Batch 2 — redo holidays.js & transportation.js + rewrite drinking.js & house.js (E1-E17, V1-V2 = 0) | `38649f7` |
| 2026-12-04 | Sonny | Nội dung | Batch 1 — rewrite holidays.js, transportation.js, eating.js (1,377 examples, E1-E14, V1-V2 = 0) | `cbd73ec` |
| 2026-12-04 | Sonny | Nội dung | E13-E14 naturalness & logic pass across human.js and sports.js | `e0f0d92` |
| 2026-12-04 | Sonny | Nội dung | rewrite all 465 examples in sports.js per STD-HUMAN-VOICE E1-E12 (V1-V2 = 0) | `a8b4df5` |
| 2026-12-04 | Sonny | Nội dung | apply E12 polysemy audit & Sonny's 5 fixes to human.js | `cbacb4e` |
| 2026-12-04 | Sonny | Nội dung | revise all 507 examples in human.js for E8-E10 (everyday speech, exact translation, consistent pronouns) | `1b2abe3` |
| 2026-12-04 | Sonny | Nội dung | rewrite all 507 examples in human.js per STD-HUMAN-VOICE E1-E7 (V1-V2 = 0) | `49fb29d` |
| 2026-11-26 | Sonny | Tính năng | implement Flashcard v1.4 audio UX, memory points, DB sync & targetWords | `74535c1` |
| 2026-05-09 | Sonny | — | update auto read | `eb49023` |
<!-- AUTO:END -->
