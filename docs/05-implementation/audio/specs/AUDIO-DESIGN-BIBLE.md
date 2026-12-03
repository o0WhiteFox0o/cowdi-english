# Cowdi English — Audio Design Bible v1.0 (Thiết kế âm thanh toàn dự án)

> 24/11/2026 · Dựa trên repo `o0WhiteFox0o/cowdi-english` (bản clone 24/11) và `claude/STORY-BIBLE-IMPLEMENTATION.md` v1.3.
> Dùng cho: Sonny (duyệt), Gemini/Lyria (làm nhạc, mục 8), lập trình viên (tích hợp, mục 9).
> Ký hiệu: **[F]** Fact đã kiểm · **[A]** Assumption chưa kiểm · **[R]** Recommendation.

---

## 0. Chẩn đoán hiện trạng — vì sao âm thanh "tệ"

| # | Hiện trạng [F] | Hậu quả |
|---|---|---|
| D1 | Toàn bộ âm thanh nằm trong `src/hooks/useSound.jsx`: 37 hiệu ứng **tổng hợp bằng oscillator** (sóng sine/square). `public/` có **0 file âm thanh**. | Nghe như đồ chơi điện tử 8-bit, không có chất liệu, không có bản sắc. |
| D2 | **Không có nhạc nền, không có âm thanh môi trường (ambience).** | App "im lặng" giữa các cú click; thế giới Cù Lao không có không khí. |
| D3 | `wrong` = sóng **square** 200→150 Hz (tiếng buzzer), gọi **31 lần** — âm được phát nhiều nhất app. | Mâu thuẫn trực tiếp luật thoại 1.2 "không đổ lỗi". Trẻ nghe tiếng phạt nhiều hơn tiếng khen (`correct` 27 lần). |
| D4 | `correct`, `celebration`, `perfect`, `levelUp`, `achievement`, `petHappy`, `petUnlock`, `streak` đều là **arpeggio sine đi lên** (C–E–G…). | Không phân biệt được "đúng 1 câu" với "tiến hoá"; phần thưởng lớn không có cảm giác lớn. |
| D5 | Mọi nguồn nối thẳng `ctx.destination`; chỉ có **1 nút tắt/mở**, không có âm lượng riêng. | Không chỉnh được nhạc/hiệu ứng/giọng đọc riêng; không "ducking" (hạ nhạc khi đọc). |
| D6 | Giọng đọc dùng `speechSynthesis` (ReviewPage, MiniGame, Lesson, Practice…). | Mọi âm thanh mới phải **nhường chỗ cho giọng đọc** — đây là app học nghe. |
| D7 | `tick` / `tickUrgent` (đếm ngược) chạy cả ở MiniGame và Practice. | Áp lực thời gian bằng âm — không hợp cấp 1 (trẻ em). |

**Kết luận:** vấn đề không nằm ở "âm chưa hay" mà ở **thiếu kiến trúc âm thanh**: không có nhạc, không có thế giới, không có phân tầng, và âm phản hồi đi ngược triết lý sư phạm của chính dự án.

---

## 1. Năm trụ cột (Audio Pillars)

| # | Trụ cột (VI – EN) | Nghĩa là |
|---|---|---|
| P1 | **Giọng đọc là vua – Voice first** | Nhạc không bao giờ tranh với giọng đọc tiếng Anh. Nhạc khi học: không lời, thưa nốt, chừa dải 1–4 kHz; tự hạ −12 dB khi có giọng đọc. |
| P2 | **Âm thanh của Cù Lao – Sound of the Mekong** | Bản sắc = **ngũ cung Nam Bộ + nhạc cụ đờn ca tài tử** (sáo trúc, đàn kìm, đàn tranh, đàn bầu, ghi-ta phím lõm, song loan) phối với acoustic hiện đại, ấm, mộc. Không phải nhạc game Âu-Mỹ chung chung. |
| P3 | **Sương là bộ lọc – Fog is a filter** | Cơ chế cốt truyện thành cơ chế âm thanh: vùng còn sương thì nhạc **nghe như vọng qua sương** (lọc thông thấp, nhiều vang, nhỏ); mỗi bài xong sương rút → nhạc **trong dần**. Giải sương = nhạc mở hoàn toàn. (Mục 4) |
| P4 | **Không phạt bằng âm – No punishing sound** | Sai = âm gỗ nhẹ "hửm?" + pet động viên. Không buzzer, không đếm ngược ở cấp 1, không âm "ka-ching" thúc mua ở cửa hàng, không âm báo đổ lỗi khi vắng. |
| P5 | **Mỗi pet một câu nhạc – Every pet has a motif** | Motif 3–6 nốt dựng từ **nhịp và trọng âm câu cửa miệng tiếng Anh** của pet. Âm nhạc gián tiếp dạy trọng âm (word stress). (Mục 3.3) |

