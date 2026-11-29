# GDE-DOCS-MANAGEMENT-v1.0 — Hướng dẫn quản lý tài liệu cho người mới làm quản lý dự án

| Mục | Giá trị |
|---|---|
| Loại tài liệu | GDE — Hướng dẫn từng bước · ISO/IEC/IEEE 26514 |
| Chức năng | `FT-15 DOCS` — Tài liệu & quản trị dự án |
| Phiên bản · Trạng thái | 1.0 · Review |
| Chủ sở hữu | Sonny (PO) |
| Người duyệt | Sonny (PO) |
| Cập nhật gần nhất | 2026-11-29 · Sonny + Claude Code — Bản đầu: nhịp làm việc, 10 tình huống thường gặp, mẫu lệnh giao AI |
| Tài liệu liên quan | Luật gốc [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) · [REG-DOCUMENTS](REG-DOCUMENTS.md) · [REG-FEATURES](REG-FEATURES.md) · [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) · [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md) |

> **Tài liệu này để làm gì:** giúp người mới làm quản lý dự án (PM) biết **mỗi ngày, mỗi tuần, mỗi tình huống cần mở file nào và sửa gì**, không cần nhớ hết bộ luật. [DOCP-COWDI-v2.0](DOCP-COWDI-v2.0.md) là *luật*, còn tài liệu này là *cách làm*. Khi hai bên nói khác nhau thì theo DOCP.
>
> **Ai đọc:** PM, PO, người mới vào dự án, và AI được giao cập nhật tài liệu.

## Lịch sử sửa đổi

| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | 2026-11-29 | Sonny + Claude Code | Bản đầu |

---

## 0. Đọc mục này trước nếu bạn đang thấy ngộp

Bộ tài liệu có hơn 150 file, nhưng **bạn không phải đọc hay nhớ hết**. Một PM chỉ cần giữ **3 thói quen**:

1. **Mọi việc quan trọng đều để lại 1 dòng.** Xong một mốc thì ghi 1 dòng vào [LOG-PROGRESS §5](../01-project-management/LOG-PROGRESS.md). Một dòng là đủ, không cần viết văn.
2. **Mọi file mới đều được đăng ký.** Có file mới thì thêm 1 dòng vào [REG-DOCUMENTS](REG-DOCUMENTS.md). File không có trong sổ thì coi như không tồn tại.
3. **Mọi commit đều có mã chức năng.** Viết `feat(friends): …`, không viết `update`. Nhờ vậy nhật ký tự cập nhật (mục 6).

Còn lại là chi tiết. Khi quên thì mở lại mục 4 (tình huống) hoặc mục 9 (checklist).

**Mẹo lớn nhất:** bạn đang làm cùng AI (Claude Code, Antigravity, Gemini). Phần lớn việc ghi chép **giao cho AI làm**, bạn chỉ **kiểm tra**. Mẫu lệnh sẵn có ở mục 7.

---

## 1. Bản đồ: 6 file bạn sẽ mở nhiều nhất

| # | File | Mở khi nào | Trả lời câu hỏi |
|---|---|---|---|
| 1 | [LOG-PROGRESS](../01-project-management/LOG-PROGRESS.md) | Hằng ngày | Dự án đang ở đâu? Việc gì kẹt? Quyết định nào đang chờ? |
| 2 | [REG-FEATURES](REG-FEATURES.md) | Khi hỏi về một chức năng | Chức năng X là gì, ai làm, có tài liệu nào? |
| 3 | [CHG-INDEX](../01-project-management/changelog/CHG-INDEX.md) | Họp tuần, viết báo cáo | Ngày nào, ai, làm chức năng gì? |
| 4 | [REG-DOCUMENTS](REG-DOCUMENTS.md) | Khi tìm hoặc thêm tài liệu | File nào đang có, bản nào mới nhất, đã duyệt chưa? |
| 5 | [TASK.md](../../TASK.md) | Khi có tranh cãi | Quyết định nào đã chốt (`D1–D17`)? |
| 6 | [GLO-ABBREVIATIONS](GLO-ABBREVIATIONS.md) | Gặp chữ viết tắt lạ | `SDD`, `UAT`, `RK-005` nghĩa là gì? |

Bên trong **LOG-PROGRESS** có 5 phần, bạn cần thuộc vị trí của chúng:

| Phần | Nội dung | Ai cập nhật |
|---|---|---|
| §1 Mảng công việc (`WS-1`, `WS-2`…) | Mỗi mảng 1 dòng: tài liệu chính, tình trạng, % xong, **việc tiếp theo** | PM, mỗi khi mảng đổi trạng thái |
| §2 Lộ trình Kinh tế v2 | Các giai đoạn GĐ1–GĐ7 | PM |
| §3 Quyết định chờ chốt (`DEC-xx`) | Câu hỏi cần PO trả lời | Ai phát hiện thì ghi; PO chốt |
| §4 Rủi ro & lỗi tồn đọng (`RK-xxx`) | Rủi ro, mức độ, người xử lý | PM |
| §5 Nhật ký mốc | Mới nhất ở trên, mỗi mốc 1 dòng | Người hoàn tất mốc (thường là AI viết, PM kiểm) |

---

## 2. Năm khái niệm cần hiểu (chỉ 5 thôi)

### 2.1. Mã chức năng (`FT-xx`)
Dự án chia thành **15 chức năng**. Mọi thứ (tên file, commit, nhật ký) đều gắn vào một mã trong số này:

| Mã | Tên ngắn | Nội dung |
|---|---|---|
| `FT-01` | `PLATFORM` | Nền tảng, giao diện chung, tài khoản |
| `FT-02` | `PATH` | Lộ trình học, 3 nhóm người học, kiểm tra đầu vào |
| `FT-03` | `LESSON` | Bài học, nội dung, ôn tập |
| `FT-04` | `QUESTION` | Chất lượng ngân hàng câu hỏi |
| `FT-05` | `SCREEN` | Hệ thống Màn học |
| `FT-06` | `STORY` | Kịch bản dẫn nhập, cốt truyện |
| `FT-07` | `FLASHCARD` | Flashcard, từ vựng |
| `FT-08` | `PET` | Pet: bộ sưu tập, hình, chuyển động |
| `FT-09` | `ECONOMY` | Ví Sữa/Gem/Đá, cửa hàng, streak |
| `FT-10` | `ARENA` | Đấu trường, Duel |
| `FT-11` | `GACHA` | Gacha, quay pet |
| `FT-12` | `FRIENDS` | Bạn bè, mời bạn, chia sẻ |
| `FT-13` | `ART` | Mỹ thuật, icon, ảnh |
| `FT-14` | `OPS` | Build, cơ sở dữ liệu, deploy |
| `FT-15` | `DOCS` | Tài liệu, quản trị dự án |

Không rõ việc thuộc mã nào thì chọn mã gần nhất. Việc ảnh hưởng toàn hệ thống thì dùng `COWDI`.

### 2.2. Loại tài liệu: trả lời "file này để làm gì"

| Loại | Trả lời câu hỏi | Ví dụ | Thư mục |
|---|---|---|---|
| `SRS` | **Cần làm gì?** (yêu cầu, luật nghiệp vụ) | `SRS-FRIENDS-v1.1` | `02` |
| `SDD` | **Làm thế nào?** (thiết kế) | `SDD-SCREEN-SYSTEM-v1.0` | `04` |
| `TASK` | **Danh sách việc, tới đâu rồi?** | `TASK-FRIENDS` | `05` |
| `PROMPT` | **Giao việc cho AI** | `PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0` | `05` |
| `GDE` | **Hướng dẫn từng bước** | file bạn đang đọc | tuỳ |
| `RPT` | **Báo cáo kết quả tại một ngày** | `RPT-FRIENDS-INVITE-STARTER-FIX-2026-11-29` | `06`, `08` |
| `RN` | **Ghi chú phát hành** | `RN-v2.1-2026-11-24` | `07` |
| `REG` / `LOG` / `CHG` | Sổ đăng ký, nhật ký | `REG-DOCUMENTS` | `00`, `01` |

Danh sách đầy đủ ở [GLO-ABBREVIATIONS §1](GLO-ABBREVIATIONS.md).

### 2.3. Tên file
```
<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>-v<x.y>.md      tài liệu có phiên bản (SRS, SDD, PROMPT, GDE…)
<LOẠI>-<CHỨC NĂNG>-<CHỦ ĐỀ>.md             tài liệu sống, sửa liên tục (TASK, LOG, REG, CHG)
RPT-<CHỨC NĂNG>-<CHỦ ĐỀ>-<YYYY-MM-DD>.md   báo cáo chụp tại 1 ngày, phát hành rồi thì không sửa
```
Chủ đề viết bằng **tiếng Anh, không dấu**. Không dùng tên công cụ AI (`GEMINI-…`) làm loại tài liệu.

