import 'dotenv/config';
import { resolve } from 'node:path';
import crypto from 'node:crypto';

const PLACEHOLDER_RE = /^YOUR_[A-Z0-9_]+$/i;

function cleanEnv(name, fallback = '') {
  const raw = process.env[name];
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || PLACEHOLDER_RE.test(trimmed)) return '';
  return trimmed;
}

function parseBool(name, fallback = false) {
  const raw = cleanEnv(name);
  if (!raw) return fallback;
  return raw.toLowerCase() === 'true' || raw === '1';
}

function parsePositiveNumber(name, fallback) {
  const raw = Number(cleanEnv(name));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

const isProduction = cleanEnv('NODE_ENV', 'development') === 'production';

// Khóa mã hóa AES-256-GCM cho token OAuth lưu trong DB.
// Nếu chưa cấu hình ở môi trường dev, tự tạo khóa tạm trong phiên (và cảnh báo rõ).
const configuredEncryptionKey = cleanEnv('TOKEN_ENCRYPTION_KEY');
const hasValidEncryptionKey = /^[0-9a-fA-F]{64}$/.test(configuredEncryptionKey);
const ephemeralDevKey = !isProduction ? crypto.randomBytes(32).toString('hex') : '';

const appBaseUrl = cleanEnv('APP_BASE_URL', 'http://localhost:5173').replace(/\/+$/, '');

export const config = {
  isProduction,
  port: parsePositiveNumber('PORT', 8787),
  appBaseUrl,
  trustProxy: parseBool('TRUST_PROXY', false),

  admin: {
    username: cleanEnv('ADMIN_USERNAME', 'admin'),
    passwordHash: cleanEnv('ADMIN_PASSWORD_HASH'),
    plainPassword: cleanEnv('ADMIN_PASSWORD'),
    sessionTtlHours: parsePositiveNumber('SESSION_TTL_HOURS', 12),
    isConfigured: Boolean(cleanEnv('ADMIN_PASSWORD_HASH') || cleanEnv('ADMIN_PASSWORD')),
  },

  security: {
    hasValidEncryptionKey,
    tokenEncryptionKey: hasValidEncryptionKey ? configuredEncryptionKey : ephemeralDevKey,
  },

  database: {
    path: resolve(cleanEnv('DATABASE_PATH', './data/app.db')),
  },

  storage: {
    driver: cleanEnv('STORAGE_DRIVER', 'local').toLowerCase(),
    localDir: resolve(cleanEnv('STORAGE_LOCAL_DIR', './storage/videos')),
    maxSizeMb: parsePositiveNumber('VIDEO_MAX_SIZE_MB', 500),
    retentionHours: parsePositiveNumber('VIDEO_RETENTION_HOURS', 24),
    s3: {
      endpoint: cleanEnv('S3_ENDPOINT'),
      region: cleanEnv('S3_REGION', 'auto'),
      bucket: cleanEnv('S3_BUCKET'),
      accessKeyId: cleanEnv('S3_ACCESS_KEY_ID'),
      secretAccessKey: cleanEnv('S3_SECRET_ACCESS_KEY'),
    },
  },

  platforms: {
    facebook: {
      appId: cleanEnv('META_APP_ID'),
      appSecret: cleanEnv('META_APP_SECRET'),
      graphVersion: cleanEnv('META_GRAPH_VERSION', 'v25.0'),
      appApproved: parseBool('META_APP_APPROVED', false),
      redirectUri: `${appBaseUrl}/api/oauth/facebook/callback`,
      scopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
      missingEnvVars() {
        const missing = [];
        if (!this.appId) missing.push('META_APP_ID');
        if (!this.appSecret) missing.push('META_APP_SECRET');
        return missing;
      },
      isConfigured() {
        return this.missingEnvVars().length === 0;
      },
    },

    youtube: {
      clientId: cleanEnv('GOOGLE_CLIENT_ID'),
      clientSecret: cleanEnv('GOOGLE_CLIENT_SECRET'),
      appVerified: parseBool('YOUTUBE_APP_VERIFIED', false),
      redirectUri: `${appBaseUrl}/api/oauth/youtube/callback`,
      scopes: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
      ],
      missingEnvVars() {
        const missing = [];
        if (!this.clientId) missing.push('GOOGLE_CLIENT_ID');
        if (!this.clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
        return missing;
      },
      isConfigured() {
        return this.missingEnvVars().length === 0;
      },
    },

    tiktok: {
      clientKey: cleanEnv('TIKTOK_CLIENT_KEY'),
      clientSecret: cleanEnv('TIKTOK_CLIENT_SECRET'),
      scopes: cleanEnv('TIKTOK_SCOPES', 'user.info.basic,video.publish,video.upload')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      appAudited: parseBool('TIKTOK_APP_AUDITED', false),
      redirectUri: `${appBaseUrl}/api/oauth/tiktok/callback`,
      missingEnvVars() {
        const missing = [];
        if (!this.clientKey) missing.push('TIKTOK_CLIENT_KEY');
        if (!this.clientSecret) missing.push('TIKTOK_CLIENT_SECRET');
        return missing;
      },
      isConfigured() {
        return this.missingEnvVars().length === 0;
      },
    },
  },
};