---

## 2. Kiến trúc âm thanh (Audio Architecture)

```
             ┌─ BUS VOICE  (speechSynthesis / file đọc)  ── không qua WebAudio
 AudioManager┤
             ├─ BUS MUSIC   ── [FogFilter: lowpass + reverb] ── Gain(ducking) ─┐
             ├─ BUS AMBIENCE── [FogFilter dùng chung]       ── Gain ──────────┼─ Master ─ destination
             └─ BUS SFX     ── (UI · Feedback · Pet · Battle) ── Gain ─────────┘
```

| Thông số | Giá trị [R] |
|---|---|
| Âm lượng mặc định | Music 35% · Ambience 30% · SFX 70% · Voice 100% |
| Ducking khi có giọng đọc | Music & Ambience −12 dB, attack 150 ms, release 600 ms. Bắt sự kiện `utterance.onstart/onend` (vì `speechSynthesis` **không đi qua Web Audio được** [F]) |
| Chuẩn hoá file nhạc | −16 LUFS integrated, true peak −1 dBTP (âm lượng thật chỉnh bằng gain lúc chạy) |
| SFX | Peak ≤ −3 dBFS, dài 80 ms–1,5 s (sting tối đa 8 s) |
| Định dạng | `.m4a` (AAC-LC) 96 kbps stereo cho nhạc, 64 kbps mono cho ambience, `.m4a`/`.mp3` mono cho SFX |
| Ngân sách tải | Nhạc tải lười (lazy) theo màn hình; preload chỉ SFX lõi (< 300 KB tổng). Mỗi bản nhạc 2 phút ≈ 1,4 MB |
| Cài đặt người dùng | 3 thanh trượt: **Nhạc · Hiệu ứng · Giọng đọc** + công tắc phụ huynh **"Yên tĩnh khi học"** (tắt nhạc trong bài học, giữ SFX) |
| Mở khoá âm thanh iOS | Khởi tạo `AudioContext` ở lần chạm đầu tiên (đã có `resume()` trong `getAudioCtx`, cần gom vào AudioManager) |

**Quyết định công nghệ quan trọng [R]:**

| Loại âm | Nguồn | Lý do |
|---|---|---|
| Nhạc nền dài (bed, region theme) | **Gemini / Lyria** | Bản dài cần không khí hơn giai điệu chính xác — AI làm tốt, rẻ |
| Motif, sting ngắn, SFX phản hồi | **Sampler trong code** (mỗi nhạc cụ thu 1 bộ nốt ngũ cung, phát lại bằng Web Audio) | AI **không đảm bảo** lặp đúng một giai điệu qua nhiều lần tạo [A: Lyria nhận ký âm không đáng tin]. Motif phải giống hệt nhau mọi lần mới thành "thương hiệu âm thanh" |
| Bộ mẫu nhạc cụ (sample) | **Thu một nghệ nhân đờn ca tài tử ở Cần Thơ** (mỗi nhạc cụ ~15 nốt × 2 lực đánh) | Chân thực, rẻ, **sở hữu IP trọn vẹn** — tài sản dài hạn dùng lại cho comic/animation/VR. Phương án tạm: thư viện mẫu CC0 |
| Ambience (gà gáy, sóng, dế…) | Thu thực địa ở các `realRef` hoặc thư viện CC0 | Lyria làm nhạc, không chuyên âm thanh môi trường |
| Giọng câu cửa miệng (phần thưởng S7) | Người lồng tiếng hoặc TTS chất lượng cao, **không dùng Lyria** | Lyria hỗ trợ lời hát cho một số ngôn ngữ, **không có tiếng Việt** trong danh sách công bố [F, xem Nguồn] |

