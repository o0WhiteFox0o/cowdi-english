# Nhiệm vụ cho Gemini: chọn và tích hợp âm hiệu ứng (SFX) từ thư viện — Cowdi English

> v1.0 · 25/11/2026 · Đi kèm `claude/AUDIO-DESIGN-BIBLE.md` (mục 2, 6, 9). Repo: `o0WhiteFox0o/cowdi-english`.
> Phạm vi: **SFX + ambience**. Không làm nhạc nền (Lyria, Bible mục 8), không làm motif pet và giọng pet (Bible mục 3, 7).

---

## 0. Luật bắt buộc

| # | Luật |
|---|---|
| L1 | **Không tải file âm thanh lên bất kỳ dịch vụ AI nào** (kể cả Gemini). Chỉ đọc **tên file, đường dẫn thư mục và metadata** (BWF/iXML description, UCS category, file `.csv`/`.txt` kèm thư viện). Lý do: một số giấy phép cấm đưa âm thanh cho bên thứ ba liên quan AI. |
| L2 | Chỉ dùng file từ nguồn **đã có trong bảng giấy phép** (mục 2). Không lấy file từ nguồn không rõ giấy phép. |
| L3 | **Gemini đề xuất, Sonny chọn.** Mỗi khoá đưa 3 ứng viên vào trang nghe thử (mục 5). Chỉ đưa vào code bản Sonny đã chọn. |
| L4 | Giữ nguyên **tên khoá** trong `useSound.jsx` (37 khoá, mục 3). Không đổi chữ ký `play(name)`. |
| L5 | Âm phản hồi không được nghe như phạt: không còi, không buzzer, không tiếng thua bi thảm (Bible P4). |
| L6 | Không dùng âm có giọng người nói rõ lời, tiếng la hét, tiếng súng, tiếng nổ lớn, tiếng pháo. |
| L7 | Monk / hệ Ánh sáng: không dùng mõ, tiếng tụng kinh, chuông chùa lớn (Story Bible mục 6). |

---

## 1. Nguồn theo thứ tự ưu tiên

1. **Kenney Audio (CC0)** — âm giao diện: click, pop, toggle.
2. **Sonniss GDC Game Audio Bundle** (các năm; royalty-free, dùng thương mại, không cần ghi công) — ambience, foley, chiến đấu, phép thuật.
3. **Freesound, lọc giấy phép CC0** — chỉ khi 1 và 2 thiếu.
4. **Mua lẻ** gói đúng nhu cầu cho khoá còn trống — Sonny duyệt giấy phép trước khi mua (mục 2).

Sonny tải thư viện về máy, giải nén vào `~/cowdi-sfx-source/<tên nguồn>/`. Thư mục này **không** đưa vào repo.

---

## 2. Bảng giấy phép (Sonny điền trước khi Gemini dùng nguồn)

File `docs/05-implementation/audio/licenses.csv`:

```csv
source_id,name,url,license,commercial_ok,attribution_required,ai_clause,redistribution_note,checked_by,checked_date
kenney,Kenney Audio,https://kenney.nl/assets,CC0,yes,no,none,,Sonny,
sonniss-gdc,Sonniss GDC Bundle,https://sonniss.com/gameaudiogdc,Royalty-free (GDC bundle license),yes,no,?,no standalone redistribution,Sonny,
```

Cột `ai_clause`: chép tóm tắt điều khoản về AI trong EULA (`none` / `no-training` / `no-third-party-ai`). Nguồn có `no-third-party-ai` vẫn dùng được vì L1 đã cấm tải file lên AI.
Trước khi mua gói mới, kiểm thêm: (a) cho phép dùng làm SFX trong game/app, (b) chấp nhận file nằm trong web app công khai, (c) không cấm dùng "riêng lẻ" (in isolation).

---

## 3. Danh sách khoá cần âm (37 khoá hiện có + khoá mới)

Mô tả lấy theo Bible mục 6. `dur` = thời lượng mục tiêu. `pri` = ưu tiên (1 làm trước).

