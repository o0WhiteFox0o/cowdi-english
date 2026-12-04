# GEMINI — Mini Games: So tài với bản sao của bạn bè (Friend Copy)

> **Thay thế hoàn toàn** `GEMINI-FRIEND-GHOST-CHALLENGE.md` (không làm spec đó nữa).
> **Làm sau** `GEMINI-SAFE-RELEASE-STAFF-GATE.md`, và **trước khi deploy Staff Gate** phải làm xong mục 1 của spec này (nếu không, Mini Games sẽ hỏng với người dùng thường).
>
> Repo: `o0WhiteFox0o/cowdi-english` · Ngày: 2026-12-02

---

## 0. Mục tiêu

Ở **cả 6 mini game** trong `src/features/mini-games/MiniGamePage.jsx` (word-catch, sentence-puzzle, memory-match, spelling-bee, speed-match, word-scramble), trước khi chơi, người học chọn đối thủ:

- **Cowdi Jr.** — như hiện tại, giữ nguyên hành vi.
- **Một người bạn** — đối thủ là **bản sao** của pet bạn đó, do server điều khiển. Bạn bè học càng nhiều, bản sao càng giỏi và càng nhanh.

**Không dùng chữ “Bóng”** ở bất kỳ đâu. Bản sao hiển thị bằng **biệt danh của bạn bè + icon `friend_copy`** ngay cạnh biệt danh (mục 5).

**Ranh giới bắt buộc (để đây là tính năng học, không phải PvP):**
- Bạn bè không cần online, không nhận lời mời, thông báo hay socket event nào, không bị thay đổi dữ liệu gì.
- Không xếp hạng, không LP, không bảng thắng thua. Thua không mất gì.
- Thưởng giống hệt chế độ Cowdi Jr. hiện tại, **dùng chung trần** `PRACTICE_DAILY_MILK_CAP`.

**KHÔNG sửa:** `shared/battle-engine.js`, `shared/game-config.js` (trừ thêm khóa mới), kinh tế Sữa/Gem, gacha, shop, luật chơi bên trong từng mini game.

---

## 1. SỬA LỖI PHỤ THUỘC: Mini Games đang gọi `/api/arena`

`MiniGamePage.jsx` hiện gọi `/api/arena/practice-status`, `/api/arena/match/start` (mode `practice`), `/api/arena/match/:id/answer`, `/api/arena/match/:id/finish`. Spec Staff Gate khóa toàn bộ `/api/arena` → Mini Games sẽ hỏng.

**Cách sửa:** tạo router riêng `server/routes/minigame.js`, mount `app.use('/api/minigame', minigameRouter)` trong `server/index.js`, mọi route `requireAuth`, **không** `requireAdmin`. Route gọi lại đúng các hàm service hiện có trong `server/utils/arena-match-service.js`:

| Method | Path | Gọi |
|---|---|---|
| `GET` | `/api/minigame/status` | giống `/api/arena/practice-status` |
| `POST` | `/api/minigame/start` | `startArenaMatch(userId, { mode: 'practice' \| 'friend_copy', … })` — **chỉ chấp nhận 2 mode này** |
| `POST` | `/api/minigame/:id/event` | ghi sự kiện người chơi (mục 3.4) |
| `POST` | `/api/minigame/:id/finish` | kết thúc, tính thắng thua, trả thưởng |

Ở `event`/`finish`: bắt buộc `match.mode ∈ {practice, friend_copy}` và `match.challenger_id === req.user.id`, nếu không → `404`. Dùng lại `userRateLimit` như route arena.

Đổi `MiniGamePage.jsx` sang gọi `/api/minigame/*`. Sau đó `/api/arena` khóa staff-only an toàn. Thêm vào nghiệm thu của Staff Gate: *“Mini Games với Cowdi Jr. vẫn chạy cho người dùng thường.”*

---

## 2. Độ mạnh bản sao: theo khoảng cách học tập

### 2.1. Điểm học tập (Learning Score)

```
S(user) = Σ W[cefr(lesson)]   trên mọi bài trong user_lesson_first_completions của user
```

- Mỗi bài tính một lần (khóa chính `(user_id, lesson_id)` đã đảm bảo).
- `cefr(lesson)` lấy theo `getLessonStandards(lesson).cefr` trong `src/data/lessons/standards.js` (thiếu nhãn → `A1`). Làm map `lessonId → cefr` dùng chung ở server, cache trong bộ nhớ.
- Trọng số mặc định: `A1: 1, A2: 1.5, B1: 2.25, B2: 3.4, C1: 5, C2: 7.5`.