### 2.4. Phiên bản & trạng thái

```
Draft (đang viết) → Review (chờ góp ý) → Approved (PO duyệt, được làm căn cứ) → Superseded (có bản mới) → Obsolete (hết hiệu lực)
```

| Bạn sửa gì | Làm gì với phiên bản |
|---|---|
| Chính tả, link | Không đổi |
| Thêm/sửa nội dung, phạm vi giữ nguyên | `v1.0 → v1.1`, đổi tên file bằng `git mv` |
| Đổi phạm vi, thay luật cũ | `v1.1 → v2.0`, bản cũ chuyển vào `_archive/superseded/` |

**Chỉ PO (Sonny) được chuyển trạng thái sang `Approved`.**

### 2.5. Bảng thông tin đầu file
Mỗi tài liệu mở đầu bằng một bảng nhỏ (xem đầu file này). Nhìn bảng đó là biết ngay **loại, chức năng, phiên bản, ai chịu trách nhiệm, ai sửa lần cuối và sửa gì**. Gặp tài liệu thiếu bảng thì bổ sung khi sửa lần tới, không cần sửa hàng loạt.

---

## 3. Nhịp làm việc của PM

### 3.1. Hằng ngày (5–10 phút)
- [ ] Mở **LOG-PROGRESS §1**: mảng nào có cột "Việc tiếp theo" đang chờ bạn?
- [ ] Mở **LOG-PROGRESS §3**: có quyết định nào mới cần nhắc PO?
- [ ] Hôm qua có gì xong (gộp `main`, deploy, chốt quyết định)? Kiểm tra đã có dòng ở **§5** chưa.
- [ ] Cuối ngày, nếu đã giao việc cho AI/dev: kiểm tra họ đã cập nhật tài liệu chưa (mục 5).

### 3.2. Hằng tuần (30 phút, ví dụ chiều thứ Sáu)
- [ ] Chạy `npm run docs:update` để làm mới nhật ký và mục lục từ Git.
- [ ] Mở **CHG-INDEX**: tuần này ai làm gì? Dùng bảng này để viết báo cáo tuần hoặc chuẩn bị họp.
- [ ] Tìm commit **không có mã chức năng**: trong CHG-INDEX, các commit đó rơi vào `PLATFORM` mà nội dung không liên quan. Nhắc người viết.
- [ ] Xem **§4 Rủi ro**: rủi ro nào đã xử lý xong thì đóng, rủi ro nào mới thì thêm.
- [ ] Cập nhật cột **%** và **Việc tiếp theo** ở §1 cho từng mảng đang chạy.

### 3.3. Hằng tháng hoặc khi phát hành lớn
- [ ] Viết Release Notes `RN-v<x.y>-<ngày>.md` theo [mẫu](../templates/RELEASE-NOTES-TEMPLATE.md) ở thư mục `07`.
- [ ] Rà [REG-DOCUMENTS](REG-DOCUMENTS.md): tài liệu nào kẹt ở `Draft`/`Review` quá lâu? Chốt hoặc bỏ.
- [ ] Rà [REG-FEATURES](REG-FEATURES.md): cột trạng thái các chức năng còn đúng không?
- [ ] Rà [RTM](../02-requirements/RTM-COWDI.md): yêu cầu nào đã lên production mà trạng thái chưa đổi?

---

## 4. Làm gì trong từng tình huống

### Tình huống 1 — Bắt đầu một chức năng mới
Ví dụ: "Làm thêm Nhiệm vụ tuần".

1. Chọn mã chức năng (ở đây là `ECONOMY`). Nếu là mảng hoàn toàn mới thì thêm mã vào REG-FEATURES **và** vào danh sách `FEATURES` trong `scripts/docs/gen-feature-changelog.mjs`.
2. Viết yêu cầu: `SRS-ECONOMY-WEEKLY-QUESTS-v1.0.md` ở thư mục `02`, dùng [SRS-TEMPLATE](../templates/SRS-TEMPLATE.md). Chức năng nhỏ thì gộp yêu cầu + thiết kế trong [FEATURE-DESIGN-TEMPLATE](../templates/FEATURE-DESIGN-TEMPLATE.md).
3. Thiết kế: `SDD-ECONOMY-WEEKLY-QUESTS-v1.0.md` ở thư mục `04`.
4. Kế hoạch: `TASK-ECONOMY-WEEKLY-QUESTS.md` ở thư mục `05`.
5. Đăng ký: thêm 1 dòng/file vào REG-DOCUMENTS, gắn link vào hồ sơ chức năng trong REG-FEATURES.
6. Thêm một mảng `WS-xx` vào LOG-PROGRESS §1 nếu đây là việc lớn.

