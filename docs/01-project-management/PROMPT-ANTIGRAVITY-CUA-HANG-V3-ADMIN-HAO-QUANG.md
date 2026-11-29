# Prompt Antigravity: Cửa hàng v3 (phân trang 2 hàng, ảnh nền thật, hào quang sau pet, Admin quản lý vật phẩm)

> Dán phần dưới vào Antigravity (chế độ Planning). Làm **sau** hotfix Đấu trường.

---

Đọc `.agents/rules/kinh-te-v2.md`, `TASK.md`, `docs/04-design/economy-v2/de-xuat-trang-tri-nen-hao-quang.md`. Làm 4 phần dưới theo thứ tự. Mỗi phần xong thì chạy `npm run build` + test server, đánh dấu TASK.md mục "Cửa hàng v3", rồi mới sang phần sau. **Không đổi giá theo độ hiếm (D14)** trừ khi Admin tự sửa trong trang quản trị.

## Phần A: Lưới 2 hàng + phân trang (`src/features/pet/CosmeticsTab.jsx`)

Hiện `PAGE_SIZE = 12` (3 hàng), tab Nền còn dài hơn. Đổi thành **luôn 2 hàng mỗi trang**:

1. `columns` lấy theo breakpoint qua `matchMedia`: ≥ 992px → 4, ≥ 576px → 3, nhỏ hơn → 2. `PAGE_SIZE = columns × 2` (8 / 6 / 4).
2. Thanh phân trang `‹ 1 2 3 ›` + dòng "Trang x / y · n vật phẩm" luôn nằm dưới lưới, cho **cả tab Nền và Hào quang**.
3. Đổi tab, đổi bộ lọc hoặc đổi kích thước màn hình → về trang 1 (hoặc kẹp lại trang hợp lệ).
4. Chiều cao thẻ cố định để lưới không nhảy khi sang trang.

## Phần B: Thẻ Nền hiển thị ảnh nền thật, bỏ icon nhỏ

1. Thẻ thuộc tab **Nền**: bỏ ô icon/emoji 64px ở giữa. Thay bằng **ảnh xem trước nền** phủ kín phần trên thẻ (tỉ lệ 4:3, bo góc trên, `background: item.bgStyle` hoặc `url(item.bgImage) center/cover`).
2. Nhãn độ hiếm nằm đè góc trên trái ảnh, tên ngay dưới ảnh, nút giá ở cuối thẻ.
3. Nền chưa có ảnh thì dùng gradient từ `bgStyle`. Không dùng emoji thay thế.
4. Tab Hào quang giữ icon nhưng to hơn (48px), không khung trắng.
5. Dùng chung font và nút với các trang khác (xem prompt "đồng bộ chữ cửa hàng").

## Phần C: Hào quang nằm **sau** con pet và căn theo pet

Lỗi hiện tại (`src/components/pet/PetPreview.jsx`): hào quang là 2 emoji ở góc trên phải và dưới trái, `z-index: 4`, **đè lên** pet (`z-index: 2`) và không bám theo con pet.

1. Tách component `PetAura` render **bên trong** khung bao pet (`pet-image-wrapper`), lấy tâm là tâm pet:
   - lớp `behind` (`z-index: 1`) nằm sau pet: vòng sáng hoặc hạt bay quanh;
   - lớp `front` (`z-index: 3`, tuỳ chọn) cho vài hạt bay ngang trước mặt.
2. Mỗi hào quang có cấu hình hiển thị `aura`:
   ```js
   aura: {
     type: 'ring' | 'orbit' | 'rise' | 'fall' | 'glow',  // kiểu chuyển động
     emoji | image,                                      // hạt
     count: 6,                                           // số hạt
     radius: 0.62,                                       // bán kính theo % kích thước pet
     offsetX: 0, offsetY: 0.05,                          // lệch tâm theo % pet
     scale: 1, opacity: 0.85, speed: 1,
     layer: 'behind' | 'both',
     glowColor: 'rgba(255,215,0,.45)'
   }
   ```
   Viết sẵn cấu hình hợp lý cho cả 15 hào quang trong `shared/cosmetics-data.js` (thay cho các `if (id === ...)` cứng).
3. **Căn theo từng loài pet:** cho phép ghi đè theo loài `auraOverrides[speciesId][stage] = { offsetX, offsetY, scale }`, vì pet cao, pet thấp và pet bay có tâm khác nhau. Thứ tự áp dụng: cấu hình mặc định của hào quang → ghi đè của loài → ghi đè riêng của hào quang + loài (nếu có).
4. Dùng cùng `PetAura` ở mọi nơi hiển thị pet có đồ: Phòng thử đồ, trang Pet, Đấu trường, thẻ bạn bè.
5. Tôn trọng `prefers-reduced-motion`: chỉ còn vòng sáng tĩnh.