| Khoá | Mô tả âm cần tìm | Từ khoá tìm (UCS / tên file) | dur | pri |
|---|---|---|---|---|
| `correct` | gảy 1 nốt dây sáng (đàn kìm, kalimba, harp pluck) + lấp lánh nhỏ | pluck, kalimba, harp, chime, positive | 0.3–0.6 s | 1 |
| `wrong` | gõ gỗ nhỏ rất nhẹ, 2 nốt đi xuống, như "hửm?" | woodblock, wood knock soft, marimba low, neutral | 0.2–0.4 s | 1 |
| `click` | gõ tre/gỗ nhỏ | UI click wood, bamboo tap | <0.1 s | 1 |
| `pop` | bọt nước, nắp bật nhẹ | bubble pop, cork, pop soft | <0.15 s | 1 |
| `flip` | lật trang giấy | paper flip, page turn | 0.2 s | 1 |
| `celebration` | 3 nốt sáo/flute vui + lắc gỗ | flute flourish, shaker, success short | 1 s | 1 |
| `perfect` | chuông nhỏ + lấp lánh lan rộng | bell sparkle, magic shimmer, chime cascade | 1.5 s | 1 |
| `xpGain` (Sữa) | rót chất lỏng ngắn "róc" | liquid pour short, milk pour | 0.3 s | 2 |
| `coinEarn` (Gem) | 1 tiếng pha lê/chuông nhỏ, **không** ka-ching | crystal ding, glass chime | 0.4 s | 2 |
| `levelUp` | vuốt dây (glissando) đi lên + chuông | harp glissando up, zither gliss | 2 s | 2 |
| `achievement` | như `levelUp`, dày hơn | magic reveal, fanfare acoustic soft | 2.5 s | 2 |
| `streak` | 3 tiếng gõ gỗ tăng dần | woodblock rising, marimba up | 0.6 s | 3 |
| `petHappy` | tiếng ríu rít dễ thương, không giọng người | creature cute chirp, toy squeak soft | 0.5 s | 2 |
| `petUnlock` | vỏ trứng nứt giòn + lấp lánh | egg crack, shell crack, magic sparkle | 1.5 s | 2 |
| `petEat` | nhai nhỏ, giòn | crunch small, munch cartoon | 0.4 s | 2 |
| `purchase` | giấy gói + buộc dây | paper rustle, wrap, string tie | 0.6 s | 3 |
| `denied` | gõ gỗ trầm đơn, nhẹ | wood thud soft, UI deny soft | 0.2 s | 3 |
| `equip` | vải/da sột soạt + khoá nhỏ | cloth rustle, buckle, equip | 0.4 s | 3 |
| `wordLearned` | chuông nhỏ + giấy | bell small, pencil tick | 0.5 s | 2 |
| `reviewEasy` | như `correct`, ngắn hơn | pluck short | 0.3 s | 3 |
| `reviewHard` | như `wrong`, nhẹ hơn | wood tap soft | 0.2 s | 3 |
| `toastSuccess` | chuông nhỏ đơn | notification soft chime | 0.4 s | 3 |
| `toastError` | cùng họ `wrong` | wood knock soft | 0.3 s | 3 |
| `toastWarning` | 2 tiếng gỗ ngang | woodblock double | 0.3 s | 3 |
| `duelWin` | lắc gỗ + flute vui | success flourish acoustic | 1.5 s | 2 |
| `duelLose` | **dịu**, 2 nốt đi lên ý "đứng dậy được" | soft whoosh, gentle rise | 1 s | 2 |
| `battleAttack` | vút nhẹ (whoosh) | whoosh short, swipe cartoon | 0.3 s | 2 |
| `battleHit` | va chạm hoạt hình mềm | cartoon hit, bonk soft, impact light | 0.3 s | 2 |
| `battleCritical` | va chạm + lấp lánh mạnh hơn | impact sparkle, magic hit | 0.6 s | 2 |
| `battleDamage` | "bụp" nhẹ | thud soft, poof | 0.3 s | 3 |
| `battleFaint` | ngồi phịch hoạt hình, không bi | cartoon fall, plop, slide whistle down soft | 0.8 s | 2 |
| `battleVictory` | như `duelWin` | | 1.5 s | 3 |
| `wordFall` | vật nhẹ rơi xuống nước | water plop, drop | 0.3 s | 3 |
| `countdownBeep` | song loan / gõ gỗ | woodblock click, clapper | 0.1 s | 3 |
| `tick` | gõ gỗ rất nhỏ (cấp 1: tắt) | clock tick wood | <0.05 s | 3 |
| `tickUrgent` | gõ gỗ nhanh hơn, không square | woodblock fast | <0.1 s | 3 |

