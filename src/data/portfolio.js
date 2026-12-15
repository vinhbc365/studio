/**
 * =============================================================================
 * CẤU HÌNH NỘI DUNG PORTFOLIO — VINHSTACK (DEVOPS ENGINEER)
 * =============================================================================
 * Toàn bộ thông tin cá nhân, kỹ năng, dự án, định hướng và liên hệ đều được
 * gom về tệp này để bạn dễ dàng cập nhật trước khi công khai website.
 *
 * Lưu ý trước khi phát hành:
 * 1. Tìm kiếm các chuỗi bắt đầu bằng "YOUR_" để thay bằng dữ liệu thật.
 * 2. Với các mục đang có cờ `isSample: true`, hãy thay bằng nội dung thật của
 *    bạn rồi đổi thành `isSample: false` để ẩn nhãn nội dung mẫu.
 * 3. Không đưa địa chỉ nhà riêng, số CCCD hoặc thông tin nhạy cảm lên website.
 */

export const portfolioData = {
  /** Thông tin cơ bản & Metadata SEO */
  profile: {
    name: 'VINHSTACK',
    role: 'DevOps Engineer',
    /**
     * Đường dẫn ảnh đại diện (tùy chọn).
     * Đặt ảnh vào thư mục `public/` (ví dụ `public/avatar.jpg`) rồi điền
     * `'./avatar.jpg'`. Nếu để trống `''`, giao diện sẽ chỉ hiển thị bố cục
     * chữ và đồ họa hạ tầng trừu tượng.
     */
    avatarUrl: '',
    avatarAlt: 'Ảnh chân dung của VINHSTACK',
    siteTitle: 'VINHSTACK — DevOps Engineer',
    siteDescription:
      'Trang giới thiệu cá nhân của VINHSTACK, DevOps Engineer — hướng tới tự động hóa quy trình, xây dựng hạ tầng tin cậy và vận hành hệ thống rõ ràng.',
    /**
     * URL thật của website sau khi triển khai (tùy chọn, dùng cho Open Graph).
     * Giữ dạng placeholder nếu chưa có tên miền.
     */
    siteUrl: 'YOUR_WEBSITE_URL',
  },

  /** Phần mở đầu (Hero) */
  hero: {
    eyebrow: 'DevOps Engineer',
    headline: 'VINHSTACK',
    /**
     * Viết theo hướng định hướng nghề nghiệp — không khẳng định thành tích chưa xác minh.
     */
    valueProposition:
      'Hướng tới việc xây dựng quy trình phát hành tự động, hạ tầng nhất quán và hệ thống vận hành ổn định, dễ quan sát.',
    primaryCta: {
      label: 'Xem dự án',
      href: '#du-an',
    },
    secondaryCta: {
      label: 'Liên hệ',
      href: '#lien-he',
    },
    /** Các nhãn khái niệm cho sơ đồ hạ tầng trừu tượng bên cạnh hero */
    diagramStages: [
      { id: 'source', label: 'Mã nguồn', detail: 'Git & Kiểm thử' },
      { id: 'build', label: 'Tự động hóa', detail: 'CI/CD Pipeline' },
      { id: 'deploy', label: 'Hạ tầng', detail: 'Cloud & Container' },
      { id: 'observe', label: 'Vận hành', detail: 'Giám sát & Log' },
    ],
  },

  /** Phần Giới thiệu */
  about: {
    sectionTitle: 'Giới thiệu',
    sectionSubtitle: 'Cách tiếp cận công việc và định hướng phát triển trong lĩnh vực DevOps.',
    isSample: true,
    sampleNotice:
      'Đoạn nội dung dưới đây là khung giới thiệu mẫu. Hãy chỉnh sửa lại theo trải nghiệm và mục tiêu cá nhân của bạn trong src/data/portfolio.js.',
    paragraphs: [
      'Tôi là VINHSTACK, đang làm việc và phát triển theo hướng DevOps Engineer. Tôi quan tâm đến việc thu hẹp khoảng cách giữa phát triển phần mềm và vận hành hệ thống thông qua tự động hóa, tiêu chuẩn hóa môi trường và quy trình rõ ràng.',
      '[Chỗ cần thay bằng câu chuyện của bạn] — Bạn có thể chia sẻ ngắn gọn về cách tiếp cận khi xử lý sự cố, thói quen viết tài liệu vận hành hoặc lý do bạn lựa chọn theo đuổi mảng hạ tầng và DevOps.',
      '[Chỗ cần thay bằng mục tiêu nghề nghiệp] — Mô tả định hướng sắp tới của bạn, ví dụ: nâng cao năng lực thiết kế hạ tầng cloud an toàn, tối ưu quy trình CI/CD và cải thiện khả năng quan sát hệ thống.',
    ],
    /** 3 điểm nhấn ngắn về nguyên tắc làm việc (có thể sửa hoặc xóa bớt) */
    principles: [
      {
        title: 'Tự động hóa có chủ đích',
        description:
          'Ưu tiên chuẩn hóa các tác vụ lặp lại để giảm sai sót thủ công và giúp việc triển khai nhất quán giữa các môi trường.',
      },
      {
        title: 'Minh bạch khi vận hành',
        description:
          'Chú trọng nhật ký, chỉ số và cảnh báo dễ hiểu để đội ngũ phát hiện sớm vấn đề và xử lý dựa trên dữ liệu rõ ràng.',
      },
      {
        title: 'Đơn giản & dễ bảo trì',
        description:
          'Tài liệu hóa cấu hình và thiết kế hạ tầng gọn gàng để bất kỳ thành viên nào cũng có thể nắm bắt và tiếp quản thuận lợi.',
      },
    ],
  },

  /**
   * Phần Kỹ năng
   * Lưu ý: Đây là danh sách gợi ý phổ biến trong ngành DevOps để bạn rà soát,
   * giữ lại kỹ năng thực tế, xóa mục chưa dùng và đổi `isSample: false`.
   */
  skills: {
    sectionTitle: 'Kỹ năng & Công nghệ',
    sectionSubtitle:
      'Các nhóm công nghệ thường gặp trong hệ sinh thái DevOps — hiện đang để ở trạng thái gợi ý để xác nhận lại theo năng lực thực tế.',
    isSample: true,
    sampleNotice:
      'Danh sách gợi ý — chưa xác minh là kỹ năng thực tế. Vui lòng giữ lại công nghệ bạn thực sự sử dụng, xóa mục chưa phù hợp và đặt skills.isSample = false.',
    groups: [
      {
        category: 'Cloud & Infrastructure',
        note: 'Nhóm gợi ý',
        items: ['Linux', 'Networking cơ bản', 'AWS / GCP / Azure (chọn nền tảng bạn dùng)'],
      },
      {
        category: 'Containers & Orchestration',
        note: 'Nhóm gợi ý',
        items: ['Docker', 'Docker Compose', 'Kubernetes'],
      },
      {
        category: 'CI/CD',
        note: 'Nhóm gợi ý',
        items: ['GitHub Actions', 'GitLab CI', 'Jenkins'],
      },
      {
        category: 'Infrastructure as Code',
        note: 'Nhóm gợi ý',
        items: ['Terraform', 'Ansible', 'Helm'],
      },
      {
        category: 'Monitoring & Observability',
        note: 'Nhóm gợi ý',
        items: ['Prometheus', 'Grafana', 'Loki / ELK Stack'],
      },
      {
        category: 'Scripting & Quản lý mã nguồn',
        note: 'Nhóm gợi ý',
        items: ['Git', 'Bash / Shell', 'Python'],
      },
    ],
  },

  /**
   * Phần Dự án tiêu biểu
   * Thay toàn bộ thẻ mẫu dưới đây bằng dự án thật bạn có thể chia sẻ công khai,
   * sau đó đổi `isSample: false` trên từng dự án.
   * Liên kết chỉ được kích hoạt thành nút bấm khi URL bắt đầu bằng `https://` hoặc `http://`
   * và không chứa chuỗi `YOUR_`.
   */
  projects: {
    sectionTitle: 'Dự án tiêu biểu',
    sectionSubtitle:
      'Nơi trình bày các dự án hạ tầng, tự động hóa hoặc bài lab thực tế có thể chia sẻ công khai.',
    items: [
      {
        id: 'du-an-mau-1',
        isSample: true,
        badge: 'Cần thay bằng dự án thật',
        title: 'Tên dự án của bạn #1 — Quy trình CI/CD mẫu',
        goal: 'Ví dụ cần thay: Mô tả bài toán cần giải quyết (chẳng hạn tự động kiểm tra, đóng gói container và triển khai ứng dụng mẫu).',
        role: 'Vai trò của bạn (ví dụ: Thiết lập pipeline, viết Dockerfile và tài liệu vận hành).',
        technologies: ['GitHub Actions', 'Docker', 'Linux'],
        outcome:
          'Kết quả thực tế có thể kiểm chứng — điền kết quả thật của dự án tại đây, không dùng số liệu ước đoán.',
        repoUrl: 'YOUR_PROJECT_1_REPO_URL',
        demoUrl: 'YOUR_PROJECT_1_DEMO_URL',
      },
      {
        id: 'du-an-mau-2',
        isSample: true,
        badge: 'Cần thay bằng dự án thật',
        title: 'Tên dự án của bạn #2 — Hạ tầng dưới dạng mã (IaC)',
        goal: 'Ví dụ cần thay: Mô tả mục tiêu khởi tạo và quản lý tài nguyên cloud hoặc máy chủ theo cấu hình có thể tái lập.',
        role: 'Vai trò của bạn (ví dụ: Cấu trúc module IaC, tách biến môi trường và quản lý trạng thái).',
        technologies: ['Terraform', 'Ansible', 'Cloud (điền nhà cung cấp)'],
        outcome:
          'Kết quả thực tế có thể kiểm chứng — nêu rõ đầu ra của dự án (ví dụ: bộ cấu hình chạy lại được ở môi trường thử nghiệm).',
        repoUrl: 'YOUR_PROJECT_2_REPO_URL',
        demoUrl: 'YOUR_PROJECT_2_DEMO_URL',
      },
      {
        id: 'du-an-mau-3',
        isSample: true,
        badge: 'Cần thay bằng dự án thật',
        title: 'Tên dự án của bạn #3 — Giám sát & Thu thập nhật ký',
        goal: 'Ví dụ cần thay: Mô tả mục tiêu theo dõi tình trạng dịch vụ, cảnh báo sự cố và tập trung hóa log hệ thống.',
        role: 'Vai trò của bạn (ví dụ: Cài đặt stack giám sát, cấu hình thu thập chỉ số và quy tắc cảnh báo cơ bản).',
        technologies: ['Prometheus', 'Grafana', 'Docker Compose'],
        outcome:
          'Kết quả thực tế có thể kiểm chứng — bổ sung mô tả hoặc ảnh chụp hệ thống của chính bạn trước khi công khai.',
        repoUrl: 'YOUR_PROJECT_3_REPO_URL',
        demoUrl: 'YOUR_PROJECT_3_DEMO_URL',
      },
    ],
  },

  /**
   * Phần Kinh nghiệm / Hành trình hoặc "Tôi đang tập trung vào"
   * - Nếu `experiences` là mảng rỗng `[]`, trang sẽ tự động hiển thị mục
   *   "Tôi đang tập trung vào" thay vì dựng công ty hay mốc thời gian giả.
   * - Khi bạn có kinh nghiệm hoặc chứng chỉ thật muốn chia sẻ, hãy thêm object
   *   vào `experiences` theo mẫu trong comment bên dưới.
   */
  journey: {
    /**
     * Mẫu khi muốn bật mục Kinh nghiệm thật:
     * experiences: [
     *   {
     *     period: 'MM/YYYY – Hiện tại',
     *     role: 'DevOps Engineer',
     *     organization: 'Tên công ty / tổ chức',
     *     summary: 'Mô tả ngắn phạm vi phụ trách thực tế.',
     *   },
     * ],
     */
    experiences: [],
    experienceSectionTitle: 'Kinh nghiệm & Hành trình',
    experienceSectionSubtitle: 'Các mốc công việc và chứng chỉ đã thực hiện.',

    focusSectionTitle: 'Tôi đang tập trung vào',
    focusSectionSubtitle:
      'Những chủ đề cốt lõi đang ưu tiên rèn luyện và áp dụng — có thể chỉnh sửa linh hoạt theo từng giai đoạn.',
    focusIsSample: true,
    focusSampleNotice:
      'Nội dung định hướng chung (có thể chỉnh sửa). Khi bạn thêm dữ liệu thật vào mảng `journey.experiences`, mục Kinh nghiệm sẽ tự động thay thế phần này.',
    focusAreas: [
      {
        index: '01',
        title: 'Tự động hóa quy trình triển khai',
        description:
          'Xây dựng luồng kiểm thử, đóng gói và phát hành gọn gàng để mỗi thay đổi mã nguồn đều đi qua các bước kiểm tra nhất quán.',
      },
      {
        index: '02',
        title: 'Hạ tầng có thể tái lập (IaC)',
        description:
          'Quản lý cấu hình máy chủ và tài nguyên mạng bằng mã nguồn có kiểm soát phiên bản thay vì thao tác thủ công rời rạc.',
      },
      {
        index: '03',
        title: 'Khả năng quan sát & độ tin cậy',
        description:
          'Thiết lập log, metric và quy trình kiểm tra sức khỏe dịch vụ rõ ràng để hỗ trợ khoanh vùng sự cố nhanh và chính xác.',
      },
      {
        index: '04',
        title: 'Bảo mật cơ bản & tài liệu hóa',
        description:
          'Áp dụng nguyên tắc phân quyền tối thiểu, quản lý bí mật đúng cách và duy trì runbook dễ đọc cho đội ngũ vận hành.',
      },
    ],
  },

  /**
   * Phần Liên hệ
   * Thay các giá trị YOUR_* bằng thông tin thật của bạn.
   * Các nút mở liên kết hoặc `mailto:` chỉ kích hoạt khi giá trị hợp lệ
   * (không chứa `YOUR_`).
   */
  contact: {
    sectionTitle: 'Liên hệ',
    sectionSubtitle:
      'Rất sẵn lòng trao đổi về cơ hội công việc, dự án hạ tầng hoặc các chủ đề liên quan đến DevOps.',
    note: 'Trang tĩnh này không sử dụng biểu mẫu gửi dữ liệu khi chưa có backend. Bạn có thể liên hệ trực tiếp qua các kênh đã cấu hình bên dưới.',
    email: 'vinhstack@gmail.com',
    links: [
      {
        id: 'github',
        label: 'GitHub',
        description: 'Mã nguồn, cấu hình và các dự án chia sẻ công khai',
        url: 'YOUR_GITHUB_URL',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        description: 'Hồ sơ nghề nghiệp và kết nối công việc',
        url: 'YOUR_LINKEDIN_URL',
      },
    ],
  },

  /** Chân trang */
  footer: {
    copyrightNote: 'Xây dựng gọn nhẹ, tĩnh và dễ cập nhật.',
  },
};
