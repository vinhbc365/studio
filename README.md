# Website Portfolio Cá Nhân — Chí Vĩnh (DevOps Engineer)

Website portfolio tĩnh dạng một trang (single-page) bằng tiếng Việt dành cho **Chí Vĩnh — DevOps Engineer**. Giao diện ưu tiên typography dễ đọc, khoảng trắng hợp lý, hỗ trợ chuyển đổi chế độ tối/sáng, tối ưu cho bàn phím, `prefers-reduced-motion` và hiển thị tốt trên điện thoại, máy tính bảng và màn hình lớn.

> **Lưu ý trước khi công khai:** Website hiện đang dùng các giá trị giữ chỗ (`YOUR_*`) và nội dung mẫu được đánh dấu rõ ràng cho những thông tin chưa được cung cấp. Vui lòng cập nhật toàn bộ dữ liệu thật trong `src/data/portfolio.js` trước khi triển khai công khai.

## Công nghệ sử dụng

- **HTML5 ngữ nghĩa** (`index.html`) kèm metadata cơ bản, Open Graph và favicon SVG (`public/favicon.svg`).
- **CSS thuần (Vanilla CSS)** (`src/styles/main.css`) với biến CSS cho giao diện tối xanh than và sáng trung tính, không dùng framework CSS nặng.
- **JavaScript ES Modules thuần** (`src/main.js`, `src/components/heroVisual.js`, `src/utils/validators.js`) — không dùng framework runtime hay backend.
- **Vite 6** (`vite`) làm công cụ chạy máy chủ phát triển (dev server) và đóng gói bản tĩnh (`dist/`).

## Yêu cầu môi trường

- **Node.js** phiên bản `>= 18` (đã kiểm tra trên Node.js `v22`).
- **npm** đi kèm Node.js.

## Cài đặt và chạy dự án

### 1. Cài đặt thư viện phát triển

```bash
npm install
```

### 2. Chạy trên máy cá nhân (Local Dev)

```bash
npm run dev
```

Mở đường dẫn hiển thị trên terminal (mặc định `http://localhost:5173`).

### 3. Build bản sản xuất (Production Build)

```bash
npm run build
```

Kết quả build tĩnh được xuất vào thư mục `dist/`, có thể triển khai lên bất kỳ dịch vụ static hosting nào (GitHub Pages, Cloudflare Pages, Netlify, Vercel, Nginx...).

### 4. Xem trước bản build (Preview)

```bash
npm run preview
```

## Cấu trúc thư mục chính

```text
.
├── index.html                  # Khung HTML chính, metadata SEO, Open Graph và font tiếng Việt
├── package.json                # Khai báo script dev / build / preview và devDependency Vite
├── vite.config.js              # Cấu hình Vite (base '/' khi dev, './' khi build tĩnh)
├── public/
│   └── favicon.svg             # Biểu tượng favicon SVG tối giản
├── src/
│   ├── main.js                 # Render các phần trang, điều hướng di động, đổi sáng/tối, scroll spy
│   ├── data/
│   │   └── portfolio.js        # Tệp cấu hình tập trung toàn bộ nội dung và placeholder cần thay
│   ├── components/
│   │   └── heroVisual.js       # Đồ họa SVG trừu tượng minh họa luồng hạ tầng / CI/CD
│   ├── styles/
│   │   └── main.css            # Toàn bộ hệ thống màu sắc, typography, bố cục responsive và motion
│   └── utils/
│       └── validators.js       # Kiểm tra URL/email hợp lệ và thoát chuỗi HTML an toàn
├── ANTIGRAVITY_PROMPT.md       # Bản yêu cầu ban đầu
└── README.md                   # Tài liệu hướng dẫn này
```

## Hướng dẫn cá nhân hóa nội dung

Mọi nội dung hiển thị đều nằm trong một tệp duy nhất: **`src/data/portfolio.js`**.

### 1. Đổi tên hiển thị, vai trò và metadata