**Khoá mới — âm theo hệ khi đánh** (`battle_<element>`, gọi thêm cạnh `battleHit`):

| Khoá | Âm | Từ khoá |
|---|---|---|
| `battle_water` | bắn nước, sóng nhỏ | water splash small |
| `battle_fire` | lửa phừng ngắn | fire whoosh small, flame burst |
| `battle_metal` | "keng" kim loại nhẹ | metal ting, clang light |
| `battle_wood` | lá xào xạc, roi tre | leaves rustle, bamboo swish |
| `battle_earth` | đá lăn nhỏ | rock tumble small, dirt impact |
| `battle_light` | chuông nhỏ sáng | bell shimmer light (**không** chuông chùa) |
| `battle_dark` | gió trầm | dark whoosh soft, low breath |
| `battle_wind` | vút gió | wind gust short |
| `battle_thunder` | trống da đánh mạnh (không sấm thật) | drum hit big, taiko soft |
| `battle_neutral` | đấm mềm | cartoon punch soft |

**Khoá mới — giải sương và hành trình:**

| Khoá | Âm | dur |
|---|---|---|
| `fogClear` | gió quét mở ra (whoosh rộng, sáng dần) | 3 s |
| `stamp` | con dấu gỗ "cộp" lên giấy | 0.3 s |
| `regionArrive` | mái chèo + nước + chuông nhỏ | 1.5 s |

**Ambience (loop, `amb_*`)** — 30–90 s, cắt loop được, mono:

| Khoá | Âm | Vùng / biến thể |
|---|---|---|
| `amb_vs` | vườn cây, ong, gà gáy xa | Vườn Sữa |
| `amb_rm` | chim sẻ, tưới nước | Rẫy Mầm |
| `amb_rt` | rừng ngập, lá, chim cò, chèo xuồng | Rừng Tràm |
| `amb_bs` | sóng nhẹ, hải âu | Bến Sóng |
| `amb_cn` | sông, máy ghe xa, đám đông rì rầm **không rõ lời** | Chợ Nổi |
| `amb_tg` | gió biển, bãi bồi | Tháp Gió |
| `amb_cns` | sông lớn chảy | Chín Nhánh Sông |
| `amb_ddl` | dế, gió núi, mặt hồ | Đồi Đèn Lồng |
| `amb_bd` | máy đò, nước vỗ mạn, cầu gỗ | Bến Đò Ông Tư |
| `amb_cbl` | sóng lớn, gió khơi | Cổng Biển Lớn |
| `amb_morning` | chim sáng | biến thể Sáng sương |
| `amb_flood` | nước dâng, ếch nhái | biến thể Mùa nước nổi |
| `amb_night` | dế, gió đêm | biến thể Đêm đèn lồng |
| `amb_tet` | chợ hoa xa, chuông gió (không pháo) | biến thể Mùa Tết |

---

## 4. Quy trình cho Gemini

### Bước 1 — Lập chỉ mục (không nghe, không tải lên)
Viết `scripts/audio/index-library.mjs`: quét `~/cowdi-sfx-source/**` (`.wav`, `.flac`, `.aif`, `.ogg`, `.mp3`), lấy:
- đường dẫn, tên file, tên thư mục cha (thường là category)
- thời lượng, sample rate, số kênh (`ffprobe`)
- metadata BWF/iXML `description` nếu có
- `source_id` (theo thư mục gốc, khớp `licenses.csv`)

Ghi `audio-index.json` ở máy Sonny (không commit).

