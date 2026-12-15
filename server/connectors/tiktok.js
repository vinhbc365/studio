import { config } from '../config.js';
import { PlatformPublishError } from './errors.js';

const ttCfg = config.platforms.tiktok;

const CHUNK_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB mỗi chunk (nằm trong giới hạn 5–64 MB của TikTok)

export function getTikTokAuthUrl(state, codeChallenge) {
  if (!ttCfg.isConfigured()) {
    throw new PlatformPublishError({
      category: 'not_configured',
      code: 'TIKTOK_NOT_CONFIGURED',
      message: `Chưa cấu hình biến môi trường TikTok: ${ttCfg.missingEnvVars().join(', ')}.`,
      hint: 'Tạo ứng dụng Content Posting API tại TikTok for Developers và điền TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET vào tệp .env.',
      markNotReady: true,
    });
  }

  const url = new URL('https://www.tiktok.com/v2/auth/authorize/');
  url.searchParams.set('client_key', ttCfg.clientKey);
  url.searchParams.set('scope', ttCfg.scopes.join(','));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', ttCfg.redirectUri);
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

function classifyTikTokError(status, body) {
  const errCode = body?.error?.code || body?.error || `HTTP_${status}`;
  const msg =
    body?.error?.message || body?.error_description || `TikTok API trả về HTTP ${status}.`;

  if (
    status === 401 ||
    errCode === 'access_token_invalid' ||
    errCode === 'invalid_grant'
  ) {
    return new PlatformPublishError({
      category: 'token_expired',
      code: `TIKTOK_${errCode}`,
      message: `Token TikTok đã hết hạn hoặc bị thu hồi: ${msg}`,
      hint: 'Hãy ngắt kết nối và kết nối lại tài khoản TikTok trong mục Kết nối tài khoản.',
    });
  }

  if (errCode === 'unaudited_client_can_only_post_to_private_accounts') {
    return new PlatformPublishError({
      category: 'app_review',
      code: 'TIKTOK_UNAUDITED_PRIVATE_ONLY',
      message:
        'Ứng dụng TikTok chưa qua Audit nên chỉ có thể đăng Direct Post ở chế độ riêng tư (SELF_ONLY) lên tài khoản riêng tư.',
      hint: 'Đây là giới hạn chính sách API của TikTok (không phải lỗi thao tác). Bạn có thể chuyển sang chế độ gửi bản nháp (Inbox) để hoàn tất đăng trong ứng dụng TikTok, hoặc nộp TikTok Content Posting API Audit để mở đăng công khai.',
    });
  }

  if (errCode === 'scope_not_authorized' || status === 403) {
    return new PlatformPublishError({
      category: 'permission',
      code: `TIKTOK_${errCode}`,
      message: `Tài khoản chưa cấp đủ quyền TikTok Content Posting API: ${msg}`,
      hint: 'Cần quyền video.publish (cho Direct Post) hoặc video.upload (cho tải bản nháp vào Hộp thư TikTok).',
    });
  }

  if (errCode === 'rate_limit_exceeded' || errCode === 'spam_risk_too_many_posts' || status === 429) {
    return new PlatformPublishError({
      category: 'rate_limit',
      code: `TIKTOK_${errCode}`,
      message: `Đã chạm giới hạn tần suất hoặc số bài đăng/ngày của TikTok API: ${msg}`,
      hint: 'TikTok giới hạn ~6 yêu cầu init/phút và hạn mức bài đăng hàng ngày. Hãy chờ và thử lại sau.',
    });
  }

  if (/video|duration|size|chunk|format/i.test(String(errCode) + ' ' + msg)) {
    return new PlatformPublishError({
      category: 'video',
      code: `TIKTOK_${errCode}`,
      message: `Video không phù hợp với giới hạn TikTok: ${msg}`,
      hint: 'Kiểm tra định dạng MP4/WebM/MOV và giới hạn thời lượng tối đa của tài khoản creator.',
    });
  }

  return new PlatformPublishError({
    category: 'api_error',
    code: `TIKTOK_${errCode}`,
    message: msg,
    hint: 'Kiểm tra cấu hình ứng dụng TikTok Developer Portal và thử lại.',
  });
}

export async function exchangeTikTokCode(code, codeVerifier) {
  const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: ttCfg.clientKey,
      client_secret: ttCfg.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: ttCfg.redirectUri,
      code_verifier: codeVerifier,
    }),
  });
  const tokenData = await res.json().catch(() => ({}));
  if (!res.ok || tokenData.error) {
    throw classifyTikTokError(res.status, tokenData);
  }

  // Lấy tên hiển thị cơ bản & creator info (nếu được cấp quyền)
  let displayName = tokenData.open_id || 'Tài khoản TikTok';
  let creatorInfo = null;

  const userRes = await fetch(
    'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url',
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
  ).catch(() => null);
  if (userRes?.ok) {
    const userJson = await userRes.json().catch(() => ({}));
    displayName = userJson?.data?.user?.display_name || displayName;
  }

  const creatorRes = await fetch(
    'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: '{}',
    },
  ).catch(() => null);
  if (creatorRes?.ok) {
    const creatorJson = await creatorRes.json().catch(() => ({}));
    if (creatorJson?.data) creatorInfo = creatorJson.data;
  }

  return {
    accountId: tokenData.open_id,
    accountName: displayName,
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token || '',
    expiresInSec: Number(tokenData.expires_in || 86400),
    scope: tokenData.scope || ttCfg.scopes.join(','),
    creatorInfo,
  };
}

