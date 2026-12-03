# GEMINI — Safe Release: Khóa tính năng game cho Staff (Staff Gate)

> **Mục tiêu:** Cowdi phát hành ra công chúng như một **ứng dụng học tiếng Anh (EdTech)**. Mọi tính năng thi đấu người–người (Đấu trường, Duel, League, xếp hạng thắng/thua, mời đấu bạn bè) **vẫn giữ nguyên code và dữ liệu**, nhưng **chỉ tài khoản quản trị (`users.is_admin = 1`) mới thấy và dùng được**, để đội ngũ hoàn thiện trước khi tách thành app riêng (Cowdi Arena).
>
> Repo: `o0WhiteFox0o/cowdi-english` · Ngày: 2026-12-02

---

## 0. Phạm vi — ĐỌC KỸ

**LÀM:**
- Khóa toàn bộ tính năng game người–người sau quyền admin, **chặn ở server** (không chỉ ẩn UI).
- Ẩn mọi lối vào các tính năng đó với người dùng thường.
- Thay tên thật Google (`display_name`) bằng nickname/“Ẩn danh” ở mọi màn hình **người khác nhìn thấy**.

**KHÔNG LÀM (giữ nguyên tuyệt đối):**
- Không sửa công thức sát thương, `shared/battle-engine.js`, `shared/game-config.js`.
- Không sửa kinh tế: Sữa, Gem, giá gacha, tỉ lệ gacha, giá shop, điều kiện tiến hóa.
- Không xóa bảng, migration, route, component của arena/duel. Chỉ **khóa**.
- Không thêm chức năng nạp tiền.
- Không đổi màn boss trong bài học (`F06FogBoss`, các màn friendly/focus) — đó là PvE, giữ nguyên cho mọi người.

---

## 1. Danh sách tính năng bị khóa (Staff-only)

| Nhóm | Server | Client |
|---|---|---|
| Đấu trường / matchmaking | `app.use('/api/arena', …)` trong `server/index.js` → toàn bộ `server/routes/arena.js` | `/duel` → `DuelPage` |
| Duel cũ | `server/routes/api.js`: `POST /duel`, `GET /duel/open`, `GET /duel`, `GET /duel/:id`, `POST /duel/:id/join` | |
| League / xếp hạng thắng thua | `GET /api/rankings`, `GET /api/leaderboard` (api.js), `GET /api/arena/leaderboard` | `/leaderboard` → `LeaderboardPage` |
| Mời đấu bạn bè (realtime) | `server/realtime/matchmaking.js`, `server/realtime/friend-room.js`, các event duel trong `server/realtime/invites.js` | `FriendDuelInviteBanner` (App.jsx), nút thách đấu trong `FriendPetPage.jsx` (~dòng 206–211) |
| Lối vào | | `BookShell.jsx` (mục “Đấu trường Pet”, ~dòng 37 và 69), `HomePage.jsx` (link `/duel`, ~dòng 445), `navRoutes.js` |

> ⚠️ **Phụ thuộc:** `MiniGamePage.jsx` đang gọi `/api/arena/practice-status` và `/api/arena/match/*` (mode `practice`). **Không deploy** phần khóa `/api/arena` trước khi làm xong mục 1 của `GEMINI-MINIGAME-FRIEND-COPY.md` (chuyển Mini Games sang `/api/minigame`).

**KHÔNG khóa:** `/student-ranking` (xếp hạng học tập), `/friends`, bản đồ vị trí bạn bè, `/gacha`, `/shop`, `/collection`, `/mini-games`, mọi màn học.

> Trước khi sửa, `grep -rn "duel\|arena\|rankings\|leaderboard" src server` để bắt hết chỗ gọi API. Chỗ nào ngoài danh sách trên mà người dùng thường vẫn gọi (ví dụ Home gọi `/api/arena/profile`) thì xử lý theo mục 3.3 — **không được làm vỡ trang**.

---

## 2. Server

### 2.1. Một nguồn sự thật cho cờ tính năng

Tạo `shared/feature-flags.js`:

```js
// Tính năng game người–người: chỉ staff (is_admin) dùng được cho đến khi tách app Cowdi Arena.
export const STAFF_ONLY_FEATURES = Object.freeze({
  arena: true,       // đấu trường, matchmaking, duel, friend-room
  league: true,      // /api/rankings, /api/leaderboard, LeaderboardPage
});

export function canUseFeature(feature, user) {
  if (!STAFF_ONLY_FEATURES[feature]) return true;
  return Boolean(user?.is_admin || user?.isAdmin);
}
```

Đổi `true` → `false` sau này là mở cho mọi người, không phải sửa chỗ khác.

### 2.2. Middleware

Trong `server/middleware/auth.js`, thêm (dùng lại `createRequireAdmin` — đã đọc lại `is_admin` từ DB, tránh JWT cũ):

```js
import { STAFF_ONLY_FEATURES } from '../../shared/feature-flags.js';

// Trả về mảng middleware để dùng: router.get('/x', ...requireFeature('arena'), handler)
export function requireFeature(feature) {
  if (!STAFF_ONLY_FEATURES[feature]) return [requireAuth];
  return [requireAuth, createRequireAdmin(pool, { feature })];
}
```

Khi bị chặn, trả **403** với body thống nhất:

```json
{ "error": "feature_locked", "feature": "arena", "message": "Tính năng đang được hoàn thiện." }
```

→ Thêm tham số thứ hai tùy chọn `{ feature }` cho `createRequireAdmin(db, opts)`: khi có `feature`, nhánh 403 trả body trên; khi không có, giữ nguyên body cũ. `requireAdmin` (dùng cho `/api/admin`) không đổi hành vi.

### 2.3. Gắn middleware

- `server/index.js`: chèn `...requireFeature('arena')` **trước** `arenaRouter` trong `app.use('/api/arena', …)`. Giữ middleware log `[arena-err]` hiện có.
- `server/routes/api.js`: gắn `requireFeature('arena')` cho 5 route `/duel*`; gắn `requireFeature('league')` cho `GET /rankings` và `GET /leaderboard` (hai route này hiện **không có** `requireAuth` → giờ phải có).
- `server/jobs/arena-cleanup.js`, `refundOrphanedFriendRoomTickets`, `ensureArenaMatchSchema`: **giữ chạy** như cũ.

### 2.4. Realtime (Socket.IO)

Trong `server/realtime/index.js`, sau khi xác thực JWT ở handshake, **đọc `is_admin` từ DB** (không tin JWT) và lưu `socket.data.isAdmin`.

- `registerMatchmaking` và `registerFriendRoom`: chỉ đăng ký handler cho socket có `socket.data.isAdmin === true`. Socket thường gửi event này → trả ack `{ error: 'feature_locked' }`, không xử lý.
- `invites.js`: các hàm `emitInviteNew` / `emitInviteClosed` là lời mời **đấu**. Chỉ phát tới người nhận nếu người nhận là admin; tạo lời mời đã bị chặn ở REST (`/api/arena/friend-room`) nên phía này chỉ là lớp phòng thủ thứ hai.
- `presence` giữ nguyên cho mọi người.

---

## 3. Client

### 3.1. Hook quyền

Dùng `isAdmin` sẵn có từ `useAuth()`. Thêm `src/hooks/useFeature.js`:

```js
import { useAuth } from './useAuth';
import { canUseFeature } from '../../shared/feature-flags';
export function useFeature(feature) {
  const { user, isAdmin } = useAuth();
  return canUseFeature(feature, { ...user, isAdmin });
}
```

### 3.2. Route

Tạo `src/components/RequireFeature.jsx`:
- Người dùng thường → `<Navigate to="/" replace />` (không hiện trang 403, không nhắc tới “đấu trường”).
- Admin → render children, kèm một dải nhỏ trên cùng: **“STAFF ONLY · Đang hoàn thiện — người dùng thường không thấy trang này”** (màu cảnh báo, không che nội dung).

`src/App.jsx`:
```jsx
<Route path="/duel" element={<RequireFeature feature="arena"><DuelPage /></RequireFeature>} />
<Route path="/leaderboard" element={<RequireFeature feature="league"><LeaderboardPage /></RequireFeature>} />
```
`<FriendDuelInviteBanner />` chỉ render khi `useFeature('arena')`.