### Bước 2 — Đề xuất ứng viên
Với mỗi khoá trong mục 3: lọc theo từ khoá + thời lượng (cho phép dài hơn rồi cắt), loại file có từ `vocal`, `voice`, `scream`, `gun`, `explosion`, `firework`, `chant`, `temple`, `siren`, `alarm`, `buzzer`. Chọn **3 ứng viên**, ưu tiên nguồn theo mục 1. Ghi `audio-candidates.json`:

```json
{ "correct": [ { "path": "...", "source_id": "kenney", "reason": "kalimba pluck 0.4s" }, ... ] }
```

Khoá không tìm được ứng viên: ghi `[]` và liệt kê ở cuối báo cáo (→ danh sách cần mua lẻ).

### Bước 3 — Trang nghe thử cho Sonny
Tạo `scripts/audio/audition.html` (mở bằng trình duyệt trên máy, đọc file cục bộ): mỗi khoá 1 hàng, 3 nút nghe, ô chọn 1/2/3/"không đạt", ô ghi chú. Có nút "Đọc thử một câu tiếng Anh" (`speechSynthesis`) để nghe âm cạnh giọng đọc. Nút "Xuất lựa chọn" → tải `audio-picks.json`.

### Bước 4 — Xử lý file đã chọn
`scripts/audio/process-picks.mjs` đọc `audio-picks.json`, với mỗi file dùng `ffmpeg`:
1. Cắt im lặng đầu (ngưỡng −50 dB), cắt theo `dur` mục tiêu, fade-out 20–50 ms.
2. Đổi về **mono 48 kHz** (ambience giữ stereo nếu là loop vùng).
3. Chuẩn hoá: SFX peak −3 dBFS; ambience −24 LUFS. `wrong`, `reviewHard`, `toastError`, `denied`: thấp hơn `correct` **10 dB**.
4. Xuất `.m4a` (AAC) — SFX 64 kbps, ambience 64 kbps.
5. Đặt tên `public/audio/sfx/<khoá>.m4a`, `public/audio/amb/<khoá>.m4a`.

### Bước 5 — Sổ tài sản (asset registry)
Ghi `docs/05-implementation/audio/sfx-registry.csv` (commit vào repo):

```csv
key,file,source_id,original_path,original_filename,license,attribution,processed,picked_by,picked_date
correct,public/audio/sfx/correct.m4a,kenney,Interface Sounds/Audio,confirmation_002.ogg,CC0,,trim+norm,Sonny,2026-11-xx
```

Test `npm test`: mọi file trong `public/audio/sfx|amb` có đúng 1 dòng trong registry, và `source_id` có trong `licenses.csv`.

### Bước 6 — Gắn vào code
Theo Bible mục 9 (T1): `useSound.jsx` chuyển sang tải buffer từ `public/audio/sfx/<khoá>.m4a`.
- Preload nhóm ưu tiên 1 khi mở app (sau lần chạm đầu, vì khoá tự phát của iOS).
- Khoá chưa có file → **giữ bản tổng hợp cũ làm dự phòng**, riêng `wrong` dự phòng phải đổi sang sine nhẹ (không square).
- Thêm khoá mới mục 3 vào bảng `SOUNDS`; `battleHit` gọi thêm `battle_<element>` theo hệ của pet bị đánh.
- Tổng dung lượng nhóm ưu tiên 1 ≤ 300 KB.

---

## 5. Báo cáo Gemini phải nộp

1. Số khoá có ≥1 ứng viên / tổng số khoá.
2. Danh sách khoá **không có ứng viên** + từ khoá đã thử → Sonny dùng để mua lẻ.
3. Nguồn đã dùng và giấy phép tương ứng.
4. Tổng dung lượng `public/audio/sfx` và `public/audio/amb`.

## 6. Nghiệm thu

- Không file âm thanh nào bị tải lên dịch vụ AI (L1).
- Mọi file trong `public/audio` có dòng trong `sfx-registry.csv`; test xanh.
- `wrong` không còn sóng square, nhỏ hơn `correct` ≥10 dB.
- Nghe trên loa điện thoại: phát `correct` cùng lúc giọng đọc vẫn nghe rõ chữ.
- App vẫn chạy bình thường khi thiếu file (dùng âm dự phòng).
