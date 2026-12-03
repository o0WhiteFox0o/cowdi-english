# CHG-GACHA — Nhật ký thay đổi: Gacha & quay pet

| Mục | Giá trị |
|---|---|
| Mã chức năng | `FT-11` · `GACHA` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §FT-11](../../00-general/REG-FEATURES.md#ft-11) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|
| 2026-11-27 | Trần Trọng Phúc | **GĐ6**: lõi gacha server (RNG, tỉ lệ công khai, lịch sử 100 lượt), quay pet khởi đầu qua thiệp mời, lọc pet thiếu ảnh | `979db2c` |
| 2026-11-25 | Sonny | Bỏ Bụi sao, quà trùng đổi Gem/Sữa (Referral v0.3) | `8828455`, [SDD-GACHA-REFERRAL-TICKET-v0.3](../../04-design/economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md) |
| Kế tiếp | — | GĐ7: vé 50 Gem, banner 3 tuần, thẻ tặng pet — chờ `DEC-03..05` | [LOG-PROGRESS §3](../LOG-PROGRESS.md) |

## 2. Toàn bộ commit (tự động)

<!-- AUTO:START -->
> Sinh tự động bởi `npm run docs:changelog` — **không sửa tay trong khối này**.
> Số commit: **5** · Từ **2026-11-25** đến **2026-11-30** · Người đóng góp: Trần Trọng Phúc (4), Sonny (1)

| Ngày | Người | Loại | Nội dung (theo commit) | Commit |
|---|---|---|---|---|
| 2026-11-30 | Trần Trọng Phúc | Tính năng | bao hiem (Gioi han luot 60, Su thi+ moi 10) va quay 10 | `1bbfc0c` |
| 2026-11-30 | Trần Trọng Phúc | Sửa lỗi | resolve pre-deploy bugs — LIMIT SQL 500, FOR UPDATE lock, VN timezone, GachaPage cleanup & SVG egg | `fc08ae7` |
| 2026-11-30 | Trần Trọng Phúc | Tính năng | GD7 gacha full — gift cards, banner 3 weeks, free tickets, cosmetic rare pool | `019ae88` |
| 2026-11-27 | Trần Trọng Phúc | Tính năng | add gacha core, starter pull on invite, and filter incomplete-image pets | `979db2c` |
| 2026-11-25 | Sonny | Tài liệu | sync de-xuat-gacha-v2.md and TASK.md with REFERRAL-GACHA-TICKET v0.3 | `8828455` |
<!-- AUTO:END -->