---

## 3. Hệ chủ đề âm nhạc (Leitmotif System)

### 3.1 Thang âm chung
Ngũ cung Nam Bộ "điệu Bắc": **Hò – Xự – Xang – Xê – Cống ≈ C – D – F – G – A** (tông gốc Đô; Lyria chỉ cần mô tả "Southern Vietnamese pentatonic"). Mọi motif trong sampler chỉ dùng 5 nốt này → ghép với bất kỳ bản nhạc nền nào cũng không chỏi.

### 3.2 Chủ đề chính — "Tiếng gọi Cù Lao" (Main Theme)
- Ý tưởng: một **tiếng gọi đò** vọng qua sông — đi lên rồi quay về: **G – A – C' – A – G** (ngắn ngắn – dài – ngắn – dài).
- Xuất hiện: màn mở app (đầy đủ), cuối mọi sting lớn (tiến hoá, giải sương, đến Cổng Biển Lớn), biến tấu trong theme Bến Đò Ông Tư và Cổng Biển Lớn.
- Nhạc cụ đại diện: **sáo trúc** (giọng của Cowdi).

### 3.3 Motif của pet — từ câu cửa miệng (Catchphrase Motifs)
**Luật dựng:** 1 âm tiết = 1 nốt · âm tiết **mang trọng âm** = nốt **cao hơn và dài gấp đôi** · câu hỏi kết thúc đi lên, câu kể kết thúc đi xuống · nhạc cụ theo hệ (element) của pet.

| Hệ | Nhạc cụ | Pet |
|---|---|---|
| neutral | sáo trúc (bamboo flute) | Cowdi, Bamboo |
| wood | đàn kìm / đàn nguyệt (moon lute) | Paddy, Sprout, Leafy, Bamboo Spirit |
| earth | đàn t'rưng (bamboo xylophone) | Mushroom, Củ Cải Trắng, Ginseng |
| water | đàn bầu (monochord, luyến) | Pingu, Flippy |
| fire | ghi-ta phím lõm | Foxie, Sparky, Draco |
| metal | đàn tranh (dây kim loại) | Bánh Bao, Leo |
| dark | đàn cò, âm vực trầm | Shadow, Pumpkin |
| wind | ống tiêu (hơi, thổi dọc) + chuông gió | Mimi, Owlbert |
| thunder | trống cơm + trống chầu | Storm |
| light | chuông đồng nhỏ | Monk, Prisma |

Ví dụ 5 pet Đợt 0:

| Pet | Câu | Trọng âm | Motif (nốt, ●= dài) |
|---|---|---|---|
| Cowdi | Tell me **MORE**! | âm 3 | G – G – C'● (kết lên vì reo vui) |
| Paddy | In **VIET**-na-**MESE**, we **SAY**… | 2, 4, 6 | D – G● – F – A● – F – G● |
| Flippy | Could you **SAY** that a-**GAIN**? | 3, 6 | D – F – A● – G – F – C'● (hỏi → lên) |
| Sparky | **HERE** I **GO**! | 1, 3 | A● – G – C'● |
| Bamboo | How do you **FEEL**? | 4 | F – G – A – C'● (hỏi → lên) |

Dùng ở: màn "Tới vùng" khi pet chủ nhà chào, nút nói câu cửa miệng, sting tiến hoá, trang ký ức. **Không** dùng trong bài học (P1).
Quy tắc Monk (mục 6 Story Bible): chỉ dùng chuông nhỏ và ánh sáng; **không** dùng mõ, không nhịp tụng kinh, không tiếng chuông chùa lớn.

---

## 4. Cơ chế "Sương là bộ lọc" (Fog Filter)

Đã có sẵn số liệu: `% sương còn lại = bài chưa xong / tổng bài` của unit (Story Bible 2b.3) [F].

