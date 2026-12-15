import './styles/app.css';
import { escapeHtml } from './utils/validators.js';

const PLATFORM_META = {
  facebook: {
    name: 'Facebook Reels',
    sub: 'Facebook Page',
    apiLabel: 'Meta Graph API · Page Video Reels',
    redirectPath: '/api/oauth/facebook/callback',
    scopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
    missingDefault: ['META_APP_ID', 'META_APP_SECRET'],
    scheduleSupported: true,
    scheduleHint:
      'Hỗ trợ lên lịch cách hiện tại từ 10 phút đến 75 ngày (chỉ áp dụng cho Facebook Page, không hỗ trợ trang cá nhân).',
  },
  youtube: {
    name: 'YouTube',
    sub: 'Video & Shorts',
    apiLabel: 'YouTube Data API v3 · videos.insert',
    redirectPath: '/api/oauth/youtube/callback',
    scopes: ['youtube.upload', 'youtube.readonly'],
    missingDefault: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    scheduleSupported: true,
    scheduleHint:
      'Hỗ trợ hẹn giờ qua publishAt (tự đặt riêng tư cho đến giờ đăng). Video dọc đạt chuẩn được YouTube tự nhận diện Shorts.',
  },
  tiktok: {
    name: 'TikTok',
    sub: 'Direct / Bản nháp',
    apiLabel: 'TikTok Content Posting API v2',
    redirectPath: '/api/oauth/tiktok/callback',
    scopes: ['user.info.basic', 'video.publish', 'video.upload'],
    missingDefault: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
    scheduleSupported: false,
    scheduleHint: 'TikTok Content Posting API hiện không hỗ trợ lên lịch đăng qua API.',
  },
};

const READINESS_BADGE = {
  ready: { cls: 'pill-ok', text: 'Sẵn sàng' },
  limited: { cls: 'pill-warn', text: 'Giới hạn duyệt' },
  needs_selection: { cls: 'pill-warn', text: 'Cần chọn Page' },
  not_connected: { cls: 'pill-info', text: 'Chưa kết nối' },
  not_configured: { cls: 'pill-muted', text: 'Chưa cấu hình API' },
  static_preview: { cls: 'pill-muted', text: 'Cần Backend API' },
};

const JOB_STATUS_BADGE = {
  queued: { cls: 'pill-info', text: 'Đang chờ' },
  uploading: { cls: 'pill-info', text: 'Đang tải lên' },
  processing: { cls: 'pill-info', text: 'Đang xử lý' },
  published: { cls: 'pill-ok', text: 'Đã đăng' },
  draft_uploaded: { cls: 'pill-ok', text: 'Đã gửi bản nháp' },
  failed: { cls: 'pill-err', text: 'Thất bại' },
  not_ready: { cls: 'pill-warn', text: 'Chưa sẵn sàng' },
};

