# RPT-COWDI-UX-SIM-WAVE1-2026-11-28 — Kịch bản & Báo cáo Mô phỏng Trải nghiệm Người dùng Đợt 1 (21 Route & 11 Màn Friendly)

| Mục | Giá trị |
|---|---|
| Loại tài liệu | RPT — Báo cáo kiểm thử trải nghiệm người dùng (UX / UAT) · ISO/IEC/IEEE 29119 |
| Chức năng | `FT-01 PLATFORM` · `FT-02 PATH` · `FT-05 SCREEN` · Toàn hệ thống (`COWDI`) |
| Phiên bản · Trạng thái | Đợt 1 (chụp ngày 2026-11-28) · Approved |
| Chủ sở hữu | Sonny (PO) + Antigravity |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-28 · Sonny + Antigravity — Lưu báo cáo Đợt 1 (12 hành trình J01–J12, 21 route × 2 viewport, E2E 11 màn F 12/12 PASS) |
| Tài liệu liên quan | [STP-COWDI-v1.0](STP-COWDI-v1.0.md) · [RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28](RPT-SCREEN-BEGINNER-FIX-E2E-2026-11-28.md) · [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) |

> **Mục đích:** Thiết lập bộ kịch bản kiểm thử trải nghiệm người dùng (UX) phủ toàn bộ 21+ route và 18 màn học của Cowdi English theo 12 hành trình thực tế (**J01–J12**), thực thi tự động trên Chrome thật ở cả **Mobile `360×640`** và **Desktop `1280×800`**, làm nền đối chứng trước khi chạy mô phỏng tải hành vi Đợt 2 (100 user × 7 ngày).

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-28 | Sonny + Antigravity | Bản báo cáo Đợt 1 trên commit `543ac5f` (`main`) |

---

## 1. Tóm tắt Kết quả Đợt 1

| Hạng mục | Tổng kiểm tra | Đạt (PASS) | Phát hiện | Chờ UAT máy thật + Server |
|---|---:|---:|---:|---:|
| **Hành trình người dùng (J01–J12)** | 12 | **12 PASS** (luồng local/UI) | 2 phát hiện nhỏ (§4) | 6 mục cần MySQL/OAuth/Mic/Camera thật (§5) |
| **Quét 21 route × 2 khung (`360×640` & `1280×800`)** | 42 lượt | **42/42 PASS** | **0px tràn ngang**, **0 ảnh vỡ**, **0 file tĩnh 404**, **0 crash** | — |
| **Mô phỏng E2E trọn bộ 11 màn Friendly (`F-01`..`F-11`)** | 12 kịch bản | **12/12 PASS** | **0 lỗi JS**, **0 treo màn**, Boss hiện đúng **Pet Legendary + hệ thật** | Mic thật iOS Safari / Android Chrome |
| **Điều hướng & Focus mode (`B5`, `B6`)** | 21 route + bài học | **100% PASS** | Mọi route sáng tối đa **1 tab**; bài học & Kiểm tra Unit ẩn sạch top bar/nav/🎁 | — |
| **Unit test & Validator (`npm test`, `validate:questions`)** | 310 test | **310/310 PASS** | 0 lỗi cứng câu hỏi; `build:prod` + `deploy.zip` 50.87 MB sạch | — |

---

## 2. Kịch bản & Kết quả 12 Hành trình Người dùng (J01–J12)

