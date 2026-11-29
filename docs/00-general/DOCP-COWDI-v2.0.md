# DOCP-COWDI-v2.0 — Quy tắc viết, đặt tên và cập nhật tài liệu

| Mục | Giá trị |
|---|---|
| Loại tài liệu | DOCP — Documentation Plan (Kế hoạch tài liệu) · ISO/IEC/IEEE 15289:2019 |
| Chức năng | `FT-15 DOCS` — áp dụng cho **mọi** tài liệu trong `docs/`, `README.md`, `TASK.md` |
| Phiên bản · Trạng thái | 2.0 · Approved |
| Chủ sở hữu / Người duyệt | Sonny (Product Owner) |
| Cập nhật gần nhất | 2026-11-28 · Sonny + Claude Code |
| Thay cho | [DOCP-COWDI-v1.1](../_archive/superseded/DOCP-COWDI-v1.1.md) |

> **Tóm tắt 30 giây cho người mới**
> 1. Tên file cho biết ngay đó là gì: `<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>-v<x.y>.md`. Ví dụ `SDD-ARENA-REWARDS-v2.0.md` = **thiết kế** · chức năng **Đấu trường** · chủ đề **phần thưởng** · bản **2.0**.
> 2. Gặp chữ viết tắt lạ → [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md).
> 3. Muốn biết chức năng X có tài liệu nào, ai làm → [REG-FEATURES](REG-FEATURES.md). Ngày nào ai làm gì → [CHG-INDEX](../01-project-management/changelog/CHG-INDEX.md).
> 4. Sửa tài liệu xong phải: cập nhật bảng đầu file + lịch sử sửa đổi, cập nhật [REG-DOCUMENTS](REG-DOCUMENTS.md), commit với scope đúng mã chức năng (§8).

---

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-21 | Trần Trọng Phúc | Khung thư mục 00–09 & quy ước `<MÃ>-<TÊN>-v<M>.<m>` (commit `4a62536`) |
| 1.1 | 2026-11-23 | Sonny + Claude Code | 3 dạng tên (có version / tài liệu sống / báo cáo theo ngày), bảng mã mở rộng, `LOG-PROGRESS` |
| **2.0** | **2026-11-28** | **Sonny + Claude Code** | Thêm **mã chức năng** vào tên file, bảng thông tin bắt buộc đầu file, quy tắc viết tắt, sổ chức năng `REG-FEATURES`, nhật ký theo chức năng `CHG-*` sinh từ Git, quy ước commit, checklist khi cập nhật, đổi tên 34 file lệch chuẩn |

---

## 1. Cấu trúc thư mục (theo vòng đời ISO/IEC/IEEE 12207)

Tài liệu được xếp theo **giai đoạn của vòng đời phần mềm** (chuẩn IEEE). Còn để xem theo **chức năng**, dùng [REG-FEATURES](REG-FEATURES.md) — mỗi chức năng liệt kê đủ tài liệu nằm ở các thư mục khác nhau.

| Thư mục | Chứa gì | Mã loại hay gặp |
|---|---|---|
| `00-general/` | Quy tắc, danh mục, thuật ngữ, tổng quan, hướng dẫn người mới | DOCP, REG, GLO, OVW, GDE |
| `01-project-management/` | Tiến độ, kế hoạch, quy trình, Git/phát hành, chiến lược, **nhật ký thay đổi** (`changelog/`) | LOG, CHG, SPMP, SCMP, PROC, PROMPT, STRAT |
| `02-requirements/` | **Cần làm gì**: yêu cầu, luật nghiệp vụ, ma trận truy vết | SRS, PROC, RTM |
| `03-architecture/` | Kiến trúc, bảo mật, quyết định kiến trúc (`adr/`) | SAD, ADR, RPT |
| `04-design/` | **Làm thế nào**: thiết kế chức năng, dữ liệu, giao diện. `economy-v2/` = bộ đề xuất Kinh tế v2 | SDD, ERD, WRD |
| `05-implementation/` | Quy chuẩn & hướng dẫn khi làm: code, mỹ thuật (`art/`), nội dung (`content/`), gói giao việc (`screen-system/`), kế hoạch triển khai | STD, GDE, TASK, PROMPT, CHK, TPL, REG, RPT (khảo sát Bước 0) |
| `06-verification-validation/` | Kế hoạch & báo cáo kiểm thử, rà soát, mô phỏng cân bằng | STP, STR, RPT |
| `07-deployment-operations/` | Deploy, vận hành, ghi chú phát hành | GDE, RN |
| `08-reports/` | Báo cáo tổng kết, roadmap, SEO | RPT |
| `09-references/` | Nghiên cứu, tham khảo | REF |
| `templates/` | Biểu mẫu trống để sao chép | `<LOẠI>-TEMPLATE.md` |
| `_archive/` | `superseded/` (có bản mới thay), `obsolete/` (hết hiệu lực), `duplicates/` (bản trùng) | — |