const ICONS = {
  play: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5L8 5.5z"/></svg>`,
  upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
  sun: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  moon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`,
};

function buildStaticConnectors() {
  const origin = window.location.origin;
  return ['facebook', 'youtube', 'tiktok'].map((platform) => {
    const meta = PLATFORM_META[platform];
    return {
      platform,
      configured: false,
      missingEnvVars: meta.missingDefault,
      redirectUri: `${origin}${meta.redirectPath}`,
      scopes: meta.scopes,
      connected: false,
      readiness: 'static_preview',
      readinessNote:
        platform === 'facebook'
          ? 'Đăng Reels lên Facebook Page qua Meta Graph API (3 bước upload). Cần chạy máy chủ Node.js backend và khai báo META_APP_ID / META_APP_SECRET.'
          : platform === 'youtube'
            ? 'Tải video/Shorts qua YouTube Data API v3 (Resumable Upload, hỗ trợ hẹn giờ publishAt). Cần backend Node.js và GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET.'
            : 'Đăng qua TikTok Content Posting API v2 (Direct Post hoặc Gửi bản nháp vào Hộp thư TikTok). Ứng dụng chưa qua Audit bị giới hạn chế độ riêng tư SELF_ONLY.',
      account: null,
      capabilities: {
        supportsScheduling: meta.scheduleSupported,
        supportsInboxDraft: platform === 'tiktok',
        appAudited: false,
      },
    };
  });
}

const state = {
  loading: true,
  backendAvailable: false,
  session: null,
  activeTab: 'composer', // 'composer' | 'jobs' | 'connectors'
  connectors: [],
  videos: [],
  jobs: [],
  selectedVideoId: '',
  localPreviewVideo: null, // Dùng trong chế độ xem tĩnh (chỉ xem trước cục bộ trên trình duyệt)
  uploading: false,
  uploadPercent: 0,
  flash: null,
  confirmPayload: null,
  pollTimer: null,
  form: {
    commonTitle: '',
    commonCaption: '',
    commonTags: '',
    targets: {
      facebook: {
        enabled: true,
        title: '',
        caption: '',
        scheduledAt: '',
      },
      youtube: {
        enabled: true,
        title: '',
        caption: '',
        privacyStatus: 'private',
        madeForKids: false,
        scheduledAt: '',
      },
      tiktok: {
        enabled: true,
        tiktokMode: 'inbox',
        caption: '',
        privacyLevel: 'SELF_ONLY',
        disableComment: false,
        disableDuet: false,
        disableStitch: false,
        creatorConsent: false,
      },
    },
  },
};

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return 'Chưa rõ';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}p ${s}s` : `${s}s`;
}

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && state.session?.csrfToken) {
    headers.set('X-CSRF-Token', state.session.csrfToken);
  }
  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin',
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error('NO_BACKEND_JSON');
    err.isMissingBackend = true;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Yêu cầu thất bại (HTTP ${res.status}).`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function setFlash(type, text) {
  state.flash = { type, text };
  render();
}

function consumeOAuthQueryNotice() {
  const params = new URLSearchParams(window.location.search);
  const platform = params.get('oauth_platform');
  const err = params.get('oauth_error');
  const ok = params.get('oauth_success');
  if (err) {
    state.activeTab = 'connectors';
    state.flash = {
      type: 'err',
      text: `${platform ? `[${PLATFORM_META[platform]?.name || platform}] ` : ''}${err}`,
    };
  } else if (ok === '1') {
    state.activeTab = 'connectors';
    state.flash = {
      type: 'ok',
      text: `Kết nối tài khoản ${PLATFORM_META[platform]?.name || platform} thành công.`,
    };
  }
  if (err || ok) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

async function loadStudioData() {
  const [connRes, videosRes, jobsRes] = await Promise.all([
    apiFetch('/api/admin/connectors'),
    apiFetch('/api/admin/videos'),
    apiFetch('/api/admin/jobs'),
  ]);

  state.connectors = connRes.connectors || [];
  state.videos = videosRes.videos || [];
  state.jobs = jobsRes.jobs || [];

  if (!state.selectedVideoId && state.videos.length > 0) {
    state.selectedVideoId = state.videos[0].id;
  } else if (
    state.selectedVideoId &&
    !state.videos.some((v) => v.id === state.selectedVideoId)
  ) {
    state.selectedVideoId = state.videos[0]?.id || '';
  }

  manageJobPolling();
}

function manageJobPolling() {
  if (!state.backendAvailable || !state.session?.authenticated) return;
  const hasActive = state.jobs.some((j) =>
    ['queued', 'uploading', 'processing'].includes(j.status),
  );
  if (hasActive && !state.pollTimer) {
    state.pollTimer = window.setInterval(async () => {
      try {
        const res = await apiFetch('/api/admin/jobs');
        state.jobs = res.jobs || [];
        if (state.activeTab === 'jobs') {
          const box = document.getElementById('jobs-list-container');
          if (box) {
            box.innerHTML = renderJobsMarkup();
            bindJobActions();
          }
        }
        manageJobPolling();
      } catch {
        // Bỏ qua lỗi tạm thời
      }
    }, 3000);
  } else if (!hasActive && state.pollTimer) {
    window.clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

async function init() {
  consumeOAuthQueryNotice();
  try {
    const session = await apiFetch('/api/admin/session');
    state.backendAvailable = true;
    state.session = session;
    if (session.authenticated) {
      await loadStudioData();
    }
  } catch (err) {
    // Hosting tĩnh (như GitHub Pages) không có /api/* -> chuyển sang chế độ xem giao diện tĩnh minh bạch
    state.backendAvailable = false;
    state.session = null;
    state.connectors = buildStaticConnectors();
  } finally {
    state.loading = false;
    render();
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('studio-theme', next);
  } catch {
    // ignore
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'dark' ? '#0b1017' : '#f4f7fa');
  render();
}

function getConnector(platform) {
  return state.connectors.find((c) => c.platform === platform);
}

function getCurrentPreviewVideo() {
  if (!state.backendAvailable) return state.localPreviewVideo;
  return state.videos.find((v) => v.id === state.selectedVideoId) || null;
}

function extractVideoMetadata(file) {
  return new Promise((resolveMeta) => {
    const objectUrl = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      resolveMeta({
        objectUrl,
        durationSec: Number.isFinite(el.duration) ? el.duration : null,
        width: el.videoWidth || null,
        height: el.videoHeight || null,
      });
    };
    el.onerror = () => {
      resolveMeta({ objectUrl, durationSec: null, width: null, height: null });
    };
    el.src = objectUrl;
  });
}

async function handleFileSelected(file) {
  if (!file) return;

  // Trong chế độ xem tĩnh (không có Backend API): chỉ preview cục bộ trên trình duyệt, không tải lên mạng
  if (!state.backendAvailable) {
    if (state.localPreviewVideo?.streamUrl) {
      URL.revokeObjectURL(state.localPreviewVideo.streamUrl);
    }
    const meta = await extractVideoMetadata(file);
    state.localPreviewVideo = {
      id: 'local-preview',
      originalName: file.name,
      mimeType: file.type || 'video/mp4',
      sizeBytes: file.size,
      durationSec: meta.durationSec,
      width: meta.width,
      height: meta.height,
      streamUrl: meta.objectUrl,
    };
    state.flash = {
      type: 'warn',
      text: `Đã mở xem trước cục bộ "${file.name}" trên trình duyệt. Để tải tệp vào kho lưu trữ riêng và đăng lên nền tảng, hãy chạy kèm Backend API.`,
    };
    render();
    return;
  }

  const maxMb = state.session?.storage?.maxSizeMb || 500;
  if (file.size > maxMb * 1024 * 1024) {
    setFlash('err', `Tệp vượt quá giới hạn dung lượng ${maxMb} MB.`);
    return;
  }

  state.uploading = true;
  state.uploadPercent = 0;
  state.flash = null;
  render();

  const meta = await extractVideoMetadata(file);
  URL.revokeObjectURL(meta.objectUrl);

  const formData = new FormData();
  formData.append('video', file);
  if (meta.durationSec) formData.append('durationSec', String(meta.durationSec));
  if (meta.width) formData.append('width', String(meta.width));
  if (meta.height) formData.append('height', String(meta.height));

  try {
    const response = await new Promise((resolveReq, rejectReq) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/videos');
      xhr.withCredentials = true;
      if (state.session?.csrfToken) {
        xhr.setRequestHeader('X-CSRF-Token', state.session.csrfToken);
      }
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          state.uploadPercent = Math.round((ev.loaded / ev.total) * 100);
          const bar = document.getElementById('upload-progress-fill');
          const txt = document.getElementById('upload-progress-text');
          if (bar) bar.style.width = `${state.uploadPercent}%`;
          if (txt) txt.textContent = `Đang tải lên máy chủ riêng tư: ${state.uploadPercent}%`;
        }
      };
      xhr.onload = () => {
        let parsed = {};
        try {
          parsed = JSON.parse(xhr.responseText || '{}');
        } catch {
          parsed = {};
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolveReq(parsed);
        } else {
          rejectReq(new Error(parsed.error || `Tải video thất bại (HTTP ${xhr.status}).`));
        }
      };
      xhr.onerror = () => rejectReq(new Error('Lỗi kết nối mạng khi tải video lên backend.'));
      xhr.send(formData);
    });

    const uploaded = response.video;
    state.videos = [uploaded, ...state.videos];
    state.selectedVideoId = uploaded.id;
    state.flash = {
      type: 'ok',
      text: `Đã tải lên thành công "${uploaded.originalName}" vào kho lưu trữ riêng tư.`,
    };
  } catch (err) {
    state.flash = { type: 'err', text: err.message };
  } finally {
    state.uploading = false;
    state.uploadPercent = 0;
    render();
  }
}

function collectSelectedTargets() {
  const list = [];
  const tags = state.form.commonTags
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const platform of ['facebook', 'youtube', 'tiktok']) {
    const t = state.form.targets[platform];
    if (!t.enabled) continue;
    list.push({
      platform,
      title: (t.title || state.form.commonTitle).trim(),
      caption: (t.caption || state.form.commonCaption).trim(),
      tags,
      privacyStatus: t.privacyStatus,
      madeForKids: t.madeForKids,
      scheduledAt: platform === 'tiktok' ? '' : t.scheduledAt,
      tiktokMode: t.tiktokMode,
      privacyLevel: t.privacyLevel,
      disableComment: t.disableComment,
      disableDuet: t.disableDuet,
      disableStitch: t.disableStitch,
      creatorConsent: t.creatorConsent,
    });
  }
  return list;
}

function openPublishConfirmation() {
  if (!state.backendAvailable) {
    setFlash(
      'warn',
      'Trang đang mở ở chế độ tĩnh (không có Backend API). Chạy `npm run dev` hoặc triển khai máy chủ Node.js (`npm start`) để kích hoạt tải lên và đăng chéo thật.',
    );
    return;
  }

  const video = getCurrentPreviewVideo();
  if (!video) {
    setFlash('err', 'Vui lòng tải lên hoặc chọn một video trước khi bấm “Tải lên và đăng”.');
    return;
  }

  const targets = collectSelectedTargets();
  if (targets.length === 0) {
    setFlash('err', 'Hãy chọn ít nhất một nền tảng đích (Facebook Reels, YouTube hoặc TikTok).');
    return;
  }

  const tiktokTarget = targets.find((t) => t.platform === 'tiktok');
  if (tiktokTarget && !tiktokTarget.creatorConsent) {
    setFlash(
      'err',
      'Cần đánh dấu xác nhận đồng ý đăng nội dung lên TikTok trước khi tiếp tục (theo TikTok Content Sharing Guidelines).',
    );
    return;
  }

  state.confirmPayload = {
    video,
    commonTitle: state.form.commonTitle.trim(),
    commonCaption: state.form.commonCaption.trim(),
    commonTags: state.form.commonTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    targets,
  };
  render();
}

async function submitPublishBatch() {
  if (!state.confirmPayload) return;
  const payload = state.confirmPayload;
  state.confirmPayload = null;
  render();

  try {
    const res = await apiFetch('/api/admin/publish', {
      method: 'POST',
      json: {
        videoId: payload.video.id,
        commonTitle: payload.commonTitle,
        commonCaption: payload.commonCaption,
        commonTags: payload.commonTags,
        targets: payload.targets,
      },
    });

    await loadStudioData();
    state.activeTab = 'jobs';
    setFlash(
      'ok',
      `Đã tạo ${res.jobs.length} tác vụ đăng độc lập ở backend. Theo dõi kết quả riêng từng nền tảng tại đây.`,
    );
  } catch (err) {
    setFlash('err', err.message);
  }
}

// ==========================================================================
// Views
// ==========================================================================
function renderLoginView() {
  const notConfigured = state.session && state.session.adminConfigured === false;
  return `
    <div class="login-shell">
      <div class="login-card">
        <div class="brand">
          <span class="brand-icon" aria-hidden="true">${ICONS.play}</span>
          <div>
            <div class="brand-name">VINHSTACK Video Studio</div>
            <div class="brand-sub">Đăng video đa nền tảng · Facebook · YouTube · TikTok</div>
          </div>
        </div>

        <h1>Đăng nhập quản trị</h1>
        <p class="login-sub">
          Phiên quản trị được bảo vệ bằng cookie <code>HttpOnly</code>, mã chống giả mạo CSRF và giới hạn tần suất đăng nhập.
        </p>

        ${
          state.flash
            ? `<div class="banner banner-${state.flash.type}" style="margin-top:1rem;" role="alert">${escapeHtml(state.flash.text)}</div>`
            : ''
        }

        ${
          notConfigured
            ? `
              <div class="banner banner-warn" style="margin-top:1rem;" role="note">
                <strong>Chưa cấu hình mật khẩu quản trị:</strong> Tạo tệp <code>.env</code> từ <code>.env.example</code>, chạy <code>npm run hash-password</code> để điền <code>ADMIN_PASSWORD_HASH</code> rồi khởi động lại máy chủ.
              </div>
            `
            : ''
        }

        <form id="login-form" class="login-form">
          <div class="field">
            <label for="login-username">Tên đăng nhập</label>
            <input id="login-username" class="input" type="text" autocomplete="username" value="admin" required ${notConfigured ? 'disabled' : ''} />
          </div>
          <div class="field">
            <label for="login-password">Mật khẩu</label>
            <input id="login-password" class="input" type="password" autocomplete="current-password" required ${notConfigured ? 'disabled' : ''} />
          </div>
          <button id="login-submit-btn" class="btn btn-primary" type="submit" ${notConfigured ? 'disabled' : ''}>
            Đăng nhập vào Video Studio
          </button>
        </form>
      </div>
    </div>
  `;
}

function renderVideoAspectPill(video) {
  if (!video?.width || !video?.height) return '';
  const ratio = video.width / video.height;
  if (ratio < 0.78) {
    return `<span class="pill pill-ok">Khung dọc ${video.width}×${video.height} · Chuẩn Reels / Shorts / TikTok</span>`;
  }
  return `<span class="pill pill-warn">Khung ${video.width}×${video.height} · Reels &amp; TikTok ưu tiên dọc 9:16</span>`;
}

function renderOverrideCard(platform) {
  const meta = PLATFORM_META[platform];
  const conn = getConnector(platform);
  const t = state.form.targets[platform];
  const badge = conn ? READINESS_BADGE[conn.readiness] || READINESS_BADGE.not_configured : READINESS_BADGE.not_configured;

  let bodyHtml = '';
  if (platform === 'facebook') {
    bodyHtml = `
      <div class="field">
        <label for="fb-title">Tiêu đề riêng cho Facebook Reels (tùy chọn)</label>
        <input id="fb-title" class="input" type="text" value="${escapeHtml(t.title)}" data-target-field="facebook.title" placeholder="Để trống sẽ dùng tiêu đề chung" />
      </div>
      <div class="field">
        <label for="fb-caption">Caption / Mô tả riêng</label>
        <textarea id="fb-caption" class="textarea" data-target-field="facebook.caption" placeholder="Để trống sẽ dùng mô tả chung">${escapeHtml(t.caption)}</textarea>
      </div>
      <div class="field">
        <label for="fb-schedule">Lên lịch xuất bản (tùy chọn)</label>
        <input id="fb-schedule" class="input" type="datetime-local" value="${escapeHtml(t.scheduledAt)}" data-target-field="facebook.scheduledAt" />
        <span class="field-hint">${escapeHtml(meta.scheduleHint)}</span>
      </div>
    `;
  } else if (platform === 'youtube') {
    const titleLen = (t.title || state.form.commonTitle).length;
    bodyHtml = `
      <div class="field">
        <label for="yt-title">Tiêu đề YouTube (tối đa 100 ký tự — hiện ${titleLen}/100)</label>
        <input id="yt-title" class="input" type="text" maxlength="100" value="${escapeHtml(t.title)}" data-target-field="youtube.title" placeholder="Để trống sẽ dùng tiêu đề chung" />
      </div>
      <div class="field">
        <label for="yt-caption">Mô tả YouTube</label>
        <textarea id="yt-caption" class="textarea" data-target-field="youtube.caption" placeholder="Để trống sẽ dùng mô tả chung">${escapeHtml(t.caption)}</textarea>
      </div>
      <div class="inline-two">
        <div class="field">
          <label for="yt-privacy">Quyền riêng tư</label>
          <select id="yt-privacy" class="select" data-target-field="youtube.privacyStatus">
            <option value="private" ${t.privacyStatus === 'private' ? 'selected' : ''}>Riêng tư (Private)</option>
            <option value="unlisted" ${t.privacyStatus === 'unlisted' ? 'selected' : ''}>Không công khai (Unlisted)</option>
            <option value="public" ${t.privacyStatus === 'public' ? 'selected' : ''}>Công khai (Public)</option>
          </select>
        </div>
        <div class="field">
          <label for="yt-schedule">Lên lịch publishAt (tùy chọn)</label>
          <input id="yt-schedule" class="input" type="datetime-local" value="${escapeHtml(t.scheduledAt)}" data-target-field="youtube.scheduledAt" />
        </div>
      </div>
      <label class="checkbox-row">
        <input type="checkbox" ${t.madeForKids ? 'checked' : ''} data-target-bool="youtube.madeForKids" />
        <span>Nội dung dành cho trẻ em (<code>selfDeclaredMadeForKids</code>)</span>
      </label>
      <span class="field-hint">${escapeHtml(meta.scheduleHint)}</span>
    `;
  } else if (platform === 'tiktok') {
    const isAudited = Boolean(conn?.capabilities?.appAudited);
    bodyHtml = `
      ${
        !isAudited
          ? `
            <div class="banner banner-warn" style="margin-bottom:0;">
              <strong>Lưu ý chính sách TikTok:</strong> Ứng dụng chưa qua Audit chỉ được Direct Post ở chế độ riêng tư (<code>SELF_ONLY</code>). Bạn có thể chọn <strong>Gửi bản nháp vào Hộp thư TikTok</strong> để hoàn tất đăng công khai ngay trong ứng dụng TikTok.
            </div>
          `
          : ''
      }
      <div class="inline-two">
        <div class="field">
          <label for="tt-mode">Chế độ gửi TikTok</label>
          <select id="tt-mode" class="select" data-target-field="tiktok.tiktokMode">
            <option value="inbox" ${t.tiktokMode === 'inbox' ? 'selected' : ''}>Gửi bản nháp vào Hộp thư (Inbox Draft)</option>
            <option value="direct" ${t.tiktokMode === 'direct' ? 'selected' : ''}>Direct Post (video.publish)</option>
          </select>
        </div>
        <div class="field">
          <label for="tt-privacy">Quyền riêng tư Direct Post</label>
          <select id="tt-privacy" class="select" data-target-field="tiktok.privacyLevel" ${!isAudited || t.tiktokMode === 'inbox' ? 'disabled' : ''}>
            <option value="SELF_ONLY" ${t.privacyLevel === 'SELF_ONLY' || !isAudited ? 'selected' : ''}>Chỉ mình tôi (SELF_ONLY)</option>
            <option value="MUTUAL_FOLLOW_FRIENDS" ${t.privacyLevel === 'MUTUAL_FOLLOW_FRIENDS' && isAudited ? 'selected' : ''}>Bạn bè (MUTUAL_FOLLOW_FRIENDS)</option>
            <option value="PUBLIC_TO_EVERYONE" ${t.privacyLevel === 'PUBLIC_TO_EVERYONE' && isAudited ? 'selected' : ''}>Công khai (PUBLIC_TO_EVERYONE)</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label for="tt-caption">Caption TikTok (áp dụng cho Direct Post)</label>
        <textarea id="tt-caption" class="textarea" data-target-field="tiktok.caption" placeholder="Để trống sẽ dùng mô tả chung">${escapeHtml(t.caption)}</textarea>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:1rem;">
        <label class="checkbox-row">
          <input type="checkbox" ${t.disableComment ? 'checked' : ''} data-target-bool="tiktok.disableComment" />
          <span>Tắt bình luận</span>
        </label>
        <label class="checkbox-row">
          <input type="checkbox" ${t.disableDuet ? 'checked' : ''} data-target-bool="tiktok.disableDuet" />
          <span>Tắt Duet</span>
        </label>
        <label class="checkbox-row">
          <input type="checkbox" ${t.disableStitch ? 'checked' : ''} data-target-bool="tiktok.disableStitch" />
          <span>Tắt Stitch</span>
        </label>
      </div>
      <label class="checkbox-row" style="padding:0.6rem 0.75rem; border-radius:8px; background:var(--bg-elevated); border:1px solid var(--border-strong);">
        <input type="checkbox" ${t.creatorConsent ? 'checked' : ''} data-target-bool="tiktok.creatorConsent" />
        <span>Tôi đồng ý tải video lên tài khoản TikTok đã ủy quyền và tuân thủ TikTok Content Sharing Guidelines.</span>
      </label>
      <span class="field-hint">${escapeHtml(meta.scheduleHint)}</span>
    `;
  }

  return `
    <div class="override-card">
      <div class="override-head">
        <span class="platform-label-wrap">
          <span class="platform-dot ${platform}" aria-hidden="true"></span>
          <span>${escapeHtml(meta.name)}</span>
        </span>
        <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
      </div>
      <div class="override-body">${bodyHtml}</div>
    </div>
  `;
}

function renderComposerTab() {
  const previewVideo = getCurrentPreviewVideo();
  const maxMb = state.session?.storage?.maxSizeMb || 500;
  const retentionHours = state.session?.storage?.retentionHours || 24;
  const selectedPlatforms = ['facebook', 'youtube', 'tiktok'].filter(
    (p) => state.form.targets[p].enabled,
  );

  return `
    <div class="section-bar">
      <div>
        <h1 class="section-title">Tải video một lần &amp; Đăng chéo đa nền tảng</h1>
        <p class="section-desc">
          Chọn tệp video, xem trước tỷ lệ khung hình, nhập nội dung chung và tùy chỉnh riêng cho Facebook Reels (Page), YouTube và TikTok.
        </p>
      </div>
    </div>

    <div class="composer-layout">
      <!-- Cột trái: Video Stage -->
      <section class="card stage-card" aria-label="Tải lên và xem trước video">
        <div id="video-dropzone" class="dropzone">
          <input id="video-file-input" type="file" accept="video/mp4,video/quicktime,video/webm" ${state.uploading ? 'disabled' : ''} />
          <div class="dropzone-icon" aria-hidden="true">${ICONS.upload}</div>
          <p class="dropzone-title">Kéo thả video vào đây hoặc bấm để chọn tệp</p>
          <p class="dropzone-sub">
            MP4, MOV, WebM · Tối đa ${maxMb} MB · ${state.backendAvailable ? `Lưu riêng tư, tự dọn sau ${retentionHours}h` : 'Xem trước cục bộ trên trình duyệt'}
          </p>
        </div>

        ${
          state.uploading
            ? `
              <div style="margin-top:0.85rem;">
                <div id="upload-progress-text" style="font-size:0.82rem; color:var(--text-secondary);">Đang tải lên máy chủ riêng tư: ${state.uploadPercent}%</div>
                <div class="progress-track"><div id="upload-progress-fill" class="progress-fill" style="width:${state.uploadPercent}%"></div></div>
              </div>
            `
            : ''
        }

        ${
          previewVideo
            ? `
              <div class="preview-stage">
                <video class="preview-video" controls preload="metadata" src="${escapeHtml(previewVideo.streamUrl)}"></video>
              </div>
              <div class="spec-row">
                <span class="pill pill-muted">${escapeHtml(previewVideo.originalName)}</span>
                <span class="pill pill-muted">${formatBytes(previewVideo.sizeBytes)}</span>
                <span class="pill pill-muted">Thời lượng: ${formatDuration(previewVideo.durationSec)}</span>
                ${renderVideoAspectPill(previewVideo)}
              </div>
            `
            : `
              <div class="empty-box" style="margin-top:1rem; padding:1.5rem 1rem;">
                Chưa chọn video. Tải một tệp MP4/MOV/WebM để xem trước khung hình trước khi đăng.
              </div>
            `
        }

        ${
          state.backendAvailable && state.videos.length > 0
            ? `
              <div class="video-list">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="font-size:0.82rem;">Kho tệp tạm riêng tư (${state.videos.length})</strong>
                  <span style="font-size:0.75rem; color:var(--text-muted);">Hết hạn sau ${retentionHours}h</span>
                </div>
                ${state.videos
                  .map(
                    (v) => `
                      <div class="video-item ${v.id === state.selectedVideoId ? 'is-selected' : ''}">
                        <button type="button" class="video-item-name" data-select-video="${escapeHtml(v.id)}">
                          ${escapeHtml(v.originalName)} (${formatBytes(v.sizeBytes)})
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" data-delete-video="${escapeHtml(v.id)}">Xóa</button>
                      </div>
                    `,
                  )
                  .join('')}
              </div>
            `
            : ''
        }
      </section>

      <!-- Cột phải: Chọn nền tảng & Nội dung -->
      <section class="card" aria-label="Cấu hình nội dung và nền tảng đích">
        <div class="field" style="margin-bottom:0.85rem;">
          <label>1. Chọn nền tảng muốn đăng</label>
          <div class="platform-selector-grid">
            ${['facebook', 'youtube', 'tiktok']
              .map((platform) => {
                const meta = PLATFORM_META[platform];
                const conn = getConnector(platform);
                const t = state.form.targets[platform];
                const badge = conn ? READINESS_BADGE[conn.readiness] : READINESS_BADGE.not_configured;
                return `
                  <label class="platform-chip-card ${t.enabled ? 'is-selected' : ''}">
                    <div class="platform-chip-top">
                      <span class="platform-label-wrap">
                        <span class="platform-dot ${platform}" aria-hidden="true"></span>
                        <span>${escapeHtml(meta.name)}</span>
                      </span>
                      <input type="checkbox" ${t.enabled ? 'checked' : ''} data-target-enable="${platform}" style="accent-color:var(--accent); width:16px; height:16px;" />
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; flex-wrap:wrap;">
                      <span style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(meta.sub)}</span>
                      <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
                    </div>
                  </label>
                `;
              })
              .join('')}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.85rem;">
          <div class="field">
            <label for="common-title">2. Tiêu đề chung</label>
            <input id="common-title" class="input" type="text" value="${escapeHtml(state.form.commonTitle)}" placeholder="Nhập tiêu đề chính cho video..." />
          </div>
          <div class="field">
            <label for="common-caption">Mô tả / Caption chung</label>
            <textarea id="common-caption" class="textarea" placeholder="Nhập mô tả, lời kêu gọi hành động và hashtag chung...">${escapeHtml(state.form.commonCaption)}</textarea>
          </div>
          <div class="field">
            <label for="common-tags">Thẻ / Tags (phân tách dấu phẩy, dùng cho YouTube)</label>
            <input id="common-tags" class="input" type="text" value="${escapeHtml(state.form.commonTags)}" placeholder="video, chia-se, huong-dan" />
          </div>
        </div>

        ${
          selectedPlatforms.length > 0
            ? `
              <div class="override-stack">
                <div style="font-size:0.83rem; font-weight:600; color:var(--text);">3. Tùy chỉnh riêng cho từng nền tảng đã chọn</div>
                ${selectedPlatforms.map(renderOverrideCard).join('')}
              </div>
            `
            : `<div class="empty-box" style="margin-top:1rem;">Hãy chọn ít nhất một nền tảng ở bước 1 để hiển thị tùy chỉnh riêng.</div>`
        }

        <div class="composer-footer">
          <span style="font-size:0.82rem; color:var(--text-muted);">
            Mỗi nền tảng chạy thành tác vụ độc lập — không tạo bài trùng khi thử lại.
          </span>
          <button
            id="open-publish-btn"
            class="btn btn-primary"
            type="button"
            ${state.uploading || !state.backendAvailable ? 'disabled' : ''}
          >
            ${state.backendAvailable ? 'Tải lên và đăng' : 'Tải lên và đăng (Cần Backend API)'}
          </button>
        </div>
      </section>
    </div>
  `;
}

function renderJobsMarkup() {
  if (!state.backendAvailable) {
    return `
      <div class="empty-box">
        <p><strong>Hàng đợi tác vụ nền chạy trên máy chủ Backend Node.js.</strong></p>
        <p style="margin-top:0.45rem;">
          Khi khởi chạy đầy đủ bằng <code>npm run dev</code> hoặc <code>npm start</code>, mỗi lần bấm <strong>“Tải lên và đăng”</strong> sẽ tạo tác vụ độc lập cho Facebook Reels, YouTube và TikTok, hiển thị trực tiếp trạng thái chờ / đang tải / đang xử lý / đã đăng / thất bại kèm nút <strong>Thử lại an toàn</strong>.
        </p>
      </div>
    `;
  }

  if (state.jobs.length === 0) {
    return `<div class="empty-box">Chưa có tác vụ đăng nào. Chuyển sang mục <strong>Đăng video</strong> để tải tệp và bắt đầu đăng chéo.</div>`;
  }

  return `
    <div class="jobs-list">
      ${state.jobs
        .map((job) => {
          const badge = JOB_STATUS_BADGE[job.status] || JOB_STATUS_BADGE.failed;
          const canRetry = job.status === 'failed' || job.status === 'not_ready';
          return `
            <article class="job-card">
              <div class="job-top">
                <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                  <span class="platform-dot ${job.platform}" aria-hidden="true"></span>
                  <strong>${escapeHtml(PLATFORM_META[job.platform]?.name || job.platform)}</strong>
                  <span style="color:var(--text-secondary);">· ${escapeHtml(job.title)}</span>
                  ${job.platform === 'tiktok' && job.tiktokMode ? `<span class="pill pill-muted">${job.tiktokMode === 'inbox' ? 'Bản nháp Inbox' : 'Direct Post'}</span>` : ''}
                </div>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                  <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
                  ${
                    canRetry
                      ? `<button class="btn btn-secondary btn-sm" type="button" data-retry-job="${escapeHtml(job.id)}">Thử lại an toàn</button>`
                      : ''
                  }
                </div>
              </div>

              <div class="job-meta">
                <span>Tệp: <code>${escapeHtml(job.videoName)}</code></span>
                <span>Cập nhật: ${escapeHtml(formatTime(job.updatedAt))}</span>
                ${job.scheduledAt ? `<span>Lịch hẹn: ${escapeHtml(formatTime(job.scheduledAt))}</span>` : ''}
                ${job.retryCount > 0 ? `<span>Thử lại: ${job.retryCount} lần</span>` : ''}
                ${job.remotePostId ? `<span>ID bài đăng: <code>${escapeHtml(job.remotePostId)}</code></span>` : ''}
                ${
                  job.remotePostUrl
                    ? `<a href="${escapeHtml(job.remotePostUrl)}" target="_blank" rel="noopener noreferrer">Mở bài đăng ↗</a>`
                    : ''
                }
              </div>

              ${
                job.errorMessage
                  ? `
                    <div class="job-error ${job.status === 'not_ready' ? 'is-warn' : ''}">
                      <div>
                        <strong>${escapeHtml(job.errorCategoryLabel || 'Thông báo')}${job.errorCode ? ` (${escapeHtml(job.errorCode)})` : ''}:</strong>
                        ${escapeHtml(job.errorMessage)}
                      </div>
                      ${job.errorHint ? `<div style="margin-top:0.25rem; color:var(--text-secondary);">Hướng xử lý: ${escapeHtml(job.errorHint)}</div>` : ''}
                    </div>
                  `
                  : ''
              }
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderJobsTab() {
  return `
    <div class="section-bar">
      <div>
        <h1 class="section-title">Hàng đợi &amp; Lịch sử đăng từng nền tảng</h1>
        <p class="section-desc">
          Theo dõi độc lập tiến trình tải lên, xử lý, ID/liên kết bài đăng và lỗi phân loại rõ ràng theo từng kênh.
        </p>
      </div>
      ${
        state.backendAvailable
          ? `<button id="refresh-jobs-btn" class="btn btn-secondary btn-sm" type="button">Cập nhật danh sách</button>`
          : ''
      }
    </div>
    <div id="jobs-list-container">${renderJobsMarkup()}</div>
  `;
}

function renderConnectorsTab() {
  return `
    <div class="section-bar">
      <div>
        <h1 class="section-title">Kết nối tài khoản mạng xã hội (OAuth chính thức)</h1>
        <p class="section-desc">
          Toàn bộ access token và refresh token được mã hóa AES-256-GCM phía backend — không lưu bí mật ở trình duyệt và không dùng mật khẩu tài khoản mạng xã hội.
        </p>
      </div>
      ${
        state.backendAvailable
          ? `<button id="refresh-connectors-btn" class="btn btn-secondary btn-sm" type="button">Làm mới kết nối</button>`
          : ''
      }
    </div>

    <div class="connectors-grid">
      ${state.connectors
        .map((conn) => {
          const meta = PLATFORM_META[conn.platform];
          const badge = READINESS_BADGE[conn.readiness] || READINESS_BADGE.not_configured;
          let fbPageHtml = '';

          if (conn.platform === 'facebook' && conn.connected) {
            const pages = conn.account?.pages || [];
            if (pages.length > 0) {
              fbPageHtml = `
                <div class="field">
                  <label for="fb-page-select">Facebook Page đích</label>
                  <div style="display:flex; gap:0.45rem;">
                    <select id="fb-page-select" class="select">
                      ${pages
                        .map(
                          (p) =>
                            `<option value="${escapeHtml(p.id)}" ${p.id === conn.account?.selectedTargetId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`,
                        )
                        .join('')}
                    </select>
                    <button id="fb-page-save-btn" class="btn btn-secondary btn-sm" type="button">Lưu</button>
                  </div>
                </div>
              `;
            } else {
              fbPageHtml = `<div class="connector-meta">Không tìm thấy Facebook Page quản trị. Meta Reels API không hỗ trợ trang cá nhân.</div>`;
            }
          }

          return `
            <article class="card connector-card">
              <div class="connector-head">
                <div>
                  <div class="platform-label-wrap">
                    <span class="platform-dot ${conn.platform}" aria-hidden="true"></span>
                    <h2 style="font-size:1rem;">${escapeHtml(meta.name)}</h2>
                  </div>
                  <p class="connector-api">${escapeHtml(meta.apiLabel)}</p>
                </div>
                <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
              </div>

              <p class="connector-note">${escapeHtml(conn.readinessNote)}</p>

              <div class="connector-meta">
                ${
                  conn.connected
                    ? `
                      <div><strong>Tài khoản:</strong> ${escapeHtml(conn.account?.name || 'Đã kết nối')}</div>
                      ${conn.account?.selectedTargetName && conn.platform === 'facebook' ? `<div><strong>Page:</strong> ${escapeHtml(conn.account.selectedTargetName)}</div>` : ''}
                      <div><strong>Hết hạn token:</strong> ${escapeHtml(formatTime(conn.account?.tokenExpiresAt))}</div>
                    `
                    : `
                      <div><strong>Redirect URI:</strong> <code>${escapeHtml(conn.redirectUri)}</code></div>
                      <div><strong>Biến môi trường .env:</strong> ${conn.missingEnvVars.map((v) => `<code>${escapeHtml(v)}</code>`).join(' ') || 'Đã đủ'}</div>
                      <div><strong>Quyền tối thiểu:</strong> <code>${escapeHtml(conn.scopes.join(', '))}</code></div>
                    `
                }
              </div>

              ${fbPageHtml}

              <div class="connector-actions">
                ${
                  conn.connected
                    ? `
                      <button class="btn btn-secondary btn-sm" type="button" data-oauth-connect="${conn.platform}">Kết nối lại</button>
                      <button class="btn btn-danger btn-sm" type="button" data-oauth-disconnect="${conn.platform}">Ngắt kết nối</button>
                    `
                    : `
                      <button
                        class="btn btn-primary btn-sm"
                        type="button"
                        data-oauth-connect="${conn.platform}"
                        ${!state.backendAvailable || !conn.configured ? 'disabled' : ''}
                      >
                        ${!state.backendAvailable ? 'Cần Backend API' : conn.configured ? 'Kết nối qua OAuth' : 'Chưa cấu hình .env'}
                      </button>
                    `
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderConfirmModal() {
  if (!state.confirmPayload) return '';
  const { video, targets } = state.confirmPayload;

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div class="modal-card">
        <h2 id="confirm-modal-title" style="font-size:1.15rem;">Xác nhận đích đăng video</h2>
        <p style="font-size:0.88rem; color:var(--text-secondary);">
          Video <code>${escapeHtml(video.originalName)}</code> (${formatBytes(video.sizeBytes)}) sẽ tạo <strong>${targets.length} tác vụ độc lập</strong> ở backend:
        </p>

        <ul class="modal-list">
          ${targets
            .map((t) => {
              const conn = getConnector(t.platform);
              const badge = conn ? READINESS_BADGE[conn.readiness] : READINESS_BADGE.not_configured;
              return `
                <li class="modal-item">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                    <strong>${escapeHtml(PLATFORM_META[t.platform].name)}</strong>
                    <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
                  </div>
                  <div style="margin-top:0.3rem; color:var(--text-secondary);">
                    ${escapeHtml((t.title || t.caption || '(Chưa nhập tiêu đề/caption)').slice(0, 95))}
                  </div>
                </li>
              `;
            })
            .join('')}
        </ul>

        <p style="font-size:0.8rem; color:var(--text-muted);">
          Nền tảng nào chưa cấu hình OAuth hoặc chưa kết nối sẽ được ghi nhận trạng thái “Chưa sẵn sàng” thay vì giả lập thành công.
        </p>

        <div class="modal-actions">
          <button id="modal-cancel-btn" class="btn btn-secondary" type="button">Hủy bỏ</button>
          <button id="modal-confirm-btn" class="btn btn-primary" type="button">Xác nhận và bắt đầu đăng</button>
        </div>
      </div>
    </div>
  `;
}

function renderStudioShell() {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const connectedCount = state.connectors.filter((c) => c.connected).length;
  const year = new Date().getFullYear();

  return `
    <header class="studio-header">
      <div class="container header-row">
        <div class="brand">
          <span class="brand-icon" aria-hidden="true">${ICONS.play}</span>
          <div>
            <div class="brand-name">VINHSTACK Video Studio</div>
            <div class="brand-sub">Đăng video đa nền tảng · Facebook Reels · YouTube · TikTok</div>
          </div>
        </div>

        <nav class="studio-tabs" role="tablist" aria-label="Khu vực làm việc">
          <button class="tab-btn ${state.activeTab === 'composer' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.activeTab === 'composer'}" data-tab="composer">
            <span>Đăng video</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'jobs' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.activeTab === 'jobs'}" data-tab="jobs">
            <span>Hàng đợi</span>
            <span class="tab-count">${state.jobs.length}</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'connectors' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.activeTab === 'connectors'}" data-tab="connectors">
            <span>Kết nối</span>
            <span class="tab-count">${connectedCount}/3</span>
          </button>
        </nav>

        <div class="header-controls">
          ${
            state.backendAvailable
              ? `<span class="pill pill-ok">Backend API · ${escapeHtml(state.session?.username || 'admin')}</span>`
              : `<span class="pill pill-warn">Chế độ xem tĩnh</span>`
          }
          <button id="theme-toggle-btn" class="icon-btn" type="button" aria-label="${isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}">
            ${isDark ? ICONS.sun : ICONS.moon}
          </button>
          ${
            state.backendAvailable
              ? `<button id="logout-btn" class="btn btn-secondary btn-sm" type="button">Đăng xuất</button>`
              : ''
          }
        </div>
      </div>
    </header>

    <main id="studio-main" class="container studio-main">
      ${
        !state.backendAvailable
          ? `
            <div class="banner banner-warn" role="note">
              <strong>Chế độ xem giao diện tĩnh (Chưa kết nối Backend API):</strong>
              Trang hiện đang mở trên hosting tĩnh (không có máy chủ Node.js <code>/api/*</code>), nên kết nối OAuth và đăng video thật đang tạm khóa. Bạn vẫn có thể chọn tệp video cục bộ trên máy để xem trước khung hình và kiểm tra cấu hình từng nền tảng; để đăng thật, hãy chạy <code>npm run dev</code> cục bộ hoặc triển khai máy chủ Node.js (<code>npm start</code>) kèm tệp <code>.env</code>.
            </div>
          `
          : ''
      }

      ${
        state.backendAvailable && !state.session?.encryptionKeyConfigured
          ? `
            <div class="banner banner-warn" role="note">
              <strong>Cảnh báo cấu hình Dev:</strong> Chưa đặt <code>TOKEN_ENCRYPTION_KEY</code> (64 ký tự hex) trong <code>.env</code> nên backend đang dùng khóa tạm trong bộ nhớ.
            </div>
          `
          : ''
      }

      ${
        state.flash
          ? `<div class="banner banner-${state.flash.type}" role="alert">${escapeHtml(state.flash.text)}</div>`
          : ''
      }

      ${
        state.activeTab === 'composer'
          ? renderComposerTab()
          : state.activeTab === 'jobs'
            ? renderJobsTab()
            : renderConnectorsTab()
      }
    </main>

    <footer class="studio-footer">
      <div class="container footer-row">
        <span>© ${year} VINHSTACK Video Studio · Chỉ tích hợp API chính thức (Meta Graph API, YouTube Data API v3, TikTok Content Posting API v2).</span>
        <span>Không lưu mật khẩu mạng xã hội · Không tự động hóa trình duyệt.</span>
      </div>
    </footer>

    ${renderConfirmModal()}
  `;
}

function bindJobActions() {
  document.querySelectorAll('[data-retry-job]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-retry-job');
      btn.disabled = true;
      try {
        await apiFetch(`/api/admin/jobs/${encodeURIComponent(id)}/retry`, { method: 'POST' });
        await loadStudioData();
        render();
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });
}

function bindEvents() {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const username = document.getElementById('login-username')?.value || '';
      const password = document.getElementById('login-password')?.value || '';
      const btn = document.getElementById('login-submit-btn');
      if (btn) btn.disabled = true;
      try {
        await apiFetch('/api/admin/login', {
          method: 'POST',
          json: { username, password },
        });
        state.session = await apiFetch('/api/admin/session');
        state.flash = null;
        await loadStudioData();
        render();
      } catch (err) {
        setFlash('err', err.message);
      }
    });
    return;
  }

  document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.getAttribute('data-tab');
      render();
    });
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    try {
      await apiFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    if (state.pollTimer) {
      window.clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
    state.session = { authenticated: false, adminConfigured: true };
    state.connectors = [];
    state.videos = [];
    state.jobs = [];
    state.flash = { type: 'ok', text: 'Đã đăng xuất khỏi Video Studio.' };
    render();
  });

  // Refresh controls
  document.getElementById('refresh-jobs-btn')?.addEventListener('click', async () => {
    try {
      const res = await apiFetch('/api/admin/jobs');
      state.jobs = res.jobs || [];
      render();
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  document.getElementById('refresh-connectors-btn')?.addEventListener('click', async () => {
    try {
      await loadStudioData();
      render();
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  // OAuth controls
  document.querySelectorAll('[data-oauth-connect]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const platform = btn.getAttribute('data-oauth-connect');
      btn.disabled = true;
      try {
        const res = await apiFetch(`/api/admin/connectors/${platform}/oauth-start`, {
          method: 'POST',
        });
        if (res.authorizeUrl) window.location.href = res.authorizeUrl;
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });

  document.querySelectorAll('[data-oauth-disconnect]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const platform = btn.getAttribute('data-oauth-disconnect');
      btn.disabled = true;
      try {
        await apiFetch(`/api/admin/connectors/${platform}`, { method: 'DELETE' });
        await loadStudioData();
        setFlash('ok', `Đã ngắt kết nối ${PLATFORM_META[platform].name}.`);
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });

  document.getElementById('fb-page-save-btn')?.addEventListener('click', async () => {
    const pageId = document.getElementById('fb-page-select')?.value;
    if (!pageId) return;
    try {
      const res = await apiFetch('/api/admin/connectors/facebook/select-page', {
        method: 'POST',
        json: { pageId },
      });
      await loadStudioData();
      setFlash('ok', `Đã chọn Facebook Page: ${res.selectedPage.name}.`);
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  // Upload & video list
  const dropzone = document.getElementById('video-dropzone');
  const fileInput = document.getElementById('video-file-input');
  if (dropzone && fileInput) {
    fileInput.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (file) handleFileSelected(file);
    });
    dropzone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('is-dragover');
      const file = ev.dataTransfer?.files?.[0];
      if (file) handleFileSelected(file);
    });
  }

  document.querySelectorAll('[data-select-video]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedVideoId = btn.getAttribute('data-select-video');
      render();
    });
  });

  document.querySelectorAll('[data-delete-video]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-video');
      btn.disabled = true;
      try {
        await apiFetch(`/api/admin/videos/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await loadStudioData();
        setFlash('ok', 'Đã xóa tệp video tạm khỏi kho lưu trữ riêng tư.');
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });

  // Composer inputs
  document.getElementById('common-title')?.addEventListener('input', (ev) => {
    state.form.commonTitle = ev.target.value;
  });
  document.getElementById('common-caption')?.addEventListener('input', (ev) => {
    state.form.commonCaption = ev.target.value;
  });
  document.getElementById('common-tags')?.addEventListener('input', (ev) => {
    state.form.commonTags = ev.target.value;
  });

  document.querySelectorAll('[data-target-enable]').forEach((cb) => {
    cb.addEventListener('change', (ev) => {
      const platform = cb.getAttribute('data-target-enable');
      state.form.targets[platform].enabled = ev.target.checked;
      render();
    });
  });

  document.querySelectorAll('[data-target-field]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, (ev) => {
      const [platform, field] = el.getAttribute('data-target-field').split('.');
      state.form.targets[platform][field] = ev.target.value;
      if (field === 'tiktokMode') render();
    });
  });

  document.querySelectorAll('[data-target-bool]').forEach((el) => {
    el.addEventListener('change', (ev) => {
      const [platform, field] = el.getAttribute('data-target-bool').split('.');
      state.form.targets[platform][field] = ev.target.checked;
    });
  });

  document.getElementById('open-publish-btn')?.addEventListener('click', openPublishConfirmation);
  document.getElementById('modal-cancel-btn')?.addEventListener('click', () => {
    state.confirmPayload = null;
    render();
  });
  document.getElementById('modal-confirm-btn')?.addEventListener('click', submitPublishBatch);

  bindJobActions();
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  if (state.loading) {
    root.innerHTML = `<div class="login-shell"><p style="color:var(--text-secondary);">Đang khởi tạo VINHSTACK Video Studio...</p></div>`;
    return;
  }

  if (state.backendAvailable && !state.session?.authenticated) {
    root.innerHTML = renderLoginView();
  } else {
    root.innerHTML = renderStudioShell();
  }

  bindEvents();
}

init();
