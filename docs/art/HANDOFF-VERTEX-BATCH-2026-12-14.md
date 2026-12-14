# Bàn giao Pipeline Vẽ 3.622 Ảnh Thẻ Từ (Vertex AI Batch API) — 2026-12-14

> Tài liệu dành cho **máy cơ quan** (hoặc agent Antigravity / Claude Code tiếp nhận) để tiếp tục theo dõi, tải ảnh, xuất WebP và hoàn tất trọn bộ **3.622 thẻ từ Cowdi English**.

---

## 1. Trạng thái hiện tại (07:00 VN · 14/12/2026)

- **Ảnh đã có trong repo (`public/cards/` + `shared/card-keys.json`):** **`381 / 3.622`** thẻ (đã đồng bộ lên `origin/main`).
- **Tài khoản Google Cloud:** `hongson@ctu.edu.vn` · Project **`optimal-mender-517601-b8`** · Bucket **`cowdi-card-517601`** · Region **`us-central1`** · Model **`gemini-2.5-flash-image`**.
  - Đã bấm **Upgrade sang Full Account** (từ 18:29 ngày 13/12/2026), vẫn đang trừ vào gói **₫7.750.351 credit miễn phí** (hạn 14/03/2027, thẻ ngân hàng **₫0**).
  - Tốc độ nền của tài khoản mới Upgrade là **~60 ảnh/giờ (~1.440 ảnh/ngày)**, **0 lỗi** trên Batch API (-50% chi phí, tổng dự kiến ~₫1,6–2 triệu / ₫7,75 triệu credit).
- **13 job Batch API đang chạy song song trên Cloud (`JOB_STATE_RUNNING`, 0 lỗi):** tổng **`3.166` thẻ**, đã vẽ được **`716 / 3.166`** thẻ lúc 07:00 sáng 14/12/2026:

| Lô | Số thẻ trong job | Tiến độ lúc 07:00 (14/12) | Trạng thái | Ghi chú |
|---|---:|---:|---|---|
| **B01** | 20 | `19 / 20` | `RUNNING` | Lô test đầu; xong & thu về rồi mới gửi nốt **75 thẻ cuối của B01** |
| **B02** | 150 | `106 / 150` | `RUNNING` | Đủ phần còn thiếu của B02 |
| **B03** | 300 | `98 / 300` | `RUNNING` | Trọn lô B03 |
| **B04** | 278 | `12 / 278` | `RUNNING` | Đủ phần còn thiếu của B04 (22 thẻ đầu đã có sẵn trong repo) |
| **B05** | 300 | `34 / 300` | `RUNNING` | Trọn lô B05 |
| **B06** | 296 | `40 / 296` | `RUNNING` | Đủ phần còn thiếu của B06 |
| **B07** | 180 | `0 / 180` | `RUNNING` | Trọn lô B07 |
| **B08** | 300 | `9 / 300` | `RUNNING` | Trọn lô B08 |
| **B09** | 300 | `32 / 300` | `RUNNING` | Trọn lô B09 |
| **B10** | 300 | `26 / 300` | `RUNNING` | Trọn lô B10 |
| **B11** | 300 | `63 / 300` | `RUNNING` | Trọn lô B11 |
| **B12** | 300 | `262 / 300` | `RUNNING` | **Sắp xong đầu tiên!** |
| **B13** | 142 | `15 / 142` | `RUNNING` | Trọn lô B13 |

- Tất cả các job trên đều đã đính kèm 2 ảnh mẫu chuẩn **`public/cards/B01/001_hello@sm.webp`** & **`public/cards/B01/002_please@sm.webp`** (mặc định trong `scripts/gen-card-art-vertex.mjs`).

---

## 2. Thiết lập 1 lần trên máy cơ quan

1. **Pull code mới nhất:**
   ```bash
   git pull origin main
   ```
2. **Đặt file chìa khoá GCP Service Account** *(KHÔNG commit lên git)*:
   - Copy file `optimal-mender-517601-b8-166e22270f9f.json` (tức `~/.config/cowdi-gcp-key.json` từ máy nhà) sang máy cơ quan tại:
     - macOS/Linux: `~/.config/cowdi-gcp-key.json` (`chmod 600 ~/.config/cowdi-gcp-key.json`)
     - Windows: `C:\Users\<TenUser>\.config\cowdi-gcp-key.json`
