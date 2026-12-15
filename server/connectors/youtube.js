import { config } from '../config.js';
import { PlatformPublishError } from './errors.js';

const ytCfg = config.platforms.youtube;

export function getYouTubeAuthUrl(state) {
  if (!ytCfg.isConfigured()) {
    throw new PlatformPublishError({
      category: 'not_configured',
      code: 'GOOGLE_NOT_CONFIGURED',
      message: `Chưa cấu hình biến môi trường Google/YouTube: ${ytCfg.missingEnvVars().join(', ')}.`,
      hint: 'Tạo OAuth 2.0 Client ID trên Google Cloud Console, bật YouTube Data API v3 và điền vào tệp .env.',
      markNotReady: true,
    });
  }

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', ytCfg.clientId);
  url.searchParams.set('redirect_uri', ytCfg.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', ytCfg.scopes.join(' '));
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('state', state);
  return url.toString();
}

function classifyYouTubeError(status, body) {
  const err = body?.error || {};
  const firstReason = err.errors?.[0]?.reason || body?.error || '';
  const msg = err.message || body?.error_description || `YouTube API trả về HTTP ${status}.`;

  if (status === 401 || firstReason === 'authError' || body?.error === 'invalid_grant') {
    return new PlatformPublishError({
      category: 'token_expired',
      code: `YT_${firstReason || 401}`,
      message: `Phiên ủy quyền YouTube đã hết hạn hoặc bị thu hồi: ${msg}`,
      hint: 'Hãy ngắt kết nối và đăng nhập lại tài khoản Google/YouTube trong mục Kết nối tài khoản.',
    });
  }

  if (firstReason === 'quotaExceeded' || firstReason === 'uploadLimitExceeded' || status === 429) {
    return new PlatformPublishError({
      category: 'rate_limit',
      code: `YT_${firstReason || 429}`,
      message: `Đã vượt hạn mức quota YouTube Data API v3: ${msg}`,
      hint: 'YouTube Data API v3 có quota mặc định 10.000 đơn vị/ngày (mỗi lần tải video tốn ~1.600 đơn vị). Chờ reset quota hoặc xin tăng quota trên Google Cloud.',
    });
  }

  if (firstReason === 'youtubeSignupRequired' || firstReason === 'forbidden' || status === 403) {
    const isUnverified = /audit|unverified|private/i.test(msg);
    return new PlatformPublishError({
      category: isUnverified ? 'app_review' : 'permission',
      code: `YT_${firstReason || 403}`,
      message: `YouTube từ chối thao tác tải video: ${msg}`,
      hint: 'Đảm bảo tài khoản Google đã tạo kênh YouTube, đã cấp quyền youtube.upload và dự án đã qua YouTube API compliance audit nếu đăng công khai.',
    });
  }

  if (firstReason === 'invalidTitle' || firstReason === 'invalidDescription' || status === 400) {
    return new PlatformPublishError({
      category: 'video',
      code: `YT_${firstReason || 400}`,
      message: `Dữ liệu hoặc tệp video không hợp lệ với YouTube: ${msg}`,
      hint: 'Kiểm tra tiêu đề (tối đa 100 ký tự), thời gian lên lịch (publishAt phải ở tương lai) và định dạng tệp video.',
    });
  }

  return new PlatformPublishError({
    category: 'api_error',
    code: `YT_${firstReason || status}`,
    message: msg,
    hint: 'Kiểm tra trạng thái Google Cloud project và thử lại.',
  });
}

export async function exchangeYouTubeCode(code) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: ytCfg.clientId,
      client_secret: ytCfg.clientSecret,
      redirect_uri: ytCfg.redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const tokenData = await res.json().catch(() => ({}));
  if (!res.ok || tokenData.error) {
    throw classifyYouTubeError(res.status, tokenData);
  }

  // Lấy thông tin kênh YouTube đã kết nối
  const channelRes = await fetch(
    'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
  );
  const channelData = await channelRes.json().catch(() => ({}));
  if (!channelRes.ok || channelData.error) {
    throw classifyYouTubeError(channelRes.status, channelData);
  }

  const channel = channelData.items?.[0];
  return {
    accountId: channel?.id || 'youtube_channel',
    accountName: channel?.snippet?.title || 'Kênh YouTube đã kết nối',
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token || '',
    expiresInSec: Number(tokenData.expires_in || 3600),
    scope: tokenData.scope || ytCfg.scopes.join(' '),
  };
}