| Mã | Hành trình | Phạm vi kiểm tra | Kết quả | Ghi nhận chính |
|---|---|---|---|---|
| **J01** | Người mới vào app (Onboarding & Kiểm tra đầu vào) | `/` (khách mới) → `/placement` → bấm `"Bắt đầu kiểm tra (5 phút) →"` / `"✕ Bỏ qua"` | **PASS** | `0px` tràn ngang, tab sáng `["Lộ trình"]`, `/lessons` tự điều hướng về chọn nhóm khi chưa chọn lộ trình. Phát hiện 1 cảnh báo React dev tại `usePet.jsx:149` (P2). |
| **J02** | Bản đồ Lộ trình 3 nhóm & Kiểm tra Unit | `/` (Starter `S1–S3` + `S4` comingSoon) → Kiểm tra Unit S3 (Focus mode, sai/đúng) | **PASS** | `activeTabs=["Lộ trình"]`; Kiểm tra Unit ẩn sạch thanh tiền tệ/nav/🎁, hình `120×120`, 3 lựa chọn, 1 dòng phản hồi Pet, `0` cuộn `360×640`. |
| **J03** | Học trọn vẹn 1 bài Mới học (`PictureLesson` + 6 màn Friendly) | `s1-pets?step=pattern` (fallback) + chuỗi `F-01 → F-03 → F-08 → F-02 → F-04 → F-06 Boss → Tổng kết` | **PASS** | **6/6 màn chạy liên tục 0 lỗi, 0 kẹt màn**; `F-08` hiện popup `Hoàn thành ghép cặp!`; `F-06` hiện đúng `👑 Leo · Kim · C5` (không còn cục sương mù). |
| **J04** | Học bài Trung bình & 5 màn Friendly nâng cao + 7 màn T | `/lessons` + chơi E2E `F-05`, `F-07`, `F-08` (6 cặp), `F-09`, `F-10`, `F-11` + rà soát tĩnh `T-01..T-08` | **PASS** | **6/6 màn Intermediate PASS** (0 lỗi JS, 0 kẹt); 7/7 màn T không có mẫu bug `useEffect([..., onDone]) + clearTimeout`. |
| **J05** | Kho Từ vựng, Ôn tập SRS & Tổng quan | `/vocabulary`, `/review` (SM-2 đến hạn), `/overview` | **PASS** | `0px` tràn ngang ở cả Mobile & Desktop, `0` ảnh vỡ, tab sáng đúng (`Học` / `Luyện`). |
| **J06** | Luyện tập 4 kỹ năng, Gõ phím & Mini-games | `/practice`, `/typing` (`Pet Word Run`), `/mini-games` | **PASS** | `0px` tràn ngang, `/typing` vừa khít `640px` trên Mobile, tab sáng `["Luyện"]`. |
| **J07** | Nuôi Pet & Bộ sưu tập Cowdi Dex | `/pet` (avatar, kỹ năng, nút tương tác), `/collection` (23 loài Pet) | **PASS** | `21` ảnh tải thành công ở `/pet`, **`0` ảnh vỡ** trên cả 23 loài Dex, tab sáng `["Pet"]`. |
| **J08** | Cửa hàng Giữ nhịp & Gacha | `/shop` (chuyển tab `Giữ nhịp` / `Trang trí`), `/gacha` | **PASS** | Chuyển tab mượt, `0` ảnh vỡ, `0px` tràn ngang, trạng thái khách gọn gàng. |
| **J09** | Đấu trường Pet | `/duel` trên Mobile & Desktop | **PASS** | Render sạch `"Đấu trường Pet"`, `0px` tràn ngang, vừa khít `640px`, tab sáng `["Luyện"]`. |
| **J10** | Bạn bè, Quét QR & Thiệp mời | `/friends`, `/i/DEMO1234` | **PASS** | Render mượt không lỗi dù mã thiệp không tồn tại, `0px` tràn ngang, tab sáng `["Tôi"]`. |
| **J11** | Tiến độ, Bảng xếp hạng & Tài khoản | `/progress`, `/leaderboard`, `/student-ranking`, `/account` | **PASS** | Cả 4 route `0px` tràn ngang, `0` ảnh vỡ, `0` lỗi JS, tab sáng `["Tôi"]`. |
| **J12** | Responsive toàn trang, Tài nguyên ảnh & Guard Admin | 21 route × 2 kích thước + `/admin/screens`, `/admin/pet-motion` | **PASS** | **42/42 lượt 0px tràn ngang**, **0 ảnh vỡ**, **0 file 404**; `<RequireAdmin>` chặn sạch khách. |

---

## 3. Ma trận Quét 21 Route (Mobile `360×640` & Desktop `1280×800`)

