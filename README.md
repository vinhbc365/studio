# Website Portfolio Cá Nhân & Quản Trị Đăng Video Đa Nền Tảng — VINHSTACK

Dự án gồm hai phần tách biệt rõ ràng:

1. **Trang Portfolio công khai (`/`):** Website giới thiệu cá nhân dạng một trang (single-page) bằng tiếng Việt cho **VINHSTACK — DevOps Engineer**, thiết kế tinh gọn, hỗ trợ chế độ tối/sáng, tối ưu bàn phím và `prefers-reduced-motion`, không chứa liên kết công khai tới trang quản trị.
2. **Khu vực Quản trị đăng video riêng tư (`/admin`):** Ứng dụng web kèm backend Node.js/Express được bảo vệ bằng đăng nhập phiên máy chủ, CSRF và giới hạn tần suất đăng nhập, cho phép **tải video một lần** và **đăng chéo độc lập** lên **Facebook Reels (Page)**, **YouTube** và **TikTok** thông qua các API chính thức.

> **Trạng thái hiện tại:** Toàn bộ mã nguồn frontend, backend, cơ sở dữ liệu SQLite cục bộ, kho lưu trữ video riêng tư cục bộ, hàng đợi xử lý nền và 3 connector API chính thức đã hoàn thiện. Tuy nhiên, các tích hợp OAuth/API **chưa hoạt động** cho đến khi bạn tự đăng ký ứng dụng nhà phát triển (Meta, Google, TikTok), điền biến môi trường thật vào tệp `.env` và hoàn tất quá trình kiểm duyệt (App Review / Audit) của từng nền tảng. Hệ thống sẽ báo rõ trạng thái **Chưa sẵn sàng / Chưa cấu hình** thay vì giả lập đăng thành công.

---

## Công nghệ sử dụng

- **Frontend:** HTML5 ngữ nghĩa, CSS thuần (Vanilla CSS), JavaScript ES Modules thuần, đóng gói đa trang (`/` và `/admin`) bằng **Vite 6**.
- **Backend API:** **Node.js 22** (`node:sqlite`, `node:crypto`, `fetch` chuẩn), **Express 4**, **Multer 2** (nhận tệp video multipart), **dotenv**.
- **Cơ sở dữ liệu:** **SQLite** cục bộ (`data/app.db`) qua module `node:sqlite` tích hợp sẵn trong Node.js 22 (lưu phiên quản trị, trạng thái OAuth/PKCE, token đã mã hóa AES-256-GCM, metadata video và trạng thái từng tác vụ đăng).
- **Lưu trữ video & hàng đợi:** Adapter lưu trữ riêng tư cục bộ (`storage/videos/`, nằm ngoài thư mục công khai) kèm bộ dọn tệp tạm theo `VIDEO_RETENTION_HOURS`; hàng đợi tác vụ nền độc lập cho từng nền tảng trong `server/jobs/publishWorker.js`.

---

## Yêu cầu môi trường

- **Node.js `>= 22.5`** (dự án sử dụng module `node:sqlite` tích hợp sẵn; đã kiểm tra trên Node.js `v22.23.5`).
- **npm** đi kèm Node.js.

---

## Cài đặt, cấu hình và chạy dự án

### 1. Cài đặt phụ thuộc

```bash
npm install
```

### 2. Tạo tệp `.env` và cấu hình bảo mật quản trị

Sao chép `.env.example` thành `.env`:

```bash
cp .env.example .env
```

Tạo mật khẩu quản trị dạng hash (`scrypt`) và khóa mã hóa token OAuth (`AES-256-GCM`, 64 ký tự hex):

```bash
npm run hash-password
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Điền hai giá trị nhận được vào `.env`:
- `ADMIN_PASSWORD_HASH=scrypt:...` (hoặc tạm đặt `ADMIN_PASSWORD=...` chỉ khi chạy phát triển cục bộ).
- `TOKEN_ENCRYPTION_KEY=<64 ký tự hex>`.

> Không commit tệp `.env`, thư mục `data/` hoặc `storage/` lên Git (đã được khai báo trong `.gitignore`).

### 3. Chạy trên máy cá nhân (Local Dev)

Chạy đồng thời máy chủ Backend API (`http://127.0.0.1:8787`) và Vite Dev Server (`http://localhost:5173`, tự proxy `/api/*` sang backend):

```bash
npm run dev
```

- Trang portfolio công khai: `http://localhost:5173/`
- Trang quản trị đăng video: `http://localhost:5173/admin/`

Hoặc chạy tách riêng từng tiến trình nếu cần debug:

```bash
npm run dev:api   # Chỉ chạy Express API với node --watch
npm run dev:web   # Chỉ chạy Vite dev server
```

### 4. Build và chạy bản sản xuất (Production)

```bash
npm run build     # Tạo gói tĩnh dist/ cho cả / và /admin/
npm start         # Chạy Express phục vụ cả giao diện dist/ lẫn /api/* tại cổng PORT (mặc định 8787)
```

> Lưu ý triển khai:
> - **GitHub Pages** chỉ lưu trữ được trang tĩnh (phần portfolio `/` vẫn hoạt động bình thường); khu vực `/admin` cần máy chủ Node.js chạy thật (`npm start`) cùng ổ đĩa bền vững (hoặc cơ sở dữ liệu + Object Storage riêng tư) trên VPS, Docker, Render, Railway, Fly.io hoặc Cloud Run.
> - Để xem trước nhanh gói tĩnh frontend (không gồm backend `/api`): `npm run preview`.

---

## Cấu trúc thư mục chính

```text
.
├── index.html                        # Trang portfolio công khai (/)
├── admin/
│   └── index.html                    # Trang quản trị đăng video (/admin/, noindex)
├── public/
│   └── favicon.svg                   # Favicon SVG tối giản
├── src/
│   ├── main.js                       # Logic render portfolio công khai
│   ├── data/portfolio.js             # Cấu hình tập trung toàn bộ nội dung portfolio
│   ├── components/heroVisual.js      # Đồ họa SVG hạ tầng trừu tượng cho Hero
│   ├── styles/main.css               # Hệ thống giao diện tối/sáng cho portfolio
│   ├── utils/validators.js           # Kiểm tra URL/email hợp lệ và thoát HTML
│   └── admin/
│       ├── admin.js                  # Giao diện quản trị: đăng nhập, OAuth, upload, đăng chéo, job queue
│       └── admin.css                 # Giao diện thực dụng, rõ trạng thái cho /admin
├── server/
│   ├── index.js                      # Máy chủ Express, routes /api/admin/*, OAuth callbacks, Range stream
│   ├── config.js                     # Đọc biến môi trường & kiểm tra trạng thái cấu hình
│   ├── db.js                         # Khởi tạo schema SQLite (node:sqlite)
│   ├── dev.js                        # Trình chạy song song API + Vite cho `npm run dev`
│   ├── lib/crypto.js                 # scrypt password hash, AES-256-GCM token encryption, PKCE
│   ├── middleware/auth.js            # Session cookie HttpOnly, CSRF token, rate limit đăng nhập
│   ├── storage/index.js              # LocalStorageAdapter riêng tư, kiểm tra magic bytes, guard S3
│   ├── connectors/
│   │   ├── errors.js                 # Phân loại lỗi chuẩn (video, quyền, token, quota, audit...)
│   │   ├── facebook.js               # Meta Graph API — Page Video Reels (OAuth + 3-phase upload)
│   │   ├── youtube.js                # Google OAuth 2.0 + YouTube Data API v3 (Resumable upload)
│   │   └── tiktok.js                 # TikTok OAuth v2 PKCE + Content Posting API (Direct & Inbox Draft)
│   ├── jobs/publishWorker.js         # Hàng đợi tác vụ độc lập theo nền tảng & dọn tệp tạm hết hạn
│   └── scripts/hash-password.js      # Tiện ích CLI tạo ADMIN_PASSWORD_HASH
├── .env.example                      # Mẫu biến môi trường (không chứa khóa thật)
├── vite.config.js                    # Cấu hình Vite đa trang (/ và /admin) + proxy /api
└── package.json                      # Scripts và dependencies
```

---

## Cá nhân hóa nội dung Portfolio công khai

Chỉnh sửa duy nhất tệp **`src/data/portfolio.js`**:

- **Tên hiển thị, vai trò, SEO:** cập nhật `profile.name`, `profile.role`, `profile.siteTitle`, `profile.siteDescription`, `profile.siteUrl` (thay `YOUR_WEBSITE_URL`).
- **Ảnh đại diện (tùy chọn):** đặt ảnh vào `public/avatar.jpg` rồi điền `profile.avatarUrl: './avatar.jpg'`. Để trống `''` nếu không dùng ảnh.
- **Giới thiệu:** chỉnh `about.paragraphs` và `about.principles`, sau đó đổi `about.isSample: false`.
- **Kỹ năng:** giữ lại các công nghệ bạn thực sự dùng trong `skills.groups`, xóa mục gợi ý chưa phù hợp và đổi `skills.isSample: false`.
- **Dự án tiêu biểu:** thay 3 thẻ mẫu trong `projects.items` bằng dự án thật, cập nhật URL `https://...` thay cho `YOUR_PROJECT_*_URL` và đổi `isSample: false`.
- **Kinh nghiệm / Định hướng:** mặc định `journey.experiences` rỗng nên trang hiển thị mục **“Tôi đang tập trung vào”**; thêm dữ liệu thật vào `journey.experiences` nếu muốn chuyển sang lịch sử công việc.
- **Email & mạng xã hội:** cập nhật `contact.email` và `contact.links` (thay `YOUR_GITHUB_URL`, `YOUR_LINKEDIN_URL`). Nút chỉ kích hoạt khi giá trị hợp lệ.

