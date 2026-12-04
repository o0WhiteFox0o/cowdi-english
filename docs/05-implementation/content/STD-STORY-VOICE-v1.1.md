# STD-STORY-VOICE v1.1 — ĐÃ THAY THẾ BỞI v2.0 (chỉ còn hiệu lực mục 4: Dàn nhân vật NPC)

> **03/12/2026:** Luật giọng văn (V1–V9) và bảng câu dẫn `int-u1` trong tài liệu này đã được thay bằng [STD-STORY-VOICE-v2.0.md](STD-STORY-VOICE-v2.0.md) (giọng sách giáo khoa tiểu học, lời giao việc `"Bạn hãy…"`, không từ đệm, không dấu `"!"` trong lời dẫn). Khi hai tài liệu mâu thuẫn, **theo v2.0**.
> Còn hiệu lực tại đây: **Mục 4 (Dàn nhân vật NPC quản lý động, token `{tom}`…)** và lưu ý `"Mr. Son"`.

## 1. Vì sao lời cũ lủng củng

| Lỗi | Ví dụ cũ | Nguyên nhân gốc |
|---|---|---|
| **Hai nguồn kịch bản** | Người test vẫn thấy "Con giúp ông chào khách…" dù `story-season2.js` đã sửa | 12 file bài học (`general/greetings.js`, `school.js`…) còn khối `story:` cũ, được ưu tiên cao hơn `story-season2.js`. **Đã gỡ**, thêm test S9 chặn tái diễn |
| Luật chơi bị nhét vào lời truyện | "…Đọc kỹ rồi tìm lại nha!" | Màn chuyển chỉ hiện luật chơi khi không có câu dẫn. **Đã sửa:** luật chơi luôn hiện |
| Lặp khuôn | "Mình cùng làm quen với…", "bị sương làm nhoè" | Viết theo mẫu điền chỗ trống |
| "Sương" ở gần mọi câu | 5–6 lần mỗi bài | Ẩn dụ bị dùng mòn |
| Câu nhồi 2–3 ý, nhiều từ đệm | "…rồi, bạn giúp Lan giới thiệu nha!" | Vừa kể, vừa nêu khó khăn, vừa giao việc trong một câu |

## 2. Luật viết (v1.1)

| # | Luật | Ví dụ đúng |
|---|---|---|
| V1 | Mỗi câu dẫn màn có **2 phần**: (a) **ngữ cảnh**, tức ai, ở đâu, đang gặp chuyện gì; (b) **yêu cầu rõ ràng**, tức người học làm gì, dùng đúng động từ của màn (nghe, đọc, viết/ghép câu, nói/trả lời/hỏi) | "Tấm bảng chào khách ở bến đã mờ gần hết chữ. Bạn đọc giúp nhé." |
| V2 | Yêu cầu nên **cụ thể theo nhiệm vụ**, không chung chung | "Bạn nghe xem khách mua mấy vé nhé." tốt hơn "Bạn nghe giúp nhé." |
| V3 | Câu dẫn **≤ 25 chữ** sau khi thay tên (test S1 tự kiểm). Mở ải được thêm một lời mời ngắn ("Mình chào nhé?") | |
| V4 | **"Sương"** chỉ ở Mở ải, màn Boss và tối đa một màn khác trong bài | |
| V5 | Không lặp một khuôn **ngữ cảnh** quá một lần mỗi tập. Lời yêu cầu được lặp động từ nhưng phải đổi đối tượng | |
| V6 | Gọi người học là **"bạn"**; mỗi câu tối đa **một** từ đệm. Từ v1.1 dùng **"nhé"** (theo câu mẫu của Sonny) | |
| V7 | Hình ảnh cụ thể miền Tây, động từ cụ thể. Tránh từ dịch máy ("dỏng tai", "le lói sáng") | |
| V8 | **Không viết cứng tên nhân vật.** Dùng token ở mục 4 | `{tom}` thay cho "thầy Sơn" |
| V9 | Thoại Boss ngắn, có nhịp; câu "Sai" luôn nhẹ nhàng, mời thử lại | |

