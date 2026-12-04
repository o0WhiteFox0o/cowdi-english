# SDD-COWDI-DICT v1.0 — Tiện ích trình duyệt Cowdi Dict: Dịch nhanh kiểu DDict, Mẹo nhớ Cowdi & Đồng bộ Sổ từ

| Mục | Giá trị |
|---|---|
| **Mã tài liệu** | `SDD-COWDI-DICT` |
| **Phiên bản** | `1.0` · **Ngày tạo:** `2026-12-01` |
| **Chức năng liên quan** | `FLASHCARD`, `PLATFORM`, `LESSON`, `ECONOMY` |
| **Chủ sở hữu · Người duyệt** | Sonny (Product Owner) |
| **Trạng thái** | `Approved — Đã duyệt triển khai Đợt 1 (Extension MVP)` |
| **Chuẩn tham chiếu** | IEEE 1016-2009 · [STD-CODING-v1.0.md](../05-implementation/STD-CODING-v1.0.md) |
| **Tài liệu liên quan** | [ERD-COWDI-v3.1.md](ERD-COWDI-v3.1.md) · [SDD-FLASHCARD-AUDIO-UX-v1.4.md](SDD-FLASHCARD-AUDIO-UX-v1.4.md) · [SDD-ECONOMY-BATTLE-v2.1.md](SDD-ECONOMY-BATTLE-v2.1.md) |

**Lịch sử phiên bản**

| Ver | Ngày | Tác giả | Thay đổi |
|---|---|---|---|
| `1.0` | `2026-12-01` | Sonny + AI | Khởi tạo đặc tả chi tiết: kiến trúc MV3 Local-First 0đ, giao diện Shadow DOM, gói JSON cache, bảng `user_saved_words` và API đồng bộ |

---

## 1. Tổng quan & Nguyên tắc thiết kế

### 1.1. Mục tiêu sản phẩm
Xây dựng tiện ích mở rộng trình duyệt **Cowdi Dict** (chuẩn **Chromium Manifest V3** cho Google Chrome, Microsoft Edge, Cốc Cốc) giúp người dùng dịch nhanh từ vựng và đoạn văn tiếng Anh ngay trên mọi trang web tương tự **DDict**, đồng thời đóng vai trò **phễu thu hút người dùng miễn phí (Top-of-Funnel)** và **cầu nối thu thập từ vựng thực tế** đưa về hệ thống ôn tập của Cowdi English.

### 1.2. Phạm vi & Đối tượng sử dụng
1. **Khách cài miễn phí (Chưa có tài khoản Cowdi):** Dùng đầy đủ tính năng tra từ, dịch câu, nghe phát âm US/UK, xem *Mẹo nhớ Cowdi (`memoryTip`)* và lưu từ tạm trên trình duyệt mà **không bắt buộc đăng nhập**.
2. **Học viên Cowdi (Đã đăng nhập):** Tự nhận diện phiên đăng nhập từ Web Cowdi, hiển thị chấm màu trạng thái thuộc từ (`wordProgress.js`) ngay khi tra trên báo/web ngoài, và đồng bộ hai chiều danh sách từ đã lưu kèm câu ngữ cảnh gốc lên máy chủ Cowdi.

### 1.3. Năm nguyên tắc cốt lõi
1. **Chi phí vận hành 0đ (Local-First Translation):** Mọi truy vấn dịch thuật và phát âm chạy trực tiếp từ **Background Service Worker** trên trình duyệt người dùng kết hợp gói từ điển tĩnh đóng gói sẵn. Máy chủ Cowdi (`server/`) **không** làm proxy dịch thuật ở giai đoạn này để tránh nghẽn băng thông và tránh bị chặn IP (`HTTP 429`).
2. **Cách ly tuyệt đối giao diện (`Shadow DOM`):** Toàn bộ UI chèn vào trang web ngoài nằm trong `ShadowRoot` (`<cowdi-dict-root>`), bundle Content Script tối giản (`< 50 KB` gzipped), không rò rỉ CSS hai chiều.
3. **Không làm phiền (Non-intrusive UX):** Double-click dịch nhanh từ đơn; khi bôi đen cụm từ/câu dài chỉ hiện **nút tròn nhỏ 28×28 px** cạnh con trỏ (bấm vào mới bung bản dịch để không cản trở thao tác copy văn bản).
4. **Tách bảng lưu trữ độc lập:** Dữ liệu từ lưu từ Extension đặt ở bảng riêng `user_saved_words`, **không** ghi chung vào cột `LONGTEXT` của `user_progress` để tránh xung đột ghi đè (race condition) khi người dùng vừa mở tab học Cowdi vừa tra từ ở tab khác.
5. **Tuân thủ nghiêm Kinh tế v2 ([SDD-ECONOMY-BATTLE-v2.1.md](SDD-ECONOMY-BATTLE-v2.1.md)):** Hành động tra từ hoặc lưu từ trên Extension **tuyệt đối không cộng Sữa, Gem hay điểm kỹ năng Pet**. Người dùng chỉ nhận thưởng hợp lệ qua `postLedger()` khi hoàn thành phiên ôn tập các từ đó ở trong ứng dụng Cowdi.

---

## 2. Kiến trúc tổng thể & Cấu trúc mã nguồn

### 2.1. Sơ đồ luồng kiến trúc (Context & Interaction)

