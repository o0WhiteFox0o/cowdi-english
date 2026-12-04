# GEMINI-UI-APPLE-FEEL v1.0: Giao diện mượt như Apple, không lộ dấu vết AI

> 04/12/2026 · Soạn cho Gemini (Antigravity) thực hiện trên repo `o0WhiteFox0o/cowdi-english`.
> Nguồn tham chiếu: `dickwu/apple-design-skill` (Apple HIG, bản 06/2026), `o0WhiteFox0o/hallmark_Anti_AI_Design` (Hallmark v2, bản fork của nutlope/hallmark), đo đạc trực tiếp trên code Cowdi ngày 04/12/2026.
> Đi kèm: `scripts/ui-feel-lint.mjs` (máy đo + cơ chế bánh cóc). Tài liệu văn phong tách riêng: `STD-HUMAN-VOICE-v1.0.md`.

---

## 0. Câu lệnh dán cho Gemini

```
Đọc toàn bộ claude/GEMINI-UI-APPLE-FEEL-v1.0.md. Làm đúng thứ tự P0 → P5, mỗi phase một nhánh/commit riêng.
Ràng buộc:
- Chỉ đổi giao diện (CSS, className, cấu trúc JSX phục vụ trình bày). Không đổi logic, state, API, route, dữ liệu bài học.
- Trước khi code: chạy `node scripts/ui-feel-lint.mjs --write-baseline` (chỉ lần đầu).
- Sau mỗi phase: chạy `node scripts/ui-feel-lint.mjs --ratchet` phải PASS, rồi `--write-baseline` để khoá mức mới.
- Đạt chỉ tiêu "Mục tiêu" của phase trong bảng §5. Không đạt thì báo lý do, không tự hạ chỉ tiêu.
- Chụp màn hình trước/sau ở 390×844 và 360×800 cho mọi màn đã sửa, đính kèm khi báo cáo.
- Dùng skill apple-design để tự rà từng màn ở P5, theo đúng mẫu báo cáo của skill đó.
- Có điểm nào trong tài liệu mâu thuẫn với code thực tế: dừng, báo, không tự đoán.
```

---

## 1. Hai repo dùng được gì cho Cowdi

| | apple-design-skill | Hallmark (anti-AI design) |
|---|---|---|
| Bản chất | Bộ rà soát UI/UX theo Apple HIG: 8 nguyên tắc, 5 lăng kính (accessibility, platform, craft, interaction, writing), 123 trang HIG gốc | Skill dựng **trang web marketing** mới (landing page): 50 theme, hero, ảnh Wikimedia, `sloplint` |
| Hợp với Cowdi? | **Có.** Có sẵn `GEMINI.md` cho Antigravity, áp được cho web app/PWA ở phần nguyên tắc và nền tảng (typography, color, layout, motion, writing) | **Một phần.** Cowdi là app screen, không phải landing page. Hallmark tự ghi: với app screen, các luật hero/fold/section/ảnh "bước sang một bên", chỉ giữ Floor, states, motion, copy |
| Lấy gì | Số liệu chuẩn (cỡ chữ, vùng chạm, tương phản), quy tắc motion, branding nhường chỗ cho nội dung, quy trình review + mẫu báo cáo | Floor (16 luật cứng), danh sách "tell" của giao diện AI, công thức microinteraction, luật copy cho nút/lỗi/trạng thái rỗng |
| Không lấy | Liquid Glass, iPhone Duo, Apple Pay, menu bar macOS | 50 theme, hero, cơ chế `theme.mjs deal`, ảnh stock. **Không cài Hallmark làm skill tự kích hoạt** |
| Cài đặt | `npx skills add dickwu/apple-design-skill -a antigravity` hoặc clone vào `.agents/skills/apple-design` | Không cài. Luật cần dùng đã chép vào §3–§6 của tài liệu này |

---

## 2. Chẩn đoán (Fact, đo ngày 04/12/2026)

### 2.1 Số đo từ `ui-feel-lint.mjs` (đã loại trừ `src/admin`)