3. **Khôi phục danh sách 13 job đang chạy:**
   - Copy sẵn từ file trong repo sang đúng vị trí script đọc:
     ```bash
     mkdir -p image/vocab-flashcards
     cp docs/art/vertex-jobs-active-2026-12-14.json image/vocab-flashcards/vertex-jobs.json
     ```
   - *(Không cần copy 2 job lỗi cũ từ đợt Free Trial — file `vertex-jobs-active-2026-12-14.json` đã lọc sạch chỉ giữ đúng 13 job đang chạy).*

---

## 3. Việc máy cơ quan / Agent cần làm tiếp

### Bước 1: Kiểm tra tiến độ ngay khi vào máy cơ quan
```bash
node scripts/gen-card-art-vertex.mjs --mode batch-status
```

### Bước 2: Thu ảnh tự động mỗi khi có lô đạt `JOB_STATE_SUCCEEDED`
- Chạy lệnh thu ảnh cho lô đã xong (script tự tải từ GCS, giải nén PNG vào `image/vocab-flashcards/raw/<Bxx>/`, xuất WebP `960px` + `@sm 480px` vào `public/cards/<Bxx>/`, cập nhật `shared/card-keys.json` và xuất trang duyệt `image/vocab-flashcards/review-<Bxx>.html`):
  ```bash
  node scripts/gen-card-art-vertex.mjs --mode batch-collect --batch B12
  ```
  *(Hoặc bỏ `--batch B12` để thu 1 lượt tất cả các lô đã `JOB_STATE_SUCCEEDED` và `collected=false`).*
- Nên đặt lịch hẹn giờ **mỗi 30 phút** trên máy cơ quan kiểm tra `batch-status` và tự động chạy `batch-collect` cho tới khi đủ hết các lô.

### Bước 3: Gửi nốt **75 thẻ cuối cùng của B01** (sau khi job B01 20 thẻ đã `collected=true`)
- **Lưu ý:** Chỉ gửi sau khi job test 20 thẻ B01 (`cowdi-cards-B01-2026-12-13T11-29-47`) đã `SUCCEEDED` và `collected=true` để không bị vẽ trùng 20 thẻ đó!
- Đảm bảo thư mục `image/vocab-flashcards/csv-batches/` có file CSV của B01 (nếu trên máy cơ quan chưa có, copy thư mục `image/vocab-flashcards/csv-batches/` từ máy nhà hoặc chạy `node scripts/generate-remaining-batches.mjs` cho B08–B13), rồi chạy:
  ```bash
  node scripts/gen-card-art-vertex.mjs --mode batch-submit --batch B01
  ```
- **Không dùng `--mode sync`** vì hạn mức tài khoản mới là ~60 ảnh/giờ (Sync đắt gấp đôi và bị 429; Batch API rẻ hơn 50% và 0 lỗi).

### Bước 4: Nghiệm thu & Commit sau khi xong toàn bộ
1. Kiểm tra tổng số thẻ trong `shared/card-keys.json` (mục tiêu ~3.622 thẻ; nếu có vài thẻ bị bộ lọc an toàn `IMAGE_PROHIBITED_CONTENT`, liệt kê ra chỉnh prompt nhẹ rồi vẽ bổ sung).
2. Mở các file `image/vocab-flashcards/review-Bxx.html` kiểm tra nhanh chất lượng nét vẽ.
3. Chạy `npm run build` kiểm tra không lỗi, commit `public/cards/` + `shared/card-keys.json` (hỏi người dùng trước khi `git push` / deploy).

### Bước 5: KHÓA AN TOÀN BILLING (BẮT BUỘC SAU KHI VẼ XONG!)
Vì tài khoản đã Upgrade lên Full Account, ngay sau khi tải đủ ảnh về máy phải làm 2 bước sau để chắc chắn không bao giờ bị trừ tiền thẻ ngân hàng:
1. Xoá toàn bộ file tạm trong bucket GCS **`cowdi-card-517601`** (thư mục `cowdi-cards/input/` và `cowdi-cards/output/`).
2. Vào **Google Cloud Console → Billing → Account management → Disable billing** cho project **`optimal-mender-517601-b8`**.