```mermaid
flowchart TD
    subgraph WebPage["Tab trình duyệt bất kỳ"]
        DOM["Văn bản người dùng chọn / Double-click"]
        CS["Content Script + Shadow DOM<br/>(&lt;cowdi-dict-root&gt;)"]
        DOM --> CS
    end

    subgraph ExtBG["Background Service Worker (MV3)"]
        Router["Message Router & Lemmatizer"]
        Cache["LRU Cache (chrome.storage.local)"]
        Pack["Kho từ Cowdi tĩnh (cowdi-lexicon.json)"]
        GTX["Google GTX / Chrome Translator Fallback"]
        Sync["Sync Manager (Batch & Retry)"]
    end

    subgraph CowdiServer["Cowdi Backend (server/)"]
        API["/api/dict/* (JWT requireAuth)"]
        DB[("MySQL: user_saved_words<br/>+ đọc user_progress.word_progress")]
        API --> DB
    end

    CS <-->|"chrome.runtime.sendMessage"| Router
    Router --> Cache
    Router --> Pack
    Router -->|"Từ IP máy người dùng"| GTX
    Router --> Sync
    Sync <-->|"HTTPS + Bearer JWT"| API
```

### 2.2. Cấu trúc thư mục đề xuất trong Monorepo
Đặt độc lập tại thư mục `extension/` ở gốc dự án để không ảnh hưởng quy trình build PWA hiện hành (`vite.config.js`):

```text
cowdi-english/
├── extension/
│   ├── public/
│   │   ├── manifest.json              # Cấu hình Chromium Manifest V3
│   │   ├── cowdi-lexicon.json         # File sinh tự động từ scripts/build-dict-pack.mjs
│   │   └── icons/                     # icon-16.png, icon-32.png, icon-48.png, icon-128.png
│   ├── src/
│   │   ├── background/
│   │   │   ├── index.js               # Entry Service Worker: lắng nghe message, context menu
│   │   │   ├── translator.js          # Pipeline: Cache -> Cowdi Pack -> GTX -> Fallback
│   │   │   ├── cacheStore.js          # Quản lý LRU Cache trên chrome.storage.local
│   │   │   └── syncClient.js          # Đồng bộ JWT, đẩy/kéo user_saved_words với server/
│   │   ├── content/
│   │   │   ├── index.js               # Bắt dblclick / mouseup / phím tắt, quản lý ShadowRoot
│   │   │   ├── DictTooltip.js         # Render thẻ dịch từ đơn / đoạn văn + phát âm
│   │   │   └── tooltip.css            # CSS nội bộ nạp riêng vào Shadow DOM
│   │   ├── popup/
│   │   │   ├── index.html
│   │   │   ├── PopupApp.jsx           # 3 tab: Tra nhanh · Sổ từ · Cài đặt
│   │   │   └── popup.css
│   │   └── shared/
│   │       ├── constants.js           # Khóa storage, giới hạn ký tự, TTL, hằng số UI
│   │       ├── lemmatizer.js          # Đưa từ chia về nguyên mẫu (dogs->dog, went->go)
│   │       └── storage.js             # Wrapper Promise cho chrome.storage.local
│   └── vite.extension.config.js       # Build ra thư mục dist-extension/
├── scripts/
│   └── build-dict-pack.mjs            # Rút trích từ + memoryTip từ src/data/vocab/*.js
└── server/
    ├── db/
    │   └── migrate-saved-words.sql    # Tạo bảng user_saved_words
    └── routes/
        └── dictSync.js                # API /api/dict/sync, GET/DELETE /api/dict/saved
```

### 2.3. Quyền hạn tối thiểu trong `manifest.json` (Manifest V3)
Chỉ xin đúng quyền cần thiết để quá trình xét duyệt lên **Chrome Web Store / Edge Add-ons** nhanh và không hiện cảnh báo nhạy cảm quá mức:
- `"manifest_version": 3`
- `"permissions"`: `["storage", "contextMenus"]`
- `"host_permissions"`: `["https://translate.googleapis.com/*"]` *(và domain API Cowdi production)*
- `"content_scripts"`: chạy ở `["http://*/*", "https://*/*"]`, `"run_at": "document_idle"`
- `"externally_connectable"`: `{ "matches": ["https://cowdi.vn/*", "https://*.cowdi.vn/*", "http://localhost:5173/*"] }` để Web Cowdi truyền thẳng trạng thái đăng nhập sang Extension.

---

## 3. Đặc tả Giao diện & Tương tác (UI/UX Specification)

### 3.1. Cơ chế kích hoạt trên trang web

| Thao tác | Điều kiện kích hoạt | Hành vi hiển thị | Mặc định |
|---|---|---|---|
| **Double-click chuột trái** | Văn bản chọn là **1 từ tiếng Anh** (`1–32` ký tự chữ cái/`-`/`'`), không nằm trong `<input>`, `<textarea>`, `[contenteditable]` | Mở ngay **Thẻ dịch từ đơn** cách từ 8 px | **Bật** |
| **Bôi đen văn bản (`mouseup`)** | Chọn từ `2` từ trở lên (tối đa `1.000` ký tự), giữ chuột yên `150 ms` | Hiện **Nút nổi Cowdi (`28×28 px`)** ở cuối vùng chọn; bấm nút mới mở **Thẻ dịch câu/đoạn** | **Bật** |
| **Phím tắt `Alt + D`** | Đang có văn bản bôi đen trên trang (hoặc mở khung tra nhanh nếu không bôi đen) | Mở ngay thẻ dịch cho vùng đang chọn | **Bật** |
| **Menu chuột phải** | Bấm chuột phải vào vùng văn bản đang chọn → *"🐄 Dịch với Cowdi Dict"* | Mở thẻ dịch ngay tại vị trí vùng chọn | **Bật** |

