# CHG-PATH — Nhật ký thay đổi: Lộ trình học, 3 nhóm người học & kiểm tra đầu vào

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-02` · `PATH` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-02](../../00-general/REG-FEATURES.md#ft-02) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-28 | Sonny | Sửa bản đồ lộ trình (đường nối, chip, tooltip, sao ★ dùng chung), bỏ dòng giải thích thừa ở đầu unit | `a0a1f71`, `1ed8aa3` |
| 2026-11-27 | Trần Trọng Phúc | Mở khoá & đánh dấu hoàn thành các unit trước unit đang học, con bò đứng đúng bài tiếp theo, thu gọn/mở rộng mượt | `b1cc934` |
| 2026-11-24 | Sonny | **Ra mắt 3 nhóm người học** (Mới học · Trung bình · Luyện thi), Unit Starter S1, GroupPicker, Kiểm tra đầu vào `/placement`, migration MySQL 5.6+ | `dc3de5e` → `1744823`, [SDD-LEARNING-GROUPS-v2.0](../../04-design/SDD-LEARNING-GROUPS-v2.0.md) |
| 2026-11-17 | Trần Trọng Phúc | Đổi giao diện lộ trình học, gộp thành tích vào tài khoản | `faab09b` |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **11** · Từ **2026-09-10** đến **2026-11-28** · Người đóng góp: Sonny (8), Trần Trọng Phúc (3)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-28 | Sonny | Giao diện | remove redundant explanation hints from unit headers | `1ed8aa3` |
| 2026-11-27 | Trần Trọng Phúc | Bảo trì | update IEEE doc register, TASK journal, card artworks, unit icons and learning path UX | `b1cc934` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | allow collapsing lesson nodes from unit header card | `8fc1c1a` |
| 2026-11-24 | Sonny | Tính năng | show PlacementTest first for new users, fallback to GroupPicker on skip | `1744823` |
| 2026-11-24 | Sonny | Tính năng | add GroupPicker, PlacementTest (/placement), 3-group LearningPath UI & legacy user migration | `331b149` |
| 2026-11-24 | Sonny | Tính năng | add learning groups migration, strict unit gem rules, lessonScores merge & guard-unit-gems | `be16f13` |
| 2026-11-24 | Sonny | Tính năng | implement 3 learning groups, Starter Unit S1, path engine & zero-orphan build gate | `dc3de5e` |
| 2026-11-17 | Trần Trọng Phúc | — | Thay doi giao dien lo trinh hoc va nhap chung tich tich vao tai khoan | `faab09b` |
| 2026-10-05 | Sonny | — | Chuyển lộ trình học thành trang chủ | `ce90858` |
| 2026-09-13 | Sonny | — | Fix tiến trình | `0c89e30` |
| 2026-09-10 | Sonny | — | fix loi tru exp | `4dcca53` |
<!-- AUTO:END -->
