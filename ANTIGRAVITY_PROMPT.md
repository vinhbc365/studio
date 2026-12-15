# Prompt dựng website giới thiệu DevOps

> Gửi toàn bộ nội dung trong khung dưới đây cho Antigravity. Hãy đính kèm thư mục dự án hiện tại nếu Antigravity cần quyền đọc và ghi mã nguồn.

---

## Yêu cầu cho Antigravity

Bạn là một kỹ sư web giàu kinh nghiệm kiêm người thiết kế sản phẩm. Hãy xây dựng hoàn chỉnh một website portfolio cá nhân cho **Chí Vĩnh**, hiện làm **DevOps Engineer**. Website cần trông chuyên nghiệp, đáng tin cậy, dễ đọc và dễ cập nhật; không dùng kiểu giao diện terminal xanh lá rập khuôn.

### 1. Bắt đầu từ dự án hiện tại

- Kiểm tra các file hiện có trước khi thay đổi. Nếu đã có cấu trúc hoặc công nghệ phù hợp, hãy tiếp tục dùng chúng.
- Nếu thư mục chưa có ứng dụng, chọn một bộ công nghệ hiện đại, gọn nhẹ, phù hợp website portfolio tĩnh và dễ chạy trên máy cá nhân. Không thêm backend hoặc dịch vụ trả phí nếu không cần.
- Hoàn thiện website chạy được, không chỉ tạo bản thiết kế, ảnh minh họa hay mã giả.
- Sau khi hoàn tất, cập nhật `README.md` để mô tả đúng mã nguồn đã tạo, công nghệ thực tế, cách cài đặt/chạy/build và cách thay nội dung. Không ghi lệnh hoặc tính năng chưa tồn tại.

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

### 4. Thiết kế và trải nghiệm

- Thiết kế hiện đại, tinh gọn, ưu tiên typography và khoảng trắng; nền tối xanh than hoặc nền sáng trung tính với điểm nhấn xanh cyan/xanh lá nhạt. Giữ tương phản tốt, tránh hiệu ứng neon quá mức.
- Có thể dùng các chi tiết trực quan gợi đến pipeline, nodes, cloud hoặc sơ đồ hạ tầng; không để trang giống dashboard quản trị.
- Responsive tốt trên điện thoại, tablet và desktop; không tràn ngang, không có phần tử bị che.
- Có trạng thái hover/focus rõ ràng, điều hướng bàn phím, cấu trúc heading đúng thứ tự, nhãn có ý nghĩa và hỗ trợ `prefers-reduced-motion`.
- Chuyển động nhẹ, chỉ khi giúp trải nghiệm; nội dung vẫn sử dụng tốt khi tắt chuyển động.
- Tối ưu tải trang; hạn chế thư viện và ảnh nặng. Không dùng ảnh có bản quyền không rõ nguồn.
- Thêm metadata cơ bản: tiêu đề, mô tả, favicon hoặc biểu tượng đơn giản, Open Graph nếu phù hợp. Đặt các thông tin cần thay trong một file cấu hình/nội dung tập trung để người dùng dễ cập nhật.
- Không thêm nút giả, liên kết `#` gây hiểu nhầm, nội dung lorem ipsum hoặc chức năng không hoạt động.

### 5. Hoàn tất và bàn giao

- Tự rà soát mã nguồn, sửa lỗi hiển thị và lỗi console phát hiện được trong quá trình làm; không cần tạo hệ thống kiểm thử mới nếu dự án chưa có.
- Xác nhận các placeholder quan trọng còn lại để người dùng biết cần thay gì trước khi công khai.
- Cập nhật `README.md` bằng tiếng Việt, gồm: mô tả website, công nghệ thực tế, yêu cầu môi trường, cài đặt, chạy local, build/preview, cấu trúc thư mục chính và hướng dẫn thay tên/nội dung/kỹ năng/dự án/email/liên kết/ảnh.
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