### 2.2. Tỉ lệ thắng mục tiêu

```
r        = (S_ban + K) / (S_toi + K)           // K = SMOOTHING, mặc định 10
P_target = clamp(1 / (1 + r^GAMMA), P_MIN, P_MAX)  // GAMMA = PRESSURE, mặc định 2; 0.05..0.95
```

| Bạn bè học so với bạn | r | Tỉ lệ bạn thắng |
|---|---|---|
| Ngang nhau | 1.0 | 50% |
| Nhiều hơn 25% | 1.25 | 39% |
| Gấp rưỡi | 1.5 | 31% |
| Gấp đôi | 2.0 | 20% |
| Gấp ba | 3.0 | 10% |
| Bạn học gấp đôi bạn bè | 0.5 | 80% |

`GAMMA` là **độ áp lực**: càng lớn, chênh lệch nhỏ đã khó thắng.

---

## 3. Mô hình trận: cuộc đua song song (Race Model)

Các mini game không có “câu hỏi theo lượt” đều nhau (Lật thẻ nhớ khác hẳn Tốc độ ánh sáng). Vì vậy bản sao **chơi song song theo thời gian thực**, và cả tỉ lệ đúng lẫn **tốc độ** đều quyết định thắng thua.

### 3.1. Luật (giữ nguyên luật hiện tại cho người chơi, thêm hành động cho bản sao)

- **HP:** mỗi bên 100. Sát thương mỗi đòn **16–20** (như hiện tại), nhưng lấy từ **RNG có seed** thay vì `Math.random()`.
- **Người chơi** (như hiện tại): mỗi lần `onCorrect` → bản sao mất máu; mỗi lần `onWrong` → người chơi mất máu.
- **Bản sao** (mới): theo **lịch sự kiện** server sinh sẵn. Mỗi sự kiện: đúng → người chơi mất máu; sai → bản sao “vấp” (hoạt ảnh nhỏ, không mất máu).
- **Kết thúc:** một bên về 0 HP; hoặc mini game tự kết thúc (hết giờ, hết thẻ…) → so % HP, bằng nhau thì ai nhiều lần đúng hơn thắng, vẫn bằng thì hòa.

### 3.2. Engine dùng chung: `shared/minigame-race.js` (mới)

Một hàm **thuần, tất định** dùng ở 3 nơi: client hiển thị, server xác nhận kết quả, script hiệu chỉnh.

```js
// events người chơi: [{ atMs, correct }]; lịch bản sao: [{ atMs, correct }]
export function simulateRace({ playerEvents, copyEvents, seed, endAtMs = null }) → {
  winner: 'player' | 'copy' | 'draw',
  playerHp, copyHp, timeline: [{ atMs, side, correct, dmg, playerHp, copyHp }]
}
```

Gộp hai dãy theo `atMs`, áp luật 3.1, sát thương lấy từ `createRng(seed)` (dùng lại hàm trong `battle-engine.js`, chỉ import, không sửa). Có test.

### 3.3. Mô hình người chơi (mốc so sánh)

Bản sao phải ngang **cách chính người này đang chơi game đó**:

- Thêm bảng `minigame_runs` (migration mới `server/db/migrate-minigame-friend-copy.sql`, idempotent): `id, user_id, game_id, mode, events_count, correct_count, duration_ms, created_at`, index `(user_id, game_id, created_at)`. Ghi 1 dòng mỗi lần `finish` (cả mode `practice` và `friend_copy`).
- `p_toi` = tổng đúng / tổng sự kiện, `t_toi` = `duration_ms / events_count` (khoảng cách trung bình giữa 2 sự kiện), lấy từ **5 lần chơi gần nhất của đúng game đó**.
- Chưa có lần nào → dùng mặc định theo game trong config (`MINIGAME_COPY.DEFAULTS[gameId]`), ví dụ: `speed-match: { p: 0.75, t: 2500 }`, `memory-match: { p: 0.6, t: 3500 }`, `sentence-puzzle: { p: 0.7, t: 9000 }`, các game khác `{ p: 0.7, t: 4500 }`. Gemini đo nhịp thật của từng game rồi điền số hợp lý, ghi chú `// TODO: Sonny chỉnh`.
- Kẹp `p_toi` ∈ [0.3, 0.98], `t_toi` ∈ [800, 20000] ms.

