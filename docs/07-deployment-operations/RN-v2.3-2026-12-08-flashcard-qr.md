# Release Notes & Lưu ý Deploy — Cowdi English v2.3 (Thẻ từ Cowdi + Quét QR `/w/:key`)

- **Ngày đóng gói:** 2026-12-08
- **Nhánh / Commit:** `main` @ `edb5223` (đã ghép `feat/flashcard-qr-v1` + `fix/so-tay-tu-lien-ket`)
- **Môi trường:** Production (`https://cowdi.net`, aaPanel Nginx + Node.js)
- **Kiểm thử:** `32/32` unit test PASS (`card-keys`, `card`, `dictSync`, `notebook`, `pet-facing`) · `npm run build:prod` PASS
- **Gói deploy:** `deploy.zip` (đóng gói theo đúng chuẩn `deploy.ps1`, 100% đường dẫn POSIX `/`, 0 file nhạy cảm)

---

## 1. Nội dung bản phát hành

1. **Thẻ Flashcard kiểu Cowdi A6 (Phần A):**
   - Giao diện 2 mặt tỉ lệ `105:148`, viền màu theo chủ đề, nền kem `#FFFDF8`, chữ tự co bằng container query, lật 3D 0,45 s (tôn trọng `prefers-reduced-motion`).
   - Mặt trước không có nhân vật Cowdi, không có nghĩa tiếng Việt; mặt sau có phiên âm, nghĩa cam đậm, `<PetAvatar>` nói câu ví dụ + nút *"Nghe Cowdi đọc câu"* và trạng thái sổ tay.
   - Lật lần đầu ghi `recordSeen(..., { source: 'lesson' })`; hai nút **"Chưa nhớ"** (đưa thẻ về cuối lượt) / **"Nhớ rồi"** không thay đổi điểm sổ tay.
2. **Trang quét thẻ QR / NFC `/w/:key` (Phần B):**
   - Server `server/routes/card.js`: `GET /w/:key` kiểm regex `^[a-z0-9-]{1,40}$`, rate limit 60 req/phút/IP, trả HTML có thẻ OG (`og:title`, `og:image`, `og:description`) cho Zalo/Facebook rồi mở SPA; khoá sai định dạng trả 404 an toàn không phản chiếu chuỗi đầu vào.
   - `POST /api/card/event`: ghi sự kiện không dữ liệu cá nhân (`card_scan`, `card_listen`, `card_save_click`, `card_scan_miss`) vào `app_events`.
   - Client `WordCardPage.jsx`: toàn màn hình không tab dưới, nghe ngay không cần đăng nhập; bấm **"Lưu từ này vào sổ tay của bé"** lưu hàng đợi `cowdi.pendingCardWords` (tối đa 50 khoá) và quay lại `/w/{key}` sau khi đăng nhập Google để tự gọi `recordSeen(..., { source: 'card' })`.
3. **240 ảnh từ vựng mới B01 + B02 (`public/cards/`):**
   - Đã cắt viền khung ngoài của bộ B02, xuất 480 file WebP (960 px + `@sm` 480 px, 0 file > 80 KB), khớp 240/240 với `shared/card-keys.json`.
4. **Công cụ in thẻ thử (Phần C):**
   - `scripts/print-test-cards.mjs` + file PDF sẵn sàng in: `image/vocab-flashcards/cowdi-test-cards-A4.pdf` (4 thẻ `mango`, `watermelon`, `cow`, `buffalo`).
5. **Sửa lỗi hướng quay pet (`nativeFacing`, commit `f936b3d`):**
   - `pets.js` phát sự kiện `cowdi-pet-catalog-updated` khi `/api/pet-motion/catalog` tải xong; `PetAvatar.jsx` lắng nghe để tự lật đúng hướng tức thì.
   - Bỏ CSS ép cứng `scaleX(-1)` trên `pet.css` (MiniGame/Đấu trường) và `pet-director.css` (`PathPet`); chuyển sang dùng `resolvePetStageFacing` + `shouldFlipPetHorizontal` (`targetFacing`).
6. **Sửa lỗi Sổ tay từ & liên kết Flashcard / Cowdi Dict (merge `48e75a7`):**
   - Sửa lỗi thẻ SRS chưa ôn bị +1 lần gặp mỗi ngày, lỗi bộ đếm cũ đẩy thẳng lên Đã nhớ, lỗi tính ngày theo UTC (0h–7h VN), và lỗi không đồng bộ lần gặp mới lên server (`notebookSignature`).
   - Thêm trường `source` (`lesson | web | card`) hiển thị trên trang tháng; `POST /api/dict/sync` ghi lần gặp vào `user_progress.notebook` theo ngày tra thật; hỗ trợ `/notebook?month=YYYY-MM`.

