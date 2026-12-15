/**
 * Phân loại lỗi chuẩn khi làm việc với API đăng video của từng nền tảng:
 * - not_configured: thiếu biến môi trường OAuth/API trên backend
 * - permission: thiếu quyền/scope hoặc không có quyền quản trị Page/Kênh
 * - token_expired: token hết hạn hoặc bị thu hồi, cần kết nối lại
 * - app_review: ứng dụng chưa qua kiểm duyệt/audit của nền tảng
 * - video: file video không hợp lệ về định dạng, dung lượng hoặc thời lượng
 * - rate_limit: vượt giới hạn gọi API / quota hàng ngày
 * - api_error: lỗi khác từ phía nền tảng
 */
export class PlatformPublishError extends Error {
  /**
   * @param {{
   *   category: 'not_configured' | 'permission' | 'token_expired' | 'app_review' | 'video' | 'rate_limit' | 'api_error',
   *   code: string,
   *   message: string,
   *   hint?: string,
   *   markNotReady?: boolean
   * }} opts
   */
  constructor({ category, code, message, hint = '', markNotReady = false }) {
    super(message);
    this.name = 'PlatformPublishError';
    this.category = category;
    this.code = code;
    this.hint = hint;
    this.markNotReady = markNotReady;
  }
}

export const ERROR_CATEGORY_LABELS = {
  not_configured: 'Chưa cấu hình API',
  permission: 'Lỗi quyền tài khoản',
  token_expired: 'Hết hạn token',
  app_review: 'Chưa duyệt ứng dụng',
  video: 'Lỗi tệp video',
  rate_limit: 'Giới hạn API / Quota',
  api_error: 'Lỗi API nền tảng',
};
