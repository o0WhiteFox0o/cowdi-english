# STD-STORY-VOICE v2.0 — Giọng sách giáo khoa tiểu học cho lời dẫn truyện

> 03/12/2026 · Thay **v1.1** ([STD-STORY-VOICE-v1.1.md](STD-STORY-VOICE-v1.1.md) — giọng trò chuyện "bạn … nhé") theo yêu cầu của Sonny: lời dẫn truyện phải theo chuẩn **sách giáo khoa tiểu học thập niên 1990**. Lời giao việc dùng **"Bạn hãy…"** (Sonny chốt 03/12).
> Phạm vi: Mùa 1–2 (Mới học, Trung bình): `shared/story-season2.js`, `shared/story-defaults.js`, kho `screen_intro`, lời phản hồi Boss. **Không áp** cho nhóm Luyện thi (giữ giọng hiện tại).
> Mục 4 (dàn nhân vật NPC, token `{tom}`…) của [STD-STORY-VOICE-v1.1.md](STD-STORY-VOICE-v1.1.md) **giữ nguyên**, không chép lại ở đây.

---

## 1. Khác gì v1.1

| | v1.1 (bỏ) | v2.0 |
|---|---|---|
| Người kể | Pet / "mình" trò chuyện với bé | Kể ở **ngôi thứ ba**, điềm đạm, như lời sách |
| Lời giao việc | "Bạn đọc giúp nhé." | "**Bạn hãy** đọc lại lời chào trên tấm bảng." |
| Từ đệm cuối câu | "nhé" bắt buộc | **Cấm** trong lời dẫn: nhé, nha, nè, nhỉ, hen, ghê |
| Dấu chấm than | Thoải mái | **Cấm** trong lời dẫn; chỉ có trong lời nhân vật (trong ngoặc kép) |
| Phương ngữ | Khuyến khích ("trật rồi") | Lời dẫn dùng **tiếng Việt chuẩn toàn dân**. Chất miền Tây nằm ở **cảnh vật** (bến đò, ghe, rặng trúc), không nằm ở từ địa phương |
| Lời phản hồi Boss | Cảm thán ("Trúng rồi!") | "**Đúng rồi.** / **Rất tốt.** / **Chính xác.**" hoặc "**Chưa đúng.**" + một câu tả việc xảy ra |

## 2. Luật viết

| # | Luật | Kiểm tự động |
|---|---|---|
| G1 | Lời dẫn kể ở ngôi thứ ba, tả **ai, ở đâu, lúc nào, đang làm gì**. Không xưng "mình". | Duyệt tay |
| G2 | Mỗi câu **một ý, đủ chủ ngữ và vị ngữ, ≤ 15 chữ** (sau khi thay tên). Cả câu dẫn màn ≤ 25 chữ. | S14 |
| G3 | Câu dẫn màn = 1–2 câu cảnh + **1 câu giao việc bắt đầu bằng "Bạn hãy"**, dùng đúng động từ của màn: Gặp từ → làm quen/học/đếm; Nghe → nghe; Đọc → đọc; Viết → viết/ghép câu; Nói → chào/trả lời/hỏi/nói; Boss → lại/ra/vào/xem/hỏi/chào/giải/bước/tìm. | S15 |
| G4 | Lời dẫn **không** có từ đệm: nhé, nha, nè, nhỉ, hen, ghê. | S16 |
| G5 | Lời dẫn **không** có dấu "!". Lời nhân vật trong ngoặc kép được dùng, tối đa một dấu. | S16 |
| G6 | Từ ngữ chuẩn mực, trong sáng. Tránh khẩu ngữ ("chẳng ai dám", "vui ghê", "xem sao"), từ dịch máy ("dỏng tai", "le lói"), chữ Anh lẫn trong câu Việt ("Legendary"). | Duyệt tay + danh sách cấm của S10 |
| G7 | Lời nhân vật lễ phép, đúng vai: trẻ với người lớn có "dạ, thưa"; người lớn gọi trẻ là "cháu", "các cháu" (không phải "con" nếu không phải ông bà, cha mẹ ruột). | Duyệt tay |
| G8 | Lời phản hồi Boss (màn trắc nghiệm): mở đầu **"Đúng rồi." / "Rất tốt." / "Chính xác."** hoặc **"Chưa đúng."**, rồi **một** câu tả điều xảy ra với Boss hoặc cảnh vật. Giữ V10, V11 (không động từ nói/viết/kể/hỏi; không "thử lại"). | S11, S12, S17 |
| G9 | Giữ V4 (chữ "sương" ≤ 3 lần mỗi bài) và V8 (token tên nhân vật). | S10, C4 |