---

## 2. Lưu ý BẮT BUỘC khi deploy lên aaPanel

### A. Cấu hình Nginx (BẮT BUỘC để `/w/:key` có OG & không bị 404)
Trong **aaPanel → Website → `cowdi.net` → Configuration (Nginx)**, thêm block sau ngay bên dưới `location ^~ /i/` (trước `location /`):

```nginx
    # Proxy: /w/* → Node.js (trả HTML có thẻ OG riêng cho từng thẻ từ QR/NFC trên Zalo/FB)
    location ^~ /w/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
```

Sau khi lưu, chạy kiểm tra và reload (không downtime):
```bash
nginx -t && nginx -s reload
```

> **Lưu ý về cache ảnh thẻ `/cards/*.webp`:** Block `location ~* \.(...|webp|...)$` sẵn có sẽ cache ảnh thẻ 30 ngày. Block `location ^~ /w/` dùng tiền tố `^~` nên sẽ không bị regex ảnh chặn.

### B. Database
- **Không cần chạy migration mới** nếu server đang chạy bản v2.2 (bảng `app_events` và cột `user_progress.notebook` đã có sẵn; server tự kiểm `ensureNotebookSchema()` khi khởi động).
- Nếu server chưa chạy v2.2, đảm bảo đã chạy `server/db/migrate-friends.sql` (chứa bảng `app_events`) và `server/db/migrate-notebook.sql`.

### C. Thứ tự các bước deploy `deploy.zip`
1. **Sao lưu trước:** Backup thư mục `/www/wwwroot/cowdi.net` (hoặc giữ nguyên `server/.env` & `server/storage/` — `deploy.zip` **không** chứa 2 mục này nên không ghi đè).
2. Upload `deploy.zip` lên `/www/wwwroot/cowdi.net/` qua aaPanel File Manager.
3. Giải nén (**Unzip / Overwrite**) ngay tại `/www/wwwroot/cowdi.net/`, sau đó xoá `deploy.zip`.
4. Kiểm tra thư viện & file bắt buộc trên server:
   ```bash
   cd /www/wwwroot/cowdi.net/server && npm install --omit=dev
   cd /www/wwwroot/cowdi.net && node scripts/verify-deploy.mjs
   ```
   Phải thấy thông báo `Tất cả module bắt buộc đều hợp lệ` rồi mới sang bước 5.
5. **Restart Node project** trong aaPanel (hoặc `pm2 restart all`).
6. Reload Nginx nếu vừa thêm `location ^~ /w/`.

---

## 3. Checklist quét thử 1 thẻ ngay sau khi deploy

In trang `image/vocab-flashcards/cowdi-test-cards-A4.pdf` (hoặc mở trực tiếp trên màn hình máy tính rồi giơ camera điện thoại quét):

| # | Bài kiểm tra | Kết quả mong đợi |
|---|---|---|
| 1 | Quét QR thẻ `mango` bằng camera iPhone / Android | Mở thẳng `https://cowdi.net/w/mango?v=q`, hiện thẻ `mango` có ảnh quả xoài, không có thanh tab dưới |
| 2 | Bấm **"Nghe Cowdi đọc"** lần 1 & lần 2 | Lần 1 đọc `mango`; lần 2 đọc `mango` rồi đọc câu ví dụ |
| 3 | Chạm vào thẻ để lật | Lật mượt sang mặt sau: phiên âm, nghĩa `Xoài`, Cowdi + câu ví dụ |
| 4 | Chưa đăng nhập: bấm **"Lưu từ này vào sổ tay của bé"** | Đăng nhập Google xong tự quay lại `/w/mango` và hiện *"Đã lưu vào sổ tay · Đã gặp 1/5"* |
| 5 | Gửi link `https://cowdi.net/w/mango` qua Zalo | Hiện khung xem trước `mango · Xoài — Cowdi English` kèm ảnh quả xoài |
| 6 | Mở `https://cowdi.net/w/abc-khong-co` | Hiện *"Cowdi chưa biết từ này. Bạn hãy thử quét thẻ khác."* + nút Về trang chủ |
| 7 | Mở `https://cowdi.net/w/%3Cscript%3E` | Trả HTTP 404 trang thân thiện, không phản chiếu chuỗi `<script>` |
