# Tài liệu Đấu trường (FT-10 ARENA) — bản gom

Thư mục này là **bản sao** để đọc cho tiện, lấy từ `main` (commit `cce4cbf`, 30/11/2026).
Bản gốc vẫn nằm đúng chỗ trong `docs/` theo DOCP v2.0 — **muốn sửa thì sửa bản gốc**.
**Đừng commit thư mục này** (nó là bản trùng). Để git bỏ qua hẳn: thêm dòng `TAI-LIEU-DAU-TRUONG/` vào file `.git/info/exclude`.

## Thứ tự nên đọc

| # | File | Nội dung | Bản gốc |
|---|------|----------|---------|
| 1 | GLO-ECONOMY-BATTLE-VI-EN.md | Thuật ngữ kinh tế & chiến đấu Việt–Anh | docs/00-general/ |
| 2 | SRS-ARENA-PVP-RULES-v1.0.md | Luật Đấu trường: vé, LP, bậc, thưởng | docs/02-requirements/ |
| 3 | PROC-ARENA-PVP-WORKFLOW-v1.0.md | Quy trình 1 trận PvP | docs/02-requirements/ |
| 4 | PROC-ARENA-MATCHMAKING-v1.1.md | Ghép trận, Ghost Bot, Socket.IO | docs/02-requirements/ |
| 5 | SDD-ECONOMY-BATTLE-v2.1.md | Thiết kế kinh tế & chiến đấu (bản hiện hành) | docs/04-design/ |
| 6 | SDD-PET-BATTLE-SPEC-v2.0.docx | Đặc tả chiến đấu pet | docs/04-design/ |
| 7 | SDD-ARENA-REWARDS-v2.0.md | Thiết kế phần thưởng Đấu trường | docs/04-design/economy-v2/ |
| 8 | DANH-GIA-DAU-TRUONG-TONG-THE-v1.md | Đánh giá tổng thể & danh sách lỗi (AR/AM/FR) | docs/04-design/economy-v2/ |
| 9 | DUYET-THIET-KE-BOSS-VA-LUAT-DAU-TRUONG-v1.md | Duyệt thiết kế Boss & luật Đấu trường | docs/04-design/economy-v2/ |
| 10 | de-xuat-ghep-tran-va-san-boss-v1.md | Đề xuất ghép trận & sàn Boss | docs/04-design/economy-v2/ |
| 11 | CHG-ARENA.md | Nhật ký thay đổi Đấu trường | docs/01-project-management/changelog/ |
| 12 | PROMPT-ANTIGRAVITY-DAU-TRUONG-P0.md | Prompt đã giao: Đấu trường P0 | docs/01-project-management/ |
| 13 | PROMPT-ANTIGRAVITY-SUA-LOI-KET-NOI-DAU-TRUONG.md | Prompt đã giao: sửa lỗi kết nối | docs/01-project-management/ |
| 14 | PROMPT-ANTIGRAVITY-DAU-TRUONG-SOCKETIO.md | Prompt đã giao: chuyển sang Socket.IO | docs/01-project-management/ |
| 15 | SDD-DUEL-BATTLE-v1.0.md | Thiết kế Duel cũ — chỉ tham khảo | docs/04-design/ |

## Chưa có trong tài liệu (code đã làm)
- Chống gian lận cặp đấu: cooldown 10 phút, 2 trận/ngày & 6 trận/tuần mỗi cặp (2 chiều, giờ VN),
  trận thứ 2 nhận 50%, đối thủ phải trả lời ≥5 câu hoặc đúng ≥3 câu, thắng tài khoản mới = thưởng bot,
  2 tài khoản cùng thiết bị không có trận thưởng. Cấu hình: `ARENA_CONFIG.ANTI_ABUSE` trong `shared/game-config.js`.
- REG-FEATURES còn ghi "ghép cặp 12 giây" — code hiện là 15 giây.