> Không cần đủ 3 tài liệu cho việc nhỏ. Quy tắc: **có thay đổi luật/hành vi người dùng thì phải có SRS**, kể cả chỉ nửa trang.

### Tình huống 2 — Giao việc cho AI hoặc dev
1. Viết gói giao việc `PROMPT-<MÃ>-<CHỦ ĐỀ>-v1.0.md` ở thư mục `05`, gồm: vấn đề, quyết định đã chốt, thiết kế, kiểm thử bắt buộc, **việc không làm**. Xem ví dụ tốt: [PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0](../05-implementation/PROMPT-FRIENDS-INVITE-STARTER-FIX-v1.0.md).
2. Trong lời giao việc, **luôn kèm yêu cầu cập nhật tài liệu** (mẫu ở mục 7.1).
3. Đăng ký file PROMPT vào REG-DOCUMENTS với trạng thái `Ready to Assign`.

### Tình huống 3 — Nhận kết quả từ AI/dev
Dùng checklist ở mục 5. Tối thiểu kiểm tra: **có báo cáo `RPT-…` không, có dòng LOG-PROGRESS §5 không, commit có mã chức năng không, test có pass không.**

### Tình huống 4 — Sửa lỗi
- Lỗi nhỏ: chỉ cần commit `fix(<mã>): …`. Nhật ký tự ghi, không cần viết tài liệu.
- Lỗi ảnh hưởng người dùng thật hoặc dữ liệu: ghi [BUG-REPORT](../templates/BUG-REPORT-TEMPLATE.md) hoặc thêm `RK-xxx` vào LOG-PROGRESS §4. Sửa xong thì đóng và ghi 1 dòng §5.
- Lỗi làm **đổi luật** (ví dụ bỏ giới hạn 5 thiệp/ngày): sửa luôn dòng luật trong SRS và ghi ngày sửa. Ví dụ: BR-05 trong [SRS-FRIENDS](../02-requirements/SRS-FRIENDS-v1.1.md).

### Tình huống 5 — PO chốt một quyết định
1. Quyết định lớn, ảnh hưởng nhiều chức năng: ghi `Dxx` vào [TASK.md](../../TASK.md).
2. Xoá (hoặc đánh dấu đã chốt) câu hỏi `DEC-xx` tương ứng trong LOG-PROGRESS §3.
3. Sửa các tài liệu bị ảnh hưởng (SRS/SDD), ghi "theo Dxx" trong Lịch sử sửa đổi.
4. Ghi 1 dòng vào LOG-PROGRESS §5.

### Tình huống 6 — Deploy lên production
1. Làm theo [GDE-DEPLOY-PRODUCTION](../07-deployment-operations/GDE-DEPLOY-PRODUCTION-v1.0.md).
2. Đổi cột tình trạng của mảng ở LOG-PROGRESS §1 thành "Đã deploy", ghi 1 dòng §5 kèm ngày deploy.
3. Đổi trạng thái các yêu cầu đã lên thành `🚀 Production` trong [RTM](../02-requirements/RTM-COWDI.md).
4. Đợt phát hành lớn: viết `RN-…`.

### Tình huống 7 — Tài liệu cũ không còn đúng
- Có bản mới thay: chuyển bản cũ vào `_archive/superseded/` bằng `git mv`, đổi trạng thái trong REG-DOCUMENTS thành `Superseded bởi <file mới>`.
- Hết hiệu lực hoàn toàn: chuyển vào `_archive/obsolete/`.
- **Không xoá hẳn**: có thể có link cũ trỏ tới, hoặc cần tra lại vì sao từng làm thế.

### Tình huống 8 — Hai tài liệu nói khác nhau
Theo thứ tự ưu tiên:
1. Quyết định `D1–Dxx` trong `TASK.md`.
2. Tài liệu `Approved` có phiên bản mới hơn.
3. Vẫn chưa rõ: ghi `DEC-xx` vào LOG-PROGRESS §3 và hỏi PO. **Không đoán.**

Khi code thật khác tài liệu: **code là sự thật hiện tại**. Sửa tài liệu cho khớp, hoặc mở `DEC-xx` nếu nghi code sai.