## 3. Test tự động (trong `shared/story-season2.test.js`)

```js
const FILLER = /(?<!\p{L})(nhé|nha|nè|nhỉ|hen|ghê)(?!\p{L})/iu;   // KHÔNG dùng \b với tiếng Việt
const stripQuotes = (s) => s.replace(/"[^"]*"|“[^”]*”/g, '');           // lời nhân vật được miễn G4, G5
```

| Mã | Kiểm |
|---|---|
| S11 | Mọi `lines.hit` / `lines.wrong` (10 unit + `GENERIC_BOSS_LINES`): không chứa động từ tạo lời nói/viết/kể/hỏi của người học (V10) |
| S12 | Mọi `lines.wrong`: không chứa `thử lại` (V11) |
| S13 | Mỗi Boss có đúng 3 `hit`, 2 `wrong`; mỗi câu ≤ 15 chữ sau `fillCast` |
| S14 | Mỗi câu (tách theo `. ! ? …`) ≤ 15 chữ sau `fillCast`; mỗi câu dẫn màn ≤ 25 chữ |
| S15 | Câu cuối mỗi `slots[*].vi` bắt đầu bằng `Bạn hãy ` và chứa động từ đúng màn (bảng G3) |
| S16 | `intro_vi`, `slots[*].vi`, `afterVi`, các dòng Boss: `stripQuotes(t)` không khớp `FILLER`, không chứa `!` |
| S17 | `lines.hit[*]` bắt đầu bằng `Đúng rồi. ` / `Rất tốt. ` / `Chính xác. `; `lines.wrong[*]` bắt đầu bằng `Chưa đúng. ` |

## 4. Câu mẫu chuẩn: `int-u1`

