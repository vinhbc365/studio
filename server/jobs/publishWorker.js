import { config } from '../config.js';
import { db, nowIso } from '../db.js';
import { decryptSecret, encryptSecret } from '../lib/crypto.js';
import { storage } from '../storage/index.js';
import { PlatformPublishError } from '../connectors/errors.js';
import {
  checkFacebookReelStatus,
  publishFacebookReel,
} from '../connectors/facebook.js';
import {
  publishYouTubeVideo,
  refreshYouTubeAccessToken,
} from '../connectors/youtube.js';
import {
  fetchTikTokPublishStatus,
  publishTikTokVideo,
  refreshTikTokAccessToken,
} from '../connectors/tiktok.js';

const activeJobIds = new Set();

function updateJob(jobId, fields) {
  const columns = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    columns.push(`${key} = ?`);
    values.push(value);
  }
  columns.push('updated_at = ?');
  values.push(nowIso());
  values.push(jobId);

  db.prepare(`UPDATE publish_jobs SET ${columns.join(', ')} WHERE id = ?`).run(...values);
}

function getConnection(platform) {
  return db
    .prepare('SELECT * FROM platform_connections WHERE platform = ?')
    .get(platform);
}

function isTokenExpiringSoon(expiresAtIso) {
  if (!expiresAtIso) return false;
  const expMs = new Date(expiresAtIso).getTime();
  return Number.isFinite(expMs) && expMs <= Date.now() + 5 * 60 * 1000;
}

async function getValidAccessToken(platform, conn) {
  const key = config.security.tokenEncryptionKey;
  let accessToken = decryptSecret(conn.access_token_enc, key);
  const refreshToken = conn.refresh_token_enc ? decryptSecret(conn.refresh_token_enc, key) : '';

  if (!isTokenExpiringSoon(conn.token_expires_at)) {
    return accessToken;
  }

  if (platform === 'youtube') {
    const refreshed = await refreshYouTubeAccessToken(refreshToken);
    const newExpiry = new Date(Date.now() + refreshed.expiresInSec * 1000).toISOString();
    db.prepare(
      `UPDATE platform_connections
       SET access_token_enc = ?, token_expires_at = ?, updated_at = ?
       WHERE platform = ?`,
    ).run(encryptSecret(refreshed.accessToken, key), newExpiry, nowIso(), platform);
    return refreshed.accessToken;
  }

  if (platform === 'tiktok') {
    const refreshed = await refreshTikTokAccessToken(refreshToken);
    const newExpiry = new Date(Date.now() + refreshed.expiresInSec * 1000).toISOString();
    db.prepare(
      `UPDATE platform_connections
       SET access_token_enc = ?, refresh_token_enc = ?, token_expires_at = ?, updated_at = ?
       WHERE platform = ?`,
    ).run(
      encryptSecret(refreshed.accessToken, key),
      encryptSecret(refreshed.refreshToken, key),
      newExpiry,
      nowIso(),
      platform,
    );
    return refreshed.accessToken;
  }

  return accessToken;
}

