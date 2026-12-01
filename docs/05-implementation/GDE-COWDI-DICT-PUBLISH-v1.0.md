# GDE-COWDI-DICT-PUBLISH v1.0 — Hướng dẫn xuất bản Cowdi Dict lên Chrome Web Store & Edge Add-ons

| Mục | Giá trị |
|---|---|
| **Mã tài liệu** | `GDE-COWDI-DICT-PUBLISH` |
| **Phiên bản** | `1.0` · **Ngày tạo:** `2026-12-01` |
| **Chức năng** | `PLATFORM`, `FLASHCARD` |
| **Tài liệu liên quan** | [SDD-COWDI-DICT-v1.0.md](../04-design/SDD-COWDI-DICT-v1.0.md) |

---

## 1. Tạo gói `.zip` sạch quyền chuẩn Store

Ở thư mục gốc dự án, chạy lệnh:

```powershell
npm run ext:store
```

Lệnh này tự động thực hiện 3 việc:
1. Cập nhật gói từ điển tĩnh `cowdi-lexicon.json` mới nhất và bộ icon PNG (`16, 32, 48, 128 px`).
2. Tự động gỡ bỏ quyền `"scripting"` và các địa chỉ `localhost` khỏi `dist-extension/manifest.json` để vượt qua vòng quét bảo mật tự động của Google nhanh nhất (**1–3 ngày** thay vì chờ duyệt thủ công nhiều tuần).
3. Xuất file **`cowdi-dict-store-v1.0.0.zip`** ngay tại thư mục gốc dự án.

> **Lưu ý:** Sau khi chạy `npm run ext:store`, nếu muốn quay lại chế độ lập trình ở `localhost`, chỉ cần chạy lại `npm run ext:build`.

---

## 2. Các bước nộp lên Google Chrome Web Store

1. **Đăng ký tài khoản nhà phát triển:**
   - Truy cập `https://chrome.google.com/webstore/devconsole` (phí kích hoạt 1 lần duy nhất **\$5 USD** bằng thẻ Visa/Mastercard, yêu cầu bật xác thực 2 bước 2FA trên tài khoản Google).
2. **Tải gói `.zip` lên:**
   - Bấm **New Item** → Kéo thả file `cowdi-dict-store-v1.0.0.zip`.
3. **Điền tab Store Listing (Thông tin hiển thị):**
   - **Category:** `Education` (hoặc `Productivity` → `Education`).
   - **Language:** `Vietnamese (Tiếng Việt)`.
   - **Store Icon:** Dùng file `extension/public/icons/icon-128.png`.
   - **Screenshots (`1280 × 800 px`):** Tải lên `2–4` ảnh chụp màn hình thực tế (thẻ tra từ đơn có Mẹo nhớ Cowdi, thẻ dịch đoạn văn, và Popup Sổ từ).
   - **Official URL:** `https://cowdi.net` (xác minh quyền sở hữu `cowdi.net` trong Google Search Console cùng email Developer để hiện huy hiệu tích xác minh chính chủ).

---

## 3. Nội dung Copy-Paste cho tab Privacy Practices (Quan trọng nhất)

Google xét duyệt mục này bằng tiếng Anh. Bạn có thể copy nguyên văn các đoạn dưới đây dán vào form của Chrome Web Store:

### 3.1. Single Purpose Description
```text
Cowdi Dict provides instant English-to-Vietnamese word lookup, sentence translation, audio pronunciation, and personal vocabulary saving so learners can review words in context on Cowdi English.
```

### 3.2. Permission Justifications

- **`storage` justification:**
  ```text
  Used locally to store user preferences (such as disabled domains and accent settings), an LRU lookup cache to reduce redundant network requests, and the user's saved vocabulary list.
  ```

- **`contextMenus` justification:**
  ```text
  Adds a "Dịch với Cowdi Dict" right-click context menu option when the user selects text on a webpage.
  ```

- **`activeTab` justification:**
  ```text
  Used when the user opens the extension popup so they can view and toggle whether Cowdi Dict is enabled on the current website's hostname.
  ```

- **`host_permissions` (`translate.googleapis.com`, `api.dictionaryapi.dev`, `api.mymemory.translated.net`, `cowdi.net`) & Content Scripts justification:**
  ```text
  Content scripts detect user-initiated double-clicks or text selections on web articles to render an isolated Shadow DOM translation tooltip. Host permissions are used solely to fetch dictionary definitions/translations for user-selected text and, if the user signs into cowdi.net, to synchronize their saved vocabulary list.
  ```

- **Are you using remote code?** → Chọn **`No, I am not using remote code`**.

### 3.3. Data Usage Disclosures (Tick chọn trên CWS)
- Tick **Authentication information**: *Used only when the user signs into Cowdi English to sync their saved vocabulary across devices.*
- Tick **Website content**: *Processed only on-demand for the exact words/sentences explicitly selected by the user for translation; password inputs and browsing history are never read or collected.*
- Tick đủ **3 ô cam kết** của Google (không bán dữ liệu, không dùng cho mục đích ngoài chức năng chính, không dùng để chấm điểm tín dụng).
- **Privacy Policy URL:** Điền `https://cowdi.net/privacy` (đã tạo sẵn tại [src/pages/PrivacyPage.jsx](file:///f:/Document/GitHub/cowdi-english/src/pages/PrivacyPage.jsx) — nhớ deploy bản Web mới lên `cowdi.net` trước khi bấm *Submit for Review*).

---

## 4. Phát hành thêm lên Microsoft Edge Add-ons (Miễn phí \$0 — dùng cho cả Edge & Cốc Cốc)

1. Truy cập `https://partner.microsoft.com/dashboard/microsoftedge/overview` và đăng ký tài khoản cá nhân (**\$0 miễn phí**).
2. Tải lên **cùng file `cowdi-dict-store-v1.0.0.zip`** và dùng lại đúng bộ ảnh + câu giải trình ở Mục 3.
3. Sau khi duyệt, người dùng **Microsoft Edge** có thêm nguồn cài chính thức bên cạnh Chrome Web Store.

---

## 5. Khóa bảo mật CORS tùy chọn sau khi lên Store

Sau khi Chrome Web Store và Edge Add-ons cấp mã ID cố định (32 ký tự `a–p`), bạn có thể khai báo thêm vào `server/.env` trên VPS để chỉ định danh sách trắng chặt chẽ:

```env
ALLOWED_EXTENSION_IDS=abcdefghijklmnopabcdefghijklmnop
```