| Chỗ | Câu dẫn (đã thay tên) |
|---|---|
| greetings · Mở ải | Sáng sớm, thầy Sơn theo đò sang làng. Trên bến, chưa ai dám chào thầy. Bạn hãy chào thầy thật lễ phép. |
| greetings · Gặp từ | Hello, hi, good morning là những lời chào đầu tiên. Bạn hãy làm quen với từng lời chào. |
| greetings · Nghe | Một vị khách bước lên đò và hỏi ông Tư. Ông nghe không rõ. Bạn hãy nghe và cho ông biết khách nói gì. |
| greetings · Đọc | Tấm bảng ở bến đò đã cũ, chữ mờ đi nhiều. Bạn hãy đọc lại lời chào trên tấm bảng. |
| greetings · Viết | Ông Tư muốn viết lại lời chào lên tấm bảng gỗ. Bạn hãy viết giúp ông. |
| greetings · Nói | Thầy Sơn đang đứng trước mặt bạn. Bạn hãy chào thầy bằng tiếng Anh. |
| greetings · Boss | Xa xa, có bóng ai đứng gật đầu mãi trong sương. Bạn hãy lại gần hỏi thăm. |
| greetings · Sau ải | Bến gỗ sáng lên. Thầy Sơn mỉm cười chào lại mọi người. |
| family · Mở ải | Trên đò, Lan cho Minh xem tấm ảnh gia đình. Sương làm mờ mấy gương mặt. Bạn hãy gọi tên từng người. |
| family · Gặp từ | Bố, mẹ, anh, chị là những người thân trong gia đình. Bạn hãy học tên gọi từng người. |
| family · Nghe | Lan chỉ vào từng người trong ảnh và kể. Bạn hãy nghe xem đó là ai. |
| family · Đọc | Mặt sau tấm ảnh có ghi tên từng người. Bạn hãy đọc xem ai là ai. |
| family · Viết | Lan muốn viết vài dòng giới thiệu gia đình gửi thầy Sơn. Bạn hãy ghép câu giúp Lan. |
| family · Nói | Ông Tư nhìn tấm ảnh và hỏi: "Ai đây cháu?" Bạn hãy trả lời giúp Lan. |
| family · Boss | Ở mũi đò, một bóng ai đứng lặng im trong sương. Bạn hãy lại xem đó là ai. |
| family · Sau ải | Ghế khách trên đò sáng lên. Ông Tư đã nhớ tên cả nhà Lan. |
| colors · Mở ải | Lá cờ hiệu trên mũi đò đã bạc hết màu. Bạn hãy cùng Lan gọi lại tên từng màu. |
| colors · Gặp từ | Đỏ, xanh, vàng, tím đều có tên tiếng Anh. Bạn hãy học tên từng màu. |
| colors · Nghe | Cô bán áo trên đò đang rao từng màu áo. Bạn hãy nghe xem cô rao màu gì. |
| colors · Đọc | Bảng giá áo đã phai, chỉ còn vài dòng đọc được. Bạn hãy đọc và tìm màu áo trên bảng. |
| colors · Viết | Bé Mai thích áo màu hồng và màu tím. Bạn hãy ghép câu giúp Lan ghi lại. |
| colors · Nói | Cả lớp muốn biết thầy Sơn thích màu gì. Bạn hãy hỏi thầy bằng tiếng Anh. |
| colors · Boss | Cờ vừa có màu thì sương xám lại kéo về. Bạn hãy ra mũi đò xem có chuyện gì. |
| colors · Sau ải | Cờ hiệu tung bay đủ màu. Chiếc đò rực rỡ giữa dòng sông. |
| numbers · Mở ải | Khách lên đò mỗi lúc một đông. Ông Tư đếm mãi không xong. Bạn hãy giúp ông đếm khách. |
| numbers · Gặp từ | One, two, three là cách đếm bằng tiếng Anh. Bạn hãy cùng đếm từng số. |
| numbers · Nghe | Một vị khách nói số vé, nhưng gió sông thổi bạt tiếng. Bạn hãy nghe xem khách mua mấy vé. |
| numbers · Đọc | Cuốn sổ đếm khách của ông bị nước sông làm ướt. Bạn hãy đọc lại số khách. |
| numbers · Viết | Ông Tư cần ghi số khách lên cọc gỗ. Bạn hãy viết giúp ông. |
| numbers · Nói | Bé Mai hỏi bạn năm nay bao nhiêu tuổi. Bạn hãy trả lời bằng tiếng Anh. |
| numbers · Boss | Đò ra giữa sông lại gặp bóng ai gật đầu trong sương. Bạn hãy lại gần chào hỏi. |
| numbers · Sau ải | Cọc đếm khách sáng lên. Đò rời bến, sương mỏng dần. |
| int-u1 · Tới vùng | Sương phủ kín bến đò. Thầy Sơn mới tới mà chưa ai chào hỏi. |
| int-u1 · Boss xuất hiện | Flippy đứng gật đầu trong sương: "Yes… yes…", nhưng mắt vẫn ngơ ngác. |
| int-u1 · Boss lui | Flippy lặn xuống sông. Sương quanh bến tan thêm một khúc. |
| int-u1 · Boss được giải sương | Flippy mỉm cười: "Chưa hiểu thì hỏi lại, có gì đâu mà ngại." |
| int-u1 · Thua Boss | Flippy vẫn đứng gật đầu trong sương. Bạn hãy ôn lại rồi quay lại sau. |
| int-u1 · Kết tập | Nhờ các cháu, ông cũng học được chữ "Hello". |

## 5. Lời phản hồi Boss 10 unit + `GENERIC_BOSS_LINES`

