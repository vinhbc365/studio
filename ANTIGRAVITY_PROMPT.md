# Prompt dựng website giới thiệu DevOps

> Gửi toàn bộ nội dung trong khung dưới đây cho Antigravity. Hãy đính kèm thư mục dự án hiện tại nếu Antigravity cần quyền đọc và ghi mã nguồn.

---

## Yêu cầu cho Antigravity

Bạn là một kỹ sư web giàu kinh nghiệm kiêm người thiết kế sản phẩm. Hãy xây dựng hoàn chỉnh một website portfolio cá nhân cho **Chí Vĩnh**, hiện làm **DevOps Engineer**. Website cần trông chuyên nghiệp, đáng tin cậy, dễ đọc và dễ cập nhật; không dùng kiểu giao diện terminal xanh lá rập khuôn.

### 1. Bắt đầu từ dự án hiện tại

- Kiểm tra các file hiện có trước khi thay đổi. Nếu đã có cấu trúc hoặc công nghệ phù hợp, hãy tiếp tục dùng chúng.
- Nếu thư mục chưa có ứng dụng, chọn một bộ công nghệ hiện đại, phù hợp website portfolio có khu vực quản trị riêng, backend/API bảo vệ, OAuth, lưu trạng thái đăng và xử lý tác vụ nền. Ưu tiên cấu hình có thể chạy local; mô tả rõ các dịch vụ cần thiết khi triển khai thật.
- Hoàn thiện website chạy được, không chỉ tạo bản thiết kế, ảnh minh họa hay mã giả.
- Không giả lập thành công khi chưa có thông tin OAuth/API. Tạo luồng kết nối tài khoản và cấu hình biến môi trường; nếu thiếu thông tin xác thực, giao diện phải báo chưa cấu hình thay vì báo đăng thành công.
- Sau khi hoàn tất, cập nhật `README.md` để mô tả đúng mã nguồn đã tạo, công nghệ thực tế, cách cài đặt/chạy/build, cấu hình lưu trữ và cách kết nối từng nền tảng. Không ghi lệnh hoặc tính năng chưa tồn tại.

### 2. Thông tin và độ chính xác

- Tên hiển thị ban đầu: **Chí Vĩnh**. Vai trò: **DevOps Engineer**.
- Nội dung chính bằng tiếng Việt, giọng văn rõ ràng, tự nhiên, khiêm tốn và chuyên nghiệp.
- Những dữ liệu chưa được cung cấp như email, số điện thoại, ảnh chân dung, liên kết mạng xã hội, công ty, số năm kinh nghiệm, chứng chỉ, thành tích, dự án thật và công nghệ đã dùng phải để thành chỗ thay thế dễ tìm, ví dụ `YOUR_EMAIL`, `YOUR_LINKEDIN_URL`, `Tên dự án của bạn`.
- Không bịa kinh nghiệm, khách hàng, chứng chỉ, số liệu hiệu quả hay dự án như thể đó là sự thật. Nếu cần nội dung mẫu, ghi rõ đó là ví dụ cần thay trước khi công khai.
- Có thể đưa ra nhóm kỹ năng DevOps thường gặp như Linux, Docker, Kubernetes, CI/CD, Cloud, Terraform, Ansible, monitoring và scripting dưới dạng **danh sách gợi ý để người dùng xác nhận**. Không trình bày chúng như kỹ năng đã được xác minh. Hãy gom các mục cần cá nhân hóa vào một nơi dễ chỉnh sửa.
- Không đưa địa chỉ nhà, thông tin riêng tư hoặc dữ liệu nhạy cảm lên website.

### 3. Cấu trúc trang

Tạo một trang portfolio một trang (single-page) có điều hướng rõ ràng:

