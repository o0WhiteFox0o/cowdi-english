# 04 — Thiết kế (Software Design Description)

Chuẩn: IEEE 1016-2009. Mẫu: [SDD](../templates/SDD-TEMPLATE.md), [Feature design](../templates/FEATURE-DESIGN-TEMPLATE.md).

<!-- file-index -->
## Tài liệu trong thư mục

> Sinh tự động từ [REG-DOCUMENTS](../00-general/REG-DOCUMENTS.md) bằng `npm run docs:update` — **sửa ở REG-DOCUMENTS, không sửa ở đây**.
> Chữ viết tắt: [GLO-ABBREVIATIONS](../00-general/GLO-ABBREVIATIONS.md).

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái |
|---|---|---|---|---|---|
| SDD | Thiết kế toàn hệ thống (bản Word) | [SDD-COWDI-v1.0.docx](SDD-COWDI-v1.0.docx) | COWDI | 1.0 | Approved |
| ERD | Thiết kế cơ sở dữ liệu (bảng & quan hệ) | [ERD-COWDI-v1.0.md](ERD-COWDI-v1.0.md) · [Excel](Cowdi_English_Physical_ERD_v1.0.xlsx) | OPS | 1.0 | Superseded bởi ERD v3.1 |
| ERD | **Thiết kế cơ sở dữ liệu toàn hệ thống v3.1 (bản chữ: 12 chức năng × 4 bản, 34 bảng, lỗ hổng H1–H7, lộ trình M0–M4)** | [ERD-COWDI-v3.1.md](ERD-COWDI-v3.1.md) | OPS | 3.1 | Review |
| ERD | **Sơ đồ cơ sở dữ liệu toàn hệ thống v3.1 (bản vẽ draw.io 51 trang: 12 chức năng × 4 bản)** | [ERD-COWDI-v3.1.drawio](ERD-COWDI-v3.1.drawio) | OPS | 3.1 | Review |
| WRD | Sơ đồ trang web & phân hệ | [WRD-COWDI-v1.0.md](WRD-COWDI-v1.0.md) | PLATFORM | 1.0 | Approved |
| SDD | **Kinh tế & Chiến đấu v2.1 — nguồn sự thật hiện hành** | [SDD-ECONOMY-BATTLE-v2.1.md](SDD-ECONOMY-BATTLE-v2.1.md) | ECONOMY, ARENA | 2.1 | Approved |
| SDD | Đặc tả chiến đấu pet v2 (bản Word gốc) | [SDD-PET-BATTLE-SPEC-v2.0.docx](SDD-PET-BATTLE-SPEC-v2.0.docx) | ARENA | 2.0 | Superseded bởi v2.1 khi mâu thuẫn |
| SDD | Thiết kế cửa hàng v2: Giữ nhịp, Gem theo unit, Đá nguyên tố | [economy-v2/SDD-ECONOMY-SHOP-ITEMS-v2.0.md](economy-v2/SDD-ECONOMY-SHOP-ITEMS-v2.0.md) | ECONOMY | 2.0 | Approved |
| SDD | Thiết kế đồ trang trí: nền & hào quang | [economy-v2/SDD-ECONOMY-COSMETICS-v2.0.md](economy-v2/SDD-ECONOMY-COSMETICS-v2.0.md) | ECONOMY | 2.0 | Approved |
| SDD | Lộ trình kiếm tiền & gói trả phí (mô phỏng) | [economy-v2/SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md](economy-v2/SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md) | ECONOMY | 2.0 | Approved |
| SDD | Nhận xét & tinh chỉnh hệ tương khắc pet | [economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md](economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md) | ECONOMY | 1.0 | Approved |
| PROMPT | Lệnh cho AI chạy mô phỏng cân bằng hệ tương khắc (GĐ2) | [economy-v2/PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md](economy-v2/PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md) | ECONOMY | 2.0 | Approved |
| SDD | Thiết kế Đấu trường & quà tặng (vé, LP, mùa, rương) | [economy-v2/SDD-ARENA-REWARDS-v2.0.md](economy-v2/SDD-ARENA-REWARDS-v2.0.md) | ARENA | 2.0 | Approved |
| SDD | **Thiết kế Gacha v2** (50 Gem/vé, thẻ tặng pet, quay khởi đầu) | [economy-v2/SDD-GACHA-v2.1.md](economy-v2/SDD-GACHA-v2.1.md) | GACHA | 2.1 | Approved |
| SDD | Thưởng mời bạn & điều chỉnh Gacha (bỏ Bụi sao, quà trùng) | [economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md](economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md) | GACHA, FRIENDS | 0.3 | Approved (đã đồng bộ vào SDD-GACHA-v2.1) |
| REF | Phương án Bạn bè & mời qua Zalo/FB (chỉ tham khảo) | [economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md](economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md) | FRIENDS | 0.1 | Reference (kỹ thuật thay bởi SRS-FRIENDS v1.1) |
| SDD | **Lộ trình học 3 nhóm (Mới học · Trung bình · Luyện thi) & migration** | [SDD-LEARNING-GROUPS-v2.0.md](SDD-LEARNING-GROUPS-v2.0.md) | PATH | 2.0 | Approved |
| SDD | **Hệ thống Màn học: màn T/F, trộn 6 màn, sao ★ & Sữa, dẫn nhập, admin** | [SDD-SCREEN-SYSTEM-v1.0.md](SDD-SCREEN-SYSTEM-v1.0.md) | SCREEN | 1.0 | Approved (Đợt 1–4b gộp `main`) |
| SDD | Kịch bản dẫn nhập Mùa 2 (`int-u1 → int-u3`): 3 tập, 12 bài × 6 màn, Boss C5 | [SDD-STORY-S2-INTRO-U1-U3-v1.0.md](SDD-STORY-S2-INTRO-U1-U3-v1.0.md) | STORY | 1.0 | Superseded bởi SDD-STORY-S2-INTRO-v2.0 |
| SDD | **Kịch bản dẫn nhập Mùa 2 "Trò chuyện" (trọn 10 tập, 39 bài, 234 câu dẫn theo STD-STORY-VOICE v1.1)** | [SDD-STORY-S2-INTRO-v2.0.md](SDD-STORY-S2-INTRO-v2.0.md) | STORY | 2.0 | Approved |
| SDD | **Flashcard v1.4: tự đọc, loa trên thẻ, điểm nhớ** | [SDD-FLASHCARD-AUDIO-UX-v1.4.md](SDD-FLASHCARD-AUDIO-UX-v1.4.md) · [Demo](flashcard-mockups/flashcard-demo.html) | FLASHCARD | 1.4 | Approved (gộp `main` `74535c1`) |
| SDD | **Khung chuyển động pet & PetRig** (Pet Motion) | [SDD-PET-MOTION.md](SDD-PET-MOTION.md) | PET | sống | Approved |
| SDD | **Quản lý Pet (thêm/sửa/upload) & UI không cuộn** | [SDD-PET-MANAGEMENT-v1.0.md](SDD-PET-MANAGEMENT-v1.0.md) | PET, PLATFORM | 1.0 | Approved |
| SDD | **Pet Director V2: pet phản ứng theo việc học, sân khấu pet** | [SDD-PET-DIRECTOR-v1.1.md](SDD-PET-DIRECTOR-v1.1.md) · [Mockups](pet-director-mockups) | PET | 1.1.1 | Approved (GĐ 1–2 đã triển khai) |
| SDD | Game design nuôi pet bản đầu | [SDD-GAME-PET-v1.0.md](SDD-GAME-PET-v1.0.md) | PET | 1.0 | Superseded một phần (tiến hoá, chỉ số) |
| SDD | Roadmap tương tác pet | [SDD-PET-INTERACTION-v1.0.md](SDD-PET-INTERACTION-v1.0.md) · [PDF](SDD-PET-INTERACTION-v1.0.pdf) | PET | 1.0 | Approved |
| SDD | Thiết kế lại XP | [SDD-XP-REDESIGN-v1.0.md](SDD-XP-REDESIGN-v1.0.md) | LESSON | 1.0 | Superseded một phần (ví XP → Sữa) |
| SDD | Duel kiểu Pokémon bản đầu | [SDD-DUEL-BATTLE-v1.0.md](SDD-DUEL-BATTLE-v1.0.md) | ARENA | 1.0 | Superseded một phần (công thức trận) |
| SDD | Gửi trứng pet cho bạn (Invite) | [SDD-INVITE-v1.0.md](SDD-INVITE-v1.0.md) | FRIENDS | 1.0 | Approved |
| SDD | Chia sẻ không làm phiền | [SDD-SHARE-v1.0.md](SDD-SHARE-v1.0.md) | FRIENDS | 1.0 | Approved |
| SDD | **Tiện ích trình duyệt Cowdi Dict: dịch nhanh kiểu DDict, Mẹo nhớ Cowdi & đồng bộ Sổ từ** | [SDD-COWDI-DICT-v1.0.md](SDD-COWDI-DICT-v1.0.md) | FLASHCARD, PLATFORM | 1.0 | Approved |
