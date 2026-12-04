# Hướng dẫn Truy cập & Chỉnh sửa Tường lửa (aaPanel Nginx Free Firewall / WAF)

- **Mã tài liệu:** GDE-AAPANEL-FIREWALL-NGINX-WAF-v1.0
- **Cập nhật lần cuối:** 01/12/2026
- **Phạm vi:** Server production `cowdi.net` trên **aaPanel** (Nginx 1.19.x + Nginx Free Firewall 5.0)

---

## 1. Khi nào cần xem tài liệu này?

- Khi **2 máy trở lên dùng chung 1 mạng Wi-Fi / IP** (ví dụ: test 2 máy tại nhà, anh em học chung, hoặc lớp học dùng chung Wi-Fi) vào **Đấu trường** bị tường lửa chặn (lỗi `444`, `403`, `ERR_HTTP2_PROTOCOL_ERROR`, hoặc báo lỗi server Đấu trường).
- Khi trình duyệt báo lỗi WebSocket ở Console:
  `WebSocket connection to 'wss://cowdi.net/socket.io/?EIO=4&transport=websocket' failed: Error during WebSocket handshake: Unexpected response code: 200`

### Nguyên nhân
- Mặc định **Nginx Free Firewall** trên aaPanel giới hạn **CC defense** ở mức **120 request / 60 giây / IP**. Khi nhiều thiết bị chung 1 IP cùng mở Đấu trường, tổng request vượt 120 nên WAF tự động khóa IP trong 300 giây.
- Nếu cấu hình Nginx thiếu `location ^~ /socket.io/`, kết nối WebSocket rơi vào `index.html` (trả về mã `200` thay vì `101 Switching Protocols`).

---

## 2. Cách truy cập Tường lửa (Nginx Free Firewall) trên aaPanel

1. Đăng nhập vào **aaPanel**.
2. Ở menu bên trái, chọn **App Store** ➔ bấm tab **Installed**.
3. Cuộn xuống dòng cuối cùng tìm **`Nginx free firewall 5.0`** (hoặc bấm nhanh dòng **`Nginx free firewall`** ở thanh *Recently used* phía trên).
4. Bấm nút **`Setting`** (màu xanh lá ở cột **Operate** bên phải).

> **Lưu ý tránh bấm nhầm:** Không bấm `Setting` ở dòng đầu tiên `Nginx 1.19.8` — đó là phần quản lý tiến trình Nginx (Start/Restart/Reload), không phải tường lửa WAF.

---

## 3. Các bước chỉnh sửa trong Nginx Free Firewall

### Bước 1: Nâng ngưỡng CC Defense lên `600`

1. **Chỉnh ở tab `Global` (làm mặc định cho các site mới sau này):**
   - Chọn tab **`Global`** (cột bên trái cửa sổ Nginx free firewall).
   - Tại dòng đầu tiên **`CC defense`** (Response `444`) ➔ bấm **`Initial rule`** (màu xanh lá).
   - Điền thông số:
     - **Cycle:** `60` Sec
     - **Frequency:** `600` Times *(nếu sau này cả lớp học 20–30 máy dùng chung 1 Wi-Fi có thể nâng lên `1500`–`2000`)*
     - **Block time:** `300` Sec *(có thể giảm xuống `60` Sec để đỡ chờ lâu nếu lỡ dính)*
   - Bấm **`Apply`**.

2. **BẮT BUỘC chỉnh riêng cho site `cowdi.net`:**
   > ⚠️ **Quan trọng:** Thiết lập `Initial rule` ở tab Global **chỉ áp dụng cho site tạo mới, KHÔNG tự áp dụng cho site đã có sẵn** (`cowdi.net`).
   - Bấm sang tab **`Site`** (cột bên trái).
   - Tìm dòng **`cowdi.net`** ➔ bấm **`Set`** (ở cột bên phải).
   - Tại dòng đầu tiên **`CC defense`** ➔ bấm **`Set`** ➔ đổi **Frequency** từ `120` thành **`600`** ➔ bấm **`Apply`**.
   - Kiểm tra dòng mô tả hiện: *"60 seconds, requesting the same URI to accumulate more than **600** times, block IP 300 seconds"* là thành công.

---

### Bước 2: Thêm URL Whitelist cho Đấu trường & Socket.IO

> Nếu không thấy tab **`Global`** ở cột bên trái, hãy **cuộn cửa sổ Nginx free firewall lên trên cùng**.

1. Chọn tab **`Global`** (cột bên trái).
2. Nhìn dòng cuối cùng **`URL whitelist`** ➔ bấm **`Set`** (màu xanh lá bên phải).
3. Trong popup **`Manage URL whitelist`**, lần lượt nhập và bấm **`Add`** cho 2 đường dẫn sau:

```text
^/socket\.io/
^/api/arena/
```

4. Kiểm tra cả 2 dòng đã hiện trong danh sách và có thông báo **Added successfully!**.

*(Thứ tự ưu tiên của WAF là `URL whitelist > ... > CC defense`, nên các kết nối Đấu trường và WebSocket sẽ đi qua trực tiếp, không bị CC defense cắt `444`.)*

---

### Bước 3: Kiểm tra và gỡ khóa IP (nếu đang bị chặn)

1. Bấm sang tab **`Blockade`** (cột bên trái).
2. Nếu thấy IP mạng đang nằm trong danh sách bị chặn ➔ bấm **Unblock** (hoặc nút xanh **`Unblock all`** ở trên cùng).
3. Nếu hiển thị **`Current data is empty`** là không có IP nào bị khóa.

---

## 4. Kiểm tra cấu hình Nginx cho WebSocket (`/socket.io/`)

Nếu gặp lỗi WebSocket trả mã `200`, vào **aaPanel ➔ Website ➔ `cowdi.net` ➔ Config** và đảm bảo có đủ 3 block sau (đặt **trước** `location /`):

```nginx
    # WebSocket + Socket.IO cho Đấu trường realtime
    location ^~ /socket.io/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 75s;
        proxy_send_timeout 75s;
        proxy_buffering off;
    }

    # Dùng ^~ để ảnh từ /api/pet-motion/... và /api/media/... không bị regex ảnh tĩnh chặn
    location ^~ /api/ {
        client_max_body_size 10m;
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Ảnh upload trong server/storage/cosmetics
    location ^~ /storage/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
```

Sau đó bấm **`Save`** (aaPanel tự reload Nginx).

---

## 5. Ghi chú vận hành & Bảo mật

- **Nâng CC lên 600 có ảnh hưởng gì không?**
  - **Không.** 600 lần / 60 giây tương đương 10 request/giây trên cùng 1 URL cho mỗi IP — rất nhẹ với Nginx/Node.js, đủ thoải mái cho nhiều máy chung 1 Wi-Fi.
  - Tool spam/CC thật thường bắn hàng trăm–nghìn request/giây nên vẫn bị chặn bình thường; các bộ lọc `GET-URL`, `POST`, `UA`, `Scanner` vẫn bật nguyên vẹn.
  - Ở backend Node.js đã có sẵn **rate-limit theo từng tài khoản** cho Socket.IO (tối đa 10 sự kiện/giây).
- **Có cần khởi động lại server (VPS) không?**
  - **Không cần reboot VPS.** Chỉnh trong `Nginx free firewall` có hiệu lực ngay sau khi bấm `Apply` / `Add` (có thể bấm **Reload** trong `Nginx 1.19.8` nếu muốn chắc chắn).
  - Chỉ cần **Restart** dự án Node (aaPanel ➔ **Node** ➔ **Restart** hoặc `pm2 restart all`) khi vừa giải nén code mới từ `deploy.zip`.