1. **Thanh điều hướng:** tên/logo chữ, các liên kết đến phần Giới thiệu, Kỹ năng, Dự án, Liên hệ; nút liên hệ nổi bật. Trên điện thoại dùng menu gọn, có thể thao tác bằng bàn phím.
2. **Phần mở đầu (hero):** tiêu đề ngắn giới thiệu Chí Vĩnh là DevOps Engineer; một câu mô tả giá trị theo hướng tự động hóa, độ tin cậy và vận hành hệ thống — viết như định hướng, không khẳng định thành tích chưa có. Có nút “Xem dự án” và “Liên hệ”. Dùng đồ họa trừu tượng liên quan đến hạ tầng/cloud thay ảnh stock giả làm chân dung.
3. **Giới thiệu:** đoạn văn ngắn có chỗ sửa về cách tiếp cận công việc, điều đang quan tâm và mục tiêu nghề nghiệp. Không tự sáng tác tiểu sử cụ thể.
4. **Kỹ năng:** các nhóm như Cloud & Infrastructure, Containers, CI/CD, Infrastructure as Code, Monitoring, Scripting. Đánh dấu nội dung mẫu để người dùng thay hoặc xóa; không tự thêm phần trăm thành thạo.
5. **Dự án tiêu biểu:** tạo 2–3 thẻ dự án mẫu có nhãn “Cần thay bằng dự án thật”. Mỗi thẻ có mục tiêu, vai trò, công nghệ, kết quả và liên kết mã nguồn/demo dưới dạng placeholder. Không bịa số liệu.
6. **Kinh nghiệm / hành trình:** chỉ hiển thị nếu có nội dung thật. Nếu chưa có dữ liệu, dùng phần “Tôi đang tập trung vào” với nội dung chung có thể chỉnh sửa, thay vì dựng công ty và mốc thời gian giả.
7. **Liên hệ:** email và LinkedIn/GitHub dưới dạng placeholder rõ ràng; các nút chỉ hoạt động khi có URL hợp lệ. Có thể dùng liên kết `mailto:` cho email. Không tạo form gửi dữ liệu nếu chưa có backend; nếu làm form thì phải nói rõ cách gửi và đảm bảo hoạt động.
8. **Chân trang:** tên, vai trò, năm hiện tại lấy động nếu phù hợp, liên kết điều hướng và bản quyền ngắn.
9. **Khu vực quản trị riêng:** đặt ở đường dẫn riêng như `/admin`, yêu cầu đăng nhập và không xuất hiện như một phần công khai của portfolio. Khu vực này dùng để tải video và quản lý việc đăng lên các nền tảng bên dưới.

### 4. Khu vực tải video và đăng chéo

Xây dựng một trang quản trị riêng để người dùng tải video một lần và đăng lên các tài khoản đã kết nối. Giao diện cần hỗ trợ các đích sau:

- **Facebook Reels:** đăng lên Facebook Page do người dùng quản lý qua API Reels/Graph API chính thức. Không hứa hỗ trợ Reels trên trang cá nhân nếu API chính thức không cho phép.
- **YouTube:** tải video lên kênh đã kết nối bằng YouTube Data API. Cho phép đặt tiêu đề, mô tả, quyền riêng tư và metadata phù hợp. Video dọc có thể được dùng cho Shorts theo quy tắc hiện hành của YouTube; không tạo endpoint Shorts giả.
- **TikTok:** dùng Content Posting API chính thức. Có Direct Post khi ứng dụng và tài khoản đã được cấp quyền; nếu chưa được duyệt, hiển thị rõ giới hạn và cung cấp luồng tải lên bản nháp nếu API hiện hành hỗ trợ, để người dùng hoàn tất đăng trong TikTok.

Luồng sử dụng:

1. Người dùng kết nối tài khoản Facebook Page, YouTube và TikTok bằng luồng OAuth chính thức; có thể ngắt kết nối và xem trạng thái kết nối.
2. Người dùng tải video một lần, xem preview, nhập metadata chung rồi chọn nền tảng muốn đăng. Cho phép chỉnh caption/tiêu đề riêng cho từng nơi.
3. Có nút rõ ràng **“Tải lên và đăng”** để xác nhận đích đăng và bắt đầu đăng chéo. Chỉ cho lên lịch ở nền tảng/endpoint có hỗ trợ.
4. Xử lý mỗi nền tảng thành một tác vụ độc lập ở backend. Hiển thị trạng thái chờ, đang tải, đang xử lý, đã đăng hoặc thất bại; lưu ID/link bài đăng nếu API trả về; cho thử lại an toàn mà không tạo bài trùng.
5. Hiển thị thông báo lỗi dễ hiểu, phân biệt lỗi video, quyền tài khoản, hết hạn token, giới hạn API và chưa được duyệt ứng dụng.

Yêu cầu tích hợp và bảo mật:

