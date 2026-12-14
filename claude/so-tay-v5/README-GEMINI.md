# Gói hướng dẫn Gemini — Sổ tay từ v5.0

Ngày: 13/12/2026 · Người duyệt: Sonny

## Trong gói có gì

| File | Dùng để |
|---|---|
| `SPEC-SO-TAY-TU-v5.0.md` | Spec duy nhất cần đọc. Gộp và thay thế v4.0 → v4.4 |
| `design/Main.dc.html` | Bản vẽ Bìa sổ (lưới tranh) |
| `design/TheTu.dc.html` | Bản vẽ Thẻ từ |
| `design/QuetSach.dc.html` | Bản vẽ màn máy ảnh |
| `design/KetQuaQuet.dc.html` | Bản vẽ màn Từ quét được |
| `README-GEMINI.md` | File này: thứ tự làm và câu lệnh dán |

Bản vẽ xem trực tiếp: https://claude.ai/artifact/4j7K1QXwHWqESAuD9NiaN2
File `.dc.html` là mã nguồn bản vẽ: đọc để lấy bố cục, cỡ chữ, màu, khoảng cách. **Không** chép nguyên vào app (đường dẫn `/_blob/...` chỉ chạy trong canvas; trong app dùng `getWordImage`).

## Cách đặt vào repo

Giải nén vào `claude/so-tay-v5/` trong repo `cowdi-english`. Không commit thư mục này vào nhánh phát hành nếu không muốn; nó chỉ để Gemini đọc.

## Thứ tự làm — 5 PR, mỗi PR một lượt, không gộp

| PR | Phần spec | Phụ thuộc | Ước lượng |
|---|---|---|---|
| 1 | §1 Công thức + §2 Trình độ | — | nhỏ |
| 2 | §3 Giao diện tranh | PR 1 | vừa |
| 3 | §4 Quét sách | PR 1, PR 2 | vừa |
| 4 | §5 Cowdi Dict lưu đủ nội dung | PR 2 | nhỏ, ưu tiên thấp |
| 5 | §6 Trình độ từ chủ đề (dữ liệu) | PR 1 | nhiều lô, làm song song được |

Sau mỗi PR: Sonny chạy thử trên điện thoại, gửi ảnh chụp cho Claude duyệt, rồi mới làm PR tiếp.

---

## Câu lệnh dán cho Gemini

### PR 1 — Công thức và trình độ
```
Đọc claude/so-tay-v5/SPEC-SO-TAY-TU-v5.0.md. Chỉ làm §1 và §2. Không động vào giao diện ngoài các chỗ "/5" liệt kê ở §1.2.
Ràng buộc:
- recordSeen / recordQuiz: chỉ thêm gán mayForget và rememberedBy, không đổi luật đếm theo ngày.
- Chuyển dữ liệu §1.4 phải idempotent (chạy 2 lần cho cùng kết quả) và có unit test.
- Không đổi shared/game-config.js, không đổi công thức Sữa.
- Có điểm nào mâu thuẫn với code thực tế: dừng, báo, không tự đoán.
Xong: chạy node --test và npm run build, dán kết quả và danh sách file đã sửa. Đối chiếu từng mục 1–9 của §7.
```

### PR 2 — Giao diện tranh
```
Đọc claude/so-tay-v5/SPEC-SO-TAY-TU-v5.0.md §3 và mở 2 bản vẽ claude/so-tay-v5/design/Main.dc.html, TheTu.dc.html.
Làm Bìa sổ (§3.1), Thẻ từ (§3.2), getWordImage (§3.3), getWordDetail (§3.4).
Ràng buộc:
- Bố cục, cỡ chữ, màu theo bản vẽ. Không emoji trên giao diện; biểu tượng là SVG nét.
- Bìa và Thẻ từ ở 390×844 không cuộn phần đầu như §7 mục 10, 13.
- Không thêm chữ "Sắp nhớ", không thêm chấm tiến độ.
- Câu chữ theo STD-HUMAN-VOICE-v1.0; chạy ui-feel-lint và test giọng văn.
- MonthDetailView chuyển vào legacy/, không xoá.
- Có điểm nào mâu thuẫn với code thực tế: dừng, báo, không tự đoán.
Xong: chụp màn hình 390×844 của Bìa (có từ Có thể quên và có từ Đã nhớ) và Thẻ từ, dán kèm báo cáo. Đối chiếu mục 10–16 của §7.
```

### PR 3 — Quét sách
```
Đọc claude/so-tay-v5/SPEC-SO-TAY-TU-v5.0.md §4 và mở bản vẽ design/QuetSach.dc.html, design/KetQuaQuet.dc.html.
Ràng buộc:
- Tesseract.js v5, tự host trong public/ocr/, import động. Không thêm thư viện OCR nào khác, không gọi API OCR bên ngoài.
- Ảnh KHÔNG gửi mạng, KHÔNG lưu IndexedDB / Cache Storage / localStorage.
- Chuyển lemmatizer.js sang shared/ và cho extension import lại; build extension phải qua.
- Thêm ảnh mẫu tests/fixtures/scan/unit5-animals.jpg (chụp trang sách thật) và test extractWords.
- Có điểm nào mâu thuẫn với code thực tế: dừng, báo, không tự đoán.
Xong: quay màn hình một lượt quét → lưu → ôn trên điện thoại thật, ghi thời gian từ lúc chụp đến màn kết quả. Đối chiếu mục 17–22 của §7.
```

### PR 4 — Cowdi Dict lưu đủ nội dung (khi rảnh)
```
Đọc claude/so-tay-v5/SPEC-SO-TAY-TU-v5.0.md §5. Làm migration, API và extension.
Ràng buộc: không cộng Sữa/Gem trong dictSync.js; detail_json ≤ 4 KB sau khi làm sạch; tăng version extension.
Có điểm nào mâu thuẫn với code thực tế: dừng, báo, không tự đoán.
```

### PR 5 — Trình độ từ chủ đề (mỗi lượt một chủ đề)
```
Đọc claude/so-tay-v5/SPEC-SO-TAY-TU-v5.0.md §6. Làm chủ đề tiếp theo trong danh sách (xem claude/WORKLOG-VOCAB.md đã tới đâu).
Không sửa src/data/vocab/<topic>.js. Không chép danh sách của English Vocabulary Profile hay Oxford vào repo.
Nộp bảng đếm theo CEFR và 10 từ mẫu mỗi bậc. Chưa merge khi Claude chưa duyệt.
```

---

## Khi Gemini hỏi lại

| Gemini hỏi | Trả lời |
|---|---|
| "Có giữ luật 14 ngày không?" | Không. Có thể quên chỉ do làm sai khi ôn |
| "Có màn Chọn từ đã biết không?" | Không. Đã bỏ |
| "Có tab Chủ đề / Nguồn / Mới nhất không?" | Chưa. Chỉ nhóm tự động theo §3.1 |
| "Từ không có tranh thì dùng emoji?" | Không. Dùng ô chữ cái đầu (§3.3 bước 4) |
| "Dùng Google Vision cho chính xác hơn?" | Không. Ảnh không rời máy |
| "v4.x nói khác" | Làm theo v5.0 |
