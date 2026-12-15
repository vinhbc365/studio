# VINHSTACK Video Studio — Ứng dụng đăng video đa nền tảng

Ứng dụng web chuyên dụng để **tải video một lần** và **đăng chéo độc lập** lên **Facebook Reels (Page)**, **YouTube (Video & Shorts)** và **TikTok (Direct Post & Bản nháp Inbox)** thông qua các API chính thức.

- **Giao diện trực quan tại `/`:** Chia thành 3 khu vực rõ ràng — **Đăng video**, **Hàng đợi**, và **Kết nối**; hỗ trợ chế độ tối/sáng, xem trước khung hình (9:16 dọc / 16:9 ngang), tùy chỉnh tiêu đề/caption/lịch hẹn riêng cho từng nền tảng.
- **Bảo mật & Backend Node.js:** Bảo vệ truy cập bằng phiên quản trị `HttpOnly`, CSRF (`X-CSRF-Token`), giới hạn tần suất đăng nhập, mã hóa OAuth token phía máy chủ bằng **AES-256-GCM**, lưu trữ video riêng tư có kiểm tra chữ ký tệp (magic bytes) và tự động dọn tệp tạm.
- **Trung thực trạng thái:** Không giả lập đăng thành công khi thiếu biến môi trường OAuth hoặc chưa kết nối tài khoản. Khi mở trên hosting tĩnh (như GitHub Pages, không có `/api/*`), giao diện tự động chuyển sang **Chế độ xem tĩnh** (chỉ cho xem trước tệp cục bộ trên trình duyệt và thông báo rõ cần Backend Node.js để đăng thật).

---

## Công nghệ sử dụng

- **Frontend:** HTML5 ngữ nghĩa (`index.html`), CSS thuần (`src/styles/app.css`), JavaScript ES Modules thuần (`src/app.js`), đóng gói bằng **Vite 6**.
- **Backend API:** **Node.js 22** (`node:sqlite`, `node:crypto`, `fetch` chuẩn), **Express 4**, **Multer 2**, **dotenv**.
- **Cơ sở dữ liệu:** **SQLite** cục bộ (`data/app.db`) lưu phiên quản trị, trạng thái OAuth/PKCE, token đã mã hóa, metadata video và từng tác vụ đăng (`publish_jobs`).
- **Lưu trữ video & hàng đợi:** Kho tệp riêng tư cục bộ (`storage/videos/`, nằm ngoài thư mục công khai) + bộ dọn tệp tạm theo `VIDEO_RETENTION_HOURS`; hàng đợi tác vụ nền độc lập cho từng nền tảng (`server/jobs/publishWorker.js`).

---

## Yêu cầu môi trường

- **Node.js `>= 22.5`** (sử dụng `node:sqlite` tích hợp sẵn).
- **npm** đi kèm Node.js.

---

## Cài đặt và chạy dự án

### 1. Cài đặt phụ thuộc

```bash
npm install
```

### 2. Tạo tệp `.env` và thiết lập bảo mật

```bash
cp .env.example .env
```

Tạo mật khẩu quản trị dạng hash (`scrypt`) và khóa mã hóa OAuth token (`AES-256-GCM`, 64 ký tự hex):

```bash
npm run hash-password
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Điền `ADMIN_PASSWORD_HASH` và `TOKEN_ENCRYPTION_KEY` vào `.env`.

> Không commit `.env`, `data/` hoặc `storage/` lên Git (đã khai báo trong `.gitignore`).

### 3. Chạy phát triển cục bộ (Frontend + Backend API)

```bash
npm run dev
```

Mở `http://localhost:5173/` (Vite tự động proxy `/api/*` tới Express API ở cổng `8787`).

Lệnh tách riêng nếu cần debug:
- `npm run dev:api` — chỉ chạy máy chủ Express (`node --watch server/index.js`).
- `npm run dev:web` — chỉ chạy Vite dev server.

### 4. Build và chạy bản sản xuất (Production)

```bash
npm run build     # Tạo gói tĩnh dist/
npm start         # Chạy máy chủ Express phục vụ cả giao diện dist/ tại / và toàn bộ /api/*
```

Để chỉ xem trước gói giao diện tĩnh (không có backend API): `npm run preview`.

---

## Cấu trúc thư mục chính

```text
.
├── index.html                        # Điểm vào chính của VINHSTACK Video Studio (/)
├── public/favicon.svg                # Biểu tượng favicon SVG
├── src/
│   ├── app.js                        # Toàn bộ giao diện 3 tab (Đăng video, Hàng đợi, Kết nối) & đăng nhập
│   ├── styles/app.css                # Giao diện tối/sáng thực dụng, responsive
│   └── utils/validators.js           # Thoát HTML an toàn và hàm kiểm tra dữ liệu
├── server/
│   ├── index.js                      # Express API, OAuth callbacks, upload & Range video stream, phục vụ dist/
│   ├── config.js                     # Đọc biến môi trường & kiểm tra trạng thái cấu hình từng nền tảng
│   ├── db.js                         # Khởi tạo schema SQLite (node:sqlite)
│   ├── dev.js                        # Chạy song song API + Vite cho `npm run dev`
│   ├── lib/crypto.js                 # scrypt password hash, AES-256-GCM token encryption, PKCE
│   ├── middleware/auth.js            # Session cookie HttpOnly, CSRF, rate limit đăng nhập
│   ├── storage/index.js              # LocalStorageAdapter riêng tư, kiểm tra magic bytes MP4/MOV/WebM, guard S3
│   ├── connectors/
│   │   ├── errors.js                 # Phân loại lỗi chuẩn (video, quyền, token, quota, app_review...)
│   │   ├── facebook.js               # Meta Graph API — Page Video Reels (OAuth + 3-phase upload)
│   │   ├── youtube.js                # Google OAuth 2.0 + YouTube Data API v3 (Resumable upload)
│   │   └── tiktok.js                 # TikTok OAuth v2 PKCE + Content Posting API (Direct Post & Inbox Draft)
│   ├── jobs/publishWorker.js         # Hàng đợi tác vụ nền độc lập, chống trùng khi thử lại, dọn tệp tạm
│   └── scripts/hash-password.js      # CLI tạo ADMIN_PASSWORD_HASH
├── .env.example                      # Mẫu biến môi trường (không chứa khóa thật)
├── vite.config.js                    # Cấu hình Vite & proxy /api
└── package.json                      # Scripts và dependencies
```