### 3.4. Dò thông số bản sao (server, lúc `start`)

Bản sao có 1 tham số sức `x ∈ [0, 1]`:

```
p_copy = lerp(0.30, 0.97, x)
t_copy = clamp(t_toi * (p_toi / p_copy) ^ SPEED_COUPLING, 0.35 * t_toi, 3 * t_toi)  // giỏi hơn thì nhanh hơn
```

Hàm `computeCopyProfile({ pMe, tMe, pTarget, gameId, seed })` trong `server/utils/minigame-copy.js` (mới):

1. `winRate(x)`: chạy `simulateRace` **N = 300** lần; sự kiện người chơi sinh từ (`p_toi`, `t_toi` ± nhiễu 30%), sự kiện bản sao từ (`p_copy`, `t_copy` ± nhiễu 30%), mỗi lần một seed con.
2. Tìm nhị phân `x` (8 vòng) để `winRate(x) ≈ P_target` (±3%).
3. Sinh **lịch sự kiện bản sao thật** cho trận (đủ dài cho thời lượng tối đa của game), lưu vào `bot_answers_json`; lưu `seed`.
4. Lưu thêm cột vào `arena_matches` (cùng migration): `copy_of_user_id`, `copy_p_target`, `copy_accuracy`, `copy_interval_ms`, `copy_ratio`, `copy_calibration_miss`, `game_id`. Nếu cột `mode` là `ENUM`, thêm `'friend_copy'`.

Mô hình đua rất nhẹ (vài chục sự kiện), 2.400 lần mô phỏng phải dưới 50ms. Đo và ghi vào báo cáo.

### 3.5. Luồng client ↔ server

1. `POST /api/minigame/start` `{ mode: 'friend_copy', friendId, gameId, clientRequestId }` → trả `matchId`, `seed`, `copyEvents` (lịch bản sao), `copy` (mục 4.3).
2. Client chạy đồng hồ từ lúc game bắt đầu; phát lịch `copyEvents` theo `atMs` (bản sao tấn công/vấp); mỗi `onCorrect`/`onWrong` của người chơi gửi `POST /:id/event { atMs, correct }` (gom theo lô mỗi 1–2 giây cũng được).
3. Client hiển thị HP bằng `simulateRace` với cùng `seed` → khớp tuyệt đối với server.
4. `POST /:id/finish { endAtMs }` → server chạy lại `simulateRace` từ sự kiện đã nhận, **kết quả server là kết quả chính thức**, trả thưởng như mode `practice`.
5. Chống gian lận cơ bản: bỏ sự kiện có `atMs` giảm dần hoặc dày hơn 1 sự kiện / 300ms; `atMs` không vượt quá thời gian thực trôi qua trên server + 2 giây.

### 3.6. Cấu hình

Thêm vào `shared/game-config.js` (chỉ thêm khóa mới):

```js
export const MINIGAME_COPY = deepFreeze({
  CEFR_WEIGHT: { A1: 1, A2: 1.5, B1: 2.25, B2: 3.4, C1: 5, C2: 7.5 },
  SMOOTHING: 10,
  PRESSURE: 2,                 // GAMMA — độ áp lực
  P_MIN: 0.05, P_MAX: 0.95,
  SPEED_COUPLING: 1,
  NOISE: 0.3,
  SIM_RUNS: 300,
  RECENT_RUNS: 5,
  DEFAULTS: { /* theo gameId, mục 3.3 */ },
});
```

Mọi con số là mặc định để chạy thử. Sonny tự trải nghiệm và chỉnh. **Không tự cân bằng thêm.**

### 3.7. Script hiệu chỉnh

`server/scripts/minigame-copy-calibration.js`: với mỗi game và `r` = 0.5, 1, 1.5, 2, 3 → in `P_target`, `x`, `p_copy`, `t_copy`, và tỉ lệ thắng kiểm chứng bằng 3.000 lần mô phỏng mới.

---

## 4. Client

### 4.1. Chọn đối thủ

Trong `MiniGamePage.jsx`, khi bấm vào một game, mở **tấm chọn đối thủ** (bottom sheet, không cuộn trang chính; danh sách bạn cuộn trong tấm nếu dài):

