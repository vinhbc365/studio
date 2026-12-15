import { config } from '../config.js';
import { addHoursIso, db, nowIso } from '../db.js';
import { generateRandomToken, safeEqual, sha256Hex } from '../lib/crypto.js';

export const SESSION_COOKIE_NAME = 'vinh_admin_sid';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const loginAttempts = new Map();

export function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return map;
  cookieHeader.split(';').forEach((part) => {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) return;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  });
  return map;
}

export function getClientIp(req) {
  if (config.trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkLoginRateLimit(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  const history = (loginAttempts.get(ip) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);
  loginAttempts.set(ip, history);

  if (history.length >= LOGIN_MAX_ATTEMPTS) {
    const oldest = history[0];
    const retryAfterSec = Math.max(1, Math.ceil((LOGIN_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  const history = (loginAttempts.get(ip) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);
  history.push(now);
  loginAttempts.set(ip, history);
}

export function clearFailedLogins(req) {
  loginAttempts.delete(getClientIp(req));
}

export function createAdminSession(username) {
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const csrfToken = generateRandomToken(24);
  const createdAt = nowIso();
  const expiresAt = addHoursIso(config.admin.sessionTtlHours);

  db.prepare(
    `INSERT INTO admin_sessions (token_hash, csrf_token, username, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(tokenHash, csrfToken, username, createdAt, expiresAt);

  return { rawToken, csrfToken, expiresAt };
}

export function deleteAdminSession(rawToken) {
  if (!rawToken) return;
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha256Hex(rawToken));
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const row = db
    .prepare(
      `SELECT token_hash, csrf_token, username, created_at, expires_at
       FROM admin_sessions WHERE token_hash = ?`,
    )
    .get(tokenHash);

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    rawToken,
    csrfToken: row.csrf_token,
    username: row.username,
    expiresAt: row.expires_at,
  };
}

export function setSessionCookie(res, rawToken) {
  const maxAgeSec = Math.floor(config.admin.sessionTtlHours * 3600);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (config.isProduction || config.appBaseUrl.startsWith('https://')) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (config.isProduction || config.appBaseUrl.startsWith('https://')) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function requireAdminAuth(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({
      error: 'Phiên đăng nhập quản trị đã hết hạn hoặc chưa đăng nhập.',
      code: 'UNAUTHENTICATED',
    });
  }
  req.adminSession = session;
  return next();
}

export function requireCsrf(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }
  const headerToken = req.headers['x-csrf-token'];
  if (
    typeof headerToken !== 'string' ||
    !req.adminSession ||
    !safeEqual(headerToken, req.adminSession.csrfToken)
  ) {
    return res.status(403).json({
      error: 'Thiếu hoặc sai mã chống giả mạo CSRF. Hãy tải lại trang quản trị.',
      code: 'INVALID_CSRF',
    });
  }
  return next();
}
