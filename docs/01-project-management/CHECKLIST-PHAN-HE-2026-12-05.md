# Checklist các phân hệ Cowdi English — chốt 05/12/2026

> Dùng cho tuần 07/12 → 13/12/2026. Đây cũng là bảng **kiểm kê spec** của Giai đoạn 1 trong `PLAN-COWDI-12-TUAN-2026-12.md`.
> Trạng thái: ✅ đã merge vào main · 🟡 đang làm / chờ nghiệm thu · ⬜ chưa làm · ⏸ hoãn theo kế hoạch 12 tuần · ❓ Gemini xác minh
> Cột "Bằng chứng" ghi commit hoặc file đã kiểm ngày 05/12. "Đã merge" **chưa có nghĩa là đã nghiệm thu**.

---

## Ưu tiên tuần tới (tối đa 3 việc theo kế hoạch)

1. **Quyền riêng tư PDPL v2.0.** Hạn **01/01/2027** (còn 27 ngày). Hiện chưa làm.
2. **Đo lường `app_events` + trang số liệu.** Theo kế hoạch phải xong trước 16/12. Hiện chưa làm.
3. **Nghiệm thu Sổ tay từ + bộ từ vựng mới** trên server.

---

## A. Học tập

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| A1 | Lộ trình 3 nhóm (Mới học / Trung bình / Luyện thi) | GEMINI-LEARNING-GROUPS | ✅ | merge 24/11 | Nghiệm thu bằng quan sát người dùng thật |
| A2 | Hệ màn hình 6 màn mỗi bài (P1–P4) | STD-SCREEN-SYSTEM, GEMINI-SCREEN-SYSTEM-PHASE1..4 + addendum | ✅ | Đã xác minh trên `main`: P1 (`aed7af9`), P2 (`1e0fffc`), P3 + addendum (`eaaa812`), P4a (`1cbc9fb`), P4b (`285ba12`); đủ 11 màn F & test `server/tests/screen-system-p{2,3,4a,4b}.test.mjs` | Đợt 4c (dọn tab cũ) chờ chạy thật ≥ 2 tuần |
| A3 | Màn cho nhóm Mới học | GEMINI-BEGINNER-SCREENS-FIX / DECISIONS | ✅ | 28/11 | — |
| A4 | Cốt truyện Mùa 2, NPC, giọng văn v2.0 | STD-STORY-VOICE-v2.0, KICH-BAN-DAN-NHAP-MUA2 | 🟡 | Commit `19ef939` đã nâng S1–S2 lên v2.0; `shared/story-human-voice.test.js` chỉ ra các unit còn vướng `# TODO`: `int-u4`, `int-u7` (lặp cụm S18/S19) và 36 câu Gặp từ `intro` trải trên `int-u1..u10` còn khuôn liệt kê (S22) | Viết lại các câu `intro`/`write`/`speak` ở `int-u1..u10` (ưu tiên `int-u4`, `int-u7`) để bỏ `# TODO` S18/S19/S22 |
| A5 | Sửa logic Boss | GEMINI-FIX-BOSS-LOGIC-VOICE | ✅ | 03/12 (`19ef939`) | — |
| A6 | Minigame trong bài | SCRIPT-MINIGAME-IN-LESSON | ⏸ | — | Giai đoạn 3 (sau 14/01) |

## B. Từ vựng và nội dung

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| B1 | Viết lại câu ví dụ theo STD-HUMAN-VOICE (13 file) | STD-HUMAN-VOICE-v1.0 | ✅ | Đã merge `origin/claude/vocab-lot3` vào `main` (`8bb4e5d` → `60e2970`) | Nghiệm thu sau khi upload `deploy.zip` lên server |
| B2 | Gắn nhãn độ tuổi cho từ vựng | GEMINI-VOCAB-CONTENT-RATING-v1.0 | ✅ | Đã merge vào `main` (`8bb4e5d` → `60e2970`), `shared/content-rating.test.js` 6/6 PASS | Chạy `server/db/migrate-vocab-content-rating.sql` trên server |
| B3 | Flashcard v1.4 (âm thanh, điểm nhớ) | GEMINI-FLASHCARD-AUDIO-UX | ✅ | 27/11 (`74535c1`) | Đã kiểm & dọn nhánh `feat/flashcard-audio-ux` |

## C. Sổ tay từ

| # | Hạng mục | Trạng thái | Việc tiếp theo |
|---|---|---|---|
| C1 | Bìa sổ, trang theo tháng, trang chi tiết tháng, Thành tích | ✅ | Nghiệm thu trên điện thoại |
| C2 | Công thức v3.2 (gặp 5 / đúng 2 / 14 ngày chỉ cho Đã gặp) | ✅ | Đã kiểm code `shared/notebook-core.js` & 10/10 test PASS ngày 05/12 |
| C3 | Đồng bộ server (`user_progress.notebook`, merge) | ✅ | Đã merge vào `main` (`60e2970`); chạy `server/db/migrate-notebook.sql` (hoặc tự chạy qua `ensureNotebookSchema`) trên server |
| C4 | `/review` chuyển sang `/notebook`, bỏ "+ Thêm từ" | ✅ | — |
| C5 | Thông báo tuần `forget-reminder` | 🟡 | Kiểm log job trên server sau khi restart Node và sau Chủ nhật 13/12 |
| C6 | Câu thoại pet (39 câu) | 🟡 | Đã áp dụng 26/26 câu sửa (`cc8cb83`, `lines.test.mjs` PASS); **Sonny tự đánh dấu `reviewed: true`** |
| C7 | Mốc thành tích 5, 10, 20… (khác spec 10, 50, 100…) | ❓ | **Sonny quyết:** giữ mốc dày hay đổi theo spec |

