# Quy tắc: Viết & cập nhật tài liệu (DOCP v2.0)

Áp dụng khi tạo, sửa, đổi tên hoặc đổi phiên bản bất kỳ file nào trong `docs/`, `README.md`, `TASK.md`, hoặc khi kết thúc một việc có thay đổi chức năng.

## Nguồn sự thật bắt buộc
1. `docs/00-general/DOCP-COWDI-v2.0.md` — quy tắc đặt tên, bảng thông tin đầu file, phiên bản, commit, checklist.
2. `docs/00-general/GLO-ABBREVIATIONS.md` — mã loại tài liệu, mã chức năng, mã ID.
3. `docs/00-general/REG-FEATURES.md` — 15 chức năng `FT-01..FT-15` và tài liệu của từng chức năng.

## Nguyên tắc không được vi phạm
- Tên file mới: `<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>-v<x.y>.md`, chữ in hoa tiếng Anh không dấu. Không dùng `GEMINI-`/`CLAUDE-` làm loại (dùng `PROMPT-`). Không đặt file ở gốc `docs/`.
- Đổi tên bằng `git mv`; sửa mọi link trỏ tới tên cũ; thêm dòng vào bảng đổi tên DOCP §11 nếu là file đã phát hành.
- Đầu file có bảng: Loại tài liệu · Chức năng · Phiên bản · Trạng thái · Chủ sở hữu · **Cập nhật gần nhất (ngày · người · sửa gì)**. Cuối/đầu file có bảng Lịch sử sửa đổi.
- Chữ viết tắt mới → thêm vào `GLO-ABBREVIATIONS.md` trong cùng commit.
- Cập nhật `REG-DOCUMENTS.md` (mỗi file 1 dòng, có cột Chức năng) và hồ sơ trong `REG-FEATURES.md`.
- Mốc quan trọng (gộp `main`, deploy, chốt quyết định) → thêm dòng vào `docs/01-project-management/changelog/CHG-<MÃ>.md` §1 và `LOG-PROGRESS.md` §5.
- Commit dạng `<loại>(<mã chức năng viết thường>): …`, ví dụ `feat(arena): …`, `docs(screen): …`.
- Cuối việc chạy `npm run docs:update` (sinh README thư mục + nhật ký CHG) và commit kết quả.
- Không ghi email cá nhân, mật khẩu, token vào tài liệu.