> **Quy tắc đóng thẻ:** Nhấn phím `Esc`, cuộn trang quá `160 px` (trừ khi đang cuộn bên trong thẻ), hoặc click chuột ra ngoài `<cowdi-dict-root>` sẽ đóng thẻ/nút nổi ngay lập tức.

### 3.2. Thiết kế Thẻ dịch nổi trong Shadow DOM (`DictTooltip`)

Kích thước: rộng `340 px` (co giãn `min(340px, 92vw)` trên màn nhỏ), cao tối đa `380 px` (cuộn dọc nội bộ nếu nghĩa dài), `z-index: 2147483646`, bo góc `14 px`, đổ bóng mềm. Tự động lật lên trên từ đang chọn nếu khoảng trống phía dưới viewport `< 220 px`.

#### Trạng thái A — Thẻ tra Từ đơn / Cụm từ ngắn

```text
┌────────────────────────────────────────────────────────┐
│ 🐄 chasing → chase              ● Đang nhớ   [⭐ Lưu] [×] │
│    /tʃeɪs/   ( 🔊 )  ( 🐢 )                            │
├────────────────────────────────────────────────────────┤
│ [động từ]  đuổi theo, săn đuổi, theo đuổi              │
│ [danh từ]  cuộc rượt đuổi, sự săn đuổi                 │
│                                                        │
│ ┌─ 💡 Mẹo nhớ Cowdi ─────────────────────────────────┐ │
│ │ 🐕 Ví dụ: "The dog is chasing its tail."           │ │
│ │ (Từ có trong chủ đề: Động vật · Thú cưng)          │ │
│ └────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

- **Dòng tiêu đề:** Nếu từ đang chọn là dạng biến đổi (`chasing`), hiển thị `chasing → chase` để người học nhận biết từ gốc.
- **Nhãn trạng thái học (`● Đang nhớ`):** Chỉ hiển thị khi người dùng đã đăng nhập Cowdi, dùng đúng bộ màu chuẩn tại `WORD_STATUS_UI` trong [src/features/vocab/wordProgress.js](file:///f:/Document/GitHub/cowdi-english/src/features/vocab/wordProgress.js) (`Chưa gặp` `#D3D1C7` · `Đang nhớ` `#97C459` · `Đã thuộc` `#3B6D11` · `Cần ôn` `#EF9F27`).
- **Hai nút loa chuẩn Flashcard v1.4:** `🔊` đọc tốc độ chuẩn (`rate: 0.95`), `🐢` đọc chậm (`rate: 0.55`) theo quy ước của [SDD-FLASHCARD-AUDIO-UX-v1.4.md](file:///f:/Document/GitHub/cowdi-english/docs/04-design/SDD-FLASHCARD-AUDIO-UX-v1.4.md).
- **Khối `💡 Mẹo nhớ Cowdi`:** Hiển thị khi từ gốc khớp trong `cowdi-lexicon.json` (gồm `illustration`, `memoryTip` và/hoặc câu ví dụ chuẩn).
- **Nút `[⭐ Lưu]` → `[✅ Đã lưu]`:** Bấm lần 1 lưu từ + tự động trích câu văn chứa từ đó trên DOM làm `contextSentence`; bấm lần 2 bỏ lưu.

#### Trạng thái B — Thẻ dịch Câu / Đoạn văn (`> 3` từ)

```text
┌────────────────────────────────────────────────────────┐
│ 🐄 Bản dịch tiếng Việt                     [📋 Copy] [×] │
├────────────────────────────────────────────────────────┤
│ Chú chó đang tự đuổi theo cái đuôi của mình ở sân sau. │
│ ( 🔊 Nghe câu gốc )                                    │
├────────────────────────────────────────────────────────┤
│ Từ vựng Cowdi trong câu:                               │
│  [+ chase: đuổi theo]   [+ tail: cái đuôi]             │
└────────────────────────────────────────────────────────┘
```

- **Gợi ý từ vựng trong câu:** Quét nhanh các từ trong câu gốc khớp với `cowdi-lexicon.json` (ưu tiên từ chưa thuộc), hiển thị tối đa `3` chip bấm `[+ word: nghĩa]` để người dùng lưu nhanh từ hay mà không cần bôi đen lại.

### 3.3. Giao diện Popup trình duyệt (`360 × 520 px`)

Khi bấm vào biểu tượng Cowdi Dict trên thanh công cụ trình duyệt, Popup gồm **Header trạng thái** + **3 Tab**:

```text
┌────────────────────────────────────────────────────────┐
│ 🐄 Cowdi Dict              [👤 Sonny · Đã đồng bộ ▾]   │
├─────────────────┬──────────────────┬───────────────────┤
│  🔍 Tra nhanh   │  ⭐ Sổ từ (18)   │   ⚙️ Cài đặt      │
├─────────────────┴──────────────────┴───────────────────┤
│ [ Nhập từ hoặc đoạn văn tiếng Anh / Việt...        ]   │
│ [ Tự phát hiện ⇄ Tiếng Việt ]              [ Dịch ]   │
│                                                        │
│ ── Tra gần đây ─────────────────────────────────────── │
│ • chase (/tʃeɪs/) — đuổi theo                    🔊 ⭐ │
│ • resilient (/rɪˈzɪliənt/) — kiên cường          🔊 ⭐ │
├────────────────────────────────────────────────────────┤
│ 🎮 Ôn 18 từ đã lưu cùng thú cưng trên Cowdi Web  ──►   │
└────────────────────────────────────────────────────────┘
```

- **Tab `🔍 Tra nhanh`:** Ô nhập liệu dịch hai chiều Anh ↔ Việt (`Ctrl + Enter` để dịch), bên dưới là 10 từ tra gần nhất.
- **Tab `⭐ Sổ từ (N)`:** Danh sách các từ đã bấm `⭐ Lưu` kèm câu ngữ cảnh gốc và domain nguồn (ví dụ `bbc.com`), nút phát âm `🔊`, nút xoá `🗑️`. Cuối tab luôn có banner CTA mở Web Cowdi (`https://<domain>/review?utm_source=cowdi_dict`). Nếu là khách chưa đăng nhập và đã lưu `>= 5` từ, hiển thị thanh nhắc nhẹ: *"Đăng nhập Cowdi miễn phí để không mất từ khi cài lại máy"*.
- **Tab `⚙️ Cài đặt`:**
  - Công tắc **"Bật Cowdi Dict trên `<domain hiện tại>`"** (thêm/bớt domain vào `disabledDomains`).
  - Bật/tắt Double-click dịch từ đơn.
  - Bật/tắt hiện nút nổi khi bôi đen.
  - Bật/tắt tự động phát âm khi tra từ đơn (`autoSpeak`, mặc định `Tắt` để tránh phát tiếng bất ngờ nơi công cộng).
  - Giọng đọc ưu tiên: `Anh - Mỹ (en-US)` hoặc `Anh - Anh (en-GB)`.

---

## 4. Cấu trúc Gói từ điển tĩnh & JSON Cache (`chrome.storage.local`)

### 4.1. Gói từ điển Cowdi đóng gói sẵn (`cowdi-lexicon.json`)
Sinh tự động bằng script `node scripts/build-dict-pack.mjs` quét toàn bộ các chủ đề trong `src/data/vocab/*.js`. Dữ liệu được tối ưu tên trường ngắn để giữ dung lượng file JSON dưới `300 KB`:

```json
{
  "version": "1.0.0",
  "generatedAt": "2026-12-01T08:00:00Z",
  "count": 1450,
  "entries": {
    "dog": {
      "w": "Dog",
      "p": "/dɒɡ/",
      "m": "Chó",
      "i": "🐕",
      "t": "Dog → \"đọc\" → chó (hot dog = xúc xích)",
      "e": "The dog is chasing its tail.",
      "tp": "Động vật"
    }
  }
}
```

- Khóa tra cứu là `wordId` chuẩn hóa theo đúng hàm `normalizeWordId()` trong [src/features/vocab/wordProgress.js](file:///f:/Document/GitHub/cowdi-english/src/features/vocab/wordProgress.js) (`trim().toLowerCase()`).
- **Bộ khử biến tố (`lemmatizer.js`):** Khi người dùng bôi đen từ `W`:
  1. Tra trực tiếp `normalizeWordId(W)`.
  2. Nếu chưa khớp, kiểm tra bảng ~180 động từ/danh từ bất quy tắc phổ biến (`went → go`, `children → child`, `mice → mouse`, `better → good`).
  3. Áp dụng quy tắc hậu tố tiếng Anh chuẩn (`-ies → -y`, `-es/-s`, `-ing` gấp đôi phụ âm như `running → run` hoặc thêm `-e` như `chasing → chase`, `-ed`, `-er/-est`).

### 4.2. Sơ đồ khóa trong `chrome.storage.local`
Sử dụng `chrome.storage.local` (hạn mức mặc định `10 MB` trên Manifest V3). Chia thành **4 khóa cấp cao** độc lập để giảm chi phí serialize mỗi lần đọc/ghi:

#### (1) `cowdi_dict_settings` — Cấu hình người dùng
```json
{
  "enabled": true,
  "dblClickWord": true,
  "selectionBubble": true,
  "autoSpeak": false,
  "voiceAccent": "en-US",
  "targetLang": "vi",
  "disabledDomains": ["localhost", "docs.google.com"]
}
```

#### (2) `cowdi_dict_cache` — Bộ nhớ đệm kết quả tra cứu (LRU Cache)
- **Giới hạn:** Tối đa `500` mục (`MAX_CACHE_ENTRIES = 500`), thời hạn sống `TTL = 30 ngày` (`2.592.000.000 ms`).
- **Chỉ cache** các truy vấn `<= 120` ký tự (từ đơn, thành ngữ, câu ngắn lặp lại); không cache đoạn văn dài để tiết kiệm bộ nhớ.
- **Khóa mục cache:** `${sl}:${tl}:${normalizedQuery}`.

```json
{
  "order": ["en:vi:chase", "en:vi:break a leg"],
  "items": {
    "en:vi:chase": {
      "q": "chase",
      "lemma": "chase",
      "sl": "en",
      "tl": "vi",
      "phonetic": "/tʃeɪs/",
      "translatedText": "đuổi theo",
      "posMeanings": [
        { "pos": "động từ", "terms": ["đuổi theo", "săn đuổi", "theo đuổi"] },
        { "pos": "danh từ", "terms": ["cuộc rượt đuổi", "sự săn đuổi"] }
      ],
      "cowdi": {
        "matched": true,
        "wordId": "chase",
        "illustration": "🐕",
        "memoryTip": "Chase → chạy theo săn bắt",
        "example": "The dog is chasing its tail.",
        "topicVi": "Động vật"
      },
      "provider": "gtx+cowdi",
      "cachedAt": 1796112000000
    }
  }
}
```

**Giải thuật thu hồi LRU (`evictIfNeeded`):**
1. Khi đọc trúng khóa `k`: xóa `k` khỏi vị trí cũ trong mảng `order` và đẩy lên đầu mảng (`order.unshift(k)`). Nếu `Date.now() - item.cachedAt > TTL` thì coi như cache miss và xóa mục đó.
2. Khi ghi khóa mới mà `order.length > 500`: cắt bỏ các khóa ở cuối mảng `order` (`order.pop()`) và xóa tương ứng trong `items`.

#### (3) `cowdi_dict_saved_local` — Sổ từ lưu tại máy & Hàng đợi đồng bộ
Dùng chung cho cả khách chưa đăng nhập (tối đa `500` từ local) và học viên đã đăng nhập (làm bộ đệm offline-first, tối đa `5.000` từ đồng bộ với MySQL):

```json
{
  "itemsByWordId": {
    "resilient": {
      "wordId": "resilient",
      "word": "resilient",
      "phonetic": "/rɪˈzɪliənt/",
      "meaningVi": "kiên cường, có khả năng phục hồi nhanh",
      "pos": "tính từ",
      "contextSentence": "Children are often remarkably resilient in the face of change.",
      "sourceDomain": "bbc.com",
      "sourceTitle": "How children adapt to new schools - BBC Future",
      "lookupCount": 2,
      "savedAt": 1796112100000,
      "updatedAt": 1796115000000,
      "deleted": false,
      "syncStatus": "pending"
    }
  }
}
```

- `syncStatus`: `'pending'` (mới thêm/sửa/xóa ở máy, chờ đẩy lên server) hoặc `'synced'` (đã khớp với `user_saved_words`).
- Khi người dùng bấm **Bỏ lưu** một từ đã từng đồng bộ: đánh dấu `deleted: true, syncStatus: 'pending', updatedAt: Date.now()` để lần đồng bộ kế tiếp xóa trên server rồi mới dọn khỏi `itemsByWordId` (tránh lỗi từ bị "sống lại" khi đồng bộ đa thiết bị).

#### (4) `cowdi_dict_auth` — Phiên đăng nhập & Bản đồ trạng thái thuộc từ
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 42,
    "displayName": "Sonny",
    "avatarUrl": "https://..."
  },
  "lastSyncAt": "2026-12-01T08:30:00.000Z",
  "wordStatusMap": {
    "dog": "known",
    "chase": "learning",
    "resilient": "review"
  }
}
```

---

## 5. Thiết kế Cơ sở dữ liệu (`user_saved_words`)

### 5.1. Ràng buộc tương thích hệ thống ([ERD-COWDI-v3.1.md](file:///f:/Document/GitHub/cowdi-english/docs/04-design/ERD-COWDI-v3.1.md))
- Tương thích **MySQL 5.5+ / MariaDB 10.x**, Engine `InnoDB`, bảng mã `utf8mb4_unicode_ci`.
- **Tuân thủ RK-005:** Không dùng kiểu cột `JSON`.
- **Giới hạn độ dài khóa chỉ mục 767 bytes trên MySQL 5.5/5.6:** Mọi cột `VARCHAR` nằm trong `UNIQUE KEY` hoặc `INDEX` với `utf8mb4` (4 bytes/ký tự) đều giới hạn `<= 191` ký tự (`word_id VARCHAR(128)`).
- **Tương thích `TIMESTAMP` MySQL 5.5:** Chỉ đặt `DEFAULT CURRENT_TIMESTAMP` cho `created_at`; cột `updated_at` dùng kiểu `DATETIME NOT NULL` cập nhật tường minh bằng `UTC_TIMESTAMP()` / `NOW()` trong câu SQL.
- **Khóa ngoại bắt buộc:** `user_id INT UNSIGNED NOT NULL` tham chiếu `users(id) ON DELETE CASCADE`.

### 5.2. DDL Migration (`server/db/migrate-saved-words.sql`)

```sql
-- Migration: Cowdi Dict v1.0 — Bảng sổ từ cá nhân lưu từ Extension / Web
-- Tương thích MySQL 5.5 / 5.6+ (InnoDB, utf8mb4, không dùng kiểu JSON, index <= 191 ký tự)