**Quy tắc chọn thư mục:** hỏi "tài liệu này trả lời câu hỏi gì?" → *Cần làm gì?* = 02 · *Làm thế nào?* = 04 · *Phải tuân theo chuẩn nào / làm từng bước ra sao?* = 05 · *Đã kiểm tra thế nào?* = 06 · *Đưa lên server ra sao?* = 07.

**Ngoại lệ được phép ở gốc repo:** `README.md` (cổng vào), `TASK.md` (checklist Kinh tế v2 — các skill AI trong `.agents/` đọc đường dẫn này nên giữ nguyên chỗ).

## 2. Quy tắc đặt tên file

### 2.1 Mẫu tên

```
<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>-v<Major>.<Minor>.md        ← tài liệu có phiên bản
<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>.md                          ← tài liệu sống (cập nhật liên tục)
RPT-<CHỨC NĂNG>-<CHỦ ĐỀ>-<YYYY-MM-DD>.md                ← báo cáo chụp tại 1 ngày
```

| Phần | Quy tắc | Ví dụ |
|---|---|---|
| `<LOẠI>` | Bắt buộc, lấy trong [GLO-ABBREVIATIONS §1](GLO-ABBREVIATIONS.md) | `SDD`, `SRS`, `GDE`, `TASK` |
| `<CHỨC NĂNG>` | Bắt buộc với tài liệu mới, lấy trong [REG-FEATURES](REG-FEATURES.md) (`PLATFORM`, `PATH`, `LESSON`, `QUESTION`, `SCREEN`, `STORY`, `FLASHCARD`, `PET`, `ECONOMY`, `ARENA`, `GACHA`, `FRIENDS`, `ART`, `OPS`, `DOCS`) hoặc `COWDI` nếu nói về toàn hệ thống | `ARENA` |
| `<CHỦ ĐỀ>` | 1–4 từ **tiếng Anh** viết hoa, không dấu, nối bằng `-`, mô tả nội dung cụ thể | `PVP-RULES`, `REWARDS` |
| Phiên bản | `v<Major>.<Minor>` (xem §4) | `v1.0`, `v2.1` |
| Phần mở rộng | `.md` là nguồn chính. PDF/DOCX xuất ra để gửi đi **cùng tên**, cùng thư mục | `RPT-SEO-2026-09.pdf` |

### 2.2 Cấm
- ❌ Tên tiếng Việt / có dấu / có khoảng trắng: `de-xuat-gacha-v2.md`, `Cowdi — v2 Cân bằng.xlsx` → ✅ `SDD-GACHA-v2.1.md`.
- ❌ Tên công cụ AI làm loại tài liệu: `GEMINI-…`, `CLAUDE-…` → ✅ `PROMPT-<CHỨC NĂNG>-…`.
- ❌ Tên chung chung không có loại: `PET-MOTION.md`, `TASK.md` mới → ✅ `SDD-PET-MOTION.md`, `TASK-<CHỨC NĂNG>.md`.
- ❌ Bản sao `- Copy`, `final`, `new`, `v2-moi` → dùng số phiên bản.
- ❌ Đặt tài liệu ở gốc `docs/` (chỉ được `README.md`).