async function executeJob(job) {
  const platform = job.platform;
  const platformCfg = config.platforms[platform];

  if (!platformCfg || !platformCfg.isConfigured()) {
    const missing = platformCfg ? platformCfg.missingEnvVars().join(', ') : platform;
    throw new PlatformPublishError({
      category: 'not_configured',
      code: `${platform.toUpperCase()}_NOT_CONFIGURED`,
      message: `Chưa cấu hình biến môi trường API cho ${platform} (${missing}).`,
      hint: 'Điền OAuth credentials trong tệp .env rồi khởi động lại backend. Hệ thống không giả lập đăng thành công khi thiếu khóa API.',
      markNotReady: true,
    });
  }

  const conn = getConnection(platform);
  if (!conn) {
    throw new PlatformPublishError({
      category: 'permission',
      code: `${platform.toUpperCase()}_NOT_CONNECTED`,
      message: `Chưa kết nối tài khoản ${platform} qua OAuth.`,
      hint: 'Mở mục Kết nối tài khoản ở phía trên và thực hiện OAuth trước khi đăng.',
      markNotReady: true,
    });
  }

  const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(job.video_id);
  if (!video || video.deleted_at) {
    throw new PlatformPublishError({
      category: 'video',
      code: 'VIDEO_DELETED_OR_MISSING',
      message: 'Tệp video nguồn không còn tồn tại hoặc đã bị dọn theo chính sách lưu trữ tạm.',
      hint: 'Hãy tải lại video mới trước khi đăng.',
    });
  }

  const fileExists = await storage.exists(video.storage_key);
  if (!fileExists) {
    throw new PlatformPublishError({
      category: 'video',
      code: 'VIDEO_FILE_NOT_FOUND',
      message: 'Không tìm thấy tệp video trong kho lưu trữ riêng của máy chủ.',
      hint: 'Tệp tạm có thể đã bị xóa; vui lòng tải lại video.',
    });
  }

  const payload = JSON.parse(job.payload_json || '{}');
  const key = config.security.tokenEncryptionKey;

  // Chống đăng trùng khi thử lại: nếu trước đó đã nhận remote_post_id từ API
  // (ví dụ lỗi mạng ở bước kiểm tra trạng thái cuối), chỉ kiểm tra lại trạng thái.
  if (job.remote_post_id) {
    updateJob(job.id, { status: 'processing', error_category: null, error_code: null, error_message: null, error_hint: null });

    if (platform === 'facebook') {
      const pageToken = conn.target_token_enc ? decryptSecret(conn.target_token_enc, key) : '';
      const status = await checkFacebookReelStatus({
        videoId: job.remote_post_id,
        pageAccessToken: pageToken,
      });
      return {
        remotePostId: job.remote_post_id,
        remotePostUrl: status.permalinkUrl,
        finalStatus: 'published',
      };
    }

    if (platform === 'tiktok') {
      const accessToken = await getValidAccessToken('tiktok', conn);
      const st = await fetchTikTokPublishStatus({
        accessToken,
        publishId: job.remote_post_id,
      });
      if (st.status === 'FAILED') {
        throw new PlatformPublishError({
          category: 'api_error',
          code: st.fail_reason || 'TIKTOK_FAILED',
          message: `TikTok báo trạng thái thất bại: ${st.fail_reason || 'Không rõ'}`,
        });
      }
      return {
        remotePostId: st.publicaly_available_post_id?.[0] || job.remote_post_id,
        remotePostUrl: '',
        finalStatus: st.status === 'SEND_TO_USER_INBOX' ? 'draft_uploaded' : 'published',
      };
    }
  }

  updateJob(job.id, {
    status: 'uploading',
    error_category: null,
    error_code: null,
    error_message: null,
    error_hint: null,
  });

  const videoBuffer = await storage.readBuffer(video.storage_key);

  if (platform === 'facebook') {
    const pageToken = conn.target_token_enc ? decryptSecret(conn.target_token_enc, key) : '';
    const result = await publishFacebookReel({
      pageId: conn.selected_target_id,
      pageAccessToken: pageToken,
      videoBuffer,
      title: payload.title,
      description: payload.caption,
      scheduledPublishTime: payload.scheduledAt || '',
      onProgress: ({ stage, remotePostId }) => {
        const patch = { status: stage };
        if (remotePostId) patch.remote_post_id = remotePostId;
        updateJob(job.id, patch);
      },
    });
    return { ...result, finalStatus: 'published' };
  }

  if (platform === 'youtube') {
    const accessToken = await getValidAccessToken('youtube', conn);
    const result = await publishYouTubeVideo({
      accessToken,
      videoBuffer,
      mimeType: video.mime_type,
      title: payload.title,
      description: payload.caption,
      tags: payload.tags,
      privacyStatus: payload.privacyStatus || 'private',
      publishAt: payload.scheduledAt || '',
      madeForKids: Boolean(payload.madeForKids),
      onProgress: ({ stage }) => updateJob(job.id, { status: stage }),
    });
    return { ...result, finalStatus: 'published' };
  }

  if (platform === 'tiktok') {
    const accessToken = await getValidAccessToken('tiktok', conn);
    const result = await publishTikTokVideo({
      accessToken,
      videoBuffer,
      mimeType: video.mime_type,
      mode: payload.tiktokMode === 'inbox' ? 'inbox' : 'direct',
      caption: payload.caption || payload.title,
      privacyLevel: payload.privacyLevel || 'SELF_ONLY',
      disableComment: Boolean(payload.disableComment),
      disableDuet: Boolean(payload.disableDuet),
      disableStitch: Boolean(payload.disableStitch),
      onProgress: ({ stage, remotePostId }) => {
        const patch = { status: stage };
        if (remotePostId) patch.remote_post_id = remotePostId;
        updateJob(job.id, patch);
      },
    });
    return result;
  }

  throw new PlatformPublishError({
    category: 'api_error',
    code: 'UNSUPPORTED_PLATFORM',
    message: `Nền tảng không được hỗ trợ: ${platform}`,
  });
}

