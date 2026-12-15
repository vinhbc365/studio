import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

import { config } from './config.js';
import { addHoursIso, addMinutesIso, db, nowIso } from './db.js';
import {
  decryptSecret,
  encryptSecret,
  generatePkcePair,
  generateRandomToken,
  safeEqual,
  verifyPasswordHash,
} from './lib/crypto.js';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  clearSessionCookie,
  createAdminSession,
  deleteAdminSession,
  getSessionFromRequest,
  recordFailedLogin,
  requireAdminAuth,
  requireCsrf,
  setSessionCookie,
} from './middleware/auth.js';
import {
  ALLOWED_VIDEO_MIMES,
  computeFileSha256,
  storage,
  verifyVideoSignature,
} from './storage/index.js';
import { ERROR_CATEGORY_LABELS, PlatformPublishError } from './connectors/errors.js';
import {
  exchangeFacebookCode,
  getFacebookAuthUrl,
  revokeFacebookConnection,
} from './connectors/facebook.js';
import {
  exchangeYouTubeCode,
  getYouTubeAuthUrl,
  revokeYouTubeToken,
} from './connectors/youtube.js';
import {
  exchangeTikTokCode,
  getTikTokAuthUrl,
  revokeTikTokToken,
} from './connectors/tiktok.js';
import {
  cleanupExpiredVideos,
  enqueueJob,
  startBackgroundWorkers,
} from './jobs/publishWorker.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');

const app = express();

if (config.trustProxy) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers mặc định
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (req.path.startsWith('/api/admin') || req.path.startsWith('/admin')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// Thư mục tạm cho Multer (tách riêng khỏi thư mục công khai)
const uploadTempDir = join(os.tmpdir(), 'vinhstack-video-uploads');
fs.mkdirSync(uploadTempDir, { recursive: true });

const uploadMiddleware = multer({
  dest: uploadTempDir,
  limits: {
    fileSize: config.storage.maxSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_VIDEO_MIMES.has(file.mimetype)) {
      return cb(
        new Error(
          'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận video MP4 (.mp4), QuickTime (.mov) hoặc WebM (.webm).',
        ),
      );
    }
    return cb(null, true);
  },
});

function verifyAdminCredentials(username, password) {
  if (!config.admin.isConfigured) return false;
  if (!safeEqual(String(username || '').trim(), config.admin.username)) return false;

  if (config.admin.passwordHash) {
    return verifyPasswordHash(String(password || ''), config.admin.passwordHash);
  }

  // Fallback chỉ cho dev local khi người dùng đặt ADMIN_PASSWORD thay vì hash
  if (!config.isProduction && config.admin.plainPassword) {
    return safeEqual(String(password || ''), config.admin.plainPassword);
  }

  return false;
}