| % sương | Lowpass cutoff | Reverb (wet) | Gain nhạc | Cảm giác |
|---|---|---|---|---|
| 100% | 500 Hz | 45% | −8 dB | Vọng xa, mờ, như nghe qua sương |
| 50% | 2 kHz | 25% | −4 dB | Đã rõ giai điệu |
| 0% (đã giải) | mở hoàn toàn (20 kHz) | 12% | 0 dB | Trong, đầy |

- Chuyển mượt 1,5 s mỗi khi % thay đổi (sau khi xong bài).
- **Khoảnh khắc giải sương** (qua kiểm tra unit): sweep lowpass 500 Hz → 20 kHz trong 3 s + motif vùng + tiếng "cộp" con dấu gỗ → đây là đỉnh cảm xúc của mỗi unit.
- Ưu điểm: **chỉ cần 1 file nhạc mỗi vùng**, không cần stems; Lyria không phải làm nhiều phiên bản.

---

## 5. Bản đồ âm thanh theo màn hình (Screen Audio Map)

| Màn | Nhạc | Ambience | Ghi chú |
|---|---|---|---|
| Mở app / Đăng nhập | `MUS-00` Main Theme | — | Phát 1 lần, rồi về nhạc trang chủ |
| Trang chủ / Trang Pet | Theme **vùng quê của pet đang đi cùng** (`MUS-R*`), sương = 0 | Ambience vùng đó | Đổi pet → crossfade 2 s sang vùng khác |
| Lộ trình (bản đồ) | `MUS-01` Map — "đi đò" | nước sông nhẹ | |
| Mở bài đầu unit ("Tới vùng") | Sting vùng 4–6 s + motif pet chủ nhà | ambience vùng | |
| Trong bài học | `MUS-02` Study bed (rất thưa) **hoặc** theme vùng qua Fog Filter | ambience vùng 20% | Ducking. Bật "Yên tĩnh khi học" → tắt nhạc |
| Quiz / Practice | `MUS-03` Quiz bed nhịp nhẹ | — | Cấp 1: **không** tick đếm ngược |
| Kết quả bài | Sting `STG-lesson` (3 mức: hoàn thành / tốt / hoàn hảo) | — | 3 mức phải khác nhau rõ (sửa D4) |
| Kiểm tra unit đạt | Sting **Giải sương** (mục 4) | | |
| Đấu pet (Duel) | `MUS-04` Battle | — | Thắng: sting vui; Thua: sting **dịu, hướng "thử lại"**, không bi thảm |
| Mini-game | `MUS-05` Mini-game | — | |
| Cửa hàng | Theme Chợ Nổi qua lowpass 3 kHz, gain thấp | tiếng chợ xa | Không âm thúc mua, không đếm ngược |
| Tiến hoá | `MUS-06` Evolution (20–30 s) + motif pet ở cao trào | — | |
| Trang Ký ức / Tab Ký ức | `MUS-07` Memory | — | Dịu, như hộp nhạc bằng đàn tranh |
| Hộ chiếu Cù Lao | Map theme | — | Mỗi con dấu chạm vào: motif vùng 1 lần |
| Mùa Tết (biến thể `mua-tet`) | `MUS-08` Tết | chợ hoa, chuông gió | Không dùng tiếng pháo nổ (trẻ nhỏ giật mình) |

### 5.1 Nhạc 10 vùng (Region Themes)

