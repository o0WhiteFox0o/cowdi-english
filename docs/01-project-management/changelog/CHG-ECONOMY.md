# CHG-ECONOMY — Nhật ký thay đổi: Kinh tế: ví Sữa/Gem/Đá, cửa hàng, streak, đồ trang trí

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-09` · `ECONOMY` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-09](../../00-general/REG-FEATURES.md#ft-09) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-28 | Sonny | Vá lạm phát Sữa ở F-05, đồng bộ truy vấn sổ cái admin | `f99356a` |
| 2026-11-26 | Trần Trọng Phúc | Đồng bộ ví với sổ cái server, kho đồ theo `ownedIds` | `319689c`, `5a8fac0` |
| 2026-11-24 | Trần Trọng Phúc | **GĐ4 Đồ trang trí**: nền theo hệ, hào quang, 6 bậc giá (D14), mua qua sổ cái | `284d9a5` |
| 2026-11-23 | Trần Trọng Phúc | **GĐ1–3**: ví 4 loại qua `wallet_ledger`, battle engine, mô phỏng cân bằng 6 kịch bản, bỏ Coins (D12), cửa hàng Giữ nhịp, streak server (D13) | `327d136` → `f1367d7`, [SDD-ECONOMY-BATTLE-v2.1](../../04-design/SDD-ECONOMY-BATTLE-v2.1.md) |
| 2026-11-23 | Trần Trọng Phúc, Sonny | GĐ0: chốt tài liệu Kinh tế v2 và quyết định D1–D11 | `afc4f52`, [PROC-ECONOMY-V2-ROLLOUT](../PROC-ECONOMY-V2-ROLLOUT.md) |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **37** · Từ **2026-11-23** đến **2026-11-28** · Người đóng góp: Trần Trọng Phúc (33), Sonny (4)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-28 | Sonny | Sửa lỗi | map connectors/chips/tooltip/spiral-dot, shared StarRating, landmark prefix, bottom-nav padding & milk estimate | `a0a1f71` |
| 2026-11-28 | Sonny | Sửa lỗi | apply fix-milk-f5-inflation patch, align admin ledger queries & rebuild deploy.zip | `f99356a` |
| 2026-11-28 | Trần Trọng Phúc | Tính năng | move milk, lesson, and checkpoint grading/rewards to server (P0-1) | `6c0f49e` |
| 2026-11-27 | Trần Trọng Phúc | Sửa lỗi | update prevMilk/Gem/Stone ref before early return so resource delta popup shows actual increment | `6b0394e` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | sort owned and unlocked milestone items to the top in CosmeticsTab | `7e02df3` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | center purchase confirmation modals on screen | `388db3f` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | sync inventory with server ownedIds, sort owned items first, fix strikethrough icon | `5a8fac0` |
| 2026-11-26 | Trần Trọng Phúc | Sửa lỗi | sync wallet with server ledger, fix pet room background and update webp icons | `319689c` |
| 2026-11-26 | Sonny | Sửa lỗi | expose setUserData in useUser context to resolve ShopPage TypeError | `09a176f` |
| 2026-11-25 | Trần Trọng Phúc | Tài liệu | log fix for wallet balance discrepancy and progress schema sync | `7c4a3e7` |
| 2026-11-25 | Trần Trọng Phúc | Sửa lỗi | sync server wallet to client on failure and add missing progress schema columns | `5e0057f` |
| 2026-11-25 | Trần Trọng Phúc | Sửa lỗi | fix wallet deduction on purchases and persist pet cosmetic equipping | `c110a82` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | sync user wallet in cosmetics tab and ensure total_xp consistency | `414d3fe` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | sync milestone button height, show unlock condition, and add milestone details modal | `97b8109` |
| 2026-11-24 | Trần Trọng Phúc | Tài liệu | record shop filter text enlargement, full rarity badges and 12-item pagination | `270a2a9` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | sync filter bar font, enlarge card text and add shop pagination | `deef758` |
| 2026-11-24 | Trần Trọng Phúc | Tài liệu | update commit hash for shop compact UI | `817702d` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | compact UI with dressing modal and filter popup sheet | `2e01b80` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | ensure milk rewards persist and sync properly in lessons and duels | `5396c7e` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | remove duplicate buyCosmetic import in server/routes/shop.js | `9eb83d5` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | sync milk rewards on complete and flip left battle pet to face right | `f38de8a` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | open cosmetics shop with element backgrounds, auras and ledger purchasing | `284d9a5` |
| 2026-11-24 | Trần Trọng Phúc | Tính năng | synchronize typography with notebook theme and add stone chip to HUD | `a732841` |
| 2026-11-24 | Trần Trọng Phúc | Sửa lỗi | fix pet preview avatar, sync pet selection from dex and add back navigation | `7f5a48b` |
| 2026-11-24 | Sonny | Sửa lỗi | always return normalized wallet on PUT /api/progress to prevent BookShell crash | `f8baa29` |
| 2026-11-23 | Trần Trọng Phúc | Sửa lỗi | restore badges and align shop button inline with power and element badges | `1956bc2` |
| 2026-11-23 | Trần Trọng Phúc | Sửa lỗi | make pet badge row flex-nowrap to keep shop button inline with other badges | `4812351` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | add shop button to pet card and populate 19 backgrounds and 15 auras in cosmetics tab | `a32bd62` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | rework shop UI with 3 tabs and clean keep-rhythm list layout | `f1367d7` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | implement keep rhythm shop and server-side streak v2 | `551ada5` |
| 2026-11-23 | Trần Trọng Phúc | Tài liệu | start stage 3 shop streak | `a4f614c` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | drop coins, migrate to milk x3 and gem, update HUD and learning path | `97fb562` |
| 2026-11-23 | Trần Trọng Phúc | Tài liệu | record D12 drop coins replace with milk and gem | `f9e238c` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | run v2 balance simulation, generate CSVs and report, add regression tests | `457b570` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | implement economy v2 foundation, server ledger, wallet api, battle engine integration, and ui | `327d136` |
| 2026-11-23 | Trần Trọng Phúc | Tính năng | add unit gem, stone exchange, stone shard, and battle constants | `e15401f` |
| 2026-11-23 | Trần Trọng Phúc | Tài liệu | setup documentation, Antigravity skills, TASK.md, and sync v2 design | `afc4f52` |
<!-- AUTO:END -->