## Phần D: Admin quản lý vật phẩm cửa hàng

Hiện danh mục nằm cứng trong `shared/cosmetics-data.js`. Chuyển sang DB để Admin thêm, sửa, ẩn được.

1. **Migration** mới `server/db/migrate-v3-shop-catalog.sql` (idempotent):
   - Bảng `shop_cosmetics`:
     - `id VARCHAR(64) PK`, `category ENUM('room','effect')`, `name`, `rarity`
     - `currency ENUM('milk','gem','free','season')`, `price INT`, `unlock_rule JSON NULL`
     - `bg_style TEXT NULL`, `image_url VARCHAR(255) NULL`, `emoji VARCHAR(16) NULL`
     - `aura_json JSON NULL`, `sort_order INT`, `is_active TINYINT(1) DEFAULT 1`, `created_at`, `updated_at`
   - Bảng `aura_species_overrides`: `(cosmetic_id NULL, species_id, stage, offset_x, offset_y, scale)`, `UNIQUE(cosmetic_id, species_id, stage)`. `cosmetic_id NULL` nghĩa là áp cho mọi hào quang.
   - Script seed: đọc `shared/cosmetics-data.js` và `INSERT IGNORE` toàn bộ danh mục hiện có.
2. **Server:**
   - `GET /api/shop/cosmetics` đọc từ DB (cache trong bộ nhớ 60 giây, xoá cache khi Admin sửa). DB lỗi thì fallback về file tĩnh.
   - `buy-cosmetic` **lấy giá và tiền tệ từ DB**, không tin client.
   - Món `is_active = 0` không bán nữa, nhưng ai đã mua vẫn giữ và vẫn mặc được.
3. **API admin** (`requireAdmin`), trong `server/routes/admin.js`:
   - `GET/POST/PUT /api/admin/shop-items`.
   - `PATCH /api/admin/shop-items/:id/active` để ẩn/hiện. **Không xoá cứng** món đã có người mua; chỉ cho xoá cứng khi `owned_cosmetics` không có dòng nào.
   - `PUT /api/admin/shop-items/reorder`.
   - `GET/PUT /api/admin/aura-overrides`.
   - Upload ảnh dùng lại cơ chế upload của `AdminImageManager`, lưu vào `storage/cosmetics/`.
   - Kiểm tra dữ liệu: id dạng `room_*` / `effect_*`, giá ≥ 0, `rarity` thuộc `COSMETIC_RARITIES`.
4. **Giao diện Admin:** tab mới "Cửa hàng" trong trang Admin.
   - Bảng danh sách có lọc theo loại / độ hiếm / đang bán, kéo thả để sắp xếp, công tắc ẩn/hiện.
   - Form Thêm/Sửa: tên, loại, độ hiếm (giá tự điền theo D14 nhưng sửa được), tiền tệ, điều kiện mở khoá, ảnh nền / emoji / ảnh hạt, cấu hình `aura`.
   - **Trình căn hào quang:** khung xem trước dùng `PetPreview` thật.
     - Chọn pet + cấp tiến hoá.
     - **Kéo thả** để chỉnh `offsetX/offsetY`, thanh trượt chỉnh `scale/radius/count/speed/opacity`.
     - Nút "Lưu cho mọi pet" (lưu vào `aura_json`) và "Lưu riêng cho loài này" (lưu vào `aura_species_overrides`).
     - Nút "Xem trên 6 pet" hiện lưới nhiều loài để kiểm tra nhanh.
5. **Ghi quyết định** D-mới (skill `ghi-quyet-dinh`): "Danh mục cửa hàng lưu trong DB; file `cosmetics-data.js` chỉ còn là dữ liệu seed và fallback."

## Kiểm tra cuối

- Desktop 4 cột: mỗi trang đúng 8 món, đủ 2 hàng. Mobile: 4 món.
- Thẻ Nền hiện ảnh nền thật, không còn icon.
- Phòng thử đồ: hào quang nằm **sau** pet, bám quanh pet. Thử với 3 loài khác kích thước.
- Admin thêm 1 nền mới có ảnh → user thấy trong shop sau ≤ 60 giây và mua được đúng giá. Ẩn món đó → không bán nữa, người đã mua vẫn dùng được.
- Sửa giá trên client (DevTools) → server vẫn trừ đúng giá trong DB.