function buildPlatformStatusList() {
  const rows = db.prepare('SELECT * FROM platform_connections').all();
  const byPlatform = new Map(rows.map((r) => [r.platform, r]));

  const makeItem = (platform) => {
    const cfg = config.platforms[platform];
    const conn = byPlatform.get(platform);
    const missingEnv = cfg.missingEnvVars();
    const isConfigured = missingEnv.length === 0;
    const meta = conn?.metadata_json ? JSON.parse(conn.metadata_json) : {};

    let readiness = 'not_configured';
    let readinessNote = '';

    if (!isConfigured) {
      readiness = 'not_configured';
      readinessNote = `Thiếu biến môi trường: ${missingEnv.join(', ')}.`;
    } else if (!conn) {
      readiness = 'not_connected';
      readinessNote = 'Đã cấu hình OAuth app. Cần kết nối tài khoản qua OAuth chính thức.';
    } else if (platform === 'facebook') {
      if (!conn.selected_target_id) {
        readiness = 'needs_selection';
        readinessNote =
          'Đã kết nối tài khoản Meta nhưng chưa chọn Facebook Page. Reels API chỉ hỗ trợ Facebook Page (không hỗ trợ trang cá nhân).';
      } else if (!cfg.appApproved) {
        readiness = 'limited';
        readinessNote =
          'Đã chọn Page. Meta App ở chế độ Development chỉ đăng thử với quản trị viên/tester cho đến khi hoàn tất App Review (META_APP_APPROVED=true).';
      } else {
        readiness = 'ready';
        readinessNote = 'Sẵn sàng đăng Facebook Reels lên Page đã chọn.';
      }
    } else if (platform === 'youtube') {
      readiness = cfg.appVerified ? 'ready' : 'limited';
      readinessNote = cfg.appVerified
        ? 'Sẵn sàng tải video qua YouTube Data API v3 (video dọc đạt chuẩn được YouTube tự nhận diện Shorts).'
        : 'Đã kết nối kênh YouTube. Dự án Google chưa qua YouTube API compliance audit có thể bị giới hạn video ở chế độ riêng tư (YOUTUBE_APP_VERIFIED=false).';
    } else if (platform === 'tiktok') {
      readiness = cfg.appAudited ? 'ready' : 'limited';
      readinessNote = cfg.appAudited
        ? 'Ứng dụng TikTok đã qua Audit — hỗ trợ Direct Post công khai và gửi bản nháp (Inbox).'
        : 'Ứng dụng TikTok chưa qua Audit: Direct Post bị TikTok giới hạn ở chế độ riêng tư (SELF_ONLY) và tối đa 5 tài khoản/24h. Bạn có thể dùng chế độ Gửi bản nháp vào Hộp thư TikTok để hoàn tất đăng trong ứng dụng TikTok.';
    }

    return {
      platform,
      configured: isConfigured,
      missingEnvVars: missingEnv,
      redirectUri: cfg.redirectUri,
      scopes: cfg.scopes,
      connected: Boolean(conn),
      readiness,
      readinessNote,
      account: conn
        ? {
            id: conn.account_id,
            name: conn.account_name,
            selectedTargetId: conn.selected_target_id,
            selectedTargetName: conn.selected_target_name,
            tokenExpiresAt: conn.token_expires_at,
            connectedAt: conn.connected_at,
            scopes: conn.scopes,
            pages: Array.isArray(meta.pages)
              ? meta.pages.map((p) => ({ id: p.id, name: p.name, category: p.category || '' }))
              : undefined,
            creatorInfo: meta.creatorInfo || undefined,
          }
        : null,
      capabilities: {
        supportsScheduling: platform === 'facebook' || platform === 'youtube',
        supportsInboxDraft: platform === 'tiktok',
        appAudited:
          platform === 'tiktok'
            ? cfg.appAudited
            : platform === 'youtube'
              ? cfg.appVerified
              : cfg.appApproved,
      },
    };
  };

  return [makeItem('facebook'), makeItem('youtube'), makeItem('tiktok')];
}

// ---------------------------------------------------------------------------
// Health & Public Status
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storageDriver: config.storage.driver,
    adminConfigured: config.admin.isConfigured,
  });
});

// ---------------------------------------------------------------------------
// Admin Authentication (Session + Rate Limit + CSRF)
// ---------------------------------------------------------------------------
app.get('/api/admin/session', (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.json({
      authenticated: false,
      adminConfigured: config.admin.isConfigured,
      encryptionKeyConfigured: config.security.hasValidEncryptionKey,
    });
  }

  return res.json({
    authenticated: true,
    username: session.username,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
    adminConfigured: config.admin.isConfigured,
    encryptionKeyConfigured: config.security.hasValidEncryptionKey,
    storage: {
      driver: config.storage.driver,
      maxSizeMb: config.storage.maxSizeMb,
      retentionHours: config.storage.retentionHours,
    },
  });
});