### 2.3 Ngoại lệ
- `README.md` trong mỗi thư mục là **mục lục**, không phải tài liệu kiểm soát.
- File **dữ liệu** do code đọc/sinh ra giữ tên theo code: `briefs/int-u1.md` (đặt theo mã unit), `balance-v2/*.csv`, `flashcards-export/*`, `art/palettes/*`, `art-spec.json`.
- Ảnh: chữ thường, gạch ngang, có version: `images/cowdi-erd-physical-v1.0.png`.
- Tài liệu cũ đã đúng mẫu nhưng chưa có mã chức năng (vd `SDD-LEARNING-GROUPS-v2.0.md` thuộc `PATH`, `SDD-INVITE-v1.0.md` thuộc `FRIENDS`) **giữ nguyên tên** để không gãy link; chức năng ghi ở cột "Chức năng" trong [REG-DOCUMENTS](REG-DOCUMENTS.md). Khi nâng Major thì đặt tên mới đúng mẫu.

## 3. Bảng thông tin bắt buộc đầu mỗi tài liệu

Mọi tài liệu (trừ README mục lục và file dữ liệu) **bắt đầu** bằng tiêu đề + bảng sau. Người đọc nhìn vào là biết: là gì, thuộc chức năng nào, ai chịu trách nhiệm, ai sửa lần cuối, ngày nào.

```markdown
# <TÊN FILE KHÔNG ĐUÔI> — <Tên tiếng Việt dễ hiểu>

| Mục | Giá trị |
|---|---|
| Loại tài liệu | SDD — Thiết kế phần mềm · IEEE 1016 |
| Chức năng | `FT-10 ARENA` — Đấu trường & Duel |
| Phiên bản · Trạng thái | 1.0 · Draft / Review / Approved / Superseded |
| Chủ sở hữu | <người chịu trách nhiệm nội dung> |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | YYYY-MM-DD · <người> — <1 câu: sửa gì> |
| Tài liệu liên quan | SRS-… · TASK-… · CHG-ARENA |
```

…và **kết thúc** (hoặc ngay sau bảng trên) bằng bảng **Lịch sử sửa đổi**, mới nhất ở dưới cùng:

```markdown
## Lịch sử sửa đổi
| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-26 | Trần Trọng Phúc | Bản đầu |
| 1.1 | 2026-12-02 | Larry Ng | Thêm mục 4.3 rương tuần theo D15 |
```

> Tài liệu cũ chưa có bảng này: **bổ sung khi sửa lần tới** (không cần sửa hàng loạt).

## 4. Phiên bản & trạng thái

| Thay đổi | Làm gì | Ví dụ |
|---|---|---|
| Sửa chính tả, link, định dạng | Không đổi version; ghi 1 dòng lịch sử nếu đáng kể | — |
| Thêm/sửa nội dung, không đổi phạm vi | Tăng **Minor**, **đổi tên file** (`git mv`), cập nhật REG | `v1.0 → v1.1` |
| Đổi cấu trúc/phạm vi, thay luật cũ | Tăng **Major**, đổi tên file, bản cũ → `_archive/superseded/` | `v1.1 → v2.0` |
| Tài liệu sống (`LOG-`, `REG-`, `GLO-`, `CHG-`, `TASK-`) | Không có version trong tên; ghi ngày ở bảng đầu + lịch sử | — |
| Báo cáo `RPT-…-<ngày>` | **Không sửa** sau khi phát hành; cần cập nhật → tạo báo cáo ngày mới | — |

Luôn dùng `git mv` khi đổi tên để Git giữ lịch sử (xem lịch sử file: `git log --follow <file>`).

Vòng đời trạng thái: `Draft` (đang viết) → `Review` (chờ góp ý) → `Approved` (PO duyệt, được dùng làm căn cứ) → `Superseded` (có bản mới thay, còn tham khảo) → `Obsolete` (hết hiệu lực, chuyển `_archive/obsolete/`).

