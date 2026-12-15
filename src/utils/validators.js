/**
 * Các hàm kiểm tra dữ liệu cấu hình để tránh tạo liên kết giả hoặc hỏng
 * khi người dùng chưa thay các chuỗi placeholder (YOUR_*).
 */

const PLACEHOLDER_PATTERN = /YOUR_[A-Z0-9_]+/i;

/**
 * Kiểm tra chuỗi có phải placeholder chưa thay hay không.
 * @param {string | undefined | null} value
 * @returns {boolean}
 */
export function isPlaceholderValue(value) {
  if (typeof value !== 'string') return true;
  const trimmed = value.trim();
  return trimmed.length === 0 || PLACEHOLDER_PATTERN.test(trimmed);
}

/**
 * Kiểm tra URL web hợp lệ (chỉ chấp nhận http/https và không chứa placeholder).
 * @param {string | undefined | null} value
 * @returns {boolean}
 */
export function isValidHttpUrl(value) {
  if (isPlaceholderValue(value)) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Kiểm tra địa chỉ email hợp lệ và không phải placeholder.
 * @param {string | undefined | null} value
 * @returns {boolean}
 */
export function isValidEmail(value) {
  if (isPlaceholderValue(value)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/**
 * Thoát ký tự đặc biệt HTML để hiển thị văn bản an toàn từ tệp cấu hình.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