| ID | Vùng | Tham chiếu thật | Nhạc cụ chính | Tempo | Mood | Ambience |
|---|---|---|---|---|---|---|
| `MUS-R-VS` | Vườn Sữa | Cồn Sơn, Cần Thơ | sáo trúc, đàn kìm, guitar mộc | 84 | ấm, như "nhà" | gà gáy xa, ong, gió vườn cây ăn trái |
| `MUS-R-RM` | Rẫy Mầm | Làng hoa Sa Đéc | đàn t'rưng, đàn kìm nảy | 96 | tươi, lớn lên từng chút | chim sẻ, tiếng tưới nước |
| `MUS-R-RT` | Rừng Tràm | Trà Sư, An Giang | đàn cò trầm, ống tiêu, bass gỗ | 70 | huyền bí, không đáng sợ | cò bay, lá xào xạc, mái chèo xuồng |
| `MUS-R-BS` | Bến Sóng | Mũi Nai, Hà Tiên | đàn bầu, guitar mộc, nhịp 6/8 | 76 | đung đưa như sóng | sóng vỗ, hải âu |
| `MUS-R-CN` | Chợ Nổi | Cái Răng, Cần Thơ | đàn tranh, song loan, bộ gõ gỗ | 108 | nhộn nhịp, vui | máy ghe xa, đám đông rì rầm (không nghe rõ lời) |
| `MUS-R-TG` | Tháp Gió | Điện gió Bạc Liêu | ống tiêu, chuông gió, pad mềm | 80 | rộng, thoáng | gió biển, cánh quạt quay chậm |
| `MUS-R-CNS` | Chín Nhánh Sông | Cồn Long–Lân–Quy–Phụng | ghi-ta phím lõm, đàn bầu | 88 | chảy trôi, tự tin | sông lớn, dừa nước |
| `MUS-R-DDL` | Đồi Đèn Lồng | Hồ Thủy Liêm, Núi Cấm | đàn tranh, chuông nhỏ, pad | 66 | tĩnh, chánh niệm | dế, gió núi, nước hồ — **không** tụng kinh |
| `MUS-R-BD` | Bến Đò Ông Tư | Bến đò Cô Bắc | ghi-ta phím lõm solo, rubato | 72 | hoài niệm, ngưỡng cửa | máy đò, nước vỗ mạn |
| `MUS-R-CBL` | Cổng Biển Lớn | Mũi Cà Mau | đủ dàn + dây (strings) | 72 → cao trào | khép mùa, bay xa | sóng lớn, gió khơi |

**Biến thể vùng** (`sang-suong`, `nuoc-noi`, `dem-den-long`, `mua-tet`) **không làm nhạc riêng** — chỉ đổi lớp ambience: chim sáng · nước dâng + ếch · dế + gió đêm · chợ hoa + chuông gió (Tết thì thêm `MUS-08` thay nhạc vùng).

---

## 6. Thiết kế lại SFX (giữ nguyên tên khoá để không vỡ code)

