import { config } from '../config.js';
import { PlatformPublishError } from './errors.js';

const fbCfg = config.platforms.facebook;

export function getFacebookAuthUrl(state) {
  if (!fbCfg.isConfigured()) {
    throw new PlatformPublishError({
      category: 'not_configured',
      code: 'META_NOT_CONFIGURED',
      message: `Chưa cấu hình biến môi trường Meta: ${fbCfg.missingEnvVars().join(', ')}.`,
      hint: 'Tạo ứng dụng tại Meta for Developers và khai báo META_APP_ID, META_APP_SECRET trong tệp .env.',
      markNotReady: true,
    });
  }

  const url = new URL(`https://www.facebook.com/${fbCfg.graphVersion}/dialog/oauth`);
  url.searchParams.set('client_id', fbCfg.appId);
  url.searchParams.set('redirect_uri', fbCfg.redirectUri);
  url.searchParams.set('state', state);
  url.searchParams.set('scope', fbCfg.scopes.join(','));
  url.searchParams.set('response_type', 'code');
  return url.toString();
}

function classifyFacebookError(status, body) {
  const err = body?.error || {};
  const code = err.code;
  const subcode = err.error_subcode;
  const msg = err.message || `Meta Graph API trả về HTTP ${status}.`;

  if (code === 190 || status === 401) {
    return new PlatformPublishError({
      category: 'token_expired',
      code: `META_${code || 190}`,
      message: `Token Facebook đã hết hạn hoặc bị thu hồi: ${msg}`,
      hint: 'Hãy bấm Ngắt kết nối rồi kết nối lại Facebook Page trong mục Kết nối tài khoản.',
    });
  }

  if (code === 10 || code === 200 || code === 283 || status === 403) {
    const looksUnapproved = /app review|development mode|permission/i.test(msg);
    return new PlatformPublishError({
      category: looksUnapproved ? 'app_review' : 'permission',
      code: `META_${code || 200}`,
      message: `Meta từ chối quyền đăng Reels trên Page: ${msg}`,
      hint: 'Kiểm tra quyền pages_manage_posts, pages_show_list, pages_read_engagement, vai trò quản trị Page và trạng thái App Review của ứng dụng Meta.',
    });
  }

  if (code === 4 || code === 17 || code === 32 || code === 613 || status === 429) {
    return new PlatformPublishError({
      category: 'rate_limit',
      code: `META_${code || 429}`,
      message: `Đã chạm giới hạn tần suất gọi Meta Graph API: ${msg}`,
      hint: 'Chờ một khoảng thời gian rồi bấm Thử lại.',
    });
  }

  if (code === 352 || code === 389 || subcode === 1363030 || /video|duration|aspect|format/i.test(msg)) {
    return new PlatformPublishError({
      category: 'video',
      code: `META_${code || 'VIDEO'}`,
      message: `Video không đáp ứng yêu cầu Facebook Reels: ${msg}`,
      hint: 'Facebook Reels khuyến nghị video MP4 dọc (9:16), H.264/AAC, thời lượng phù hợp quy định Reels hiện hành.',
    });
  }

  return new PlatformPublishError({
    category: 'api_error',
    code: `META_${code || status}`,
    message: msg,
    hint: 'Kiểm tra chi tiết trạng thái Meta App và thử lại sau.',
  });
}

async function graphRequest(path, options = {}) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) {
    throw classifyFacebookError(res.status, data);
  }
  return data;
}

/**
 * Đổi authorization code lấy User Access Token dài hạn và danh sách Facebook Pages quản trị.
 */
export async function exchangeFacebookCode(code) {
  const tokenUrl = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/oauth/access_token`);
  tokenUrl.searchParams.set('client_id', fbCfg.appId);
  tokenUrl.searchParams.set('client_secret', fbCfg.appSecret);
  tokenUrl.searchParams.set('redirect_uri', fbCfg.redirectUri);
  tokenUrl.searchParams.set('code', code);

  const shortTokenRes = await graphRequest(tokenUrl.toString());

  // Đổi sang long-lived user token (~60 ngày)
  const exchangeUrl = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/oauth/access_token`);
  exchangeUrl.searchParams.set('grant_type', 'fb_exchange_token');
  exchangeUrl.searchParams.set('client_id', fbCfg.appId);
  exchangeUrl.searchParams.set('client_secret', fbCfg.appSecret);
  exchangeUrl.searchParams.set('fb_exchange_token', shortTokenRes.access_token);

  const longTokenRes = await graphRequest(exchangeUrl.toString()).catch(() => shortTokenRes);
  const userAccessToken = longTokenRes.access_token || shortTokenRes.access_token;
  const expiresInSec = Number(longTokenRes.expires_in || shortTokenRes.expires_in || 0);

  // Lấy thông tin người dùng và danh sách Facebook Pages
  const meUrl = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/me`);
  meUrl.searchParams.set('fields', 'id,name');
  meUrl.searchParams.set('access_token', userAccessToken);
  const me = await graphRequest(meUrl.toString());

  const pagesUrl = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/me/accounts`);
  pagesUrl.searchParams.set('fields', 'id,name,category,access_token,tasks');
  pagesUrl.searchParams.set('access_token', userAccessToken);
  const pagesRes = await graphRequest(pagesUrl.toString());
  const pages = Array.isArray(pagesRes.data) ? pagesRes.data : [];

  return {
    accountId: me.id,
    accountName: me.name,
    userAccessToken,
    expiresInSec,
    pages,
  };
}