## D. Pet

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| D1 | Pet Director, chuyển động pet | PET-DIRECTOR-INTEGRATION, PET-MOTION-INTEGRATION | ✅ | — | — |
| D2 | Bỏ tab Pet (dùng Cowdi Dex) | GEMINI-REMOVE-PET-TAB | ⬜ | Đã kiểm `src/components/layout/BookShell.jsx` (dòng 42, 75, 503), `navRoutes.js` (dòng 9) và `src/App.jsx`: **chưa bỏ tab `/pet` ("Pet của tôi")** | Triển khai nếu Sonny vẫn muốn bỏ tab Pet |

## E. Kinh tế, gacha, bạn bè

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| E1 | Kinh tế v2 (Sữa / Gem / Đá) | ECONOMY-BATTLE-V2-IMPLEMENTATION | ✅ | ⏸ Cân bằng: Sonny tự chỉnh sau playtest |
| E2 | Gacha (vé 50 Gem, bảo hiểm, quay 10) | REFERRAL-GACHA-TICKET | ✅ | — |
| E3 | Bạn bè, mời bạn, chọn pet khởi đầu | SRS-FRIENDS-v1.1, GEMINI-INVITE-STARTER-FIX | ✅ | — |
| E4 | Đấu bản sao của bạn trong minigame | GEMINI-MINIGAME-FRIEND-COPY, GEMINI-FRIEND-GHOST-CHALLENGE | ✅ | 04/12 |
| E5 | Điểm Chăm theo quý + giấy khen | GEMINI-QUARTER-POINTS | ⬜ | Chưa có commit. Phụ thuộc PDPL (cùng mở 01/01) |
| E6 | Đấu trường, PvP, League | README-GEMINI-SAFE-RELEASE, GEMINI-SAFE-RELEASE-STAFF-GATE | ⏸ | Đã khoá cho staff (04/12) |

## F. Âm thanh, giao diện, PWA

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| F1 | Hàm `speak()` thống nhất, chọn giọng Việt | GEMINI-VOICE-HOWLER-KOKORO (PR-A0, A2a) | ✅ | 03/12 | — |
| F2 | SFX trên Howler (PR-A1, A2) | GEMINI-VOICE-HOWLER-KOKORO | ⬜ | Giai đoạn 2 | — |
| F3 | Giọng Kokoro (PR-A3–A5) | GEMINI-VOICE-HOWLER-KOKORO-ADDENDUM-v1.1 | ⏸ | Giai đoạn 3 | — |
| F4 | Giao diện kiểu Apple | GEMINI-UI-APPLE-FEEL-v1.0, ui-feel-lint | 🟡 | Mới có chuẩn + lint (04/12), chưa áp toàn app | — |
| F5 | Hoàn thiện PWA | GEMINI-PWA-POLISH-FIX | 🟡 | Đã kiểm `git log`: mới có bản vá fallback SPA `d5ed60e`, `4d676cd` và `src/components/PWAInstallPrompt.jsx`; **chưa có commit triển khai gói `GEMINI-PWA-POLISH-FIX` đầy đủ** | Triển khai gói polish nếu cần ở đợt sau |

## G. Pháp lý và vận hành

| # | Phân hệ | Spec | Trạng thái | Bằng chứng | Việc tiếp theo |
|---|---|---|---|---|---|
| G1 | **Chính sách quyền riêng tư PDPL v2.0 + màn xin đồng ý** | GEMINI-PRIVACY-PDPL-2025 | ⬜ | `PrivacyPage.jsx` chưa nêu Luật 91/2025, chưa có màn đồng ý. **Sonny điền MST, địa chỉ, email privacy; nhờ luật sư đọc.** Hạn 01/01/2027 |
| G2 | Đo lường `app_events` (8 sự kiện) + trang số liệu D1/D7 | PLAN-COWDI-12-TUAN mục 2 | ⬜ | Chưa có commit. Cần spec nhỏ (Claude viết khi Sonny bảo) |
| G3 | Quan sát 5–8 người dùng thật | PLAN-COWDI-12-TUAN | ⬜ | Sonny |

## H. Tài liệu và mã nguồn

| # | Hạng mục | Trạng thái | Việc tiếp theo |
|---|---|---|---|
| H1 | ERD v3.1 → v3.2 (thêm `notebook`, `last_forget_reminder_at`, nhãn độ tuổi từ vựng) | ⬜ | Claude làm khi Sonny bảo (4 bản mỗi chức năng, draw.io) |
| H2 | Release notes + changelog đợt 05/12 | ✅ | Đã tạo `RN-v2.2-2026-12-05.md`, cập nhật `LOG-PROGRESS.md`, `REG-DOCUMENTS.md` và chạy `npm run docs:update` |
| H3 | Dọn nhánh git | ✅ | Đã tạo tag `archive/*`, push tag và xoá các nhánh cũ trên remote |
| H4 | Spec Sổ tay từ cũ v1.0, v2.0, v3.1 trong Project | 🟡 | Đã ghi trạng thái **Đã thay thế** trong `REG-DOCUMENTS.md`; Sonny quyết xoá/huỷ bản gốc trong Project |