## 3. int-u1 bản cuối (đã áp vào dữ liệu, hiển thị sau khi thay tên)

| Chỗ | Câu dẫn |
|---|---|
| greetings · Mở ải | Sáng nay thầy Sơn cập bến thăm làng. Thầy mới đến, chẳng ai dám chào thầy trước. Mình chào nhé? |
| greetings · Gặp từ | Hello, hi, good morning… Đây là những lời chào đầu tiên. Mình cùng làm quen nhé. |
| greetings · Nghe | Một vị khách vừa nói gì đó với ông Tư, mà ông nghe không rõ. Bạn nghe giúp ông nhé. |
| greetings · Đọc | Tấm bảng chào khách ở bến đã mờ gần hết chữ. Bạn đọc giúp nhé. |
| greetings · Viết | Ông Tư muốn viết lại lời chào lên tấm bảng gỗ. Bạn viết giúp ông nhé. |
| greetings · Nói | Thầy Sơn đang đứng ngay trước mặt. Bạn chào thầy thật to nhé! |
| greetings · Boss | Xa xa, có ai đứng gật gù mãi trong sương. Mình lại gần hỏi thử nhé. |
| family · Mở ải | Trên đò, Lan khoe với Minh tấm ảnh gia đình. Sương làm mờ mất mấy gương mặt. Mình gọi tên từng người nhé? |
| family · Gặp từ | Bố, mẹ, anh, chị… Trong ảnh có những ai? Mình làm quen với tên gọi từng người nhé. |
| family · Nghe | Lan chỉ vào từng người trong ảnh và kể. Bạn nghe xem đó là ai nhé. |
| family · Đọc | Mặt sau tấm ảnh có ghi tên từng người. Bạn đọc xem ai là ai nhé. |
| family · Viết | Lan muốn viết vài dòng giới thiệu gia đình gửi thầy Sơn. Bạn ghép câu giúp Lan nhé. |
| family · Nói | Ông Tư ghé nhìn tấm ảnh: "Ai đây con?" Bạn trả lời giúp Lan nhé. |
| family · Boss | Ở mũi đò, một bóng ai đứng im lìm trong sương. Mình lại xem là ai nhé. |
| colors · Mở ải | Lá cờ hiệu trên mũi đò đã bạc hết màu. Mình cùng Lan gọi từng màu về lại nhé! |
| colors · Gặp từ | Đỏ, xanh, vàng, tím… Màu nào cũng có tên tiếng Anh. Mình học từng màu nhé. |
| colors · Nghe | Cô bán áo trên đò đang rao từng màu áo. Bạn nghe xem cô rao màu gì nhé. |
| colors · Đọc | Bảng giá áo phai chữ, chỉ còn đọc được vài dòng. Bạn tìm giúp màu áo trên bảng nhé. |
| colors · Viết | Bé Mai thích áo màu hồng và màu tím. Bạn ghép câu giúp Lan ghi lại nhé. |
| colors · Nói | Thầy Sơn thích màu gì nhỉ? Bạn hỏi thầy bằng tiếng Anh nhé! |
| colors · Boss | Cờ vừa có màu, sương xám lại cuộn về. Mình ra mũi đò xem sao nhé. |
| numbers · Mở ải | Khách lên đò mỗi lúc một đông, ông Tư đếm mãi không xong. Bạn phụ ông đếm nhé? |
| numbers · Gặp từ | One, two, three… Mình cùng đếm bằng tiếng Anh nhé! |
| numbers · Nghe | Một vị khách nói số vé, nhưng gió sông thổi bạt mất. Bạn nghe xem khách mua mấy vé nhé. |
| numbers · Đọc | Cuốn sổ đếm khách của ông bị nước sông làm ướt. Bạn đọc lại số khách giúp ông nhé. |
| numbers · Viết | Ông Tư cần ghi số khách lên cọc gỗ. Bạn viết giúp ông nhé. |
| numbers · Nói | Bé Mai hỏi bạn năm nay mấy tuổi. Bạn trả lời bằng tiếng Anh nhé! |
| numbers · Boss | Đò ra giữa sông lại gặp bóng ai gật gù trong sương. Mình lại gần chào thử nhé. |
| Kết tập | Nhờ các bạn, ông cũng học được chữ "Hello". Vui ghê! |