**Khi tài liệu mâu thuẫn**, thứ tự ưu tiên:
1. Quyết định đã chốt `D1–Dxx` trong [TASK.md](../../TASK.md).
2. Tài liệu `Approved` có version mới hơn (theo [REG-DOCUMENTS](REG-DOCUMENTS.md)).
3. Còn chưa rõ → ghi `DEC-xx` vào [LOG-PROGRESS §3](../01-project-management/LOG-PROGRESS.md), **không tự đoán**.

## 5. Quy tắc viết cho người đọc

1. **Viết tắt:** lần đầu xuất hiện trong mỗi tài liệu ghi đủ: `UAT (kiểm thử người dùng thật)`. Chữ viết tắt **mới** → thêm vào [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md) trong cùng commit. Không tự đặt mã mới khi đã có mã cũ cùng nghĩa.
2. **Ngôn ngữ:** nội dung tiếng Việt có dấu; tên file, key code, tên biến giữ tiếng Anh trong dấu `` ` ``.
3. **Mở đầu bằng mục đích:** 1–3 câu "tài liệu này để làm gì, ai cần đọc".
4. **Ngày tháng** dạng `YYYY-MM-DD` (không ghi "hôm qua", "tuần sau").
5. **Người**: ghi tên người thật. Việc làm cùng AI ghi `<Tên> + Claude Code` / `+ Gemini`.
6. **Link nội bộ** dùng đường dẫn tương đối (`../04-design/SDD-…md`), không dùng `file:///`, không dán đường dẫn máy cá nhân.
7. **Không** ghi mật khẩu, token, email cá nhân, nội dung `.env` vào tài liệu.
8. Trích dẫn ngoài theo kiểu IEEE: `[1] Tác giả, "Tiêu đề," Nguồn, năm.`
9. ID thống nhất: `FR-`/`NFR-` yêu cầu, `DS-` thiết kế, `TC-`/`AT-` kiểm thử, `RK-` rủi ro, `D`/`DEC-` quyết định, `ADR-` kiến trúc ([GLO-ABBREVIATIONS §3](GLO-ABBREVIATIONS.md)).

## 6. Bộ tài liệu tối thiểu cho một chức năng mới

| Bước | Tài liệu | Thư mục | Bắt buộc? |
|---|---|---|---|
| 1. Chốt nhu cầu | `SRS-<FT>-<CHỦ ĐỀ>-v1.0.md` | 02 | ✅ |
| 2. Thiết kế | `SDD-<FT>-<CHỦ ĐỀ>-v1.0.md` | 04 | ✅ (chức năng nhỏ có thể gộp với SRS bằng [FEATURE-DESIGN-TEMPLATE](../templates/FEATURE-DESIGN-TEMPLATE.md)) |
| 3. Khảo sát code (Bước 0, không sửa code) | `RPT-<FT>-SURVEY-<ngày>.md` | 05 | Nên có khi đụng code cũ |
| 4. Kế hoạch & checklist | `TASK-<FT>-<CHỦ ĐỀ>.md` | 05 | ✅ |
| 5. Giao việc cho AI (nếu dùng) | `PROMPT-<FT>-<CHỦ ĐỀ>.md` | 05 | Tuỳ |
| 6. Kiểm thử | Thêm dòng vào [RTM](../02-requirements/RTM-COWDI.md) + test tự động; báo cáo `RPT-…` nếu có | 02, 06 | ✅ RTM |
| 7. Phát hành | Release Notes `RN-v<x.y>-<ngày>.md` + Deployment Checklist | 07 | ✅ khi lên production |
| 8. Đăng ký | 1 dòng [REG-DOCUMENTS](REG-DOCUMENTS.md) cho **mỗi** file + hồ sơ [REG-FEATURES](REG-FEATURES.md) | 00 | ✅ |

## 7. Nhật ký: ai, ngày nào, cập nhật chức năng gì

Có **3 tầng** nhật ký, từ chi tiết đến tổng quát:

| Tầng | File | Ai cập nhật | Trả lời câu hỏi |
|---|---|---|---|
| 1. Từng commit | `docs/01-project-management/changelog/CHG-<MÃ>.md` (phần giữa `AUTO:START/END`) và [CHG-INDEX](../01-project-management/changelog/CHG-INDEX.md) | **Tự động**: `npm run docs:changelog` (đọc lịch sử Git) | Ngày nào, ai, commit gì, thuộc chức năng nào |
| 2. Quá trình phát triển chức năng | Mục **"1. Quá trình phát triển"** trong `CHG-<MÃ>.md` | **Người làm** — mỗi mốc 1 dòng | Chức năng đã đi qua những phiên bản/mốc nào, vì sao đổi |
| 3. Toàn dự án | [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) §1 (trạng thái), §5 (nhật ký mốc) | PM / người hoàn tất mốc | Tình hình chung, phát hành, quyết định, rủi ro |

Thêm: mỗi tài liệu có bảng **Lịch sử sửa đổi** riêng (§3) — trả lời "tài liệu này ai sửa, sửa gì".

**Mốc = khi nào ghi tầng 2–3:** gộp nhánh vào `main`, deploy production, chốt quyết định `D`, đổi phiên bản tài liệu thiết kế, phát hiện/đóng rủi ro P0.

## 8. Quy ước commit (để nhật ký tự gán đúng chức năng)

```
<loại>(<scope>): <mô tả ngắn tiếng Anh hoặc Việt>
```

| Phần | Giá trị |
|---|---|
| `<loại>` | `feat` tính năng · `fix` sửa lỗi · `docs` tài liệu · `content` nội dung bài học · `style` giao diện · `refactor` · `test` · `chore` bảo trì/deploy |
| `<scope>` | **Mã chức năng viết thường** (`arena`, `screen`, `story`, `flashcard`, `pet`, `economy`, `gacha`, `friends`, `art`, `ops`, `docs`, `path`, `lesson`, `question`, `platform`) hoặc scope chi tiết đã khai báo trong `SCOPE` của `scripts/docs/gen-feature-changelog.mjs` (vd `shop`, `wallet` → ECONOMY; `pet-motion` → PET) |

Ví dụ: `feat(arena): add weekly chest UI` · `docs(screen): update SDD-SCREEN-SYSTEM v1.1 §3 mixer weights` · `fix(economy): correct milk reward rounding`.

> ❌ Tránh commit kiểu `update`, `fix data`, `ok` — nhật ký không biết gán vào đâu và người sau không hiểu.
> Dùng scope mới → khai báo trong `SCOPE` của script, nếu không commit sẽ rơi vào `PLATFORM`.

## 9. Checklist mỗi lần cập nhật tài liệu (Definition of Done)

Copy vào mô tả Pull Request:

```markdown
- [ ] Tên file đúng mẫu §2 (đổi tên bằng `git mv`)
- [ ] Bảng thông tin đầu file: ngày, người, 1 câu "sửa gì" (§3)
- [ ] Thêm dòng Lịch sử sửa đổi; tăng version nếu cần (§4)
- [ ] Chữ viết tắt mới đã có trong GLO-ABBREVIATIONS (§5)
- [ ] REG-DOCUMENTS cập nhật (file mới / version / trạng thái / ngày)
- [ ] REG-FEATURES: tài liệu mới đã gắn vào hồ sơ chức năng
- [ ] RTM cập nhật nếu đổi yêu cầu / luật nghiệp vụ
- [ ] Mốc quan trọng: ghi CHG-<MÃ> §1 và LOG-PROGRESS §5
- [ ] Chạy `npm run docs:changelog`
- [ ] Commit `docs(<mã chức năng>): …`
```

## 10. Vai trò

| Vai trò | Trách nhiệm |
|---|---|
| Tác giả (Author) | Soạn, điền bảng đầu file, lịch sử sửa đổi, đăng ký REG |
| Người xem xét (Reviewer) | Đọc chéo: tên file, viết tắt, link, khớp code |
| Người duyệt (Approver) | Sonny (PO) — chuyển trạng thái sang `Approved` |
| Chủ chức năng | Giữ hồ sơ chức năng trong REG-FEATURES và mục "Quá trình phát triển" của `CHG-<MÃ>` luôn đúng |