| Mã | Chỉ số | Hiện tại | Ý nghĩa |
|---|---|---:|---|
| M1 | `transition: all` | 24 | Trình duyệt phải theo dõi mọi thuộc tính → giật |
| M2 | transition trên width/height/top/left/margin/padding | 19 | Mỗi khung hình phải tính lại layout |
| M4 | animation `infinite` | 16 | Chạy mãi kể cả khi khuất màn hình |
| M5 | easing mặc định `ease`/`linear` | 79 | Chuyển động "máy" |
| M6 | số giá trị thời lượng khác nhau | 41 | Không có nhịp chung |
| M7 | file CSS có chuyển động nhưng không có `prefers-reduced-motion` | 10 | Vi phạm HIG "Make motion optional" |
| A1 | `:focus-visible` | 4 | Gần như không có viền focus cho bàn phím |
| A2 | `:active` (phản hồi khi nhấn) | 14 | Hầu hết nút không phản hồi khi chạm |
| T1 | mã màu thô ngoài file token | 1.138 | Token có nhưng bị bỏ qua |
| T2 | số cỡ chữ khác nhau | 112 | Không có thang chữ |
| T3 | số bo góc khác nhau | 43 | |
| T4 | số kiểu đổ bóng khác nhau | 157 | |
| T5 | `!important` | 111 | |
| F1 | họ font web | 4 | Mali, Patrick Hand, Itim, Sriracha |
| F2 | CSS phụ thuộc CDN | Bootstrap 5.3.3 + Font Awesome + Google Fonts | |
| I1 | `style={{…}}` trong JSX | 1.067 | |
| I2 | emoji trong JSX giao diện | 782 | |
| X2 | gradient | 103 | |

---

## 3. Định hướng thiết kế

**Luận điểm của giao diện:** *Cuốn sổ tay của Cowdi.* Giấy kẻ ô và nhân vật pet là thứ người dùng nhớ. Mọi thứ còn lại (nút, thanh điều hướng, nhãn, chỉ số) im lặng, rõ ràng, dùng khuôn quen thuộc.

1. **Chữ tay chỉ dành cho nhân vật và câu chuyện. Hệ thống nói bằng chữ hệ thống.**
2. **Một chỗ táo bạo mỗi màn.**
3. **Chuyển động phải có việc.**

---

## 4. Hệ token mới: `src/styles/ui-tokens.css`

Giữ nguyên `cowdi-tokens.css`. File mới chỉ chứa token giao diện:
- `--font-ui`, `--font-story`
- `--fs-caption` (12px) → `--fs-large` (34px), `--fw-regular/semibold/bold`
- `--c-paper`, `--c-paper-2`, `--c-ink`, `--c-ink-2`, `--c-rule`, `--c-action` (`#4A7F27`), `--c-action-ink`, `--c-action-soft`, `--c-reward`, `--c-reward-ink` (`#8A6420`), `--c-info` (`#256FA8`), `--c-danger`, `--c-focus`
- `--sp-1..7`, `--r-sm/md/lg/pill`, `--sh-1/2/3`, `--hit: 44px`
- `--dur-1/2/3`, `--ease-out/in/spring/bounce`, `@media (prefers-reduced-motion: reduce)` toàn cục.

---

## 5. Kế hoạch theo phase

- **P0. Nền móng:** Bỏ CDN CSS (`F2 = 0`), tự host font `Itim` (`public/fonts/`), thêm `ui-tokens.css`, nền cảm ứng, `lint:ui` + baseline.
- **P1. Mượt:** `M1 = M2 = M3 = 0`, `M4 ≤ 6`, `M5 = 0`, `M6 ≤ 6`, `M7 = 0`, `A2 ≥ 40`; công thức R1–R5.
- **P2. Token hoá:** `T1 ≤ 200`, `T2 ≤ 10`, `T3 ≤ 6`, `T4 ≤ 5`, `T5 ≤ 40`; nút chính `--c-action`, chữ phụ `--c-ink-2`.
- **P3. Chữ và icon:** `I2 ≤ 150`, `F1 ≤ 1`, bỏ `uppercase` ngoài logo *(chờ chốt D1)*.
- **P4. Từng màn:** 8 màn + 4 trạng thái + UI copy theo `STD-HUMAN-VOICE` §5 *(chờ chốt D2, D3)*.
- **P5. Rà soát:** Skill `apple-design`, checklist §7, ảnh so sánh trước/sau `390×844` & `360×800`.

---

## 6. Ba điểm Sonny cần chốt (§8)

- **D1:** Bỏ Mali, Patrick Hand, Sriracha → font hệ thống + Itim.
- **D2:** HUD còn 4 phần tử (logo, pet, Sữa, Gem); streak, cấp, Đá vào sheet "Túi của bạn".
- **D3:** Bỏ màu tím khỏi nút và thẻ thường; tím chỉ cho nguyên tố Lôi/Bóng tối.
