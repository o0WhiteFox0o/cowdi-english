# CHG-LESSON — Nhật ký thay đổi: Bài học, nội dung & ôn tập

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-03` · `LESSON` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-03](../../00-general/REG-FEATURES.md#ft-03) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-26 | Sonny | Xoá file trùng `quiz-bank-extra.js`; cân chỉnh cảnh báo câu hỏi 54 bài v2 (xem QUESTION) | `c10fd5d`, `8c74ea8` |
| 2026-11-24 | Sonny | **Chuẩn nội dung v2**: bộ STD/TPL/CHK, validator gắn vào build; nâng cấp trọn `int-u1..u10` (39 bài), Starter S1–S3, IELTS Reading v2 → 54/221 bài đạt chuẩn | `fa41934` → `425fe1e`, [STD-LESSON-CONTENT](../../05-implementation/content/STD-LESSON-CONTENT-v1.0.md) |
| 2026-11-24 | Sonny | UI bài học v2 `U1–U10`: PictureLesson (U9), ExamReading chia đôi màn (U8) | `455ebf7`, `b19057a`, [GDE-LESSON-UI-MAPPING](../../05-implementation/content/GDE-LESSON-UI-MAPPING.md) |
| 2026-04-13 → 05-03 | Sonny | Thêm nội dung IELTS, B1, B2; mini game, ghép cặp, kỹ năng nói | `59b1fe1`, `ba799dd`, `eab0a81` |
| 2026-03-17 | Sonny | Bộ bài học đầu tiên | `4b24649` |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **34** · Từ **2026-03-17** đến **2026-12-05** · Người đóng góp: Sonny (33), Claude (1)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-05 | Claude | Sửa lỗi | keep adult-rated words out of the fallback lexicon (quiz distractors), still resolvable for saved words | `a97527d` |
| 2026-12-03 | Sonny | Sửa lỗi | lock boss/quiz items per attempt & upgrade S1-S2 story to STD-STORY-VOICE v2.0 | `19ef939` |
| 2026-11-26 | Sonny | Sửa lỗi | eliminate all 70 Q-LEN and 89 Q-POS warnings across 54 v2 lessons (Q5 wave 2) | `8c74ea8` |
| 2026-11-26 | Sonny | Sửa lỗi | resolve all 29 hard question quality errors across lessons and QUIZ_BANK (Q5 wave 1) | `51bca1f` |
| 2026-11-26 | Sonny | Tài liệu | add STD-QUESTION-QUALITY v1.0 and GEMINI-QUESTION-QA (Q0) | `f66a981` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u10 (business, science, education) to contentVersion 2 | `425fe1e` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u9 (environment, media, culture) to contentVersion 2 | `b53adb2` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u8 (tenses, comparisons, communication-skills) to contentVersion 2 | `e44ff26` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u7 (nature, technology, shopping, health) to contentVersion 2 | `0987478` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u6 (at-restaurant, at-airport, daily-routine, food, travel) to contentVersion 2 | `300f79f` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u5 (daily-phrases, time-and-date, directions, money-prices) to contentVersion 2 | `ed078ea` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u4 (pronouns, articles, prepositions-place, wh-questions, numbers-basic) to contentVersion 2 | `38b0042` |
| 2026-11-24 | Sonny | Tính năng | add IELTS Academic Reading v2 unit (3 passages covering all 6 exam question types) | `ab82bd8` |
| 2026-11-24 | Sonny | Tính năng | add Starter units s1-u2 (Colors & Shapes) and s1-u3 (Animals) (8 picture lessons v2) | `7a55d0c` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u3 (clothing, house, emotions, hobbies) to contentVersion 2 | `af76a96` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u2 (school, weather, jobs, body) to contentVersion 2 | `33cebea` |
| 2026-11-24 | Sonny | Tính năng | upgrade int-u1 (greetings, family, colors, numbers) to contentVersion 2 | `30369fa` |
| 2026-11-24 | Sonny | Tính năng | implement ExamReading split-screen UI (U8) with 6 question types, glossary & evidence highlight | `b19057a` |
| 2026-11-24 | Sonny | Tính năng | add PictureLesson (U9), 3-group lesson rules, U1-U7/U10 UI v2 & unit quiz-gen (H5) | `455ebf7` |
| 2026-11-24 | Sonny | Tính năng | add lesson content kit v1.0, 3-level specs, fix reading.js & enable validator gate | `fa41934` |
| 2026-05-11 | Sonny | — | update minigame cho Trí | `4c03a0a` |
| 2026-05-03 | Sonny | — | fix Quiz | `a9a35cd` |
| 2026-05-01 | Sonny | — | update lesson basic | `864e686` |
| 2026-04-25 | Sonny | — | update lesson | `f0f9615` |
| 2026-04-24 | Sonny | — | fix lessonPage and reviewPage | `6881240` |
| 2026-04-24 | Sonny | — | upload lessons | `9c1c992` |
| 2026-04-22 | Sonny | — | điều chỉnh cái game ghép cặp | `5a391cf` |
| 2026-04-22 | Sonny | — | upload - Skill nói | `eab0a81` |
| 2026-04-21 | Sonny | — | fix minigame | `42cdb94` |
| 2026-04-20 | Sonny | — | update minigame | `ba799dd` |
| 2026-04-20 | Sonny | — | update nội dung bài học | `1fd38c5` |
| 2026-04-15 | Sonny | — | update IELTS Lession | `bfececb` |
| 2026-04-13 | Sonny | — | update IELTS, B1,B2 | `59b1fe1` |
| 2026-03-17 | Sonny | — | update lessons | `4b24649` |
<!-- AUTO:END -->