| Hành trình | Route | Tràn ngang Mobile | Tràn ngang Desktop | Tab đang sáng (Mobile) | Ảnh vỡ / 404 tĩnh | Lỗi JS | Kết quả |
|---|---|---:|---:|---|---:|---:|---|
| J02 | `/` | 0px | 0px | `Lộ trình` | 0 / 0 | 0 | **PASS** |
| J04 | `/lessons` | 0px | 0px | *(redirect `/` khi chưa chọn nhóm)* | 0 / 0 | 0 | **PASS** |
| J05 | `/overview` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J05 | `/vocabulary` | 0px | 0px | `Học` | 0 / 0 | 0 | **PASS** |
| J05 | `/review` | 0px | 0px | `Luyện` | 0 / 0 | 0 | **PASS** |
| J06 | `/practice` | 0px | 0px | `Luyện` | 0 / 0 | 0 | **PASS** |
| J06 | `/typing` | 0px | 0px | `Luyện` | 0 / 0 | 0 | **PASS** |
| J06 | `/mini-games` | 0px | 0px | `Luyện` | 0 / 0 | 0 | **PASS** |
| J07 | `/pet` | 0px | 0px | `Pet` | 0 / 0 | 0 | **PASS** |
| J07 | `/collection` | 0px | 0px | `Pet` | 0 / 0 | 0 | **PASS** |
| J08 | `/shop` | 0px | 0px | `Pet` | 0 / 0 | 0 | **PASS** |
| J08 | `/gacha` | 0px | 0px | `Pet` | 0 / 0 | 0 | **PASS** |
| J09 | `/duel` | 0px | 0px | `Luyện` | 0 / 0 | 0 | **PASS** |
| J10 | `/friends` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J10 | `/i/DEMO1234` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J11 | `/progress` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J11 | `/leaderboard` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J11 | `/student-ranking` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J11 | `/account` | 0px | 0px | `Tôi` | 0 / 0 | 0 | **PASS** |
| J12 | `/admin/screens` | 0px | 0px | `Tôi` *(chặn khách)* | 0 / 0 | 0 | **PASS** |
| J12 | `/admin/pet-motion` | 0px | 0px | `Tôi` *(chặn khách)* | 0 / 0 | 0 | **PASS** |

---

## 4. Phát hiện UX / Kỹ thuật từ Đợt 1

1. **[P2 · Kỹ thuật]** Cảnh báo React `Cannot update a component (UserProvider) while rendering a different component (PetProvider)` tại `src/hooks/usePet.jsx:149` ở lần tải đầu tiên — nên chuyển sang `useEffect`.
2. **[P3 · UX khách]** Trên `/duel`, `/gacha`, `/friends` khi chưa đăng nhập chỉ hiện thẻ yêu cầu `"Đăng nhập"` — gợi ý thêm preview/mô tả ngắn quyền lợi để tăng chuyển đổi.

---

## 5. Checklist UAT Thủ công trên Server & Thiết bị thật (`cowdi.net`)

- [ ] **UAT-01 (Google OAuth & Sync):** Học xong 1 bài → F5 & mở máy thứ 2 → xác nhận Sữa/Gem/Đá, sao ★ khớp server, không cộng đôi.
- [ ] **UAT-02 (Mic iOS Safari & Android Chrome):** Kiểm tra `F-04`, `F-10` sau đếm `3-2-1` (tự mở mic hoặc nút dự phòng khi iOS chặn; từ chối mic vẫn qua màn).
- [ ] **UAT-03 (Đấu trường PvP + Ledger):** 1 trận AI có vé + 1 phòng bạn bè 2 máy → xác nhận trừ vé, thưởng Sữa/LP qua ledger, nhận rương tuần.
- [ ] **UAT-04 (Cửa hàng, Tiến hoá & Gacha):** Mua đồ `/shop`, nuôi & tiến hoá `/pet`, quay `/gacha` → kiểm tra trừ ví & lịch sử.
- [ ] **UAT-05 (Thiệp mời Zalo/FB & Quét QR):** Chia sẻ `/i/<code>` lên Zalo thấy ảnh OG Pet; quét QR kết bạn bằng camera thật.
- [ ] **UAT-06 (Admin Portal):** Tài khoản `is_admin = 1` vào `/admin/screens` (đủ 12 bài Starter) & `/admin/pet-motion` (23 loài pet).