CREATE TABLE IF NOT EXISTS user_saved_words (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED    NOT NULL,
  word_id           VARCHAR(128)    NOT NULL COMMENT 'Chuẩn hoá trim().toLowerCase() khớp wordProgress.js',
  word              VARCHAR(128)    NOT NULL COMMENT 'Từ/cụm từ hiển thị gốc',
  phonetic          VARCHAR(128)    NOT NULL DEFAULT '',
  pos               VARCHAR(64)     NOT NULL DEFAULT '' COMMENT 'Từ loại chính: danh từ, động từ...',
  meaning_vi        VARCHAR(500)    NOT NULL COMMENT 'Nghĩa tiếng Việt ngắn gọn',
  context_sentence  TEXT            DEFAULT NULL COMMENT 'Câu ngữ cảnh nơi người học bắt gặp từ',
  source_domain     VARCHAR(191)    NOT NULL DEFAULT '' COMMENT 'Tên miền nguồn (vd: bbc.com), không lưu query nhạy cảm',
  source_title      VARCHAR(255)    NOT NULL DEFAULT '',
  source_type       ENUM('extension', 'web') NOT NULL DEFAULT 'extension',
  lookup_count      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  client_saved_at   DATETIME        NOT NULL COMMENT 'Thời điểm người dùng lưu trên client (UTC)',
  created_at        TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL COMMENT 'Cập nhật tường minh bằng NOW() tương thích MySQL 5.5',
  UNIQUE KEY uq_saved_user_word (user_id, word_id),
  KEY idx_saved_user_updated (user_id, updated_at),
  CONSTRAINT fk_saved_words_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

> **Quyền riêng tư (Privacy by Design):** Cột `source_domain` chỉ lưu hostname đã cắt sạch đường dẫn và query string (ví dụ lưu `mail.google.com` hoặc `bbc.com`, **không** lưu URL đầy đủ chứa token nội bộ hay nội dung cá nhân của người dùng).

---

## 6. Đặc tả API Đồng bộ & Cầu nối Đăng nhập

Tất cả endpoint đặt tại router mới `server/routes/dictSync.js`, gắn dưới tiền tố `/api/dict` trong `server/index.js`, bảo vệ bằng middleware `requireAuth` hiện có.

### 6.1. Cấu hình CORS & Cầu nối nhận JWT (Seamless Auth Bridge)
1. **CORS cho Extension:** Trong cấu hình `cors` của `server/index.js`, bổ sung kiểm tra `origin` khớp danh sách biến môi trường `ALLOWED_EXTENSION_ORIGINS` (ví dụ: `chrome-extension://<PROD_EXT_ID>`, và trong môi trường `NODE_ENV !== 'production'` cho phép `chrome-extension://*` ở localhost).
2. **Đồng bộ phiên đăng nhập tự động (2 chiều):**
   - **Chiều từ Web Cowdi → Extension:** Sau khi đăng nhập thành công tại Web Cowdi (hoặc khi mở trang chủ đã có JWT hợp lệ), Web gọi `chrome.runtime?.sendMessage(VITE_COWDI_EXT_ID, { type: 'COWDI_AUTH_TOKEN', token })`. Background của Extension gọi `GET /auth/status` xác thực lại rồi lưu vào `cowdi_dict_auth` và kích hoạt ngay `POST /api/dict/sync` để đẩy toàn bộ từ khách đã lưu trước đó lên tài khoản.
   - **Chiều từ Popup Extension → Web Cowdi:** Khi khách bấm *"Đăng nhập Cowdi"* trong Popup, mở tab mới tới `${FRONTEND_URL}/login?ext_id=${chrome.runtime.id}`; sau khi Google OAuth hoàn tất ở [server/routes/auth.js](file:///f:/Document/GitHub/cowdi-english/server/routes/auth.js), trang `/auth-callback` chuyển token về Extension và báo *"Đã kết nối thành công!"*.

### 6.2. Danh mục Endpoint

| Method | Path | Auth | Rate Limit | Mô tả |
|---|---|---|---|---|
| `POST` | `/api/dict/sync` | Bearer JWT | `20 req / phút / user` | Đồng bộ gộp (upsert/delete theo lô) từ Extension & trả về trạng thái mới nhất + `wordStatusMap` |
| `GET` | `/api/dict/saved` | Bearer JWT | `60 req / phút / user` | Lấy danh sách từ đã lưu (cho Extension hoặc màn Ôn tập trên Web) |
| `DELETE` | `/api/dict/saved/:wordId` | Bearer JWT | `60 req / phút / user` | Xóa lẻ một từ đã lưu khỏi sổ từ |

---

### 6.3. Chi tiết `POST /api/dict/sync`

Dùng cơ chế **Last-Write-Wins theo từng từ (`wordId`)**, đồng bộ vi sai (**Delta Sync** theo `lastSyncAt` để không phải tải lại cả 5.000 từ mỗi lần), kết hợp cộng dồn `lookup_count` và giới hạn tối đa `5.000` từ lưu/tài khoản (`MAX_SAVED_WORDS_PER_USER = 5000`, tương đương `~1.7 MB/học viên`).

**Request Body:**
```json
{
  "lastSyncAt": "2026-12-01T07:00:00.000Z",
  "changes": [
    {
      "wordId": "resilient",
      "word": "resilient",
      "phonetic": "/rɪˈzɪliənt/",
      "pos": "tính từ",
      "meaningVi": "kiên cường, có khả năng phục hồi nhanh",
      "contextSentence": "Children are often remarkably resilient in the face of change.",
      "sourceDomain": "bbc.com",
      "sourceTitle": "How children adapt to new schools",
      "lookupCount": 2,
      "savedAt": 1796112100000,
      "updatedAt": 1796115000000,
      "deleted": false
    },
    {
      "wordId": "oldword",
      "updatedAt": 1796115200000,
      "deleted": true
    }
  ]
}
```

**Quy tắc kiểm tra đầu vào (Server Validation):**
- `changes`: mảng tối đa `100` phần tử mỗi request (nếu client có `> 100` từ chờ đồng bộ thì cắt lô tuần tự).
- Chuẩn hóa `wordId = normalizeWordId(item.wordId || item.word)`: bỏ qua mục rỗng hoặc dài `> 128` ký tự, hoặc chỉ chứa số/ký tự đặc biệt.
- Cắt an toàn độ dài: `meaningVi` tối đa `500` ký tự, `contextSentence` tối đa `600` ký tự, `sourceDomain` chỉ giữ hostname hợp lệ tối đa `191` ký tự, loại bỏ thẻ HTML.

**Xử lý nghiệp vụ trên Server:**
1. Với mục `deleted: true`: thực thi `DELETE FROM user_saved_words WHERE user_id = ? AND word_id = ?`.
2. Với mục `deleted: false`: kiểm tra tổng số từ hiện có của `user_id`; nếu chưa vượt `5.000` từ (hoặc từ đã tồn tại), thực thi `INSERT ... ON DUPLICATE KEY UPDATE` cập nhật nghĩa/câu ngữ cảnh mới nhất và `updated_at = NOW()`.
3. Truy vấn danh sách thay đổi từ server trả về client (`items`): nếu `lastSyncAt` là `null` (đồng bộ lần đầu trên thiết bị mới) thì trả toàn bộ sổ từ; nếu đã có `lastSyncAt` thì chỉ trả các bản ghi có `updated_at > lastSyncAt` (tận dụng chỉ mục `idx_saved_user_updated`) để giữ gói tin phản hồi luôn nhẹ (`< 2 KB`) kể cả khi học viên lưu tới `5.000` từ.
4. Đọc cột `word_progress` của `user_id` từ bảng `user_progress`, tính trạng thái rút gọn (`new | learning | known | review`) cho các từ trong kho Cowdi + các từ trong `user_saved_words` để trả về `wordStatusMap`.
5. **Không gọi `postLedger()`**, không thay đổi `total_xp` hay `wallet_balances`.

**Response `200 OK`:**
```json
{
  "ok": true,
  "serverTime": "2026-12-01T08:30:05.000Z",
  "totalSaved": 18,
  "limit": 5000,
  "items": [
    {
      "wordId": "resilient",
      "word": "resilient",
      "phonetic": "/rɪˈzɪliənt/",
      "pos": "tính từ",
      "meaningVi": "kiên cường, có khả năng phục hồi nhanh",
      "contextSentence": "Children are often remarkably resilient in the face of change.",
      "sourceDomain": "bbc.com",
      "sourceTitle": "How children adapt to new schools",
      "lookupCount": 2,
      "savedAt": "2026-12-01T08:01:40.000Z",
      "updatedAt": "2026-12-01T08:30:05.000Z"
    }
  ],
  "wordStatusMap": {
    "dog": "known",
    "chase": "learning",
    "resilient": "new"
  }
}
```

---

### 6.4. Chi tiết `GET /api/dict/saved` & `DELETE /api/dict/saved/:wordId`

- **`GET /api/dict/saved?limit=100&offset=0`**
  - Trả về `{ items, total, limit, offset }` sắp xếp theo `updated_at DESC`.
  - Được tái sử dụng trực tiếp bởi trang Ôn tập ([src/features/review/ReviewPage.jsx](file:///f:/Document/GitHub/cowdi-english/src/features/review/ReviewPage.jsx)) để hiển thị bộ thẻ **"🌐 Từ lưu khi đọc Web"**.
- **`DELETE /api/dict/saved/:wordId`**
  - Xóa bản ghi `(req.user.id, normalizeWordId(req.params.wordId))`. Trả về `{ ok: true, deleted: 1 }`.

**Bảng mã lỗi chuẩn:**

| HTTP | `code` | Khi nào xảy ra | Hành vi phía Extension |
|---|---|---|---|
| `400` | `INVALID_PAYLOAD` | `changes` không phải mảng hoặc vượt `100` mục | Bỏ lô lỗi, ghi `console.warn` |
| `401` | `UNAUTHORIZED` | JWT hết hạn hoặc không hợp lệ | Xóa `token` trong `cowdi_dict_auth`, giữ nguyên `cowdi_dict_saved_local` trên máy và hiển thị nút *"Đăng nhập lại"* |
| `409` | `SAVED_LIMIT_REACHED` | Vượt quá `5.000` từ lưu/tài khoản | Báo trên Popup: *"Sổ từ đã đầy (5.000/5.000), hãy ôn và dọn bớt các từ đã thuộc"* |
| `429` | `RATE_LIMITED` | Gọi quá giới hạn/phút | Tạm hoãn đồng bộ theo exponential backoff (`30s → 2m → 10m`) |

---

## 7. An toàn bảo mật & Xử lý sự cố dịch thuật

1. **Chống XSS tuyệt đối trên trang web ngoài:**
   - Văn bản lấy từ trang web và kết quả trả về từ API dịch ngoài **chỉ** được gán qua `textContent` (hoặc JSX escape tự động của React/Preact), tuyệt đối **không** dùng `innerHTML` hay `dangerouslySetInnerHTML`.
2. **Không can thiệp vùng nhạy cảm:**
   - Tự động bỏ qua sự kiện chuột trong `<input>`, `<textarea>`, `[contenteditable="true"]`, và các trang nội bộ của trình duyệt (`chrome://*`, `edge://*`, Chrome Web Store).
3. **Chuỗi dự phòng dịch thuật (Translation Fallback Chain):**
   - **Bước 1:** Gọi `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&dt=bd&dt=rm&dj=1&q=...` với timeout `4.000 ms`.
   - **Bước 2 (Fallback 1):** Nếu trình duyệt có hỗ trợ `self.Translator` (Chrome Built-in AI Translator API `en → vi`), dịch cục bộ ngay trên máy.
   - **Bước 3 (Fallback 2):** Gọi endpoint miễn phí `https://api.mymemory.translated.net/get?q=...&langpair=en|vi` (timeout `5.000 ms`).
   - **Bước 4 (Offline hoàn toàn):** Nếu mất mạng, vẫn trả về kết quả từ `cowdi_dict_cache` hoặc `cowdi-lexicon.json` kèm dòng chú thích *"Đang ngoại tuyến — hiển thị từ điển Cowdi có sẵn"*.

---

## 8. Quyết định thiết kế & Lộ trình triển khai

### 8.1. Bảng quyết định thiết kế (Design Decisions)

| Mã | Chủ đề | Quyết định chốt | Lý do |
|---|---|---|---|
| `DEC-DICT-01` | Nơi gọi API dịch | Gọi trực tiếp từ Background Service Worker của người dùng | Chi phí server = 0đ, không bị Google khóa IP máy chủ Cowdi khi lượng cài đặt miễn phí tăng cao |
| `DEC-DICT-02` | Cách ly UI trên web ngoài | Bắt buộc dùng `Shadow DOM` + CSS nội bộ độc lập | Không bị xung đột CSS với Bootstrap/Tailwind của các báo điện tử hoặc mạng xã hội |
| `DEC-DICT-03` | Nơi lưu sổ từ trên DB | Bảng mới `user_saved_words` (không gộp vào `user_progress`) | Tránh phình dòng `user_progress` và tránh ghi đè mất dữ liệu khi mở song song Web + Extension |
| `DEC-DICT-04` | Phần thưởng Kinh tế v2 | Không thưởng Sữa/XP khi tra hoặc lưu từ trên Extension | Chặn triệt để lỗ hổng dùng script tự động lưu/tra từ cày tài nguyên (phù hợp `ERD-COWDI-v3.1.md` §3.1) |
| `DEC-DICT-05` | Chế độ mặc định khi bôi đen câu | Hiện nút nổi 28×28 px thay vì bung thẻ lớn ngay | Giữ trải nghiệm đọc và copy văn bản tự nhiên, không gây ức chế như các tiện ích dịch tự bung |
| `DEC-DICT-06` | Giới hạn Sổ từ cá nhân | Tối đa `5.000` từ/học viên đã đăng nhập (`~1.7 MB/user`) + Delta Sync theo `lastSyncAt` (`500` từ local cho khách) | Đủ rộng cho người học nhiều năm không chạm trần, gói tin đồng bộ hàng ngày vẫn `< 2 KB`, mà vẫn chặn được bot spam làm đầy ổ cứng DB |

### 8.2. Lộ trình triển khai 3 đợt (Rollout Plan)

- **Đợt 1 — Extension MVP (Local-First, chưa cần sửa DB/Server):**
  - Viết `scripts/build-dict-pack.mjs` đóng gói `cowdi-lexicon.json` + `lemmatizer.js`.
  - Dựng `extension/` (Manifest V3): Content Script + Shadow DOM Tooltip + Background gọi GTX + TTS US/UK + LRU Cache + Lưu từ local + Popup 3 tab.
  - Kiểm thử trực tiếp bằng `Load unpacked` trên Chrome / Edge / Cốc Cốc.
- **Đợt 2 — Đồng bộ tài khoản Cowdi:**
  - Chạy migration `server/db/migrate-saved-words.sql`.
  - Viết `server/routes/dictSync.js` (`/api/dict/sync`, `GET/DELETE /api/dict/saved`) kèm unit test tại `server/routes/dictSync.test.js`.
  - Kết nối `externally_connectable` đồng bộ JWT và hiển thị chấm trạng thái từ (`wordStatusMap`).
- **Đợt 3 — Khép kín vòng lặp học trên Cowdi Web:**
  - Thêm mục **"🌐 Từ đã lưu khi lướt Web"** trên [src/features/review/ReviewPage.jsx](file:///f:/Document/GitHub/cowdi-english/src/features/review/ReviewPage.jsx), cho phép lật thẻ Flashcard (kèm câu ví dụ thực tế người dùng đã đọc) và cập nhật điểm nhớ vào `wordProgress.js`.

### 8.3. Danh sách ca kiểm thử nghiệm thu (Acceptance Test Cases)

| Mã | Kịch bản kiểm thử | Kết quả mong đợi |
|---|---|---|
| `TC-DICT-01` | Double-click vào từ `"dogs"` trên trang báo tiếng Anh | Hiện thẻ dịch `dogs → dog`, phiên âm `/dɒɡ/`, nghĩa tiếng Việt, emoji `🐕` và `memoryTip` từ kho Cowdi trong `< 200 ms` |
| `TC-DICT-02` | Tra lại cùng từ `"dogs"` lần thứ 2 (kể cả khi ngắt mạng) | Trả kết quả tức thì từ `cowdi_dict_cache` (`0` request mạng phát sinh) |
| `TC-DICT-03` | Bôi đen cả câu 12 từ trên trang web | Chỉ hiện nút tròn 28×28 px cạnh con trỏ; bấm vào nút mới bung thẻ dịch câu + chip gợi ý từ Cowdi trong câu |
| `TC-DICT-04` | Bôi đen chữ bên trong ô `<input>` hoặc `<textarea>` | Không hiện nút nổi, không mở thẻ dịch khi double-click |
| `TC-DICT-05` | Bật công tắc *"Tắt trên trang web này"* trong Popup | Trang hiện tại ngừng hiện nút/thẻ dịch ngay lập tức mà không cần tải lại trang |
| `TC-DICT-06` | Khách chưa đăng nhập bấm `[⭐ Lưu]` 5 từ trên BBC News | 5 từ kèm câu ngữ cảnh gốc và `sourceDomain: "bbc.com"` xuất hiện trong tab `⭐ Sổ từ` của Popup + hiện banner mời đồng bộ Cowdi |
| `TC-DICT-07` | Khách đang có 5 từ local tiến hành đăng nhập Cowdi trên Web | Extension nhận JWT, gọi `POST /api/dict/sync`, cả 5 từ được lưu vào bảng `user_saved_words` mà không mất từ nào |
| `TC-DICT-08` | Trang web chứa đoạn văn có mã độc `<img src=x onerror=alert(1)>` được bôi đen dịch | Hiển thị dưới dạng văn bản thuần trong Shadow DOM, không thực thi mã JavaScript |
| `TC-DICT-09` | Kiểm tra ví Sữa (`wallet_balances` / `wallet_ledger`) sau 50 lần gọi `/api/dict/sync` | Số dư Sữa, Gem, điểm kỹ năng Pet không thay đổi |
| `TC-DICT-10` | Chạy lại `migrate-saved-words.sql` 2 lần liên tiếp trên MySQL | Thực thi thành công idempotent, không báo lỗi, không mất dữ liệu cũ |