| Unit · Boss | `hit` (3 câu) | `wrong` (2 câu) |
|---|---|---|
| int-u1 · Flippy | Đúng rồi. Sương quanh Flippy đã mỏng đi. · Rất tốt. Flippy ngẩng lên lắng nghe. · Chính xác. Flippy không còn gật đầu cho qua nữa. | Chưa đúng. Sương quanh Flippy dày thêm một chút. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u2 · Owlbert | Đúng rồi. Owlbert hạ cây bút đỏ xuống. · Rất tốt. Một lá thư vừa bay khỏi tháp. · Chính xác. Owlbert gật đầu, không gạch chữ nào. | Chưa đúng. Owlbert gạch thêm một nét đỏ. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u3 · Linh Trúc | Đúng rồi. Cả rặng trúc rung lá. · Rất tốt. Linh Trúc quay sang nhìn bạn. · Chính xác. Lá trúc bắt đầu rì rào. | Chưa đúng. Lá trúc lại đứng im. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u4 · Sparky | Đúng rồi. Một chữ cổ hiện lại trên bia đá. · Rất tốt. Đốm lửa trên đuôi Sparky sáng lên. · Chính xác. Sparky thôi lẩm nhẩm và quay sang nhìn bạn. | Chưa đúng. Bia đá mờ thêm một chút. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u5 · Foxie | Đúng rồi. Một ghe hàng cất tiếng rao trở lại. · Rất tốt. Foxie vểnh tai lắng nghe. · Chính xác. Chợ nổi đông vui thêm một chút. | Chưa đúng. Foxie cụp tai lại. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u6 · Pingu | Đúng rồi. Sóng ngân lên một nốt trong trẻo. · Rất tốt. Pingu lắc lư theo nhịp sóng. · Chính xác. Một khúc sương trên sóng vừa tan. | Chưa đúng. Sóng xô lệch một nhịp. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u7 · Sprout | Đúng rồi. Sprout nhú cao thêm một chút. · Rất tốt. Một lá non vừa mở ra trên rẫy. · Chính xác. Sprout ngẩng lên, mắt sáng rỡ. | Chưa đúng. Mầm non vẫn còn cúi đầu. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u8 · Leo | Đúng rồi. Leo dừng bước và ngẫm nghĩ. · Rất tốt. Sương trước mặt Leo mỏng đi. · Chính xác. Leo nhìn bạn lâu hơn một chút. | Chưa đúng. Leo bước tới thêm một bước. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u9 · Pumpkin | Đúng rồi. Thêm một chiếc đèn lồng sáng lên. · Rất tốt. Pumpkin ló đầu ra khỏi sương. · Chính xác. Đêm hội sáng thêm một góc. | Chưa đúng. Một chiếc đèn lồng chập chờn. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| int-u10 · Paddy | Đúng rồi. Paddy ngẩng lên nhìn bạn. · Rất tốt. Một du khách vẫy tay chào Paddy. · Chính xác. Sương quanh cù lao tan thêm một khúc. | Chưa đúng. Paddy lại cúi đầu. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |
| GENERIC_BOSS_LINES | Đúng rồi. Sương quanh {boss} đã mỏng đi. · Rất tốt. {boss} lùi lại một bước. · Chính xác. Một mảng sương vừa tan. | Chưa đúng. Sương dày thêm một chút. · Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau. |

## 6. Phạm vi đã triển khai (03/12/2026)

1. **Mùa 2 (`int-u1 → int-u10`, 39 bài × 6 slot = 234 câu dẫn):** `shared/story-season2.js` (kiểm tự động `S10–S17`).
2. **Mùa 1 Mới học (`s1-u1 → s1-u3`, 12 bài `picture`):** `src/data/lessons/starter/*.js` (`story` + `instructionsVi`) và `PictureLesson.jsx` (kiểm tự động `S19`).
3. **Mặc định vùng & luật chơi màn:** `shared/story-defaults.js` (trừ `UNIT_NARRATOR` của nhóm Luyện thi), `SCREEN_PLAY_RULES` trong `src/data/config/screens.js`, và 24 câu dự phòng `sintro.*` trong `src/data/pet-lines/common.js` (kiểm tự động `S20`).
4. **Kho `screen_intro` trên DB (284 câu):** `server/db/seed-screen-intros-p3.js` (156 câu), `p4a.js` (36 câu), `p4b.js` (36 câu), `s1.js` (56 câu vùng `RM`/`RT` cho Mùa 1) + runner `scripts/run-screen-intros-v2-migration.js` (kiểm tự động `S18`).