/**
 * Đưa một job độc lập vào xử lý nền (không chặn request HTTP).
 */
export function enqueueJob(jobId) {
  if (activeJobIds.has(jobId)) return;
  activeJobIds.add(jobId);

  setImmediate(async () => {
    try {
      const job = db.prepare('SELECT * FROM publish_jobs WHERE id = ?').get(jobId);
      if (!job) return;
      if (job.status === 'published' || job.status === 'draft_uploaded') return;

      const result = await executeJob(job);
      updateJob(job.id, {
        status: result.finalStatus || 'published',
        remote_post_id: result.remotePostId || job.remote_post_id || null,
        remote_post_url: result.remotePostUrl || null,
        error_category: null,
        error_code: null,
        error_message: null,
        error_hint: null,
      });
    } catch (err) {
      if (err instanceof PlatformPublishError) {
        updateJob(jobId, {
          status: err.markNotReady ? 'not_ready' : 'failed',
          error_category: err.category,
          error_code: err.code,
          error_message: err.message,
          error_hint: err.hint || null,
        });
      } else {
        updateJob(jobId, {
          status: 'failed',
          error_category: 'api_error',
          error_code: 'UNEXPECTED_ERROR',
          error_message: err?.message || 'Lỗi không xác định khi xử lý tác vụ đăng video.',
          error_hint: 'Kiểm tra log máy chủ backend để xem chi tiết.',
        });
      }
    } finally {
      activeJobIds.delete(jobId);
    }
  });
}

/**
 * Khôi phục các job đang ở trạng thái `queued` khi máy chủ khởi động lại.
 */
export function recoverQueuedJobs() {
  const rows = db
    .prepare("SELECT id FROM publish_jobs WHERE status = 'queued' ORDER BY created_at ASC")
    .all();
  rows.forEach((row) => enqueueJob(row.id));
}

/**
 * Dọn dẹp định kỳ các tệp video tạm đã hết hạn lưu giữ (VIDEO_RETENTION_HOURS)
 * và không còn tác vụ nào đang chờ/đang chạy tham chiếu tới.
 */
export async function cleanupExpiredVideos() {
  const now = nowIso();
  const expired = db
    .prepare(
      `SELECT v.id, v.storage_key
       FROM videos v
       WHERE v.deleted_at IS NULL
         AND v.expires_at <= ?
         AND NOT EXISTS (
           SELECT 1 FROM publish_jobs j
           WHERE j.video_id = v.id
             AND j.status IN ('queued', 'uploading', 'processing')
         )`,
    )
    .all(now);

  for (const video of expired) {
    try {
      await storage.remove(video.storage_key);
      db.prepare('UPDATE videos SET deleted_at = ? WHERE id = ?').run(nowIso(), video.id);
    } catch {
      // Bỏ qua lỗi xóa lẻ để thử lại ở chu kỳ sau
    }
  }

  // Dọn phiên đăng nhập & oauth_states hết hạn
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').run(now);
}

export function startBackgroundWorkers() {
  recoverQueuedJobs();
  cleanupExpiredVideos().catch(() => {});
  const timer = setInterval(() => {
    cleanupExpiredVideos().catch(() => {});
  }, 15 * 60 * 1000);
  timer.unref();
}
