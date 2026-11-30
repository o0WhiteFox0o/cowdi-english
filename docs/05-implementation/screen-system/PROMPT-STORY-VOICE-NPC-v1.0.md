# GEMINI — Áp gói "Giọng văn Mùa 2 + Dàn NPC động" (29/11/2026)

> Giao cho: Gemini · Viết: Claude · Sonny đã duyệt nội dung.
> **Gemini chỉ áp bản vá, chạy test, kiểm giao diện và mở PR.** Không viết lại lời truyện, không đổi logic.
> Base: `main` commit **`543ac5f`**. Nhánh mới: **`feat/story-voice-npc`**. **Không merge khi chưa có Sonny duyệt.**

## 0. Gói này gồm gì

| Thư mục | Nội dung |
|---|---|
| `patch/story-voice-npc.patch` | Toàn bộ thay đổi (44 file: 8 thêm mới, 36 sửa). **Ưu tiên dùng** |
| `patch/FILES.txt` | Danh sách file (A = thêm, M = sửa) |
| `files/` | Bản đầy đủ của từng file, đúng đường dẫn repo. Chỉ dùng khi bản vá không áp được |
| `docs/` | `STD-STORY-VOICE-v1.1.md` (chuẩn giọng văn + mô hình NPC), `KICH-BAN-DAN-NHAP-MUA2-v2.0.md` (toàn văn 39 bài) |
| `erd/ERD-COWDI-v2.2.drawio` | ERD cập nhật (bảng `npc_cast`) |

## 1. Áp bản vá

```bash
git checkout main && git pull
git rev-parse --short HEAD          # phải là 543ac5f; nếu khác → xem mục 6
git checkout -b feat/story-voice-npc
git apply --check <gói>/patch/story-voice-npc.patch && git apply --index <gói>/patch/story-voice-npc.patch
git status --short | wc -l          # phải là 44
```

Nếu `git apply --check` báo lỗi: **dừng, không sửa tay từng dòng**. Chép đè mọi file trong `files/` vào repo (giữ nguyên đường dẫn), rồi `git add -A` và chạy test ở mục 2. Ghi vào PR là đã dùng cách chép file.

## 2. Chạy test (bắt buộc, dán kết quả vào PR)

```bash
npm ci
for t in shared/story-season2.test.js shared/story-defaults.test.js shared/human-cast.test.js \
         shared/regions.test.js shared/lesson-schema.test.js shared/question-rules.test.js shared/pets-data.test.js \
         server/tests/npc-cast.test.mjs src/features/lesson/screens/stage-intro.test.mjs \
         src/features/lesson/screens/beginner-screens.test.mjs src/features/lesson/screens/mixer.test.mjs; do
  node --test "$t" 2>&1 | grep -E "^# (pass|fail)" | tr '\n' ' '; echo " $t"
done
npm run build
```

Kết quả mong đợi: **77 pass, 0 fail**, build thành công. `shared/streak-shop.test.js` đã lỗi sẵn trên `main`, không thuộc gói này.

Nếu một test fail: **không sửa test cho qua**. Ghi tên test và thông báo lỗi vào PR rồi dừng.

## 3. Cơ sở dữ liệu (chạy trên server sau khi deploy)

```bash
node scripts/run-npc-cast-migration.js
```

- Tạo bảng `npc_cast` và ghi sẵn một dòng: thầy Sơn (`npc_id = 'tom'`). Lệnh chạy lại nhiều lần vẫn an toàn.
- Chưa chạy migration thì app vẫn chạy: API trả danh sách rỗng, app dùng tên mặc định trong code (cũng là thầy Sơn). Riêng trang `/admin/npc` báo "Chưa chạy migration".

## 4. Kiểm giao diện (chụp ảnh, đính vào PR)

| # | Màn | Mong đợi |
|---|---|---|
| G1 | Bài **greetings** (int-u1), màn Mở ải | "Sáng nay thầy Sơn cập bến thăm làng. Thầy mới đến, chẳng ai dám chào thầy trước. Mình chào nhé?" (không còn "Sương dày quá…", không còn "Con…") |
| G2 | Màn chuyển (ScreenIntro), **360×640** | **Luôn có cả** dòng luật chơi lẫn bong bóng câu dẫn, **không bị cuộn**. Nếu tràn thì giảm khoảng cách hoặc cỡ chữ của `.ss-intro-rule` trong `screens.css`. **Không** ẩn luật chơi, **không** cắt câu dẫn |
| G3 | Bài **school** (int-u2), màn Nghe | Câu dẫn có "thầy Sơn", không còn ký tự `{` hay `}` |
| G4 | `/admin` | Có liên kết mới **"🧑‍🏫 Nhân vật NPC"** |
| G5 | `/admin/npc` | Bảng 6 vai. Bấm **Sửa** vai `tom` và đổi xưng hô thành "cô", tên thành "Hà": ô **Xem thử** hiện "Cô mới đến, chẳng ai dám chào cô trước…". **Bấm Huỷ, không lưu** |
| G6 | `/admin/images` → nhóm NPC | Tiêu đề thẻ hiện tên ("thầy Sơn"), không còn hiện mã `tom` (đã sửa lỗi đọc sai trường `name`/`role`) |
| G7 | Qua kiểm tra unit int-u1 → màn kết tập | "Nhờ các bạn, ông cũng học được chữ "Hello". Vui ghê!" |