| Khoá | Hiện tại | Thiết kế mới [R] |
|---|---|---|
| `correct` | arpeggio sine | 1 nốt **đàn kìm** gảy (Xê → Cống), sáng, 300 ms + tiếng "lấp lánh" nhỏ |
| `wrong` | **buzzer square** | Gõ **mõ gỗ nhỏ, rất nhẹ**, 2 nốt đi xuống (A → G) như "hửm?", −10 dB so với `correct`. Kèm `afterMistake` của pet |
| `click` / `pop` / `flip` | sine beep | tiếng gỗ tre nhỏ / bọt nước / lật trang giấy dó |
| `celebration` | arpeggio 4 nốt | motif 3 nốt sáo trúc + song loan |
| `perfect` | arpeggio 5 nốt | Main motif rút gọn (G–A–C') + chuông nhỏ |
| `levelUp`, `achievement` | arpeggio | sting 2–3 s đàn tranh vuốt (glissando) + motif chính |
| `xpGain` (Sữa) | 2 beep | tiếng sữa rót "róc" nhỏ, ngắn |
| `coinEarn` (Gem) | 3 beep cao | 1 tiếng chuông pha lê, **không** "ka-ching" |
| `purchase` | 3 beep | tiếng giấy gói + nút buộc dây, nhẹ |
| `petHappy` / `petEat` | beep | **giọng pet** (mục 7) + tiếng nhai nhỏ |
| `petUnlock` | arpeggio + noise | trứng nứt (vỏ giòn) → motif của pet mới |
| `tick` / `tickUrgent` | beep | Cấp 1: **tắt**. Cấp 2–3: tiếng song loan nhẹ, không đổi sang square |
| `battleAttack/Hit/Critical` | synth | âm theo **hệ** của pet (nước = bọt/sóng; lửa = phừng; kim = keng; mộc = lá; thổ = đá lăn; quang = chuông; ám = gió trầm; phong = vút; lôi = trống) |
| `battleFaint` / `duelLose` | synth đi xuống | pet "ngồi phịch" hoạt hình + 2 nốt dịu đi lên (ý "đứng dậy được") |
| `toastError` | synth | cùng họ với `wrong` mới |

Ưu tiên làm SFX **trước nhạc**: `wrong` và `correct` chiếm 58/~150 lần gọi — sửa 2 âm này cải thiện cảm giác nhiều nhất với công ít nhất.

---

## 7. Giọng pet (Pet Voice) — không dùng giọng người

- Kiểu "nói bập bẹ" (gibberish vocalization): mỗi pet có 1 bộ 6–8 âm tiết ngắn (Cowdi: "mu", "mò", "mơ"…), phát lại ngẫu nhiên theo độ dài câu thoại, **cao độ riêng** (Cowdi trung, Bánh Bao cao, Draco trầm).
- Câu thoại chữ vẫn hiện; giọng bập bẹ chỉ là "màu" → không cần lồng tiếng 23 pet × hàng trăm câu.
- Riêng **câu cửa miệng** (phần thưởng nhiệm vụ tiến hoá, S7): giọng đọc tiếng Anh thật, rõ, chuẩn (người lồng tiếng hoặc TTS tốt), vì đây là mẫu phát âm cho trẻ.

---

## 8. Kịch bản cho Gemini (Lyria) làm nhạc

### 8.1 Cách dùng
1. Gemini app → **Create music** → chọn model Pro/Thinking để có bản tới ~3 phút [F]. Viết prompt **bằng tiếng Anh** (tiếng Việt không nằm trong danh sách ngôn ngữ công bố) [F].
2. Mỗi prompt = **STYLE BLOCK** + **TRACK BLOCK** + **NEGATIVE BLOCK**.
3. Mỗi bản tạo **3 lần**, chấm theo bảng 8.4, giữ bản tốt nhất.
4. Tải MP3 → cắt đoạn lặp (loop) trong Audacity: bỏ intro/outro, crossfade 2–4 s ở điểm nối, chuẩn hoá −16 LUFS → xuất `.m4a`.

### 8.2 STYLE BLOCK (dán vào đầu mọi prompt)
```text
Instrumental only, no vocals, no lyrics, no humming, no choir.
Music for a gentle English-learning game for Vietnamese children, set on a river island in the Mekong Delta of Southern Vietnam.
Sound palette: traditional Southern Vietnamese folk instruments (dan bau monochord with expressive pitch bends, dan tranh zither, bamboo flute, dan kim moon lute, scalloped-fret guitar, song lang wooden clapper) blended with warm modern acoustic production (soft nylon guitar, light hand percussion, warm pads).
Melodies use the Southern Vietnamese pentatonic scale, in the spirit of don ca tai tu chamber music, but simple, light and child-friendly.
Warm, hand-crafted animated-film feeling. Clean, uncluttered mix. Leave space in the mid frequencies for a spoken voice on top.
Steady tempo throughout. Start and end on the same chord so the track can loop.
```

### 8.3 NEGATIVE BLOCK (dán vào cuối mọi prompt)
```text
Avoid: vocals, spoken words, chanting, heavy drums, EDM drops, distorted guitar, dark horror tones, sudden loud hits, sirens, buzzers, aggressive or sad mood, fade-in, fade-out.
```

### 8.4 Bảng chấm khi nghe thử (mỗi tiêu chí 0–2, giữ bản ≥8/10)
| Tiêu chí | 2 điểm khi |
|---|---|
| Bản sắc Nam Bộ | Nghe ra ít nhất 1 nhạc cụ dân tộc rõ ràng, không lai Trung/Nhật |
| Chừa chỗ giọng đọc | Đọc to 1 câu tiếng Anh lên trên nhạc vẫn nghe rõ |
| Đúng cảm xúc vùng | Khớp cột "Mood" bảng 5.1 |
| Lặp được | Không có đoạn cao trào bất ngờ ở giữa, cắt loop được |
| An toàn cho trẻ | Không có đoạn giật mình, buồn, căng thẳng |

### 8.5 Danh sách bản nhạc và TRACK BLOCK

**Đợt A — làm trước (6 bản, đủ cho trải nghiệm chính):**

**MUS-00 · Main Theme "Tiếng gọi Cù Lao"** (2:00, không loop)
```text
Main title theme. Opens with a solo bamboo flute playing a short calling phrase that rises and returns, like someone calling a ferry across a wide river at dawn. Then dan tranh and soft guitar join, the melody grows warm and hopeful, light hand percussion enters, full but gentle ensemble in the middle, and it returns to the solo flute call at the end. 84 BPM. Feeling: home, morning mist lifting, the start of a journey.
```

**MUS-R-VS · Vườn Sữa** (2:00, loop)
```text
Home garden theme. Bamboo flute melody over plucked dan kim moon lute and soft nylon guitar, gentle and cozy, like a sunny fruit orchard on a river island with a small dairy cow. 84 BPM, 4/4. Feeling: safe, warm, curious, everyday happiness.
```

**MUS-02 · Study Bed** (2:30, loop)
```text
Very minimal background for studying. Sparse, slow plucked dan tranh notes and a soft warm pad, lots of silence between notes, no clear melody, no percussion. 64 BPM. Feeling: calm focus, morning mist over still water. Must stay in the background under a speaking voice.
```

**MUS-04 · Battle** (2:00, loop)
```text
Friendly battle theme for cute creature duels. Energetic dan tranh runs and scalloped-fret guitar riffs over driving but light hand drums and song lang clapper, playful call-and-response between instruments. 124 BPM. Feeling: exciting, brave, fun competition, never violent or scary.
```

**MUS-06 · Evolution** (0:30, không loop)
```text
Short magical evolution cue. Starts quiet with shimmering small bells and a held pad, builds over 15 seconds with a dan tranh glissando and rising bamboo flute, peaks with a bright warm full chord and a short triumphant flute phrase, then settles. Feeling: wonder, growth, pride.
```

**MUS-01 · Map — đi đò** (2:00, loop)
```text
Travel map theme. Gentle rocking rhythm like a small wooden ferry boat crossing a wide brown river, scalloped-fret guitar and dan bau melody, light wooden percussion like oars. 76 BPM, 6/8 feel. Feeling: journey, looking forward to the next island.
```

**Đợt B — 9 vùng còn lại:** dùng mẫu TRACK BLOCK sau, điền từ bảng 5.1:
```text
Region theme for "{tên vùng tiếng Anh}", inspired by {mô tả cảnh thật bằng tiếng Anh, lấy từ REGION DNA trong COWDI-AI-PROMPT-BLOCKS.md}. Lead instruments: {nhạc cụ chính}. {tempo} BPM. Feeling: {mood tiếng Anh}.
```
Ví dụ `MUS-R-RT`:
```text
Region theme for "Cajuput Forest", inspired by a flooded cajuput (melaleuca) forest in An Giang with green duckweed on the water and white storks. Lead instruments: low dan co two-string fiddle, breathy end-blown flute, soft wooden bass. 70 BPM. Feeling: mysterious and quiet, like exploring, but never scary.
```
Lưu ý riêng `MUS-R-DDL`: thêm `No temple chanting, no large temple bells, no wooden fish percussion.` vào NEGATIVE BLOCK.

**Đợt C — bổ sung:** `MUS-03` Quiz bed (96 BPM, nhẹ nhàng có nhịp) · `MUS-05` Mini-game (112 BPM, vui, tinh nghịch) · `MUS-07` Memory (60 BPM, đàn tranh như hộp nhạc, dịu dàng, hoài niệm) · `MUS-08` Tết (100 BPM, rộn ràng, hoa mai, không tiếng pháo).

Tổng: **19 bản** (6 + 9 + 4). Sting ngắn và motif **không** nhờ Lyria — làm bằng sampler (mục 2).

---

## 9. Ghi chú tích hợp cho lập trình viên

| Việc | Chi tiết |
|---|---|
| T1 | Refactor `useSound.jsx` → `AudioManager` có 4 bus (mục 2). Giữ API `play(name)`, thêm `playMusic(id, {fog})`, `setFog(pct)`, `setAmbience(id)`, `duck(on)` |
| T2 | Đổi `wrong` + `correct` trước (mục 6) — dùng tạm synth mềm hơn nếu chưa có sample |
| T3 | Bọc mọi `speechSynthesis.speak` vào 1 hàm `speak(text)` chung để gắn ducking (hiện đang gọi rải rác ở ≥5 file) [F] |
| T4 | Ẩn `tick`/`tickUrgent` khi nhóm người học = Mới học |
| T5 | Thư mục: `public/audio/music/mus-r-vs.m4a`, `public/audio/amb/…`, `public/audio/sfx/…`, `public/audio/inst/<nhạc cụ>/<nốt>.m4a` |
| T6 | Fog Filter: `BiquadFilterNode` (lowpass) + `ConvolverNode` (reverb) dùng chung cho bus Music và Ambience; nối với `% sương` có sẵn từ 2b.3 |
| T7 | Màn cài đặt: 3 thanh trượt + "Yên tĩnh khi học"; lưu `localStorage` (thay `cowdi_sound_muted`, chuyển đổi giá trị cũ) |
| T8 | Kiểm thử thực tế: iPhone Safari (khoá tự phát), Android Chrome, chế độ im lặng của máy |

---

## 10. Rủi ro và điều chưa chắc

| Rủi ro | Mức | Cách xử lý |
|---|---|---|
| Lyria vẽ sai nhạc cụ Việt (đàn bầu nghe thành nhị Trung Quốc, đàn tranh thành koto) [A] | Cao | Mô tả cách chơi thay vì chỉ gọi tên; chấm tiêu chí "bản sắc" (8.4); nhạc cụ đặc trưng nhất (motif) dùng sample thu thật |
| Quyền sử dụng thương mại nhạc Lyria và dấu SynthID [A] | Trung bình | **Đọc điều khoản Google hiện hành trước khi phát hành**; lưu prompt + ngày tạo cho mỗi bản trong HS IP & Asset Registry |
| Lyria chỉ cho người ≥18 tuổi [F] | Thấp | Sonny tạo, không phải người dùng cuối |
| Không lặp được cùng giai điệu qua nhiều lần tạo [A] | Cao | Đã tách: motif = sampler, Lyria chỉ làm nền |
| Tăng dung lượng tải trên 4G | Trung bình | Lazy-load, mỗi màn tối đa 1 bản nhạc + 1 ambience |
| Không nhắc tên bài hát có bản quyền trong prompt | — | Chỉ mô tả thể loại "đờn ca tài tử" (di sản truyền thống), không ghi tên bài cụ thể |

---

## 11. Tiêu chí nghiệm thu

- Không còn sóng `square` trong âm phản hồi; `wrong` nhỏ hơn `correct` ít nhất 10 dB.
- Đọc 1 câu tiếng Anh khi nhạc đang chạy: nhạc tự hạ, câu nghe rõ trên loa điện thoại.
- Đổi pet đi cùng → nhạc trang chủ đổi sang vùng quê của pet.
- Làm xong 1 bài trong unit → nhạc vùng nghe "trong" hơn rõ rệt; qua kiểm tra unit → có sweep giải sương + con dấu.
- Nhóm Mới học: không có tiếng tick đếm ngược.
- 5 motif pet Đợt 0 phát đúng nốt, giống hệt nhau mọi lần.
- Có 3 thanh âm lượng; tắt nhạc không tắt SFX và giọng đọc.

---

## Nguồn
- Google Workspace Updates — Lyria 3 Pro, bản tới 3 phút, ngôn ngữ hỗ trợ, giới hạn 18+: https://workspaceupdates.googleblog.com/2026/04/expanding-access-to-longer-musical-tracks-in-the-Gemini-app.html
- Gemini — trang Music generation (Fast 30 s / Pro tới 3 phút, tải MP3): https://gemini.google/ci/overview/music-generation/
- Mã nguồn kiểm: `src/hooks/useSound.jsx`, `shared/game-config.js` (hệ của 23 pet), các lời gọi `play(...)` và `speechSynthesis` trong `src/`.
