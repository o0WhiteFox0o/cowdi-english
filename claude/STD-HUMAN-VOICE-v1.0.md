# STD-HUMAN-VOICE v1.0: Văn phong "người viết", chống văn máy

> 04/12/2026 · Áp dụng cho mọi chữ tiếng Việt và câu ví dụ tiếng Anh viết từ nay về sau.
> Xếp chồng lên `STD-STORY-VOICE-v2.0` (giọng sách giáo khoa tiểu học thập niên 1990, "Bạn hãy…").
> Đi kèm: `shared/story-human-voice.test.js` (S18–S22, V1–V2).

## Ba loại chữ, ba giọng
- **Lời dẫn truyện, lời Boss:** SGK tiểu học 1990, ngôi thứ ba, điềm đạm, "Bạn hãy…", qua S14–S22.
- **Lời nhân vật (trong ngoặc kép):** Đúng vai, lễ phép (G7 v2.0), cảm thán tối đa 1 dấu `!`.
- **Chữ giao diện:** Ngắn, trung tính, luật U1–U9 (không `nhé/nha/nè`, không `!`, không gạch dài `—`, không mũi tên `→`, không viết hoa giữa câu).
- **Câu ví dụ tiếng Anh + bản dịch:** Luật E1–E14:
  - E1–E7: 3 tình huống khác nhau, ≤ 10 từ, đúng từ loại, không khuôn lặp, không viết hoa giữa câu, `context` ngắn không emoji.
  - E8: Mọi từ khác trong câu phải dễ hơn từ chính; không thành ngữ, không lối văn tả cảnh, không từ hiếm; câu là lời nói hằng ngày.
  - E9: Bản dịch không thêm, không bớt ý so với câu tiếng Anh.
  - E10: Chủ ngữ và đại từ trong câu nhất quán.
  - E11: Bảng soát gửi Sonny hiện đủ 3 câu của mỗi từ kèm kết quả test V1–V2.
  - E12: Đổi tình huống, không đổi nghĩa; từ nhiều nghĩa chỉ dùng nghĩa ghi trong trường `meaning`.
  - E13: Bản dịch theo cách người Việt nói, không giữ cấu trúc tiếng Anh (`quá … để …`), không lặp chữ (`môn mười môn`).
  - E14: Câu đúng logic đời thực, mỗi câu tiếng Anh hoàn chỉnh, đúng ngữ pháp.
  - E15: Tên riêng (ngày lễ, địa danh) giữ đúng tên trong bản dịch, viết hoa bình thường (`Lễ Halloween`, `Ngày Chuột chũi`). Không thay bằng cụm mô tả để né V2.
  - E16: Ngày dương lịch viết `ngày 2 tháng 2`. `Mùng` chỉ dùng cho âm lịch.
  - E17: Đồ vật và thủ tục theo đúng ngữ cảnh người học (xe đạp không có giấy đăng ký, xe máy thì có). Dùng từ người bản xứ dùng (`pedestrian bridge`, không phải `walking overpass`).
  - E18: Phân loại độ tuổi (Q6–Q7): câu ví dụ của từ phổ thông (`all`) không được nhắc tới rượu bia hay hẹn hò người lớn; câu ví dụ của từ `adult` viết trung tính, không cổ vũ uống rượu và ít nhất 1 câu mỗi từ rượu bia nhắc tới an toàn hoặc giới hạn.
- **Làm hàng loạt:** Mỗi lô 3–4 file, tự soát 2 vòng (đọc EN như bản xứ; che EN đọc VI). Mỗi file gửi 5 từ × 3 câu bốc ngẫu nhiên (`Math.random`, in seed) + V1–V2. Ngưỡng: file nào > 1/15 câu lỗi thì làm lại cả file.

## Test tự động (`shared/story-human-voice.test.js`)
- S18, S19, S22: đánh `{ todo: true }` cho Mùa 2 đã duyệt trong giai đoạn chuyển tiếp; bắt buộc PASS với nội dung mới.
- S20 (từ sáo AI), S21 (gạch dài): PASS bắt buộc.
- V1, V2 (câu ví dụ từ vựng): lọc theo danh sách `COMPLETED_VOCAB_FILES`, xoá danh sách khi hoàn tất toàn bộ 14 file trong `src/data/vocab/`.