- Dùng tài liệu API chính thức mới nhất tại thời điểm triển khai; xác minh quyền, loại tài khoản, giới hạn thời lượng/dung lượng/định dạng, quy trình tải và khả năng lên lịch cho từng nền tảng. Không dựa vào tự động hóa trình duyệt, scraping, lưu mật khẩu mạng xã hội hoặc endpoint không chính thức.
- Thực hiện upload, OAuth callback, refresh token, xử lý callback/trạng thái và gọi API qua backend. Không để access token, refresh token, client secret hay khóa storage trong mã frontend.
- Lưu token được mã hóa phía máy chủ; xin quyền tối thiểu; hỗ trợ thu hồi kết nối; bảo vệ phiên quản trị, kiểm tra CSRF, giới hạn tần suất đăng nhập và kiểm tra loại/kích thước file.
- Dùng lưu trữ riêng cho video và dọn file tạm theo chính sách dễ cấu hình. Có adapter local cho phát triển và hướng dẫn cấu hình object storage cho môi trường triển khai; không để video tải lên thành public mặc định.
- Tạo `.env.example` chỉ chứa tên biến và giá trị giả; không ghi khóa thật vào Git. Nếu chưa cấu hình database, storage, queue hoặc API credentials, README phải nói rõ tính năng nào chưa thể chạy.
- Tuân thủ yêu cầu giao diện và sự đồng ý của từng API. TikTok cần quyền `video.publish` và kiểm tra ứng dụng để mở đăng công khai; ứng dụng chưa qua audit bị giới hạn nội dung riêng tư. Không trình bày điều này như lỗi của người dùng.
- Nếu một nền tảng chưa được API cho phép đăng trực tiếp hoặc chưa được phê duyệt, đánh dấu connector đó là “Chưa sẵn sàng” và nêu đúng bước cần làm; không giả vờ đã đăng.

### 5. Thiết kế và trải nghiệm

- Thiết kế hiện đại, tinh gọn, ưu tiên typography và khoảng trắng; nền tối xanh than hoặc nền sáng trung tính với điểm nhấn xanh cyan/xanh lá nhạt. Giữ tương phản tốt, tránh hiệu ứng neon quá mức.
- Trang portfolio công khai có thể dùng các chi tiết trực quan gợi đến pipeline, nodes, cloud hoặc sơ đồ hạ tầng; tránh biến phần giới thiệu thành dashboard quản trị. Khu vực `/admin` cần giao diện thực dụng, rõ trạng thái và dễ thao tác.
- Responsive tốt trên điện thoại, tablet và desktop; không tràn ngang, không có phần tử bị che.
- Có trạng thái hover/focus rõ ràng, điều hướng bàn phím, cấu trúc heading đúng thứ tự, nhãn có ý nghĩa và hỗ trợ `prefers-reduced-motion`.
- Chuyển động nhẹ, chỉ khi giúp trải nghiệm; nội dung vẫn sử dụng tốt khi tắt chuyển động.
- Tối ưu tải trang; hạn chế thư viện và ảnh nặng. Không dùng ảnh có bản quyền không rõ nguồn.
- Thêm metadata cơ bản: tiêu đề, mô tả, favicon hoặc biểu tượng đơn giản, Open Graph nếu phù hợp. Đặt các thông tin cần thay trong một file cấu hình/nội dung tập trung để người dùng dễ cập nhật.
- Không thêm nút giả, liên kết `#` gây hiểu nhầm, nội dung lorem ipsum hoặc chức năng không hoạt động.

### 6. Hoàn tất và bàn giao

- Tự rà soát mã nguồn, sửa lỗi hiển thị và lỗi console phát hiện được trong quá trình làm; không cần tạo hệ thống kiểm thử mới nếu dự án chưa có.
- Xác nhận các placeholder quan trọng còn lại để người dùng biết cần thay gì trước khi công khai.
- Cập nhật `README.md` bằng tiếng Việt, gồm: mô tả website và trang quản trị, công nghệ thực tế, yêu cầu môi trường, cài đặt, chạy local, build/preview, cấu trúc thư mục chính; cách thay tên/nội dung/kỹ năng/dự án/email/liên kết/ảnh; cách tạo và cấu hình OAuth app cho Meta, Google và TikTok; biến môi trường, database, lưu trữ video, queue; giới hạn duyệt API và những bước thủ công còn cần.
- Kết thúc bằng tóm tắt file đã tạo/thay đổi, lệnh chạy dự án và danh sách thông tin cá nhân còn cần bổ sung. Không tuyên bố đã triển khai website lên mạng nếu chưa thực sự làm.

---

## Thông tin cần thay trước khi công khai

- Tên hiển thị (nếu không dùng “Chí Vĩnh”)
- Ảnh đại diện, nếu muốn dùng
- Email liên hệ
- LinkedIn, GitHub và các liên kết khác
- Kỹ năng/công nghệ thực tế
- Dự án thật, vai trò và kết quả có thể kiểm chứng
- Kinh nghiệm hoặc chứng chỉ (nếu muốn đưa lên)
