# CHG-PLATFORM — Nhật ký thay đổi: Nền tảng, giao diện chung & tài khoản

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-01` · `PLATFORM` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-01](../../00-general/REG-FEATURES.md#ft-01) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-28 | Sonny | Sửa lỗi emoji ghép (giữ `FE0F` trong chuỗi ZWJ Twemoji) | `16632f6` |
| 2026-11-27 | Trần Trọng Phúc | Chặn vòng lặp vô hạn `PUT /api/progress` mỗi 3 giây trong `useUser`; sửa popup tăng tài nguyên HUD | `7fe282e`, `6b0394e`, [GDE-SYSTEM-AUDIT-BUGS](../../05-implementation/GDE-SYSTEM-AUDIT-BUGS-v1.0.md) |
| 2026-11-25 | Trần Trọng Phúc | Sửa trắng trang ở Pet/Tài khoản, thêm `ErrorBoundary` | `99ba11b` |
| 2026-11-24 | Sonny | UI gọn: giảm cỡ chữ 24→17px, gom công cụ phụ vào popup, thanh trả lời không cần cuộn (Zero-Scroll); sửa lỗi React #310 | `fee1035`, `3300cff`, [SDD-PET-MANAGEMENT](../../04-design/SDD-PET-MANAGEMENT-v1.0.md) |
| 2026-10-05 | Sonny | Đưa Lộ trình học thành trang chủ | `ce90858` |
| 2026-09-08 | Sonny | Giao diện kiểu sách (book style — tiền thân `BookShell`) | `baa470a`, `f17bd45` |
| 2026-03-13 | Sonny | Khởi tạo ứng dụng React + Express + Google OAuth; deploy `cowdi.net` ngày 2026-03-16 | `b988214`, `4ea0ae4` |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **46** · Từ **2026-03-13** đến **2026-12-05** · Người đóng góp: Sonny (30), Trần Trọng Phúc (11), Larry Ng (5)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-05 | Sonny | — | NoteBook | `a465b97` |
| 2026-12-04 | Sonny | Bảo trì | add UI Apple Feel & Human Voice standards, lint baseline, and tests | `d6a520b` |
| 2026-12-03 | Sonny | Tính năng | unify speech into speak() (PR-A0 + PR-A2a, voice package WS-12) | `5addc4a` |
| 2026-12-01 | Sonny | Tính năng | add Cowdi Dict MV3 extension, saved words sync API & review deck | `e549d97` |
| 2026-11-29 | Trần Trọng Phúc | Kiểm thử | step 6 Socket.IO functional tests and 300-socket load test | `a6ba3a1` |
| 2026-11-29 | Sonny | — | kich ban mo phong. | `619648a` |
| 2026-11-29 | Trần Trọng Phúc | Sửa lỗi | enforce handleRoomAnswer on REST fallback & block /submit (409) for socket rooms | `cbf187d` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | step 5 remove legacy polling and add degraded REST fallback | `ea2e5dc` |
| 2026-11-29 | Trần Trọng Phúc | Sửa lỗi | enforce startRound servedAt, strict currentIndex/deadline, 3s countdown & startup ticket refund | `d4069b2` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | step 3 Socket.IO matchmaking queue, anti-race timeout & stats | `048cc54` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | step 1 Socket.IO infrastructure, client hooks, health stats & nginx config | `5d60001` |
| 2026-11-28 | Sonny | Giao diện | use project outlined star icon on transparent bg & shade done nodes darker for fewer stars | `be34755` |
| 2026-11-28 | Sonny | Sửa lỗi | preserve FE0F in Twemoji ZWJ sequences & rebuild deploy.zip | `16632f6` |
| 2026-11-27 | Trần Trọng Phúc | Sửa lỗi | break infinite 3s PUT /api/progress loop in useUser and guard isLesson on server | `7fe282e` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | expose Đấu trường Pet (/duel) directly in sidebar and rename Mini Games | `08f67bf` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | remove duplicate currentGroup and fix test runner script | `f504767` |
| 2026-11-25 | Trần Trọng Phúc | Sửa lỗi | resolve blank screen crash on pet and account pages and add ErrorBoundary | `99ba11b` |
| 2026-11-24 | Sonny | Sửa lỗi | fix activePetId ReferenceError in PetPage and React #310 hook ordering in LessonDetailPage & LessonsPage | `3300cff` |
| 2026-11-24 | Sonny | — | fix loi Account | `aba7d25` |
| 2026-11-24 | Sonny | Sửa lỗi | move showGroupPicker useState before early returns to fix React #310 | `eb9df09` |
| 2026-11-24 | Sonny | Tính năng | compact layout, move secondary tools to popups, and make quiz actions zero-scroll | `fee1035` |
| 2026-11-24 | Sonny | Sửa lỗi | refine responsive shell frames, contrast, and art tokens | `7bdfe58` |
| 2026-11-23 | Trần Trọng Phúc | Build | update production dist-prod bundle | `6ffbc63` |
| 2026-09-16 | Sonny | — | điều chỉnh đường dẫn | `9f9f3d8` |
| 2026-09-13 | Sonny | — | deu chinh | `774e8c7` |
| 2026-09-08 | Sonny | — | hoàn thành book style | `f17bd45` |
| 2026-09-08 | Sonny | — | ok | `12560ac` |
| 2026-09-08 | Sonny | — | book style | `baa470a` |
| 2026-05-13 | Sonny | — | fix event | `4c4af4a` |
| 2026-05-05 | Sonny | — | Create cowdi-english.code-workspace | `e727c11` |
| 2026-04-28 | Sonny | — | update QuanTri | `d340f99` |
| 2026-04-25 | Sonny | — | update UI/UX | `1cc064a` |
| 2026-04-23 | Sonny | — | điều chỉnh giao diện | `0755874` |
| 2026-04-23 | Sonny | — | cấu trúc lại dữ liệu dự án. | `6d97b64` |
| 2026-04-07 | Larry Ng | — | Add files via upload | `77e45a2` |
| 2026-03-26 | Larry Ng | — | Update HomePage.jsx | `e938982` |
| 2026-03-26 | Larry Ng | — | Delete 6239903e2945a71bfe54.jpg | `a4efacc` |
| 2026-03-26 | Larry Ng | — | Create 6239903e2945a71bfe54.jpg | `93f7747` |
| 2026-03-26 | Larry Ng | — | alo alo | `bd65dbf` |
| 2026-03-22 | Sonny | — | fix navbar | `1a9be16` |
| 2026-03-22 | Sonny | — | update UI/UX | `962d15d` |
| 2026-03-17 | Sonny | — | Insert system | `1ea5519` |
| 2026-03-17 | Sonny | — | v1.1 | `ba185c7` |
| 2026-03-17 | Sonny | — | fix link | `b284aa9` |
| 2026-03-16 | Sonny | — | fix data | `377771f` |
| 2026-03-13 | Sonny | Tính năng | initial commit - Cowdi English app with React + Express + Google OAuth | `b988214` |
<!-- AUTO:END -->