### 3.3. Ẩn lối vào

- `BookShell.jsx`: lọc bỏ mục `/duel` (cả hai danh sách ~dòng 37 và 69) khi `!useFeature('arena')`. Admin vẫn thấy, thêm nhãn nhỏ “Staff”.
- Nếu có mục menu trỏ `/leaderboard`, xử lý tương tự với `league`.
- `HomePage.jsx`: ẩn thẻ gợi ý link `/duel`. Không để lại khoảng trống — lưới tự co.
- `FriendPetPage.jsx`: với người dùng thường, ẩn nút thách đấu PvP cũ; nút “So tài trong Mini Games” sẽ được thêm theo `GEMINI-MINIGAME-FRIEND-COPY.md`. Admin vẫn thấy nút PvP cũ, gắn nhãn “Staff”.
- Mọi `authFetch` tới API bị khóa mà người dùng thường vẫn có thể gọi: bắt `403` + `error === 'feature_locked'` → **im lặng bỏ qua** (không toast lỗi, không vỡ layout).

### 3.4. Gacha và vật phẩm liên quan đấu trường

Không đổi tỉ lệ, không đổi pool. `GachaPage.jsx` (~dòng 54) đang hiển thị phần thưởng `arena_ticket` là “Vé đấu”:
- Người dùng thường nhận vé vẫn được cộng vào tài khoản như cũ (giữ dữ liệu cho tương lai).
- Đổi nhãn hiển thị cho người dùng thường thành **“Vé đấu (sắp mở)”**. Admin giữ nhãn cũ.

---

## 4. Riêng tư: không lộ tên thật trên màn hình người khác thấy

Người dùng đa số là trẻ em; `display_name` lấy từ Google là tên thật.

Ở mọi API trả dữ liệu **về người khác** (không phải chính mình), fallback tên phải là:
```
nickname (users/user_progress) → nickname trong pet_data → 'Ẩn danh'
```
**Bỏ `display_name` khỏi chuỗi fallback.** Các chỗ đã thấy:
- `server/routes/api.js`: `/leaderboard` (~781), các query duel dùng `COALESCE(p.nickname, u.display_name, 'Ẩn danh')` (~1038, 1078, 1080, 1105), `/rankings` (~1416), `/student-rankings` (~1493), `opponentName` (~1370).
- `server/utils/friends-manager.js`: nơi trả `displayName` cho **bạn bè** (~dòng 78–135) → không gửi `display_name` sang client của người khác.
- Không trả `avatar_url` (ảnh Google) của người khác ra bất kỳ API công khai/bạn bè nào; dùng avatar pet.

API `/me`/tài khoản của **chính người dùng** vẫn được trả `display_name`, `avatar_url`.

`grep -rn "display_name\|avatar_url" server` để bắt hết, ghi lại danh sách đã sửa vào PR.

---

## 5. Câu chữ hiển thị, SEO và sitemap (bắt buộc)

Nghị định 147/2024 cấm quảng cáo game khi chưa có giấy phép/xác nhận phát hành. Hiện mô tả công khai của Cowdi đang quảng cáo PvP, nên phải sửa **cùng đợt deploy**.