- Dòng đầu: **Cowdi Jr.** (mặc định, như hiện tại).
- Các dòng tiếp: bạn bè đã kết bạn. Mỗi dòng: ảnh pet của bạn đó · **biệt danh + icon `friend_copy`** · nhãn sức (4.2).
- Chưa có bạn bè → chỉ có Cowdi Jr., kèm dòng nhỏ “Kết bạn để so tài với bản sao của bạn bè” dẫn tới `/friends`.
- Danh sách lấy từ `GET /api/minigame/opponents?gameId=…` (một request, trả sẵn nhãn sức cho từng bạn).

Lối vào khác: `FriendPetPage.jsx` thêm nút **“So tài trong Mini Games”** → `/mini-games?friend=:friendId`; trang Mini Games nhận tham số này và chọn sẵn bạn đó trong tấm chọn đối thủ. (Nút này **thay** nút thách đấu PvP cũ với người dùng thường; admin vẫn thấy nút PvP cũ gắn nhãn “Staff” theo Staff Gate.)

### 4.2. Nhãn sức (theo `P_target`)

| P_target | Nhãn | Câu gợi ý (hiện trên màn bắt đầu) |
|---|---|---|
| ≥ 0.65 | Dễ hơn bạn | “Bạn đang học nhiều hơn. Giữ phong độ nhé!” |
| 0.40 – 0.65 | Ngang sức | “Hai bạn học ngang nhau. Ván này 50/50!” |
| 0.20 – 0.40 | Giỏi hơn bạn | “Học thêm khoảng {n} bài để ngang sức.” |
| < 0.20 | Giỏi hơn nhiều | “Học thêm khoảng {n} bài rồi quay lại nhé!” |

`{n}` = số bài **ở trình độ hiện tại của bạn** cần học thêm để `r ≤ 1.1`, làm tròn lên. Đây là áp lực học chính của tính năng.

### 4.3. Trong ván chơi

- `MiniGameArena`: phía đối thủ thay `Cowdi Jr.` + `COWDI_JUNIOR_IMG` bằng **ảnh pet hiện tại của bạn bè** (`resolvePetImg(speciesId, evolution)`) + **biệt danh** + **icon `friend_copy`** (16px, ngay sau biệt danh).
- Pet bản sao có hiệu ứng nhẹ để phân biệt: viền nét đứt hoặc độ trong suốt 85%. Không làm tối hay đáng sợ.
- Bản sao tấn công: dùng lại hoạt ảnh `attack-opponent` / `damage-mine` hiện có. Bản sao vấp: hoạt ảnh lắc nhẹ + chữ nhỏ “Hụt!”.
- Chạm vào icon `friend_copy` → tooltip: *“Bản sao do Cowdi tạo từ việc học của {biệt danh}. {Biệt danh} không cần online.”*

### 4.4. Kết quả

- Thắng: **“Bạn đã vượt qua {biệt danh} [icon]!”**
- Thua: **“Chưa vượt qua {biệt danh} [icon]. Học thêm khoảng {n} bài rồi thử lại nhé!”** (nếu `P_target ≥ 0.4` thì bỏ vế “học thêm”, chỉ ghi “Thử lại nhé!”).
- Nút: “Thử lại”, “Chọn đối thủ khác”, “Học bài tiếp”.
- Phần thưởng hiển thị **đúng số server trả về**, không tự tính ở client (sửa luôn chỗ `MiniGameResultCard` đang tự tính `score * 6` cho cả hai mode).

### 4.5. Câu chữ (áp dụng cho toàn bộ Mini Games, cả mode Cowdi Jr.)

Thay các chữ hiện có: “CHIẾN THẮNG K.O!”, “BẠN ĐÃ BỊ HẠ GỤC!”, “hạ gục”, “lượt đấu”, “phục thù”, “HẠ GỤC ĐỐI THỦ!” bằng: “Hoàn thành xuất sắc!”, “Chưa vượt qua”, “vượt qua”, “lượt”, “thử lại”. Xưng **“bạn”**. Không dùng: đấu trường, thách đấu, trận đấu, hạ gục, PvP, xếp hạng, **bóng**.

---

## 5. Icon `friend_copy`