## 5. Luật không được phá (code review sẽ kiểm)

1. **Không viết cứng tên nhân vật người** trong `shared/story-season2.js` hay `shared/story-defaults.js`. Dùng token: `{tom}` → "thầy Sơn", `{tom.title}` → "thầy", `{tom.name}` → "Sơn", `{tom.en}` → "Mr. Son", `{tom.name_en}` → "Son". Test C4 sẽ fail nếu có tên cứng.
2. **Không thêm lại khối `story:`** vào 12 file bài Mùa 2 trong `src/data/lessons/general/`. Kịch bản Mùa 2 chỉ nằm ở `shared/story-season2.js` (test S9). Thứ tự ưu tiên trong `resolveStory.js` **giữ nguyên** như cũ (test U9).
3. Câu dẫn màn mới phải theo `docs/STD-STORY-VOICE-v1.1.md` mục 2: ngữ cảnh + yêu cầu bắt đầu bằng "Bạn…" hoặc "Mình…", tối đa 25 chữ, "sương" ≤ 3 lần mỗi bài (test S10).
4. Trường `member_vi` (người đóng vai) là ghi chú nội bộ: API công khai `/api/npc-cast` **không** trả trường này. Không thêm nó vào response.
5. Mã vai (`tom`, `ong_tu`…) là khoá cố định gắn với ảnh `/image/npc/<mã>.webp`. **Không đổi mã**, kể cả khi tên hiển thị đã khác.

## 6. Nếu `main` đã khác `543ac5f`

```bash
git checkout -b feat/story-voice-npc 543ac5f
git apply --index <gói>/patch/story-voice-npc.patch
git commit -m "feat(story): giọng văn Mùa 2 v1.1 + dàn NPC động"
git rebase main
```

Xung đột ở `shared/story-season2.js`, `shared/story-defaults.js` hoặc `shared/human-cast.js`: **lấy bản của gói** cho ba file này. Xung đột ở file khác: giữ cả hai phía, ghi rõ trong PR.

## 7. Thứ tự với các việc Gemini đang có

| Thứ tự | Việc | Ghi chú |
|---|---|---|
| 1 | **Gói này** | Làm trước |
| 2 | `GEMINI-XUNG-HO-BAN.md` (con → bạn) | Làm **sau**, trên nhánh đã có gói này. **Bỏ qua** `shared/story-season2.js`, `shared/story-defaults.js` và khối `story:` của 12 file bài (đã gỡ). Phần còn lại vẫn làm: F04 "Mình đã nói", seed `screen_intro`, `askVi` trong bài học |
| 3 | `GEMINI-DUEL-QUESTION-BANK.md` | Độc lập, không đụng file của gói |

## 8. Commit và PR

Commit: `feat(story): giọng văn Mùa 2 v1.1 + dàn NPC quản lý động (npc_cast)`

Mô tả PR cần có:
- kết quả test ở mục 2 (dán nguyên văn);
- ảnh G1–G7;
- đã chạy migration hay chưa;
- có phải chép file thay cho bản vá không;
- những gì đã chỉnh ở G2, nếu có.

### Tóm tắt thay đổi (dán vào PR)

- **Lời truyện Mùa 2:** viết lại 39 bài (234 câu dẫn màn) theo chuẩn "ngữ cảnh + yêu cầu rõ ràng". Thầy Tom đổi thành **thầy Sơn**; nội dung bài học đổi "Mr. Tom / thầy Tom" thành "Mr. Son / thầy Sơn".
- **Sửa lỗi gốc:** 12 file bài học còn khối `story:` cũ (gọi "con", câu cũ) ghi đè kịch bản Mùa 2, nên người test vẫn thấy câu cũ. Đã gỡ, có test S9 chặn tái diễn.
- **Màn chuyển:** luật chơi luôn hiện. Trước đây luật chơi bị ẩn khi có câu dẫn, khiến câu dẫn phải nhồi hướng dẫn thao tác.
- **Dàn NPC động:** token tên trong kịch bản, `fillCast()` thay tên lúc hiển thị. Thêm bảng `npc_cast`, các API `GET /api/npc-cast` và `GET/PUT/DELETE /api/admin/npc-cast/:id`, trang `/admin/npc`. Client lưu bản gần nhất ở localStorage nên không chớp tên cũ.
- **Test mới:** `human-cast.test.js` (C1–C4), S9, S10, `npc-cast.test.mjs` (N1–N2). Sửa U4: bài at-restaurant nay đã có kịch bản.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