| File | Hiện tại | Sửa thành |
|---|---|---|
| `index.html` `<title>` (dòng ~8) | “Cowdi — Nuôi pet, học tiếng Anh, đấu bạn bè 🐮” | “Cowdi — Học tiếng Anh cùng thú cưng 🐮” |
| `index.html` `meta description` (~9) | “…qua game nuôi pet… Duel bạn bè, leo bảng xếp hạng…” | “Học tiếng Anh mỗi ngày 5 phút cùng thú cưng Cowdi. Luyện IELTS/TOEIC, pet lớn lên theo việc học. Vào nhận trứng miễn phí!” |
| `index.html` `og:description` (~28) | “…Duel bạn bè, leo bảng xếp hạng, luyện IELTS/TOEIC qua game…” | “Pet ảo lớn lên theo việc học của bạn. Luyện IELTS/TOEIC mỗi ngày. Vào nhận trứng miễn phí!” |
| `index.html` `twitter:description` (~35) | “…Duel bạn bè, leo top.” | “Học 5 phút mỗi ngày, pet tiến hóa cùng bạn.” |
| `src/data/seo-config.js` trang chủ (~18–22) | title/description như trên; keywords có “game học tiếng anh”, “vừa chơi vừa học”, “game học từ vựng ielts” | Title/description như trên; bỏ các keyword chứa “game”, “chơi”, “duel”, “pvp”, “battle”, “xếp hạng” |
| `src/data/seo-config.js` `/duel` (~112–117), `/leaderboard` (~104–108) | “Thách đấu từ vựng với bạn bè real-time…”, “pvp tiếng anh”… | **Xóa** 2 mục này |
| `src/data/seo-config.js` mục khác (~40…) | keyword “game học từ vựng ielts” | Bỏ keyword đó |
| `public/sitemap.xml` (~50, ~57) | `/duel`, `/leaderboard` | **Xóa** 2 URL này. Giữ `/mini-games` |
| `public/robots.txt` | — | Thêm `Disallow: /duel` và `Disallow: /leaderboard` |
| PWA manifest (nếu có `name`/`description` trong `vite.config*.js`) | — | Không chứa “game”, “đấu”, “PvP” |

Chữ trong app với người dùng thường: không dùng “đấu trường”, “thách đấu”, “trận đấu”, “hạ gục”, “PvP”, “xếp hạng thắng thua”. Phần chữ trong Mini Games xử lý theo `GEMINI-MINIGAME-FRIEND-COPY.md` mục 4.5. Tên các màn chơi trong bài học (Bò hứng chữ, boss sương mù…) giữ nguyên.

Grep kiểm tra sau khi sửa (ngoài thư mục admin/staff, không còn kết quả hiển thị cho người dùng thường):

```
grep -rniE "đấu bạn|duel bạn|pvp|leo top|leo bảng|thách đấu|hạ gục|real-time" index.html src/data public
```

## 6. Tiêu chí nghiệm thu

**Người dùng thường (is_admin = 0):**
- [ ] Không thấy mục “Đấu trường Pet”, Leaderboard league, thẻ Duel ở Home, nút thách đấu ở trang pet bạn bè, banner mời đấu.
- [ ] Gõ thẳng `/duel` hoặc `/leaderboard` → về `/`.
- [ ] `curl` có token thường tới `/api/arena/profile`, `/api/arena/matchmake`, `/api/duel`, `/api/rankings`, `/api/leaderboard` → `403 feature_locked`.
- [ ] Gọi `/api/rankings` hoặc `/api/leaderboard` không token → `401`.
- [ ] Socket thường emit event matchmaking/friend-room → ack `feature_locked`, server không tạo phòng.
- [ ] Mini Games với Cowdi Jr. chạy bình thường (qua `/api/minigame`). Học bài, boss, gacha, shop, bạn bè, xếp hạng học tập chạy bình thường, console không lỗi.
- [ ] Không màn hình nào của người khác hiện tên Google hoặc ảnh Google.
- [ ] `index.html`, `seo-config.js`, `sitemap.xml` không còn quảng cáo Duel/PvP/xếp hạng; lệnh grep ở mục 5 sạch.

**Admin (is_admin = 1):**
- [ ] Thấy và dùng đầy đủ Đấu trường, Duel, League, mời đấu như trước, có dải/nhãn “STAFF ONLY”.
- [ ] Hai admin đấu với nhau qua matchmaking và friend-room được.

**Không hồi quy:**
- [ ] `shared/battle-engine.test.js`, `shared/pets-data.test.js`, test server hiện có đều pass.
- [ ] Không thay đổi file nào trong: `shared/battle-engine.js`, `shared/game-config.js`, `server/utils/gacha-manager.js` (trừ khi chỉ đọc), giá shop.
- [ ] Thêm test: `requireFeature` trả 403 cho user thường, cho qua với admin; realtime từ chối matchmaking với user thường.

---

## 7. Báo cáo khi xong

Trả về: danh sách file đã sửa, danh sách route/event đã khóa, danh sách chỗ đã bỏ `display_name`, và bất kỳ chỗ nào **người dùng thường vẫn chạm tới arena** mà Gemini không chắc nên xử lý thế nào (liệt kê, không tự quyết).