Thêm vào `ICONS` trong `src/components/Icon.jsx`, cùng phong cách kawaii (viền `INK`, nét `S`, highlight `Hi`). Ý nghĩa: pet đứng trước, phía sau là **một pet giống hệt bằng nét đứt** = bản sao; ngôi sao nhỏ = do Cowdi tạo ra.

```jsx
  friend_copy: (
    <>
      <path {...S} fill="#E4DDFB" strokeDasharray="2.6 2.4" d="M5 10.5c0-1.6 1-3 2.4-3.4L8 4.5l2.6 2.2h2.8L16 4.5l.6 2.6c1.4.4 2.4 1.8 2.4 3.4v5.5a5.5 5.5 0 0 1-5.5 5.5h-3A5.5 5.5 0 0 1 5 16z" />
      <path {...S} fill="#8FD0F2" d="M12 16c0-1.6 1-3 2.4-3.4L15 10l2.6 2.2h2.8L23 10l.6 2.6c1.4.4 2.4 1.8 2.4 3.4v5.5a5.5 5.5 0 0 1-5.5 5.5h-3A5.5 5.5 0 0 1 12 21.5z" />
      <circle cx="16.6" cy="18.6" r="1.3" fill={INK} />
      <circle cx="21.4" cy="18.6" r="1.3" fill={INK} />
      <path d="M17.8 21.6q1.2 1 2.4 0" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <Hi cx={14.6} cy={15.2} r={1.4} />
      <path fill="#F6D365" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" d="M26.5 4.5l.9 2 2.1.4-1.6 1.4.4 2.1-1.8-1.1-1.8 1.1.4-2.1-1.6-1.4 2.1-.4z" />
    </>
  ),
```

Component dùng chung `src/components/FriendCopyName.jsx`: `<FriendCopyName nickname="…" size={16} />` → biệt danh (cắt `…` nếu dài) + icon + `aria-label="{nickname}, bản sao"`. Dùng component này **ở mọi nơi** hiển thị bản sao (tấm chọn đối thủ, HUD, kết quả).

---

## 6. Riêng tư

`/api/minigame/opponents` và `start` chỉ trả về bạn bè: `friendId`, `nickname` (fallback “Ẩn danh”, **không** dùng `display_name` Google), `speciesId`, `evolution`, dữ liệu hiển thị pet, `label`, `lessonsToEven`. **Không trả** `display_name`, `avatar_url`, điểm học tập, số bài, tỉ lệ đúng, tốc độ của bạn bè.

---

## 7. Tiêu chí nghiệm thu

- [ ] Mini Games với Cowdi Jr. chạy như cũ cho người dùng thường, sau khi `/api/arena` đã khóa staff-only.
- [ ] Cả 6 game đều chọn được đối thủ là bạn bè; bạn bè offline vẫn chơi được.
- [ ] Không có chữ “Bóng”; mọi chỗ hiện bản sao đều có biệt danh + icon `friend_copy`.
- [ ] Bản sao tấn công theo nhịp của nó ngay cả khi người chơi đứng yên (tốc độ có ý nghĩa).
- [ ] HP trên client và kết quả server khớp nhau (cùng `simulateRace`, cùng seed).
- [ ] Script hiệu chỉnh: `r = 1` → tỉ lệ thắng 47–53%; `r = 2` → 17–23% (GAMMA = 2), cho cả 6 game.
- [ ] Bạn bè học thêm bài → `r` tăng → nhãn sức đổi, `{n}` đổi theo.
- [ ] Không phải bạn bè → `403 not_friends`; tự chọn chính mình → lỗi.
- [ ] Bạn bè không nhận thông báo/socket và không bị đổi dữ liệu; không cập nhật `arena_profiles` của ai.
- [ ] Thua không mất gì; thắng nhận thưởng như mode `practice`, chung trần ngày.
- [ ] API không lộ `display_name`, `avatar_url`, số liệu học của bạn bè.
- [ ] `battle-engine.test.js` pass; thêm test cho `simulateRace`, `computeCopyProfile`, kiểm tra quan hệ bạn bè, chống sự kiện giả.
- [ ] Không sửa `shared/battle-engine.js`, giá shop, `gacha-manager.js`.

## 8. Báo cáo khi xong

Danh sách file sửa/thêm; số mặc định `DEFAULTS` từng game và cách đo; output script hiệu chỉnh; thời gian `start` đo được; mọi chỗ còn phân vân (liệt kê, không tự quyết).
