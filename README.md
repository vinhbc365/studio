# Website giới thiệu cá nhân và đăng video — DevOps

> Đây là bản yêu cầu đầu vào để Antigravity xây dựng website portfolio kèm khu vực quản trị đăng video. Mã nguồn ứng dụng chưa được tạo trong thư mục này.

## Cách sử dụng

1. Mở `ANTIGRAVITY_PROMPT.md`.
2. Sao chép phần **“Yêu cầu cho Antigravity”** và gửi cho Antigravity cùng thư mục dự án này.
3. Cho Antigravity tạo website portfolio cùng khu vực quản trị tải một video và đăng chéo lên Facebook Reels, YouTube và TikTok qua API chính thức.
4. Yêu cầu Antigravity cập nhật README này bằng hướng dẫn chạy đúng với công nghệ được chọn, cách cấu hình OAuth/API và lưu trữ video.
5. Trước khi công khai, thay các chỗ giữ chỗ bằng thông tin thật và xóa nội dung mẫu chưa được xác nhận.

## Thông tin ban đầu

- Tên hiển thị: Chí Vĩnh
- Vai trò: DevOps Engineer
- Ngôn ngữ website: Tiếng Việt
- Kênh cần đăng video: Facebook Reels trên Page, YouTube, TikTok
- Cách dùng mong muốn: tải video một lần, chọn các kênh rồi bấm đăng; theo dõi kết quả riêng từng kênh

## Tích hợp đăng video

- Facebook Reels: cần kết nối Facebook Page và cấp quyền API phù hợp.
- YouTube: cần kết nối kênh Google/YouTube qua OAuth và cấp quyền tải video.
- TikTok: cần ứng dụng Content Posting API, quyền `video.publish` và người dùng cấp quyền cho ứng dụng. Ứng dụng chưa qua audit có thể chỉ đăng nội dung ở chế độ riêng tư; README sau khi triển khai phải ghi cách xử lý trạng thái này.
- Video cần được xử lý ở backend. Không lưu token ở frontend, không dùng mật khẩu tài khoản, automation trình duyệt hoặc API không chính thức.
- Chưa có mã nguồn, tài khoản nhà phát triển, OAuth credentials, database hay kho video được cấu hình. Vì vậy các tích hợp chưa hoạt động cho đến khi Antigravity tạo mã nguồn và người dùng hoàn tất cấu hình/duyệt ứng dụng.

### Tài liệu API chính thức để bắt đầu

- [Facebook Page Reels API](https://developers.facebook.com/docs/graph-api/reference/page/video_reels/)
- [YouTube Data API — tải video](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert)
- [TikTok Content Posting API — Direct Post](https://developers.tiktok.com/docs/en/content-posting-api-get-started)
- [TikTok FAQ — kiểm tra ứng dụng và giới hạn chế độ riêng tư](https://developers.tiktok.com/docs/en/getting-started-faq)

Antigravity cần kiểm tra lại tài liệu và phiên bản API hiện hành khi triển khai.

## Nội dung cần bổ sung

- Email, GitHub, LinkedIn
- Công nghệ và kỹ năng thực tế
- Dự án, vai trò và kết quả có thể chia sẻ công khai
- Ảnh đại diện hoặc hình minh họa (tùy chọn)
- Kinh nghiệm, chứng chỉ và thành tích (tùy chọn)

Chưa có lệnh chạy hoặc build ở giai đoạn này vì ứng dụng web chưa được tạo. Antigravity cần thay README này bằng hướng dẫn chính xác sau khi hoàn thành mã nguồn, bao gồm điều kiện để từng nền tảng đăng được video công khai.