export async function refreshTikTokAccessToken(refreshToken) {
  if (!refreshToken) {
    throw new PlatformPublishError({
      category: 'token_expired',
      code: 'TIKTOK_NO_REFRESH_TOKEN',
      message: 'Không có refresh token TikTok để làm mới phiên.',
      hint: 'Hãy ngắt kết nối và kết nối lại tài khoản TikTok.',
    });
  }

  const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: ttCfg.clientKey,
      client_secret: ttCfg.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw classifyTikTokError(res.status, data);
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresInSec: Number(data.expires_in || 86400),
  };
}

export async function revokeTikTokToken(accessToken) {
  if (!accessToken) return;
  await fetch('https://open.tiktokapis.com/v2/oauth/revoke/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: ttCfg.clientKey,
      client_secret: ttCfg.clientSecret,
      token: accessToken,
    }),
  }).catch(() => {});
}

export async function fetchTikTokPublishStatus({ accessToken, publishId }) {
  const res = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({ publish_id: publishId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data?.error?.code && data.error.code !== 'ok')) {
    throw classifyTikTokError(res.status, data);
  }
  return data.data || {};
}

function buildChunkPlan(totalSize) {
  if (totalSize <= CHUNK_SIZE_BYTES) {
    return { chunkSize: totalSize, totalChunkCount: 1 };
  }
  const totalChunkCount = Math.floor(totalSize / CHUNK_SIZE_BYTES);
  return { chunkSize: CHUNK_SIZE_BYTES, totalChunkCount };
}

/**
 * Tải video lên TikTok qua Content Posting API v2:
 * - mode === 'inbox': gửi bản nháp vào Hộp thư TikTok (/v2/post/publish/inbox/video/init/)
 * - mode === 'direct': Direct Post (/v2/post/publish/video/init/) — tự ép SELF_ONLY nếu ứng dụng chưa qua Audit.
 */
export async function publishTikTokVideo({
  accessToken,
  videoBuffer,
  mimeType,
  mode,
  caption,
  privacyLevel,
  disableComment,
  disableDuet,
  disableStitch,
  onProgress,
}) {
  const totalSize = videoBuffer.length;
  const { chunkSize, totalChunkCount } = buildChunkPlan(totalSize);

  const isInboxDraft = mode === 'inbox';
  const initEndpoint = isInboxDraft
    ? 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/'
    : 'https://open.tiktokapis.com/v2/post/publish/video/init/';

  const effectivePrivacy = ttCfg.appAudited ? privacyLevel || 'SELF_ONLY' : 'SELF_ONLY';

  const payload = isInboxDraft
    ? {
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: totalSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      }
    : {
        post_info: {
          title: String(caption || '').slice(0, 2200),
          privacy_level: effectivePrivacy,
          disable_comment: Boolean(disableComment),
          disable_duet: Boolean(disableDuet),
          disable_stitch: Boolean(disableStitch),
        },
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: totalSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      };

  const initRes = await fetch(initEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify(payload),
  });

  const initData = await initRes.json().catch(() => ({}));
  if (!initRes.ok || (initData?.error?.code && initData.error.code !== 'ok')) {
    throw classifyTikTokError(initRes.status, initData);
  }

  const publishId = initData?.data?.publish_id;
  const uploadUrl = initData?.data?.upload_url;
  if (!publishId || !uploadUrl) {
    throw new PlatformPublishError({
      category: 'api_error',
      code: 'TIKTOK_MISSING_UPLOAD_URL',
      message: 'TikTok API không trả về publish_id hoặc upload_url.',
    });
  }

  if (onProgress) onProgress({ stage: 'uploading', remotePostId: publishId });

  // Upload từng chunk nhị phân với Content-Range
  for (let i = 0; i < totalChunkCount; i += 1) {
    const start = i * chunkSize;
    const isLast = i === totalChunkCount - 1;
    const end = isLast ? totalSize - 1 : start + chunkSize - 1;
    const chunk = videoBuffer.subarray(start, end + 1);

    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType || 'video/mp4',
        'Content-Length': String(chunk.length),
        'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      },
      body: chunk,
    });

    if (putRes.status !== 201 && putRes.status !== 206 && !putRes.ok) {
      const errText = await putRes.text().catch(() => '');
      throw new PlatformPublishError({
        category: 'api_error',
        code: `TIKTOK_CHUNK_${putRes.status}`,
        message: `Tải phân đoạn video lên TikTok thất bại (HTTP ${putRes.status}): ${errText.slice(0, 200)}`,
      });
    }
  }

  if (onProgress) onProgress({ stage: 'processing', remotePostId: publishId });

  // Kiểm tra trạng thái xử lý vài lần (ngắn gọn, tránh treo worker quá lâu)
  let latestStatus = {};
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await new Promise((r) => setTimeout(r, 2000));
    latestStatus = await fetchTikTokPublishStatus({ accessToken, publishId });
    const st = latestStatus.status;
    if (st === 'PUBLISH_COMPLETE' || st === 'SEND_TO_USER_INBOX') {
      break;
    }
    if (st === 'FAILED') {
      throw new PlatformPublishError({
        category: 'api_error',
        code: latestStatus.fail_reason || 'TIKTOK_PUBLISH_FAILED',
        message: `TikTok báo xử lý thất bại: ${latestStatus.fail_reason || 'Không rõ lý do'}`,
      });
    }
  }

  const publicPostId = latestStatus.publicaly_available_post_id?.[0] || publishId;
  return {
    remotePostId: String(publicPostId),
    remotePostUrl: '',
    finalStatus: isInboxDraft || latestStatus.status === 'SEND_TO_USER_INBOX' ? 'draft_uploaded' : 'published',
  };
}