Câu tiếng Anh giữ nguyên, riêng "Mr. Tom" đổi thành "Mr. Son".

## 4. Dàn nhân vật NPC quản lý động

**Mô hình** (giống Pet: mặc định trong code, ghi đè trong DB, admin sửa trên web):

```
shared/human-cast.js (mặc định) ──┐
                                   ├─► HUMAN_CAST (client) ──► fillCast() ──► mọi câu truyện
bảng npc_cast ◄─ /admin/npc ──────┘    GET /api/npc-cast, lưu localStorage
```

- **Mã vai** (`tom`, `ong_tu`, `minh`…) là khoá cố định: gắn với ảnh `/image/npc/<mã>.webp` và `speaker_id` trong kịch bản. Đổi người đóng vai thì sửa tên, không đổi mã.
- **Token trong kịch bản:**

| Token | Ra | Dùng khi |
|---|---|---|
| `{tom}` | thầy Sơn | gọi tên đầy đủ (tự viết hoa đầu câu) |
| `{tom.title}` | thầy | đại từ thay cho nhân vật: "Thầy mới đến", "chào thầy" |
| `{tom.name}` | Sơn | chỉ tên |
| `{tom.en}` | Mr. Son | trong câu tiếng Anh |
| `{tom.name_en}` | Son | tên trong câu tiếng Anh, không danh xưng |

- **Trang `/admin/npc`:** sửa xưng hô, tên Việt, tên Anh, vai trong truyện, **thành viên nhóm đóng vai** (ghi chú nội bộ, không gửi cho người học), có ô xem thử câu mẫu. Thêm được vai mới; vai gốc không tắt được (kịch bản đang dùng), nút "Mặc định" để trả về như cũ. Ảnh nhân vật vẫn quản lý ở `/admin/images` → NPC.
- **Kiểm tra dữ liệu:** cấm ký tự `{ } < >` trong tên để không phá token hay chèn HTML; giới hạn độ dài theo cột.
- **Độ trễ:** API công khai cache 5 phút; trình duyệt áp bản lưu gần nhất ngay khi mở app nên không chớp tên cũ.

**Triển khai:** `node scripts/run-npc-cast-migration.js` (tạo bảng `npc_cast`, ghi sẵn thầy Sơn). Chưa chạy migration thì API trả danh sách rỗng, app dùng mặc định trong code (cũng đã là thầy Sơn).

## 5. Phạm vi và việc còn lại

| Hạng mục | Trạng thái |
|---|---|
| Kịch bản Mùa 2 (39 bài) + câu mặc định: tên nhân vật → token | Xong, test C4 chặn tên cứng |
| Nội dung bài học (đoạn đọc, câu hỏi, đáp án): "Mr. Tom / thầy Tom" → "Mr. Son / thầy Sơn" | Đổi **cứng** (đáp án được chấm điểm nên chưa dùng token) |
| Tên vùng "Bến Đò Ông Tư" (`regions.js`) | Giữ nguyên; nếu đổi người đóng ông Tư thì cần sửa tay |
| Viết lại 35 bài int-u2 → u10 theo luật v1.1 | Xong 29/11 (Sonny duyệt int-u1). Toàn văn: `KICH-BAN-DAN-NHAP-MUA2-v2.0.md`. Test S10 tự kiểm luật V1, V4, V7 |

**Lưu ý "Mr. Son":** trong tiếng Anh, "son" còn nghĩa là *con trai*, mà bài Family có dạy từ này; giọng đọc máy cũng sẽ đọc là /sʌn/. Nếu thấy dễ gây nhầm, đổi tên tiếng Anh ở `/admin/npc` (ví dụ "Mr. Sonny") là cả kịch bản đổi theo. Riêng nội dung bài học phải đổi lại bằng lệnh thay thế.