## 11. Bảng đổi tên ngày 2026-11-28 (tra link cũ)

| Tên cũ | Tên mới |
|---|---|
| `docs/PET-MOTION.md` | [04-design/SDD-PET-MOTION.md](../04-design/SDD-PET-MOTION.md) |
| `docs/HUONG-DAN-CHINH-DONG-TAC-PET.md` | [05-implementation/GDE-PET-MOTION-ADMIN.md](../05-implementation/GDE-PET-MOTION-ADMIN.md) |
| `01-…/QUY-TRINH-TRIEN-KHAI-KINH-TE-V2.md` | [PROC-ECONOMY-V2-ROLLOUT.md](../01-project-management/PROC-ECONOMY-V2-ROLLOUT.md) |
| `01-…/PROMPT-CLAUDE-CODE-KINH-TE-V2.md` | [PROMPT-ECONOMY-V2-CLAUDE-CODE.md](../01-project-management/PROMPT-ECONOMY-V2-CLAUDE-CODE.md) |
| `01-…/Dac-ta-chien-dau-pet-Cowdi-v2.docx` | Xoá (trùng 100%) → [04-design/SDD-PET-BATTLE-SPEC-v2.0.docx](../04-design/SDD-PET-BATTLE-SPEC-v2.0.docx) |
| `01-…/Cowdi — v2 Cân bằng hệ tương khắc.xlsx` | [06-…/balance-v2/ECONOMY-ELEMENT-BALANCE-SHEET-v2.xlsx](../06-verification-validation/balance-v2/ECONOMY-ELEMENT-BALANCE-SHEET-v2.xlsx) |
| `04-…/ECONOMY-BATTLE-V2-IMPLEMENTATION.md` | Lưu trữ: [_archive/obsolete/SDD-ECONOMY-BATTLE-v2.0-DRAFT.md](../_archive/obsolete/SDD-ECONOMY-BATTLE-v2.0-DRAFT.md) (bản nháp cũ của v2.1) |
| `04-…/HUONG-DAN-TAO-ANH-FLASHCARD-AI.md` | [05-…/art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md](../05-implementation/art/GDE-ART-FLASHCARD-AI-IMAGES-v1.0.md) |
| `04-…/HUONG-DAN-VAN-PHONG-LOI-DAN.md` | [05-…/content/STD-STORY-WRITING-STYLE-v1.0.md](../05-implementation/content/STD-STORY-WRITING-STYLE-v1.0.md) |
| `04-…/KICH-BAN-DAN-NHAP-MUA2-U1-U3-v1.0.md` | [SDD-STORY-S2-INTRO-U1-U3-v1.0.md](../04-design/SDD-STORY-S2-INTRO-U1-U3-v1.0.md) |
| `04-…/STD-SCREEN-SYSTEM-v1.0.md` | [SDD-SCREEN-SYSTEM-v1.0.md](../04-design/SDD-SCREEN-SYSTEM-v1.0.md) (là tài liệu thiết kế, không phải quy chuẩn) |
| `04-…/SRS-FRIENDS-v1.1.md` | [02-requirements/SRS-FRIENDS-v1.1.md](../02-requirements/SRS-FRIENDS-v1.1.md) (yêu cầu nằm ở 02) |
| `04-…/nhan-xet-he-thong-tuong-khac.md` | [economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md](../04-design/economy-v2/SDD-ECONOMY-ELEMENT-REVIEW-v1.0.md) |
| `economy-v2/de-xuat-vat-pham-cua-hang-v2.md` | [SDD-ECONOMY-SHOP-ITEMS-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-SHOP-ITEMS-v2.0.md) |
| `economy-v2/de-xuat-trang-tri-nen-hao-quang.md` | [SDD-ECONOMY-COSMETICS-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-COSMETICS-v2.0.md) |
| `economy-v2/lo-trinh-kiem-tien-v2.md` | [SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md](../04-design/economy-v2/SDD-ECONOMY-MONETIZATION-ROADMAP-v2.0.md) |
| `economy-v2/de-xuat-dau-truong-va-qua-tang.md` | [SDD-ARENA-REWARDS-v2.0.md](../04-design/economy-v2/SDD-ARENA-REWARDS-v2.0.md) |
| `economy-v2/de-xuat-gacha-v2.md` | [SDD-GACHA-v2.1.md](../04-design/economy-v2/SDD-GACHA-v2.1.md) |
| `economy-v2/REFERRAL-GACHA-TICKET.md` | [SDD-GACHA-REFERRAL-TICKET-v0.3.md](../04-design/economy-v2/SDD-GACHA-REFERRAL-TICKET-v0.3.md) |
| `economy-v2/FRIENDS-REFERRAL-PLAN-tham-khao.md` | [REF-FRIENDS-REFERRAL-PLAN-v0.1.md](../04-design/economy-v2/REF-FRIENDS-REFERRAL-PLAN-v0.1.md) |
| `economy-v2/lenh-claude-code-2-can-bang-he-tuong-khac.md` | [PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md](../04-design/economy-v2/PROMPT-ECONOMY-ELEMENT-BALANCE-SIM-v2.0.md) |
| `content/GEMINI-QUESTION-QA.md` | [PROMPT-QUESTION-QA.md](../05-implementation/content/PROMPT-QUESTION-QA.md) |
| `content/PROMPT-GEMINI-CONTENT.md` | [PROMPT-LESSON-CONTENT.md](../05-implementation/content/PROMPT-LESSON-CONTENT.md) |
| `content/MAP-CURRENT-UI.md` | [GDE-LESSON-UI-MAPPING.md](../05-implementation/content/GDE-LESSON-UI-MAPPING.md) |
| `art/PROMPT-ANH-AI-HANG-LOAT-P1.md` + `prompt-anh-ai-p1.csv` | [PROMPT-ART-BATCH-P1.md](../05-implementation/art/PROMPT-ART-BATCH-P1.md) + `.csv` |
| `art/prompts/AI_PROMPT_BLOCKS.md` | [PROMPT-ART-BLOCKS.md](../05-implementation/art/prompts/PROMPT-ART-BLOCKS.md) |
| `screen-system/GEMINI-SCREEN-SYSTEM-PHASE1..4.md` | `PROMPT-SCREEN-SYSTEM-PHASE1..4.md` ([README](../05-implementation/screen-system/README.md)) |
| `screen-system/GEMINI-PHASE3-ADDENDUM.md` | [PROMPT-SCREEN-SYSTEM-PHASE3-ADDENDUM.md](../05-implementation/screen-system/PROMPT-SCREEN-SYSTEM-PHASE3-ADDENDUM.md) |
| `screen-system/GEMINI-STORY-INTRO-S2.md` | [PROMPT-STORY-S2-INTRO.md](../05-implementation/screen-system/PROMPT-STORY-S2-INTRO.md) |
| `screen-system/GEMINI-STORY-FALLBACK.md` | [PROMPT-STORY-FALLBACK.md](../05-implementation/screen-system/PROMPT-STORY-FALLBACK.md) |
| `balance-v2/BALANCE-REPORT-v2.md` | [RPT-ECONOMY-BALANCE-SIM-2026-11-23.md](../06-verification-validation/balance-v2/RPT-ECONOMY-BALANCE-SIM-2026-11-23.md) |
| `GLOSSARY-VI-EN.md` (gốc repo) | Xoá (trùng 100%) → [GLO-ECONOMY-BATTLE-VI-EN.md](GLO-ECONOMY-BATTLE-VI-EN.md) |
| `08-reports/RPT-CONG-VIEC-SHOP-PET-WALLET-2026-11-26.md` | [RPT-ECONOMY-SHOP-PET-WALLET-WORK-2026-11-26.md](../08-reports/RPT-ECONOMY-SHOP-PET-WALLET-WORK-2026-11-26.md) |
| `00-…/DOCP-COWDI-v1.1.md`, `SCMP-COWDI-v0.1.md`, `STP-COWDI-v0.1.md` | Chuyển vào [_archive/superseded/](../_archive/superseded/) |