export async function refreshYouTubeAccessToken(refreshToken) {
  if (!refreshToken) {
    throw new PlatformPublishError({
      category: 'token_expired',
      code: 'YT_NO_REFRESH_TOKEN',
      message: 'Không có refresh token YouTube để làm mới phiên.',
      hint: 'Hãy ngắt kết nối và kết nối lại tài khoản YouTube.',
    });
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: ytCfg.clientId,
      client_secret: ytCfg.clientSecret,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw classifyYouTubeError(res.status, data);
  }

  return {
    accessToken: data.access_token,
    expiresInSec: Number(data.expires_in || 3600),
  };
}

export async function revokeYouTubeToken(token) {
  if (!token) return;
  await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
  }).catch(() => {});
}

/**
 * Tải video lên YouTube qua giao thức Resumable Upload chính thức của YouTube Data API v3.
 * Video dọc đạt chuẩn thời lượng sẽ được YouTube tự phân loại Shorts — không tạo endpoint giả.
 */
export async function publishYouTubeVideo({
  accessToken,
  videoBuffer,
  mimeType,
  title,
  description,
  tags,
  privacyStatus,
  publishAt,
  madeForKids,
  onProgress,
}) {
  const safeTitle = String(title || 'Video mới').trim().slice(0, 100);
  const allowedPrivacy = new Set(['public', 'unlisted', 'private']);
  let resolvedPrivacy = allowedPrivacy.has(privacyStatus) ? privacyStatus : 'private';

  const statusPayload = {
    privacyStatus: resolvedPrivacy,
    selfDeclaredMadeForKids: Boolean(madeForKids),
  };

  // YouTube yêu cầu privacyStatus='private' khi đặt lịch publishAt
  if (publishAt) {
    const parsedDate = new Date(publishAt);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now() + 60 * 1000) {
      throw new PlatformPublishError({
        category: 'video',
        code: 'YT_INVALID_SCHEDULE',
        message: 'Thời gian lên lịch YouTube (publishAt) phải ở tương lai.',
      });
    }
    statusPayload.privacyStatus = 'private';
    statusPayload.publishAt = parsedDate.toISOString();
  }

  const metadata = {
    snippet: {
      title: safeTitle,
      description: String(description || ''),
      tags: Array.isArray(tags) ? tags.filter(Boolean).slice(0, 30) : [],
      categoryId: '22',
    },
    status: statusPayload,
  };

  // Bước 1: Khởi tạo phiên resumable upload
  const initRes = await fetch(
    'https://youtube.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(videoBuffer.length),
        'X-Upload-Content-Type': mimeType || 'video/mp4',
      },
      body: JSON.stringify(metadata),
    },
  );

  if (!initRes.ok) {
    const errBody = await initRes.json().catch(() => ({}));
    throw classifyYouTubeError(initRes.status, errBody);
  }

  const uploadLocation = initRes.headers.get('location');
  if (!uploadLocation) {
    throw new PlatformPublishError({
      category: 'api_error',
      code: 'YT_MISSING_LOCATION',
      message: 'YouTube API không trả về URL resumable upload (Location header).',
    });
  }

  if (onProgress) onProgress({ stage: 'uploading' });

  // Bước 2: Gửi nhị phân video lên uploadLocation
  const uploadRes = await fetch(uploadLocation, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Length': String(videoBuffer.length),
      'Content-Type': mimeType || 'video/mp4',
    },
    body: videoBuffer,
  });

  const result = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || result.error) {
    throw classifyYouTubeError(uploadRes.status, result);
  }

  const videoId = result.id;
  return {
    remotePostId: videoId,
    remotePostUrl: videoId ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` : '',
  };
}