export async function revokeFacebookConnection(userAccessToken) {
  if (!userAccessToken) return;
  const url = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/me/permissions`);
  url.searchParams.set('access_token', userAccessToken);
  await fetch(url.toString(), { method: 'DELETE' }).catch(() => {});
}

/**
 * Kiểm tra trạng thái xử lý của Reel đã tạo trước đó (hỗ trợ retry an toàn không tạo bài trùng).
 */
export async function checkFacebookReelStatus({ videoId, pageAccessToken }) {
  const url = new URL(`https://graph.facebook.com/${fbCfg.graphVersion}/${encodeURIComponent(videoId)}`);
  url.searchParams.set('fields', 'id,status,permalink_url');
  url.searchParams.set('access_token', pageAccessToken);

  const data = await graphRequest(url.toString());
  const statusObj = data.status || {};
  const videoStatus = statusObj.video_status || 'unknown';
  const permalink = data.permalink_url
    ? data.permalink_url.startsWith('http')
      ? data.permalink_url
      : `https://www.facebook.com${data.permalink_url}`
    : `https://www.facebook.com/reel/${encodeURIComponent(videoId)}`;

  return {
    videoStatus,
    uploadingPhase: statusObj.uploading_phase?.status,
    processingPhase: statusObj.processing_phase?.status,
    publishingPhase: statusObj.publishing_phase?.status,
    permalinkUrl: permalink,
  };
}

/**
 * Quy trình 3 bước chính thức của Facebook Page Reels API:
 * 1) POST /{page-id}/video_reels?upload_phase=start
 * 2) POST https://rupload.facebook.com/video-upload/{version}/{video_id}
 * 3) POST /{page-id}/video_reels?upload_phase=finish
 */
export async function publishFacebookReel({
  pageId,
  pageAccessToken,
  videoBuffer,
  title,
  description,
  scheduledPublishTime,
  onProgress,
}) {
  if (!pageId || !pageAccessToken) {
    throw new PlatformPublishError({
      category: 'permission',
      code: 'META_NO_PAGE_SELECTED',
      message: 'Chưa chọn Facebook Page đích để đăng Reels.',
      hint: 'Facebook Reels API chỉ hỗ trợ Facebook Page (không hỗ trợ trang cá nhân). Hãy chọn Page bạn quản trị trong phần Kết nối tài khoản.',
      markNotReady: true,
    });
  }

  // Bước 1: Khởi tạo phiên upload
  const startUrl = `https://graph.facebook.com/${fbCfg.graphVersion}/${encodeURIComponent(pageId)}/video_reels`;
  const startBody = new URLSearchParams({
    upload_phase: 'start',
    access_token: pageAccessToken,
  });
  const startData = await graphRequest(startUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: startBody,
  });

  const remoteVideoId = startData.video_id;
  const uploadUrl =
    startData.upload_url ||
    `https://rupload.facebook.com/video-upload/${fbCfg.graphVersion}/${encodeURIComponent(remoteVideoId)}`;

  if (!remoteVideoId) {
    throw new PlatformPublishError({
      category: 'api_error',
      code: 'META_NO_VIDEO_ID',
      message: 'Meta API không trả về video_id khi khởi tạo phiên tải Reels.',
    });
  }

  if (onProgress) onProgress({ stage: 'uploading', remotePostId: String(remoteVideoId) });

  // Bước 2: Tải nhị phân video lên rupload.facebook.com
  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `OAuth ${pageAccessToken}`,
      offset: '0',
      file_size: String(videoBuffer.length),
      'Content-Type': 'application/octet-stream',
    },
    body: videoBuffer,
  });
  const uploadJson = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || uploadJson?.error) {
    throw classifyFacebookError(uploadRes.status, uploadJson);
  }

  if (onProgress) onProgress({ stage: 'processing', remotePostId: String(remoteVideoId) });

  // Bước 3: Kết thúc phiên & xuất bản (hoặc lên lịch nếu người dùng chỉ định thời gian hợp lệ)
  const finishParams = new URLSearchParams({
    upload_phase: 'finish',
    video_id: String(remoteVideoId),
    access_token: pageAccessToken,
    description: description || title || '',
  });
  if (title) {
    finishParams.set('title', title);
  }

  if (scheduledPublishTime) {
    const unixSec = Math.floor(new Date(scheduledPublishTime).getTime() / 1000);
    const minSec = Math.floor(Date.now() / 1000) + 10 * 60;
    const maxSec = Math.floor(Date.now() / 1000) + 75 * 24 * 3600;
    if (!Number.isFinite(unixSec) || unixSec < minSec || unixSec > maxSec) {
      throw new PlatformPublishError({
        category: 'video',
        code: 'META_INVALID_SCHEDULE',
        message: 'Thời gian lên lịch Facebook Reels phải cách hiện tại từ 10 phút đến 75 ngày.',
      });
    }
    finishParams.set('video_state', 'SCHEDULED');
    finishParams.set('scheduled_publish_time', String(unixSec));
  } else {
    finishParams.set('video_state', 'PUBLISHED');
  }

  await graphRequest(startUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: finishParams,
  });

  // Kiểm tra trạng thái & lấy permalink
  const statusInfo = await checkFacebookReelStatus({
    videoId: String(remoteVideoId),
    pageAccessToken,
  }).catch(() => ({
    permalinkUrl: `https://www.facebook.com/reel/${encodeURIComponent(remoteVideoId)}`,
  }));

  return {
    remotePostId: String(remoteVideoId),
    remotePostUrl: statusInfo.permalinkUrl,
  };
}
