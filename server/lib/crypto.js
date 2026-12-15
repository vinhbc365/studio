import crypto from 'node:crypto';

const SCRYPT_KEYLEN = 64;

/**
 * Tạo chuỗi hash mật khẩu quản trị bằng scrypt (định dạng scrypt:<salt>:<hash>).
 * @param {string} password
 * @returns {string}
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/**
 * Xác minh mật khẩu bằng so sánh hằng thời gian (timing-safe).
 * @param {string} password
 * @param {string} storedHash
 * @returns {boolean}
 */
export function verifyPasswordHash(password, storedHash) {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, expectedBuf.length);
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * So sánh chuỗi bí mật hằng thời gian (dùng cho chế độ dev plain password).
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Mã hóa chuỗi bí mật (OAuth access/refresh token) bằng AES-256-GCM.
 * @param {string} plaintext
 * @param {string} keyHex 64 ký tự hex (32 byte)
 * @returns {string}
 */
export function encryptSecret(plaintext, keyHex) {
  if (!plaintext) return '';
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex || '')) {
    throw new Error('TOKEN_ENCRYPTION_KEY không hợp lệ (cần đúng 64 ký tự hex / 32 byte).');
  }
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `gcm:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Giải mã chuỗi bí mật đã mã hóa bằng AES-256-GCM.
 * @param {string} payload
 * @param {string} keyHex
 * @returns {string}
 */
export function decryptSecret(payload, keyHex) {
  if (!payload) return '';
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex || '')) {
    throw new Error('Thiếu TOKEN_ENCRYPTION_KEY hợp lệ để giải mã token.');
  }
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'gcm') {
    throw new Error('Định dạng token mã hóa không hợp lệ.');
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = Buffer.from(keyHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

/**
 * Tạo cặp PKCE (verifier & S256 challenge) cho luồng OAuth (TikTok v2).
 */
export function generatePkcePair() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}
