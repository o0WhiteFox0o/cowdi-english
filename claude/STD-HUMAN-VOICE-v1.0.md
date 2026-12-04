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
  - E13: Câu tiếng Anh đúng ngữ pháp, đúng logic và tự nhiên như người bản xứ nói.
  - E14: Che tiếng Anh, chỉ đọc tiếng Việt phải tự nhiên hoàn toàn: không dịch theo cấu trúc tiếng Anh (`quá … để …`), không lặp chữ (`môn mười môn`), không chồng cụm giới từ.

## Test tự động (`shared/story-human-voice.test.js`)
- S18, S19, S22: đánh `{ todo: true }` cho Mùa 2 đã duyệt trong giai đoạn chuyển tiếp; bắt buộc PASS với nội dung mới.
- S20 (từ sáo AI), S21 (gạch dài): PASS bắt buộc.
- V1, V2 (câu ví dụ từ vựng): lọc theo danh sách `COMPLETED_VOCAB_FILES`, xoá danh sách khi hoàn tất toàn bộ 14 file trong `src/data/vocab/`.