### Tình huống 9 — Có người mới vào dự án
Gửi họ [GDE-ONBOARDING-NEW-MEMBER](GDE-ONBOARDING-NEW-MEMBER.md). Nếu họ sẽ commit: thêm tên Git của họ vào biến `PEOPLE` trong `scripts/docs/gen-feature-changelog.mjs` để nhật ký hiện đúng tên.

### Tình huống 10 — Cần báo cáo cho sếp / nhà đầu tư / nhóm
- **Tuần qua làm gì:** CHG-INDEX (lọc theo ngày) hoặc LOG-PROGRESS §5.
- **Tình hình chung:** LOG-PROGRESS §1 + chỉ số sức khoẻ kỹ thuật ngay dưới §1.
- **Một chức năng đi tới đâu:** `CHG-<MÃ>.md` mục 1.
- Báo cáo chính thức: viết `RPT-COWDI-<CHỦ ĐỀ>-<ngày>.md` ở thư mục `08`.

---

## 5. Checklist nghiệm thu khi AI/dev giao lại kết quả

Copy vào ghi chú, đánh dấu từng mục:

```markdown
**Code**
- [ ] Test: `npm test` pass (ghi số x/x trong báo cáo)
- [ ] Build: `npm run build:prod` pass
- [ ] Đã nói rõ phần nào CHƯA kiểm chứng (ví dụ chưa chạy trên DB thật)

**Commit**
- [ ] Mỗi commit có dạng `<loại>(<mã>): …` (feat/fix/docs/chore…)
- [ ] Không commit file bí mật (.env, mật khẩu)

**Tài liệu**
- [ ] Có báo cáo RPT-<MÃ>-…-<ngày>.md (việc lớn) — có mục "Làm khác yêu cầu ở đâu"
- [ ] REG-DOCUMENTS có dòng cho mọi file mới
- [ ] LOG-PROGRESS §5 có 1 dòng mốc; §1 cập nhật tình trạng / việc tiếp theo
- [ ] CHG-<MÃ> mục 1 có 1 dòng mốc
- [ ] SRS/RTM đã sửa nếu đổi luật
- [ ] Đã chạy `npm run docs:update`
```

**Ba câu nên hỏi AI/dev sau mỗi việc lớn:**
1. "Bạn đã làm **khác** yêu cầu ở chỗ nào? Vì sao?"
2. "Phần nào **chưa kiểm chứng** được?"
3. "Còn **việc gì** để tôi làm (deploy, thử trên máy thật, chạy migration)?"

---

## 6. Phần chạy tự động: hiểu để tin, không cần làm tay

| Lệnh | Làm gì | Khi nào chạy |
|---|---|---|
| `npm run docs:changelog` | Đọc lịch sử Git, viết lại khối `AUTO` trong mọi `CHG-<MÃ>.md` và CHG-INDEX | Sau khi commit |
| `npm run docs:update` | Như trên, **và** viết lại mục lục `README.md` của từng thư mục từ REG-DOCUMENTS | Sau khi thêm/đổi tài liệu; hằng tuần |

Hai điều cần nhớ:
- **Không sửa tay** phần nằm giữa `<!-- AUTO:START -->` và `<!-- AUTO:END -->`, cũng như phần mục lục README phía dưới dấu `<!-- file-index -->`. Lần chạy sau sẽ ghi đè.
- Script biết commit thuộc chức năng nào **nhờ phần trong ngoặc**: `fix(gacha): …` vào GACHA. Commit không có ngoặc thì script đoán theo từ khoá, thường đoán sai và rơi vào `PLATFORM`.

Các loại commit: `feat` tính năng · `fix` sửa lỗi · `docs` tài liệu · `content` nội dung bài học · `style` giao diện · `refactor` dọn code · `test` kiểm thử · `chore` bảo trì/deploy.

---

## 7. Mẫu lệnh giao cho AI (copy-paste)

### 7.1. Đuôi bắt buộc cho mọi lần giao việc code
```text
Sau khi làm xong, cập nhật tài liệu theo docs/00-general/DOCP-COWDI-v2.0.md §9:
- Viết báo cáo docs/06-verification-validation/RPT-<MÃ>-<CHỦ-ĐỀ>-<YYYY-MM-DD>.md:
  đã làm gì, làm khác yêu cầu ở đâu và vì sao, kết quả test, phần chưa kiểm chứng, việc còn lại.
- Thêm dòng vào REG-DOCUMENTS cho mọi file mới; thêm 1 dòng mốc vào LOG-PROGRESS §5
  và CHG-<MÃ> mục 1; cập nhật LOG-PROGRESS §1 (tình trạng, việc tiếp theo).
- Sửa SRS và RTM nếu luật nghiệp vụ thay đổi.
- Commit theo dạng <loại>(<mã chức năng>): …, rồi chạy npm run docs:update và commit kết quả.
```

