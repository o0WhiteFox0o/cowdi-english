# CHG-ARENA — Nhật ký thay đổi: Đấu trường & Duel

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-10` · `ARENA` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-10](../../00-general/REG-FEATURES.md#ft-10) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-12-03 | Trần Trọng Phúc + Antigravity | Triển khai trọn bộ **Bản sao số bạn bè** (`findFriendDigitalTwinOpponent` Tầng 1 fallback, `mode = 'friend_twin'`, `/api/arena/friend-twin/:friendId/preview`, migration `migrate-v2-arena-friend-twin.sql`, UI `FriendsPage`/`FriendPetPage`/`DuelPage` kèm cảnh báo chênh cấp, `AT-12`/`AT-11` trong `arena-friend-twin.test.mjs`) | [SRS-ARENA-PVP-RULES](../../02-requirements/SRS-ARENA-PVP-RULES-v1.0.md), [PROC-ARENA-MATCHMAKING](../../02-requirements/PROC-ARENA-MATCHMAKING-v1.1.md) |
| 2026-11-28 | Sonny | Sửa âm thanh/nhãn câu hỏi trận đấu, xác nhận hướng pet | `e0b6b5e` |
| 2026-11-27 | Trần Trọng Phúc | PvP: ghép cặp 12s + Ghost Bot, phòng đấu real-time, thưởng Máy 1 : Người 2; tối ưu mobile 1 màn hình | `6160ec6`, `371bcdc`, [SRS-ARENA-PVP-RULES](../../02-requirements/SRS-ARENA-PVP-RULES-v1.0.md) |
| 2026-11-26 | Trần Trọng Phúc | **GĐ5 Đấu trường v2**: kỹ năng tự kích hoạt (5 trigger), vé đấu (D4), LP 6 bậc, AI 50% LP (D15–D17), rương tuần | `bc47729` |
| 2026-04-20 | Sonny | Duel kiểu Pokémon bản đầu | `ef34e7a`, [SDD-DUEL-BATTLE-v1.0](../../04-design/SDD-DUEL-BATTLE-v1.0.md) |
| Kế tiếp | — | Mùa 0 thử nghiệm 2 tuần, thưởng cuối mùa, bảo vệ người mới | [TASK.md §GĐ5](../../../TASK.md) |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **27** · Từ **2026-04-20** đến **2026-12-04** · Người đóng góp: Trần Trọng Phúc (20), Sonny (7)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-12-04 | Trần Trọng Phúc | Tính năng | Arena Challenge Board 3 opponents, Elemental Boss, Friend Copy & security hardening | `377ddf6` |
| 2026-11-30 | Trần Trọng Phúc | Sửa lỗi | handle realtime room leave/away/forfeit sync + add Boss & Arena design review docs | `aa2f6b7` |
| 2026-11-29 | Trần Trọng Phúc | Sửa lỗi | auto-ensure arena_matches.client_request_id schema on startup and match start | `4609e2d` |
| 2026-11-29 | Trần Trọng Phúc | Tính năng | socket.io buoc 1-5 + hotfix ket noi | `68cb2ef` |
| 2026-11-29 | Trần Trọng Phúc | Tài liệu | step 7 record D25, update PROC-ARENA-MATCHMAKING & complete TASK.md | `59359fc` |
| 2026-11-28 | Sonny | revert | restore F06FogBoss & arena.css from main and rebuild deploy.zip | `0187025` |
| 2026-11-28 | Sonny | Tính năng | fix duel quiz audio/labels, add pet facing confirmation & upgrade admin portal | `e0b6b5e` |
| 2026-11-28 | Trần Trọng Phúc | Tính năng | finalize P0 config, +2 milk/correct + win bonus, and daily limit | `9c4e7a0` |
| 2026-11-28 | Trần Trọng Phúc | Sửa lỗi | allow repeated local matchmaking between 2 test accounts via ENFORCE_DAILY_OPPONENT_LIMIT flag | `ace2a86` |
| 2026-11-28 | Trần Trọng Phúc | Sửa lỗi | use strict ENFORCE_TICKETS === true check when ticket limit is disabled | `8fbaf5c` |
| 2026-11-28 | Trần Trọng Phúc | Tính năng | scale bot accuracy by player tier on server (P0-7) | `09a5ba2` |
| 2026-11-28 | Trần Trọng Phúc | Sửa lỗi | lock arena_profiles row in transaction and use relative updates (P0-6) | `9aaf78c` |
| 2026-11-28 | Trần Trọng Phúc | Tính năng | route rewards through server practice match with 120 milk/day cap (P0-5) | `f64565a` |
| 2026-11-28 | Trần Trọng Phúc | Sửa lỗi | grade friend-room answers on server (P0-4) | `1e3ae60` |
| 2026-11-28 | Trần Trọng Phúc | Sửa lỗi | drive arena UI strictly from server responses and unify 3s crit config (P0-3) | `279251c` |
| 2026-11-28 | Trần Trọng Phúc | Tính năng | add server-managed match lifecycle (start/answer/finish) and timeout job (P0-2) | `6731870` |
| 2026-11-27 | Trần Trọng Phúc | Tính năng | optimize mobile 1-screen combat & result UI, show pet skill HUD above HP | `371bcdc` |
| 2026-11-27 | Trần Trọng Phúc | Tính năng | implement PvP matchmaking, live friend room, 1:2 rewards, docs and TASK | `6160ec6` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | auto-create arena tables if missing and calculate 50% LP for AI practice | `adc1d43` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | align opponent HP HUD beside opponent pet on top-right | `9673c47` |
| 2026-11-26 | Trần Trọng Phúc | Tính năng | implement GĐ5 v2 arena, v0.2 skill triggers, tickets, LP tiers and desktop UI | `bc47729` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | fix arena battle hud alignment and implement endless KO match mode | `e18c051` |
| 2026-04-24 | Sonny | — | update duel | `1bd12d8` |
| 2026-04-21 | Sonny | — | update Duel Page | `b445db0` |
| 2026-04-20 | Sonny | — | fix DuelPage | `b71624e` |
| 2026-04-20 | Sonny | — | fix DuelPage | `3b87936` |
| 2026-04-20 | Sonny | — | update DUEL BATTLE | `ef34e7a` |
<!-- AUTO:END -->