---

## Hướng dẫn cấu hình OAuth & API đăng video

Tất cả OAuth callback đều xử lý ở backend theo `APP_BASE_URL` trong `.env` (khi chạy local là `http://localhost:5173`; khi triển khai thật bắt buộc dùng `https://<ten-mien-cua-ban>`).

### 1. Facebook Reels trên Page (Meta Graph API)

- **Tài liệu chính thức:** [Facebook Page Reels API](https://developers.facebook.com/docs/graph-api/reference/page/video_reels/)
- **Lưu ý quan trọng:** API chính thức **chỉ hỗ trợ Facebook Page** mà tài khoản của bạn quản trị — không hỗ trợ đăng Reels lên trang cá nhân.
- **Cách tạo app:**
  1. Tạo ứng dụng tại [Meta for Developers](https://developers.facebook.com/) (loại Business).
  2. Thêm sản phẩm **Facebook Login for Business** và khai báo Valid OAuth Redirect URI:
     ```text
     <APP_BASE_URL>/api/oauth/facebook/callback
     ```
  3. Lấy `META_APP_ID` và `META_APP_SECRET` điền vào `.env` (mặc định `META_GRAPH_VERSION=v25.0`).
  4. Quyền tối thiểu ứng dụng yêu cầu: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`.
- **Điều kiện đăng công khai:** Khi ứng dụng còn ở chế độ *Development*, bạn chỉ có thể thử nghiệm trên Page của admin/tester. Để đăng công khai ổn định ở chế độ *Live*, cần hoàn tất **Meta App Review** cho các quyền trên và đặt `META_APP_APPROVED=true`.
- **Lên lịch:** Được hỗ trợ bởi API (`video_state=SCHEDULED`, `scheduled_publish_time` từ 10 phút đến 75 ngày tới).

### 2. YouTube (YouTube Data API v3)

- **Tài liệu chính thức:** [YouTube Data API — videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert)
- **Cách tạo app:**
  1. Tạo project trên [Google Cloud Console](https://console.cloud.google.com/) và bật **YouTube Data API v3**.
  2. Cấu hình OAuth Consent Screen và tạo **OAuth 2.0 Client ID (Web application)** với Authorized Redirect URI:
     ```text
     <APP_BASE_URL>/api/oauth/youtube/callback
     ```
  3. Điền `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` vào `.env`.
  4. Quyền tối thiểu: `https://www.googleapis.com/auth/youtube.upload` và `https://www.googleapis.com/auth/youtube.readonly`.
- **Shorts & Lên lịch:** YouTube tự động phân loại video dọc đạt chuẩn thời lượng thành Shorts (hệ thống không tạo endpoint Shorts giả). Hỗ trợ lên lịch qua `status.publishAt` (tự động đặt `privacyStatus=private` cho đến thời điểm xuất bản).
- **Giới hạn duyệt API & Quota:** Quota mặc định là 10.000 đơn vị/ngày (mỗi lần `videos.insert` tiêu tốn ~1.600 đơn vị). Các dự án Google mới chưa qua **YouTube API Compliance Audit** sẽ bị giới hạn video tải lên ở chế độ `private` cho đến khi được duyệt (khi đã duyệt, đặt `YOUTUBE_APP_VERIFIED=true`).

### 3. TikTok (Content Posting API v2)

- **Tài liệu chính thức:** [TikTok Content Posting API — Get Started](https://developers.tiktok.com/docs/en/content-posting-api-get-started) và [TikTok FAQ](https://developers.tiktok.com/docs/en/getting-started-faq)
- **Cách tạo app:**
  1. Tạo ứng dụng tại [TikTok for Developers](https://developers.tiktok.com/) và thêm sản phẩm **Login Kit** + **Content Posting API**.
  2. Khai báo Redirect URI:
     ```text
     <APP_BASE_URL>/api/oauth/tiktok/callback
     ```
  3. Điền `TIKTOK_CLIENT_KEY` và `TIKTOK_CLIENT_SECRET` vào `.env`.
  4. Quyền yêu cầu: `user.info.basic`, `video.publish` (Direct Post) và `video.upload` (tải bản nháp vào Hộp thư TikTok).
- **Cách xử lý giới hạn ứng dụng chưa qua Audit (bắt buộc lưu ý):**
  - Theo chính sách chính thức của TikTok, ứng dụng **chưa qua Audit** vẫn có thể gọi API nhưng mọi bài Direct Post bị ép ở chế độ riêng tư **`SELF_ONLY`** (chỉ mình chủ tài khoản xem được, tối đa 5 người dùng trong 24 giờ và tài khoản phải đang ở trạng thái riêng tư). Đây là giới hạn chính sách của TikTok, không phải lỗi của người dùng.
  - Để thuận tiện khi chưa hoàn tất Audit, trang `/admin` mặc định cung cấp chế độ **Gửi bản nháp vào Hộp thư TikTok (Inbox Draft)** thông qua `/v2/post/publish/inbox/video/init/` để bạn mở ứng dụng TikTok trên điện thoại chỉnh sửa và bấm đăng công khai thủ công.
  - Chỉ đặt `TIKTOK_APP_AUDITED=true` sau khi TikTok chính thức phê duyệt Direct Post Audit.
- **Lên lịch:** TikTok Content Posting API hiện **không hỗ trợ lên lịch qua API**, nên giao diện `/admin` chủ động vô hiệu hóa lựa chọn hẹn giờ cho TikTok.

---

## Cơ sở dữ liệu, Lưu trữ video & Hàng đợi khi triển khai thật

- **Cơ sở dữ liệu (`DATABASE_PATH`):** Mặc định dùng SQLite tại `./data/app.db` (chế độ WAL). Khi triển khai trên 1 máy chủ/container, cần gắn volume bền vững cho thư mục `data/`. Nếu chạy đa instance, cần chuyển lớp truy vấn trong `server/db.js` sang PostgreSQL.
- **Lưu trữ video riêng tư (`STORAGE_DRIVER`):**
  - Mặc định `STORAGE_DRIVER=local` lưu tệp trong `./storage/videos` (nằm ngoài `public/` và `dist/`, không thể truy cập công khai; chỉ xem preview qua `/api/admin/videos/:id/stream` sau khi đăng nhập quản trị).
  - Mọi tệp tải lên đều được kiểm tra loại MIME, giới hạn dung lượng (`VIDEO_MAX_SIZE_MB`) và chữ ký byte đầu tệp (magic bytes MP4/MOV/WebM).
  - Bộ dọn tệp tự động xóa video quá hạn `VIDEO_RETENTION_HOURS` (mặc định 24 giờ) khi không còn job đang chạy.
  - Khi triển khai lên môi trường không có đĩa bền vững, tạo bucket **private** trên S3 / Cloudflare R2 / MinIO (không bật public read), điền biến `S3_*` trong `.env` và tích hợp `@aws-sdk/client-s3` vào adapter `server/storage/index.js`.
- **Hàng đợi xử lý nền:** Hiện sử dụng bảng `publish_jobs` trong SQLite kết hợp worker nền bất đồng bộ (tự khôi phục job `queued` khi khởi động lại, chống tạo bài trùng bằng `idempotency_key` và kiểm tra lại trạng thái khi retry nếu đã có `remote_post_id`). Khi lưu lượng lớn hơn, có thể tách `server/jobs/publishWorker.js` sang worker riêng với Redis/BullMQ.

---

## Các bước thủ công cần làm trước khi vận hành thật

1. Cập nhật thông tin cá nhân thật trong `src/data/portfolio.js` (xóa nhãn mẫu, thay `YOUR_GITHUB_URL`, `YOUR_LINKEDIN_URL`, kỹ năng, dự án).
2. Tạo tệp `.env` với `ADMIN_PASSWORD_HASH` mạnh và `TOKEN_ENCRYPTION_KEY` cố định (64 ký tự hex).
3. Triển khai ứng dụng lên máy chủ Node.js có HTTPS (ví dụ VPS + Nginx/Caddy, Render, Railway hoặc Fly.io) và cập nhật `APP_BASE_URL=https://...`, `TRUST_PROXY=true`.
4. Đăng ký ứng dụng OAuth trên Meta, Google Cloud và TikTok Developers, khai báo đúng Redirect URI và nộp quy trình duyệt (App Review / Compliance Audit) để mở đăng công khai.