---

## Cấu hình OAuth & API cho từng nền tảng

Tất cả OAuth callback đều xử lý ở backend theo `APP_BASE_URL` trong `.env` (khi chạy local: `http://localhost:5173`; khi triển khai thật bắt buộc dùng `https://<ten-mien-cua-ban>`).

### 1. Facebook Reels (Facebook Page — Meta Graph API)

- **Tài liệu:** [Facebook Page Reels API](https://developers.facebook.com/docs/graph-api/reference/page/video_reels/)
- **Phạm vi hỗ trợ:** Chỉ đăng Reels lên **Facebook Page** mà bạn quản trị (API chính thức không hỗ trợ trang cá nhân).
- **Redirect URI:** `<APP_BASE_URL>/api/oauth/facebook/callback`
- **Biến `.env`:** `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_VERSION` (mặc định `v25.0`), `META_APP_APPROVED`.
- **Quyền tối thiểu:** `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`.
- **Lên lịch:** Hỗ trợ `video_state=SCHEDULED` với thời điểm cách hiện tại từ 10 phút đến 75 ngày.
- **Duyệt ứng dụng:** Cần hoàn tất **Meta App Review** và chuyển ứng dụng sang chế độ *Live* để đăng công khai ổn định (`META_APP_APPROVED=true`).

### 2. YouTube (YouTube Data API v3)

- **Tài liệu:** [YouTube Data API — videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert)
- **Redirect URI:** `<APP_BASE_URL>/api/oauth/youtube/callback`
- **Biến `.env`:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `YOUTUBE_APP_VERIFIED`.
- **Quyền tối thiểu:** `youtube.upload`, `youtube.readonly`.
- **Shorts & Lên lịch:** Video dọc đạt chuẩn thời lượng sẽ được YouTube tự nhận diện là Shorts (không tạo endpoint Shorts giả). Hỗ trợ hẹn giờ đăng qua `status.publishAt` (tự động đặt `privacyStatus=private` cho đến giờ xuất bản).
- **Quota & Kiểm duyệt:** Quota mặc định 10.000 đơn vị/ngày (~1.600 đơn vị/video). Dự án Google chưa qua **YouTube API Compliance Audit** sẽ bị giới hạn video ở chế độ `private` cho đến khi được duyệt (`YOUTUBE_APP_VERIFIED=true`).

### 3. TikTok (Content Posting API v2)

- **Tài liệu:** [TikTok Content Posting API](https://developers.tiktok.com/docs/en/content-posting-api-get-started) & [TikTok FAQ](https://developers.tiktok.com/docs/en/getting-started-faq)
- **Redirect URI:** `<APP_BASE_URL>/api/oauth/tiktok/callback`
- **Biến `.env`:** `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_SCOPES`, `TIKTOK_APP_AUDITED`.
- **Quyền tối thiểu:** `user.info.basic`, `video.publish`, `video.upload`.
- **Giới hạn ứng dụng chưa qua Audit:** Theo quy định chính thức của TikTok, ứng dụng chưa qua Audit chỉ được phép gọi Direct Post ở chế độ riêng tư **`SELF_ONLY`** (tối đa 5 người dùng/24 giờ trên tài khoản riêng tư). Đây là giới hạn chính sách API, không phải lỗi thao tác. Khi chưa qua Audit, hãy dùng chế độ **Gửi bản nháp vào Hộp thư TikTok (Inbox Draft)** trong giao diện để mở ứng dụng TikTok và bấm đăng công khai thủ công. Chỉ đặt `TIKTOK_APP_AUDITED=true` sau khi vượt qua TikTok Direct Post Audit.
- **Lên lịch:** TikTok Content Posting API hiện **không hỗ trợ lên lịch qua API**.

---

## Triển khai thật (Database, Storage & Hosting)

- **Hosting tĩnh (GitHub Pages):** Chỉ hiển thị giao diện ở **Chế độ xem tĩnh** (xem trước video cục bộ trên trình duyệt). Để đăng nhập quản trị, kết nối OAuth và đăng video thật, cần triển khai lên máy chủ chạy **Node.js 22+** có HTTPS (VPS + Nginx/Caddy, Docker, Render, Railway hoặc Fly.io) với lệnh `npm run build && npm start`.
- **Lưu trữ video riêng tư:** Mặc định `STORAGE_DRIVER=local` lưu tệp trong `./storage/videos` (ngoài thư mục công khai) và tự xóa sau `VIDEO_RETENTION_HOURS` giờ khi không còn tác vụ đang chạy. Khi chuyển sang môi trường đám mây không có ổ đĩa bền vững, cấu hình bucket **private** trên S3 / Cloudflare R2 / MinIO (không bật public) và tích hợp `@aws-sdk/client-s3` vào `server/storage/index.js`.
- **Cơ sở dữ liệu:** Mặc định SQLite (`data/app.db`) phù hợp máy chủ đơn có volume bền vững; khi mở rộng đa instance có thể chuyển `server/db.js` sang PostgreSQL và tách `server/jobs/publishWorker.js` sang Redis/BullMQ.
