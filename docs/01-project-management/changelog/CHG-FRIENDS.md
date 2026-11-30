# CHG-FRIENDS — Nhật ký thay đổi: Bạn bè, mời bạn & chia sẻ

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-12` · `FRIENDS` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-12](../../00-general/REG-FEATURES.md#ft-12) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-29 | Sonny + Claude Code | **Sửa luồng mời bạn**: mã mời cá nhân dùng nhiều lần (không hết hạn, bỏ giới hạn số lượt), bảng `invite_claims`, mọi QR/link của người mời đều cho người mới chọn 🐮 Cowdi hoặc 🎰 Quay pet, server giữ trạng thái pet khởi đầu (`/api/starter/*`, OAuth `state`), chặn Cowdi quay lại sau khi chọn Quay, giữ trần thưởng người mời | [PROMPT](../../05-implementation/PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md), [RPT](../../06-verification-validation/RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29.md) |
| 2026-11-25 | Sonny | **Phân hệ Bạn bè Bước 0–7**: OG riêng `/i/:code`, QR, chống gian lận, thưởng mời bạn, kết bạn, thăm pet, bạn trên lộ trình, tìm email, quét QR | `2c8174e` → `78ab01b`, [SRS-FRIENDS-v1.1](../../02-requirements/SRS-FRIENDS-v1.1.md) |
| 2026-05-14 | Sonny | Chức năng chia sẻ (share) & chiến lược tăng trưởng | `1667a23`, [STRAT-GROWTH](../STRAT-GROWTH-v1.0.md) |
| Kế tiếp | — | Deploy bản 2026-11-29 + UAT máy thật T2/T3/T4/T9; test chia sẻ Zalo thật (AT-01) | — |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **19** · Từ **2026-05-14** đến **2026-11-29** · Người đóng góp: Sonny (17), Trần Trọng Phúc (2)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-29 | Sonny | Tài liệu | fix related feature codes (FT-11 GACHA, FT-08 PET) in invite starter docs | `0866c70` |
| 2026-11-29 | Sonny | Tài liệu | sync feature changelogs for invite starter fix | `c77fd12` |
| 2026-11-29 | Sonny | Tính năng | reusable personal invite codes and server-side starter pet choice | `c7db254` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | step 4 2-player friend-room via Socket.IO, ticketsEnforced() & upfront ticket charge | `dcaf5eb` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | step 2 friend invites and debounced presence via Socket.IO | `1de8797` |
| 2026-11-26 | Sonny | — | fix loi friends | `d13a176` |
| 2026-11-25 | Sonny | — | Hoàn thiện chức năng kết bạn. và cập nhật tài liệu | `20bea2d` |
| 2026-11-25 | Sonny | Tài liệu | update SRS v1.1.1, TASK-FRIENDS, LOG-PROGRESS, REG-DOCUMENTS and RTM | `810d5c0` |
| 2026-11-25 | Sonny | Tính năng | use account display name, add exact email lookup and in-app QR scanner | `78ab01b` |
| 2026-11-25 | Sonny | Kiểm thử | Step 7 NFR-06 events check, AT-11 privacy audit and final build verification | `fd05821` |
| 2026-11-25 | Sonny | Tính năng | Step 6 friends on learning path map and overtake toast | `cd05ecb` |
| 2026-11-25 | Sonny | Tính năng | Step 5 friend pet visit page and friend duels without LP | `84e5f1f` |
| 2026-11-25 | Sonny | Tính năng | Step 4 friendships, friend code, block, report and FriendsPage | `8fd9672` |
| 2026-11-25 | Sonny | Tính năng | Step 3 nickname, anti-fraud, invite rewards and monthly ticket cap | `acce3ce` |
| 2026-11-25 | Sonny | Tính năng | Step 2 per-invite OG meta route and client-side QR generation | `3df927e` |
| 2026-11-25 | Sonny | Tính năng | Step 1 migration, config constants and pure friend helpers | `9e268bc` |
| 2026-11-25 | Sonny | Tài liệu | add SRS, task, referral notes and Step 0 survey report | `2c8174e` |
| 2026-05-14 | Sonny | — | upload share function | `1667a23` |
| 2026-05-14 | Sonny | — | thiết kế chiến lượt | `1bcb1fb` |
<!-- AUTO:END -->