Chỉnh sửa trong đối tượng `profile` và `hero`:
- `profile.name`: Tên hiển thị (hiện là `Chí Vĩnh`).
- `profile.role`: Vai trò (hiện là `DevOps Engineer`).
- `profile.siteTitle`, `profile.siteDescription`: Tiêu đề và mô tả trang (SEO / Open Graph).
- `profile.siteUrl`: Thay `YOUR_WEBSITE_URL` bằng tên miền thật sau khi triển khai (nếu có).

### 2. Thêm ảnh đại diện (tùy chọn)

1. Đặt tệp ảnh của bạn vào thư mục `public/`, ví dụ: `public/avatar.jpg`.
2. Trong `src/data/portfolio.js`, cập nhật:
   ```js
   avatarUrl: './avatar.jpg',
   avatarAlt: 'Ảnh chân dung của Chí Vĩnh',
   ```
3. Nếu để trống `avatarUrl: ''`, phần Giới thiệu sẽ chỉ hiển thị văn bản gọn gàng mà không hiện khung ảnh rỗng.

### 3. Cập nhật phần Giới thiệu

Chỉnh sửa mảng `about.paragraphs` và `about.principles` trong `src/data/portfolio.js`. Sau khi viết nội dung thật của bạn, đổi `about.isSample` thành `false` để ẩn khung thông báo nội dung mẫu.

### 4. Cập nhật Kỹ năng & Công nghệ

Trong mục `skills`:
- Rà soát từng nhóm trong `skills.groups`: giữ lại những công nghệ bạn thực sự sử dụng, bổ sung hoặc xóa các mục không liên quan.
- Sau khi xác nhận xong, đổi `skills.isSample` thành `false` để ẩn thông báo gợi ý và nhãn `Nhóm gợi ý`.

### 5. Thay thế Dự án tiêu biểu

Trong mảng `projects.items`:
- Thay nội dung của 3 thẻ mẫu bằng các dự án thật (mục tiêu, vai trò, công nghệ, kết quả có thể kiểm chứng).
- Thay `YOUR_PROJECT_1_REPO_URL`, `YOUR_PROJECT_1_DEMO_URL`... bằng URL `https://...` hợp lệ.
  - Khi URL hợp lệ, giao diện tự động hiển thị nút mở liên kết ở tab mới.
  - Nếu dự án không có demo công khai, bạn có thể giữ nguyên ghi chú hoặc xóa/chỉnh lại `renderProjectLinkSlot` trong `src/main.js`.
- Đổi `isSample: false` trên từng dự án đã cập nhật để ẩn nhãn **“Cần thay bằng dự án thật”**.

### 6. Chuyển từ “Tôi đang tập trung vào” sang “Kinh nghiệm & Hành trình”

- Mặc định mảng `journey.experiences` đang rỗng `[]`, nên website hiển thị mục **“Tôi đang tập trung vào”** (bạn có thể chỉnh nội dung trong `journey.focusAreas` và đặt `journey.focusIsSample: false`).
- Khi muốn hiển thị lịch sử công việc hoặc chứng chỉ thật, chỉ cần thêm các mục vào mảng `journey.experiences` theo cấu trúc ghi chú sẵn trong `src/data/portfolio.js` — giao diện sẽ tự động chuyển sang bố cục hành trình kinh nghiệm.

### 7. Cập nhật Email và liên kết mạng xã hội

Trong mục `contact`:
- Thay `YOUR_EMAIL` bằng email thật của bạn — website sẽ tự động bật nút **Gửi email** (`mailto:`) và nút **Sao chép**.
- Thay `YOUR_GITHUB_URL` và `YOUR_LINKEDIN_URL` bằng liên kết `https://...` thật — website sẽ tự động bật nút mở liên kết.
- Khi các giá trị này vẫn là placeholder (`YOUR_*`), các thẻ liên hệ chỉ hiển thị trạng thái chờ cấu hình và không tạo liên kết hỏng.