### 7.2. Nhờ AI viết báo cáo tuần
```text
Đọc docs/01-project-management/changelog/CHG-INDEX.md và LOG-PROGRESS.md.
Tóm tắt những gì làm được từ <ngày> đến <ngày> theo từng chức năng, việc đang kẹt,
quyết định đang chờ (§3) và rủi ro mở (§4). Viết ngắn, tiếng Việt, cho người không đọc code.
```

### 7.3. Nhờ AI rà sức khoẻ bộ tài liệu
```text
Rà docs/ theo DOCP-COWDI-v2.0: liệt kê (1) file chưa có trong REG-DOCUMENTS,
(2) file đặt tên sai mẫu §2, (3) tài liệu kẹt ở Draft/Review quá 2 tuần,
(4) link nội bộ bị gãy, (5) commit 2 tuần gần đây không có scope chức năng.
Chỉ báo cáo, chưa sửa. Đề xuất cách sửa cho từng mục.
```

### 7.4. Nhờ AI đổi tên hoặc lưu trữ tài liệu
```text
Đổi <file cũ> thành <file mới> bằng git mv (hoặc chuyển vào _archive/superseded/),
sửa mọi link trỏ tới nó trong docs/, cập nhật REG-DOCUMENTS (cột "tên cũ"), rồi chạy npm run docs:update.
```

---

## 8. Lỗi hay gặp & cách sửa

| Lỗi | Hậu quả | Sửa |
|---|---|---|
| Commit `update`, `fix loi`, `ok` | Nhật ký không biết gán vào đâu, 3 tháng sau không ai hiểu | Nhắc người viết; từ nay viết `<loại>(<mã>): …` |
| Tạo file mới nhưng quên REG-DOCUMENTS | Không ai tìm thấy, mục lục README không hiện file | Thêm dòng vào REG-DOCUMENTS rồi chạy `npm run docs:update` |
| Sửa tay trong khối `AUTO` | Bị ghi đè ở lần chạy sau | Viết vào mục 1 "Quá trình phát triển" của CHG, ngoài khối AUTO |
| Sửa nội dung báo cáo `RPT-…-<ngày>` cũ | Mất dấu vết lúc đó đã biết gì | Tạo báo cáo ngày mới. Chỉ sửa lỗi chính tả hoặc nhầm mã |
| Đổi tên file bằng Finder/VS Code | Git mất lịch sử file | Dùng `git mv cũ mới` |
| Xoá tài liệu cũ | Gãy link, mất lý do của quyết định cũ | Chuyển vào `_archive/` |
| Dùng chữ viết tắt tự đặt | Người khác không hiểu | Kiểm tra GLO-ABBREVIATIONS trước; viết tắt mới thì thêm vào đó |
| Ghi email, mật khẩu, nội dung `.env` vào tài liệu | Lộ thông tin | Xoá ngay, đổi mật khẩu nếu đã commit |
| Ghi "hôm qua", "tuần sau" | Đọc lại không biết là ngày nào | Luôn ghi `YYYY-MM-DD` |

---

## 9. Một trang tóm tắt (in ra dán cạnh màn hình)

```
MỖI NGÀY   LOG-PROGRESS §1 (việc chờ) · §3 (quyết định chờ) · việc xong hôm qua đã có dòng §5 chưa
MỖI TUẦN   npm run docs:update · đọc CHG-INDEX · đóng/mở rủi ro §4 · cập nhật % ở §1
MỖI VIỆC   giao AI: kèm "đuôi cập nhật tài liệu" (mục 7.1)
           nhận việc: checklist mục 5 + hỏi 3 câu (làm khác gì? chưa kiểm gì? còn việc gì?)

FILE MỚI   đặt tên <LOẠI>-<MÃ>-<CHỦ ĐỀ>-v1.0.md → bảng thông tin đầu file → 1 dòng REG-DOCUMENTS
COMMIT     <loại>(<mã>): mô tả      vd: feat(friends): … · fix(gacha): … · docs(screen): …
MÂU THUẪN  D trong TASK.md > Approved mới hơn > ghi DEC-xx hỏi PO (không đoán)
KHÔNG      sửa khối AUTO · sửa RPT cũ · xoá file (→ _archive) · đổi tên không dùng git mv
```