app.post('/api/admin/login', (req, res) => {
  if (!config.admin.isConfigured) {
    return res.status(503).json({
      error:
        'Chưa cấu hình mật khẩu quản trị trên máy chủ. Hãy tạo ADMIN_PASSWORD_HASH (bằng lệnh `npm run hash-password`) hoặc đặt ADMIN_PASSWORD trong tệp .env rồi khởi động lại.',
      code: 'ADMIN_NOT_CONFIGURED',
    });
  }

  const rateCheck = checkLoginRateLimit(req);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
    return res.status(429).json({
      error: `Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng chờ ${Math.ceil(rateCheck.retryAfterSec / 60)} phút rồi thử lại.`,
      code: 'RATE_LIMITED',
    });
  }

  const { username, password } = req.body || {};
  if (!verifyAdminCredentials(username, password)) {
    recordFailedLogin(req);
    return res.status(401).json({
      error: 'Tên đăng nhập hoặc mật khẩu không chính xác.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  clearFailedLogins(req);
  const session = createAdminSession(config.admin.username);
  setSessionCookie(res, session.rawToken);

  return res.json({
    authenticated: true,
    username: config.admin.username,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/admin/logout', requireAdminAuth, requireCsrf, (req, res) => {
  deleteAdminSession(req.adminSession.rawToken);
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// OAuth Callbacks (Meta, Google/YouTube, TikTok) — Backend only
// ---------------------------------------------------------------------------
app.get('/api/oauth/:platform/callback', async (req, res) => {
  const platform = req.params.platform;
  const redirectAdmin = (params) => {
    const u = new URL('/admin/', config.appBaseUrl);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
    return res.redirect(302, u.toString());
  };

  if (!['facebook', 'youtube', 'tiktok'].includes(platform)) {
    return redirectAdmin({ oauth_error: 'Nền tảng OAuth không hợp lệ.' });
  }

  if (req.query.error) {
    const reason = req.query.error_description || req.query.error;
    return redirectAdmin({
      oauth_platform: platform,
      oauth_error: `Người dùng từ chối hoặc nền tảng báo lỗi OAuth: ${reason}`,
    });
  }

  const state = String(req.query.state || '');
  const code = String(req.query.code || '');
  if (!state || !code) {
    return redirectAdmin({
      oauth_platform: platform,
      oauth_error: 'Thiếu tham số state hoặc code trong OAuth callback.',
    });
  }

  const stateRow = db
    .prepare('SELECT * FROM oauth_states WHERE state = ? AND platform = ?')
    .get(state, platform);

  if (!stateRow || new Date(stateRow.expires_at).getTime() <= Date.now()) {
    if (stateRow) db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);
    return redirectAdmin({
      oauth_platform: platform,
      oauth_error: 'Phiên xác thực OAuth đã hết hạn hoặc không hợp lệ (state mismatch).',
    });
  }
  db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

  const encKey = config.security.tokenEncryptionKey;
  if (!encKey) {
    return redirectAdmin({
      oauth_platform: platform,
      oauth_error: 'Máy chủ thiếu TOKEN_ENCRYPTION_KEY hợp lệ để mã hóa token OAuth.',
    });
  }

  try {
    const now = nowIso();

    if (platform === 'facebook') {
      const result = await exchangeFacebookCode(code);
      const firstPage = result.pages[0] || null;
      const pagesStored = result.pages.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category || '',
        access_token_enc: encryptSecret(p.access_token || '', encKey),
      }));
      const expiresAt = result.expiresInSec
        ? new Date(Date.now() + result.expiresInSec * 1000).toISOString()
        : null;

      db.prepare(
        `INSERT INTO platform_connections (
          platform, account_id, account_name, selected_target_id, selected_target_name,
          access_token_enc, refresh_token_enc, target_token_enc, scopes, token_expires_at,
          metadata_json, connected_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(platform) DO UPDATE SET
          account_id=excluded.account_id,
          account_name=excluded.account_name,
          selected_target_id=excluded.selected_target_id,
          selected_target_name=excluded.selected_target_name,
          access_token_enc=excluded.access_token_enc,
          target_token_enc=excluded.target_token_enc,
          scopes=excluded.scopes,
          token_expires_at=excluded.token_expires_at,
          metadata_json=excluded.metadata_json,
          updated_at=excluded.updated_at`,
      ).run(
        'facebook',
        result.accountId,
        result.accountName,
        firstPage?.id || null,
        firstPage?.name || null,
        encryptSecret(result.userAccessToken, encKey),
        firstPage?.access_token ? encryptSecret(firstPage.access_token, encKey) : null,
        config.platforms.facebook.scopes.join(','),
        expiresAt,
        JSON.stringify({ pages: pagesStored }),
        now,
        now,
      );
    } else if (platform === 'youtube') {
      const result = await exchangeYouTubeCode(code);
      const expiresAt = new Date(Date.now() + result.expiresInSec * 1000).toISOString();

      db.prepare(
        `INSERT INTO platform_connections (
          platform, account_id, account_name, selected_target_id, selected_target_name,
          access_token_enc, refresh_token_enc, target_token_enc, scopes, token_expires_at,
          metadata_json, connected_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, '{}', ?, ?)
        ON CONFLICT(platform) DO UPDATE SET
          account_id=excluded.account_id,
          account_name=excluded.account_name,
          selected_target_id=excluded.selected_target_id,
          selected_target_name=excluded.selected_target_name,
          access_token_enc=excluded.access_token_enc,
          refresh_token_enc=COALESCE(NULLIF(excluded.refresh_token_enc, ''), platform_connections.refresh_token_enc),
          scopes=excluded.scopes,
          token_expires_at=excluded.token_expires_at,
          updated_at=excluded.updated_at`,
      ).run(
        'youtube',
        result.accountId,
        result.accountName,
        result.accountId,
        result.accountName,
        encryptSecret(result.accessToken, encKey),
        result.refreshToken ? encryptSecret(result.refreshToken, encKey) : '',
        result.scope,
        expiresAt,
        now,
        now,
      );
    } else if (platform === 'tiktok') {
      const result = await exchangeTikTokCode(code, stateRow.code_verifier || '');
      const expiresAt = new Date(Date.now() + result.expiresInSec * 1000).toISOString();

      db.prepare(
        `INSERT INTO platform_connections (
          platform, account_id, account_name, selected_target_id, selected_target_name,
          access_token_enc, refresh_token_enc, target_token_enc, scopes, token_expires_at,
          metadata_json, connected_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)
        ON CONFLICT(platform) DO UPDATE SET
          account_id=excluded.account_id,
          account_name=excluded.account_name,
          selected_target_id=excluded.selected_target_id,
          selected_target_name=excluded.selected_target_name,
          access_token_enc=excluded.access_token_enc,
          refresh_token_enc=COALESCE(NULLIF(excluded.refresh_token_enc, ''), platform_connections.refresh_token_enc),
          scopes=excluded.scopes,
          token_expires_at=excluded.token_expires_at,
          metadata_json=excluded.metadata_json,
          updated_at=excluded.updated_at`,
      ).run(
        'tiktok',
        result.accountId,
        result.accountName,
        result.accountId,
        result.accountName,
        encryptSecret(result.accessToken, encKey),
        result.refreshToken ? encryptSecret(result.refreshToken, encKey) : '',
        result.scope,
        expiresAt,
        JSON.stringify({ creatorInfo: result.creatorInfo }),
        now,
        now,
      );
    }

    return redirectAdmin({ oauth_platform: platform, oauth_success: '1' });
  } catch (err) {
    return redirectAdmin({
      oauth_platform: platform,
      oauth_error: err?.message || 'Trao đổi OAuth token thất bại.',
    });
  }
});

// ---------------------------------------------------------------------------
// Protected Admin Routes (All require Admin Session + CSRF on writes)
// ---------------------------------------------------------------------------
app.get('/api/admin/connectors', requireAdminAuth, (_req, res) => {
  res.json({ connectors: buildPlatformStatusList() });
});

app.post('/api/admin/connectors/:platform/oauth-start', requireAdminAuth, requireCsrf, (req, res) => {
  const platform = req.params.platform;
  if (!['facebook', 'youtube', 'tiktok'].includes(platform)) {
    return res.status(400).json({ error: 'Nền tảng không hợp lệ.' });
  }

  if (!config.security.tokenEncryptionKey) {
    return res.status(503).json({
      error: 'Thiếu TOKEN_ENCRYPTION_KEY (64 ký tự hex) trong .env để mã hóa token OAuth phía máy chủ.',
      code: 'ENCRYPTION_KEY_MISSING',
    });
  }

  try {
    const state = generateRandomToken(24);
    let codeVerifier = null;
    let authorizeUrl = '';

    if (platform === 'facebook') {
      authorizeUrl = getFacebookAuthUrl(state);
    } else if (platform === 'youtube') {
      authorizeUrl = getYouTubeAuthUrl(state);
    } else if (platform === 'tiktok') {
      const pkce = generatePkcePair();
      codeVerifier = pkce.codeVerifier;
      authorizeUrl = getTikTokAuthUrl(state, pkce.codeChallenge);
    }

    db.prepare(
      `INSERT INTO oauth_states (state, platform, code_verifier, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(state, platform, codeVerifier, nowIso(), addMinutesIso(15));

    return res.json({ authorizeUrl });
  } catch (err) {
    if (err instanceof PlatformPublishError) {
      return res.status(400).json({
        error: err.message,
        hint: err.hint,
        code: err.code,
        category: err.category,
      });
    }
    return res.status(500).json({ error: err?.message || 'Không thể tạo liên kết OAuth.' });
  }
});

app.post(
  '/api/admin/connectors/facebook/select-page',
  requireAdminAuth,
  requireCsrf,
  (req, res) => {
    const pageId = String(req.body?.pageId || '').trim();
    const conn = db
      .prepare("SELECT * FROM platform_connections WHERE platform = 'facebook'")
      .get();
    if (!conn) {
      return res.status(404).json({ error: 'Chưa kết nối tài khoản Facebook.' });
    }

    const meta = conn.metadata_json ? JSON.parse(conn.metadata_json) : {};
    const pages = Array.isArray(meta.pages) ? meta.pages : [];
    const target = pages.find((p) => p.id === pageId);
    if (!target) {
      return res.status(400).json({ error: 'Không tìm thấy Facebook Page trong danh sách quản trị.' });
    }

    db.prepare(
      `UPDATE platform_connections
       SET selected_target_id = ?, selected_target_name = ?, target_token_enc = ?, updated_at = ?
       WHERE platform = 'facebook'`,
    ).run(target.id, target.name, target.access_token_enc || null, nowIso());

    return res.json({ ok: true, selectedPage: { id: target.id, name: target.name } });
  },
);

app.delete('/api/admin/connectors/:platform', requireAdminAuth, requireCsrf, async (req, res) => {
  const platform = req.params.platform;
  if (!['facebook', 'youtube', 'tiktok'].includes(platform)) {
    return res.status(400).json({ error: 'Nền tảng không hợp lệ.' });
  }

  const conn = db
    .prepare('SELECT * FROM platform_connections WHERE platform = ?')
    .get(platform);
  if (conn && config.security.tokenEncryptionKey) {
    try {
      const accessToken = decryptSecret(conn.access_token_enc, config.security.tokenEncryptionKey);
      if (platform === 'facebook') await revokeFacebookConnection(accessToken);
      if (platform === 'youtube') await revokeYouTubeToken(accessToken);
      if (platform === 'tiktok') await revokeTikTokToken(accessToken);
    } catch {
      // Vẫn xóa kết nối cục bộ nếu nhà cung cấp đã thu hồi trước đó
    }
  }

  db.prepare('DELETE FROM platform_connections WHERE platform = ?').run(platform);
  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Private Video Upload, Listing, Authenticated Range Stream & Delete
// ---------------------------------------------------------------------------
app.post('/api/admin/videos', requireAdminAuth, requireCsrf, (req, res) => {
  uploadMiddleware.single('video')(req, res, async (uploadErr) => {
    if (uploadErr) {
      const isTooLarge = uploadErr.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({
        error: isTooLarge
          ? `Tệp video vượt quá dung lượng tối đa ${config.storage.maxSizeMb} MB.`
          : uploadErr.message || 'Tải tệp video thất bại.',
        code: isTooLarge ? 'FILE_TOO_LARGE' : 'UPLOAD_INVALID',
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Chưa chọn tệp video để tải lên.' });
    }

    const tempPath = req.file.path;
    try {
      const sig = await verifyVideoSignature(tempPath);
      if (!sig.valid) {
        await fsp.unlink(tempPath).catch(() => {});
        return res.status(400).json({
          error:
            'Nội dung tệp không khớp chữ ký video MP4/MOV/WebM hợp lệ. Tệp đã bị từ chối vì lý do bảo mật.',
          code: 'INVALID_VIDEO_SIGNATURE',
        });
      }

      const videoId = crypto.randomUUID();
      const safeExt =
        ALLOWED_VIDEO_MIMES.get(req.file.mimetype) ||
        extname(req.file.originalname || '').toLowerCase() ||
        '.mp4';
      const storageKey = `${videoId}${safeExt}`;
      const checksum = await computeFileSha256(tempPath);

      await storage.moveFromTemp(tempPath, storageKey);

      const durationSec = Number(req.body?.durationSec) || null;
      const width = Number(req.body?.width) || null;
      const height = Number(req.body?.height) || null;
      const createdAt = nowIso();
      const expiresAt = addHoursIso(config.storage.retentionHours);

      db.prepare(
        `INSERT INTO videos (
          id, original_name, storage_driver, storage_key, mime_type, size_bytes,
          checksum_sha256, duration_sec, width, height, created_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        videoId,
        req.file.originalname || `video${safeExt}`,
        storage.driver,
        storageKey,
        req.file.mimetype,
        req.file.size,
        checksum,
        durationSec,
        width,
        height,
        createdAt,
        expiresAt,
      );

      return res.status(201).json({
        video: {
          id: videoId,
          originalName: req.file.originalname || `video${safeExt}`,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          durationSec,
          width,
          height,
          createdAt,
          expiresAt,
          streamUrl: `/api/admin/videos/${videoId}/stream`,
        },
      });
    } catch (err) {
      await fsp.unlink(tempPath).catch(() => {});
      return res.status(500).json({
        error: err?.message || 'Không thể lưu trữ video trên máy chủ.',
      });
    }
  });
});

app.get('/api/admin/videos', requireAdminAuth, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, original_name, storage_driver, mime_type, size_bytes, duration_sec,
              width, height, created_at, expires_at
       FROM videos
       WHERE deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 30`,
    )
    .all();

  res.json({
    videos: rows.map((v) => ({
      id: v.id,
      originalName: v.original_name,
      storageDriver: v.storage_driver,
      mimeType: v.mime_type,
      sizeBytes: v.size_bytes,
      durationSec: v.duration_sec,
      width: v.width,
      height: v.height,
      createdAt: v.created_at,
      expiresAt: v.expires_at,
      streamUrl: `/api/admin/videos/${v.id}/stream`,
    })),
  });
});

app.get('/api/admin/videos/:id/stream', requireAdminAuth, async (req, res) => {
  const video = db
    .prepare('SELECT * FROM videos WHERE id = ? AND deleted_at IS NULL')
    .get(req.params.id);
  if (!video) {
    return res.status(404).json({ error: 'Không tìm thấy video.' });
  }

  try {
    const stat = await storage.stat(video.storage_key);
    const fileSize = stat.size;
    const range = req.headers.range;

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', video.mime_type);

    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (!match) return res.status(416).end();
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
      if (start >= fileSize || end < start) return res.status(416).end();

      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      storage.createReadStream(video.storage_key, { start, end }).pipe(res);
      return undefined;
    }

    res.setHeader('Content-Length', String(fileSize));
    storage.createReadStream(video.storage_key).pipe(res);
    return undefined;
  } catch {
    return res.status(404).json({ error: 'Tệp video không còn trong kho lưu trữ.' });
  }
});

app.delete('/api/admin/videos/:id', requireAdminAuth, requireCsrf, async (req, res) => {
  const video = db
    .prepare('SELECT * FROM videos WHERE id = ? AND deleted_at IS NULL')
    .get(req.params.id);
  if (!video) {
    return res.status(404).json({ error: 'Không tìm thấy video.' });
  }

  const activeJob = db
    .prepare(
      `SELECT id FROM publish_jobs
       WHERE video_id = ? AND status IN ('queued', 'uploading', 'processing') LIMIT 1`,
    )
    .get(video.id);
  if (activeJob) {
    return res.status(409).json({
      error: 'Video đang được sử dụng bởi tác vụ đăng đang chạy, chưa thể xóa ngay.',
    });
  }

  await storage.remove(video.storage_key);
  db.prepare('UPDATE videos SET deleted_at = ? WHERE id = ?').run(nowIso(), video.id);
  return res.json({ ok: true });
});

app.post('/api/admin/videos/cleanup', requireAdminAuth, requireCsrf, async (_req, res) => {
  await cleanupExpiredVideos();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Cross-Posting Batch Creation, Job Tracking & Safe Non-Duplicate Retry
// ---------------------------------------------------------------------------
app.post('/api/admin/publish', requireAdminAuth, requireCsrf, (req, res) => {
  const {
    videoId,
    commonTitle = '',
    commonCaption = '',
    commonTags = [],
    targets = [],
  } = req.body || {};

  if (!videoId) {
    return res.status(400).json({ error: 'Vui lòng tải lên hoặc chọn một video trước khi đăng.' });
  }

  const video = db
    .prepare('SELECT * FROM videos WHERE id = ? AND deleted_at IS NULL')
    .get(videoId);
  if (!video) {
    return res.status(404).json({ error: 'Video không tồn tại hoặc đã hết hạn lưu trữ.' });
  }

  if (!Array.isArray(targets) || targets.length === 0) {
    return res.status(400).json({ error: 'Hãy chọn ít nhất một nền tảng để đăng.' });
  }

  const validPlatforms = new Set(['facebook', 'youtube', 'tiktok']);
  const seen = new Set();
  const normalizedTargets = [];

  for (const t of targets) {
    const p = String(t?.platform || '').toLowerCase();
    if (!validPlatforms.has(p) || seen.has(p)) continue;
    seen.add(p);

    if (p === 'tiktok' && t.scheduledAt) {
      return res.status(400).json({
        error: 'TikTok Content Posting API hiện không hỗ trợ lên lịch đăng qua API. Vui lòng tắt lịch hẹn cho TikTok.',
      });
    }

    if (p === 'tiktok' && !t.creatorConsent) {
      return res.status(400).json({
        error: 'Cần xác nhận đồng ý đăng nội dung lên TikTok theo yêu cầu TikTok Content Sharing Guidelines.',
      });
    }

    normalizedTargets.push({
      platform: p,
      title: String(t.title ?? commonTitle).trim(),
      caption: String(t.caption ?? commonCaption).trim(),
      tags: Array.isArray(t.tags) ? t.tags : commonTags,
      privacyStatus: t.privacyStatus || 'private',
      madeForKids: Boolean(t.madeForKids),
      scheduledAt: p === 'tiktok' ? '' : String(t.scheduledAt || '').trim(),
      tiktokMode: t.tiktokMode === 'inbox' ? 'inbox' : 'direct',
      privacyLevel: t.privacyLevel || 'SELF_ONLY',
      disableComment: Boolean(t.disableComment),
      disableDuet: Boolean(t.disableDuet),
      disableStitch: Boolean(t.disableStitch),
    });
  }

  if (normalizedTargets.length === 0) {
    return res.status(400).json({ error: 'Danh sách nền tảng không hợp lệ.' });
  }

  const batchId = crypto.randomUUID();
  const now = nowIso();
  const tagsList = Array.isArray(commonTags)
    ? commonTags.map((x) => String(x).trim()).filter(Boolean)
    : [];

  db.prepare(
    `INSERT INTO publish_batches (id, video_id, common_title, common_caption, common_tags, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(batchId, videoId, String(commonTitle).trim(), String(commonCaption).trim(), JSON.stringify(tagsList), now);

  const createdJobs = [];
  const insertJobStmt = db.prepare(
    `INSERT INTO publish_jobs (
      id, batch_id, video_id, platform, idempotency_key, payload_json, status,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?)`,
  );

  for (const target of normalizedTargets) {
    const jobId = crypto.randomUUID();
    const idempotencyKey = `${batchId}:${target.platform}`;
    insertJobStmt.run(
      jobId,
      batchId,
      videoId,
      target.platform,
      idempotencyKey,
      JSON.stringify(target),
      now,
      now,
    );
    createdJobs.push({ id: jobId, platform: target.platform, status: 'queued' });
    enqueueJob(jobId);
  }

  return res.status(201).json({ batchId, jobs: createdJobs });
});

app.get('/api/admin/jobs', requireAdminAuth, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT j.*, v.original_name AS video_name, b.common_title
       FROM publish_jobs j
       JOIN videos v ON v.id = j.video_id
       JOIN publish_batches b ON b.id = j.batch_id
       ORDER BY j.created_at DESC
       LIMIT 60`,
    )
    .all();

  res.json({
    jobs: rows.map((j) => {
      const payload = JSON.parse(j.payload_json || '{}');
      return {
        id: j.id,
        batchId: j.batch_id,
        videoId: j.video_id,
        videoName: j.video_name,
        platform: j.platform,
        title: payload.title || j.common_title || j.video_name,
        caption: payload.caption || '',
        tiktokMode: payload.tiktokMode || null,
        scheduledAt: payload.scheduledAt || null,
        status: j.status,
        remotePostId: j.remote_post_id,
        remotePostUrl: j.remote_post_url,
        errorCategory: j.error_category,
        errorCategoryLabel: j.error_category ? ERROR_CATEGORY_LABELS[j.error_category] || j.error_category : null,
        errorCode: j.error_code,
        errorMessage: j.error_message,
        errorHint: j.error_hint,
        retryCount: j.retry_count,
        createdAt: j.created_at,
        updatedAt: j.updated_at,
      };
    }),
  });
});

app.post('/api/admin/jobs/:id/retry', requireAdminAuth, requireCsrf, (req, res) => {
  const job = db.prepare('SELECT * FROM publish_jobs WHERE id = ?').get(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Không tìm thấy tác vụ.' });
  }

  if (job.status === 'published' || job.status === 'draft_uploaded') {
    return res.status(409).json({
      error: 'Tác vụ này đã hoàn tất trên nền tảng. Không cho phép gửi lại để tránh tạo bài trùng.',
      code: 'ALREADY_PUBLISHED',
    });
  }

  if (job.status === 'queued' || job.status === 'uploading' || job.status === 'processing') {
    return res.status(409).json({
      error: 'Tác vụ đang trong hàng đợi hoặc đang xử lý.',
      code: 'JOB_IN_PROGRESS',
    });
  }

  db.prepare(
    `UPDATE publish_jobs
     SET status = 'queued', retry_count = retry_count + 1,
         error_category = NULL, error_code = NULL, error_message = NULL, error_hint = NULL,
         updated_at = ?
     WHERE id = ?`,
  ).run(nowIso(), job.id);

  enqueueJob(job.id);
  return res.json({ ok: true, id: job.id, status: 'queued' });
});

// ---------------------------------------------------------------------------
// Static Frontend Serving (Production / `npm start`)
// ---------------------------------------------------------------------------
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/admin', (_req, res) => {
    res.redirect(301, '/admin/');
  });
  app.get('/admin/', (_req, res) => {
    res.sendFile(join(distDir, 'admin', 'index.html'));
  });
}

startBackgroundWorkers();

app.listen(config.port, () => {
  console.log(`[API] Server listening on http://127.0.0.1:${config.port}`);
  if (!config.admin.isConfigured) {
    console.warn(
      '[WARN] Chưa cấu hình ADMIN_PASSWORD_HASH hoặc ADMIN_PASSWORD trong .env — chức năng đăng nhập /admin sẽ ở trạng thái khóa an toàn.',
    );
  }
  if (!config.security.hasValidEncryptionKey) {
    console.warn(
      '[WARN] Chưa cấu hình TOKEN_ENCRYPTION_KEY (64 ký tự hex). Môi trường dev đang dùng khóa tạm trong bộ nhớ (token OAuth sẽ không giải mã được sau khi khởi động lại).',
    );
  }
});
