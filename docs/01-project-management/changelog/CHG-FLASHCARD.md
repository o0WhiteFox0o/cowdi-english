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
> Số commit: **2** · Từ **2026-05-09** đến **2026-11-26** · Người đóng góp: Sonny (2)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-26 | Sonny | Tính năng | implement Flashcard v1.4 audio UX, memory points, DB sync & targetWords | `74535c1` |
| 2026-05-09 | Sonny | — | update auto read | `eb49023` |
<!-- AUTO:END -->
