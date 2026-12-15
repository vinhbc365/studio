import './admin.css';
import { escapeHtml } from '../utils/validators.js';

const PLATFORM_META = {
  facebook: {
    name: 'Facebook Reels (Page)',
    apiLabel: 'Meta Graph API · Page Video Reels',
    scheduleSupported: true,
    scheduleHint: 'Hỗ trợ lên lịch cách hiện tại từ 10 phút đến 75 ngày (chỉ áp dụng cho Facebook Page).',
  },
  youtube: {
    name: 'YouTube',
    apiLabel: 'YouTube Data API v3 · videos.insert',
    scheduleSupported: true,
    scheduleHint: 'Hỗ trợ lên lịch qua publishAt (YouTube tự đặt riêng tư cho đến giờ xuất bản). Video dọc đạt chuẩn tự nhận diện Shorts.',
  },
  tiktok: {
    name: 'TikTok',
    apiLabel: 'TikTok Content Posting API v2',
    scheduleSupported: false,
    scheduleHint: 'TikTok Content Posting API hiện không hỗ trợ lên lịch qua API.',
  },
};

const READINESS_BADGE = {
  ready: { cls: 'pill-ok', text: 'Sẵn sàng' },
  limited: { cls: 'pill-warn', text: 'Giới hạn duyệt' },
  needs_selection: { cls: 'pill-warn', text: 'Cần chọn Page' },
  not_connected: { cls: 'pill-info', text: 'Chưa kết nối' },
  not_configured: { cls: 'pill-muted', text: 'Chưa sẵn sàng (Chưa cấu hình)' },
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

const state = {
  loading: true,
  session: null,
  connectors: [],
  videos: [],
  jobs: [],
  selectedVideoId: '',
  localPreviewUrl: '',
  uploading: false,
  uploadPercent: 0,
  flash: null, // { type: 'ok' | 'err' | 'warn', text: string }
  confirmPayload: null,
  pollTimer: null,
  form: {
    commonTitle: '',
    commonCaption: '',
    commonTags: '',
    targets: {
      facebook: {
        enabled: false,
        title: '',
        caption: '',
        scheduledAt: '',
      },
      youtube: {
        enabled: false,
        title: '',
        caption: '',
        privacyStatus: 'private',
        madeForKids: false,
        scheduledAt: '',
      },
      tiktok: {
        enabled: false,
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
    state.flash = {
      type: 'err',
      text: `${platform ? `[${PLATFORM_META[platform]?.name || platform}] ` : ''}${err}`,
    };
  } else if (ok === '1') {
    state.flash = {
      type: 'ok',
      text: `Kết nối tài khoản ${PLATFORM_META[platform]?.name || platform} thành công.`,
    };
  }
  if (err || ok) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

async function loadDashboardData() {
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
  const hasActive = state.jobs.some((j) =>
    ['queued', 'uploading', 'processing'].includes(j.status),
  );
  if (hasActive && !state.pollTimer) {
    state.pollTimer = window.setInterval(async () => {
      try {
        const res = await apiFetch('/api/admin/jobs');
        state.jobs = res.jobs || [];
        renderJobsOnlyOrFull();
        manageJobPolling();
      } catch {
        // Bỏ qua lỗi mạng tạm thời trong chu kỳ poll
      }
    }, 3000);
  } else if (!hasActive && state.pollTimer) {
    window.clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

function renderJobsOnlyOrFull() {
  const container = document.getElementById('jobs-section-body');
  if (container) {
    container.innerHTML = renderJobsMarkup();
    bindJobActions();
  } else {
    render();
  }
}

async function init() {
  consumeOAuthQueryNotice();
  try {
    state.session = await apiFetch('/api/admin/session');
    if (state.session.authenticated) {
      await loadDashboardData();
    }
  } catch (err) {
    state.flash = {
      type: 'err',
      text: `Không thể kết nối máy chủ backend API (/api/admin/session): ${err.message}. Hãy chạy ứng dụng bằng \`npm run dev\` hoặc \`npm start\`.`,
    };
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
    localStorage.setItem('portfolio-theme', next);
  } catch {
    // ignore
  }
  render();
}

function getConnector(platform) {
  return state.connectors.find((c) => c.platform === platform);
}

function getSelectedVideo() {
  return state.videos.find((v) => v.id === state.selectedVideoId) || null;
}

function extractLocalVideoMetadata(file) {
  return new Promise((resolveMeta) => {
    const objectUrl = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      const info = {
        durationSec: Number.isFinite(el.duration) ? el.duration : null,
        width: el.videoWidth || null,
        height: el.videoHeight || null,
      };
      URL.revokeObjectURL(objectUrl);
      resolveMeta(info);
    };
    el.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolveMeta({ durationSec: null, width: null, height: null });
    };
    el.src = objectUrl;
  });
}

async function handleVideoUpload(file) {
  if (!file) return;
  const maxMb = state.session?.storage?.maxSizeMb || 500;
  if (file.size > maxMb * 1024 * 1024) {
    setFlash('err', `Tệp vượt quá giới hạn dung lượng ${maxMb} MB.`);
    return;
  }

  state.uploading = true;
  state.uploadPercent = 0;
  state.flash = null;
  render();

  const meta = await extractLocalVideoMetadata(file);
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
          if (txt) txt.textContent = `Đang tải lên máy chủ riêng: ${state.uploadPercent}%`;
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
  for (const platform of ['facebook', 'youtube', 'tiktok']) {
    const t = state.form.targets[platform];
    if (!t.enabled) continue;
    const tags = state.form.commonTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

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
  const video = getSelectedVideo();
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
      'Cần đánh dấu xác nhận đồng ý đăng nội dung lên TikTok trước khi tiếp tục (yêu cầu của TikTok Content Sharing Guidelines).',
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

    await loadDashboardData();
    setFlash(
      'ok',
      `Đã tạo ${res.jobs.length} tác vụ đăng độc lập ở backend. Theo dõi kết quả riêng từng nền tảng ở mục Hàng đợi & Lịch sử bên dưới.`,
    );
  } catch (err) {
    setFlash('err', err.message);
  }
}

// ==========================================================================
// Rendering
// ==========================================================================
function renderLoginScreen() {
  const notConfigured = state.session && state.session.adminConfigured === false;
  return `
    <div class="login-shell">
      <div class="login-card">
        <div class="admin-brand">
          <span class="admin-brand-mark" aria-hidden="true">VS</span>
          <div>
            <div class="admin-brand-title">VINHSTACK · Quản trị</div>
            <div class="admin-brand-sub">Khu vực đăng video riêng tư (/admin)</div>
          </div>
        </div>

        <h1>Đăng nhập quản trị</h1>
        <p class="login-subtitle">
          Khu vực này tách biệt khỏi trang portfolio công khai và được bảo vệ bằng phiên máy chủ, CSRF và giới hạn tần suất đăng nhập.
        </p>

        ${
          state.flash
            ? `<div class="banner banner-${state.flash.type}" style="margin-top: 1rem;" role="alert">${escapeHtml(state.flash.text)}</div>`
            : ''
        }

        ${
          notConfigured
            ? `
            <div class="banner banner-warn" style="margin-top: 1rem;" role="note">
              <strong>Chưa cấu hình mật khẩu quản trị:</strong> Hãy tạo tệp <code>.env</code> từ <code>.env.example</code>, chạy <code>npm run hash-password</code> để đặt <code>ADMIN_PASSWORD_HASH</code> (hoặc <code>ADMIN_PASSWORD</code> khi chạy dev local) rồi khởi động lại máy chủ.
            </div>
          `
            : ''
        }

        <form id="admin-login-form" class="login-form">
          <div class="field">
            <label for="login-username">Tên đăng nhập</label>
            <input id="login-username" name="username" class="input" type="text" autocomplete="username" value="admin" required ${notConfigured ? 'disabled' : ''} />
          </div>
          <div class="field">
            <label for="login-password">Mật khẩu</label>
            <input id="login-password" name="password" class="input" type="password" autocomplete="current-password" required ${notConfigured ? 'disabled' : ''} />
          </div>
          <button id="login-submit-btn" class="btn btn-primary" type="submit" ${notConfigured ? 'disabled' : ''}>
            Đăng nhập vào trang quản trị
          </button>
        </form>

        <p style="margin-top: 1.25rem; font-size: 0.84rem; color: var(--text-muted);">
          <a href="/">← Quay về trang portfolio công khai</a>
        </p>
      </div>
    </div>
  `;
}

function renderConnectorCard(conn) {
  const meta = PLATFORM_META[conn.platform];
  const badge = READINESS_BADGE[conn.readiness] || READINESS_BADGE.not_configured;

  let pageSelectorHtml = '';
  if (conn.platform === 'facebook' && conn.connected) {
    const pages = conn.account?.pages || [];
    if (pages.length > 0) {
      const options = pages
        .map(
          (p) =>
            `<option value="${escapeHtml(p.id)}" ${p.id === conn.account?.selectedTargetId ? 'selected' : ''}>${escapeHtml(p.name)}${p.category ? ` (${escapeHtml(p.category)})` : ''}</option>`,
        )
        .join('');
      pageSelectorHtml = `
        <div class="field" style="margin-top: 0.4rem;">
          <label for="fb-page-select">Facebook Page đích (Reels)</label>
          <div style="display:flex; gap:0.45rem;">
            <select id="fb-page-select" class="select">${options}</select>
            <button id="fb-page-save-btn" class="btn btn-secondary btn-sm" type="button">Lưu Page</button>
          </div>
        </div>
      `;
    } else {
      pageSelectorHtml = `
        <div class="connector-meta" style="border-color: var(--warn-border);">
          <span>Không tìm thấy Facebook Page nào mà tài khoản này quản trị. Meta Reels API không hỗ trợ trang cá nhân.</span>
        </div>
      `;
    }
  }

  return `
    <article class="card connector-card">
      <div class="connector-head">
        <div>
          <h3 class="connector-name">${escapeHtml(meta.name)}</h3>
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
              ${
                conn.account?.selectedTargetName && conn.platform === 'facebook'
                  ? `<div><strong>Page đang chọn:</strong> ${escapeHtml(conn.account.selectedTargetName)}</div>`
                  : ''
              }
              <div><strong>Hết hạn token:</strong> ${escapeHtml(formatTime(conn.account?.tokenExpiresAt))}</div>
            `
            : `
              <div><strong>Redirect URI:</strong> <code>${escapeHtml(conn.redirectUri)}</code></div>
              ${
                conn.missingEnvVars.length > 0
                  ? `<div><strong>Thiếu biến .env:</strong> ${conn.missingEnvVars.map((v) => `<code>${escapeHtml(v)}</code>`).join(' ')}</div>`
                  : `<div><strong>Scopes tối thiểu:</strong> <code>${escapeHtml(conn.scopes.join(', '))}</code></div>`
              }
            `
        }
      </div>

      ${pageSelectorHtml}

      <div class="connector-actions">
        ${
          conn.connected
            ? `
              <button class="btn btn-secondary btn-sm" type="button" data-oauth-connect="${conn.platform}">Kết nối lại OAuth</button>
              <button class="btn btn-danger btn-sm" type="button" data-oauth-disconnect="${conn.platform}">Ngắt kết nối</button>
            `
            : `
              <button
                class="btn btn-primary btn-sm"
                type="button"
                data-oauth-connect="${conn.platform}"
                ${!conn.configured ? 'disabled title="Cần khai báo OAuth credentials trong .env trước"' : ''}
              >
                ${conn.configured ? 'Kết nối qua OAuth' : 'Chưa cấu hình API'}
              </button>
            `
        }
      </div>
    </article>
  `;
}

function renderVideoAspectHint(video) {
  if (!video?.width || !video?.height) return '';
  const ratio = video.width / video.height;
  if (ratio < 0.75) {
    return `<span class="pill pill-ok">Khung dọc (${video.width}×${video.height}) — phù hợp Reels / Shorts / TikTok</span>`;
  }
  return `<span class="pill pill-warn">Khung ngang/vuông (${video.width}×${video.height}) — Reels & TikTok ưu tiên khung dọc 9:16</span>`;
}

function renderPlatformTargetPanel(platform) {
  const meta = PLATFORM_META[platform];
  const conn = getConnector(platform);
  const t = state.form.targets[platform];
  const badge = conn ? READINESS_BADGE[conn.readiness] || READINESS_BADGE.not_configured : READINESS_BADGE.not_configured;

  let bodyHtml = '';
  if (t.enabled) {
    if (platform === 'facebook') {
      bodyHtml = `
        <div class="target-config-body">
          <div class="field">
            <label for="fb-title">Tiêu đề riêng cho Facebook Reels (để trống sẽ dùng tiêu đề chung)</label>
            <input id="fb-title" class="input" type="text" value="${escapeHtml(t.title)}" data-target-field="facebook.title" placeholder="Tùy chọn" />
          </div>
          <div class="field">
            <label for="fb-caption">Mô tả / Caption riêng</label>
            <textarea id="fb-caption" class="textarea" data-target-field="facebook.caption" placeholder="Để trống sẽ dùng mô tả chung">${escapeHtml(t.caption)}</textarea>
          </div>
          <div class="field">
            <label for="fb-schedule">Lên lịch xuất bản (tùy chọn)</label>
            <input id="fb-schedule" class="input" type="datetime-local" value="${escapeHtml(t.scheduledAt)}" data-target-field="facebook.scheduledAt" />
            <span class="field-hint">${escapeHtml(meta.scheduleHint)}</span>
          </div>
        </div>
      `;
    } else if (platform === 'youtube') {
      const effectiveTitleLen = (t.title || state.form.commonTitle).length;
      bodyHtml = `
        <div class="target-config-body">
          <div class="field">
            <label for="yt-title">Tiêu đề YouTube (tối đa 100 ký tự — hiện ${effectiveTitleLen}/100)</label>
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
        </div>
      `;
    } else if (platform === 'tiktok') {
      const isAudited = Boolean(conn?.capabilities?.appAudited);
      bodyHtml = `
        <div class="target-config-body">
          ${
            !isAudited
              ? `
                <div class="banner banner-warn" style="margin-bottom: 0;">
                  <strong>Giới hạn TikTok chưa qua Audit:</strong> Direct Post từ ứng dụng chưa duyệt bị TikTok giới hạn ở chế độ <code>SELF_ONLY</code> (riêng tư). Để đăng công khai thuận tiện khi chưa duyệt, bạn có thể chọn chế độ <strong>Gửi bản nháp vào Hộp thư TikTok</strong> rồi hoàn tất đăng trong ứng dụng TikTok.
                </div>
              `
              : ''
          }
          <div class="inline-two">
            <div class="field">
              <label for="tt-mode">Chế độ gửi TikTok</label>
              <select id="tt-mode" class="select" data-target-field="tiktok.tiktokMode">
                <option value="inbox" ${t.tiktokMode === 'inbox' ? 'selected' : ''}>Gửi bản nháp vào Hộp thư TikTok (Inbox Draft)</option>
                <option value="direct" ${t.tiktokMode === 'direct' ? 'selected' : ''}>Direct Post (đăng thẳng qua video.publish)</option>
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
          <label class="checkbox-row" style="padding: 0.6rem 0.75rem; border-radius: 8px; background: var(--bg-elevated); border: 1px solid var(--border-strong);">
            <input type="checkbox" ${t.creatorConsent ? 'checked' : ''} data-target-bool="tiktok.creatorConsent" />
            <span>Tôi xác nhận nội dung tuân thủ Nguyên tắc cộng đồng &amp; đồng ý tải video lên tài khoản TikTok đã ủy quyền.</span>
          </label>
          <span class="field-hint">${escapeHtml(meta.scheduleHint)}</span>
        </div>
      `;
    }
  }

  return `
    <div class="target-block">
      <div class="target-toggle-bar">
        <label class="checkbox-row" style="font-weight: 600; color: var(--text);">
          <input type="checkbox" ${t.enabled ? 'checked' : ''} data-target-enable="${platform}" />
          <span>${escapeHtml(meta.name)}</span>
        </label>
        <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderJobsMarkup() {
  if (state.jobs.length === 0) {
    return `<div class="empty-state">Chưa có tác vụ đăng video nào. Sau khi tải video và bấm “Tải lên và đăng”, mỗi nền tảng sẽ hiển thị trạng thái xử lý độc lập tại đây.</div>`;
  }

  return `
    <div class="jobs-list">
      ${state.jobs
        .map((job) => {
          const badge = JOB_STATUS_BADGE[job.status] || JOB_STATUS_BADGE.failed;
          const canRetry = job.status === 'failed' || job.status === 'not_ready';
          const isNotReady = job.status === 'not_ready';
          return `
            <article class="job-card">
              <div class="job-row-top">
                <div class="job-title-group">
                  <span class="job-platform-tag">${escapeHtml(PLATFORM_META[job.platform]?.name || job.platform)}</span>
                  <strong>${escapeHtml(job.title)}</strong>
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

              <div class="job-meta-line">
                <span>Tệp: <code>${escapeHtml(job.videoName)}</code></span>
                <span>Cập nhật: ${escapeHtml(formatTime(job.updatedAt))}</span>
                ${job.scheduledAt ? `<span>Lịch hẹn: ${escapeHtml(formatTime(job.scheduledAt))}</span>` : ''}
                ${job.retryCount > 0 ? `<span>Số lần thử lại: ${job.retryCount}</span>` : ''}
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
                    <div class="job-error-box ${isNotReady ? 'is-not-ready' : ''}">
                      <div>
                        <strong>${escapeHtml(job.errorCategoryLabel || 'Thông báo')}${job.errorCode ? ` (${escapeHtml(job.errorCode)})` : ''}:</strong>
                        ${escapeHtml(job.errorMessage)}
                      </div>
                      ${job.errorHint ? `<div class="job-error-hint">Hướng xử lý: ${escapeHtml(job.errorHint)}</div>` : ''}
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

function renderConfirmModal() {
  if (!state.confirmPayload) return '';
  const { video, targets } = state.confirmPayload;

  const itemsHtml = targets
    .map((t) => {
      const conn = getConnector(t.platform);
      const badge = conn ? READINESS_BADGE[conn.readiness] : READINESS_BADGE.not_configured;
      const modeDesc =
        t.platform === 'tiktok'
          ? t.tiktokMode === 'inbox'
            ? 'Gửi bản nháp vào Hộp thư TikTok'
            : `Direct Post (${conn?.capabilities?.appAudited ? t.privacyLevel : 'SELF_ONLY — chưa audit'})`
          : t.platform === 'youtube'
            ? `Quyền riêng tư: ${t.scheduledAt ? 'private → hẹn giờ ' + formatTime(t.scheduledAt) : t.privacyStatus}`
            : t.scheduledAt
              ? `Hẹn giờ Facebook Page Reels: ${formatTime(t.scheduledAt)}`
              : 'Đăng ngay lên Facebook Page Reels';

      return `
        <li class="modal-summary-item">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
            <strong>${escapeHtml(PLATFORM_META[t.platform].name)}</strong>
            <span class="pill ${badge.cls}">${escapeHtml(badge.text)}</span>
          </div>
          <div style="margin-top:0.35rem; color: var(--text-secondary);">
            Tiêu đề/Caption: ${escapeHtml((t.title || t.caption || '(trống)').slice(0, 90))}
          </div>
          <div style="margin-top:0.2rem; color: var(--text-muted); font-size:0.8rem;">${escapeHtml(modeDesc)}</div>
        </li>
      `;
    })
    .join('');

  return `
    <div id="confirm-modal-backdrop" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div class="modal-card">
        <h2 id="confirm-modal-title" style="font-size:1.15rem;">Xác nhận đích đăng video</h2>
        <p style="font-size:0.88rem; color: var(--text-secondary);">
          Video <code>${escapeHtml(video.originalName)}</code> (${formatBytes(video.sizeBytes)}) sẽ được tạo thành <strong>${targets.length} tác vụ độc lập</strong> ở backend cho các nền tảng sau:
        </p>

        <ul class="modal-summary-list">${itemsHtml}</ul>

        <p style="font-size:0.8rem; color: var(--text-muted);">
          Lưu ý: Nền tảng nào chưa cấu hình OAuth hoặc chưa kết nối sẽ được ghi nhận đúng trạng thái “Chưa sẵn sàng” thay vì giả lập thành công.
        </p>

        <div class="modal-actions">
          <button id="modal-cancel-btn" class="btn btn-secondary" type="button">Hủy bỏ</button>
          <button id="modal-confirm-btn" class="btn btn-primary" type="button">Xác nhận và bắt đầu đăng</button>
        </div>
      </div>
    </div>
  `;
}

function renderWorkspace() {
  const selectedVideo = getSelectedVideo();
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const maxMb = state.session?.storage?.maxSizeMb || 500;
  const retentionHours = state.session?.storage?.retentionHours || 24;

  return `
    <header class="admin-header">
      <div class="admin-container admin-header-inner">
        <div class="admin-brand">
          <span class="admin-brand-mark" aria-hidden="true">VS</span>
          <div>
            <div class="admin-brand-title">Quản trị đăng video đa nền tảng</div>
            <div class="admin-brand-sub">VINHSTACK · Backend riêng tư (/admin)</div>
          </div>
        </div>

        <div class="admin-header-actions">
          <span class="user-chip">admin: ${escapeHtml(state.session.username)}</span>
          <a class="btn btn-secondary btn-sm" href="/" target="_blank" rel="noopener noreferrer">Xem portfolio ↗</a>
          <button id="admin-theme-btn" class="icon-btn" type="button" aria-label="Chuyển đổi giao diện sáng tối" title="Đổi giao diện sáng/tối">
            ${isDark ? '☀' : '☾'}
          </button>
          <button id="admin-logout-btn" class="btn btn-secondary btn-sm" type="button">Đăng xuất</button>
        </div>
      </div>
    </header>

    <main id="admin-main" class="admin-container admin-main">
      ${
        state.flash
          ? `<div class="banner banner-${state.flash.type}" role="alert">${escapeHtml(state.flash.text)}</div>`
          : ''
      }

      ${
        !state.session.encryptionKeyConfigured
          ? `
            <div class="banner banner-warn" role="note">
              <strong>Lưu ý bảo mật (Dev):</strong> Máy chủ chưa đặt <code>TOKEN_ENCRYPTION_KEY</code> (64 ký tự hex) trong <code>.env</code>, nên đang dùng khóa tạm trong bộ nhớ. Hãy cấu hình khóa cố định trước khi kết nối OAuth lâu dài.
            </div>
          `
          : ''
      }

      <!-- 1. Kết nối tài khoản OAuth -->
      <section aria-labelledby="heading-connectors">
        <div class="panel-section-head">
          <div>
            <span class="panel-kicker">01 · Kết nối OAuth chính thức</span>
            <h1 id="heading-connectors" class="panel-title">Tài khoản nền tảng</h1>
            <p class="panel-desc">Token được mã hóa AES-256-GCM và làm mới hoàn toàn ở backend — không bao giờ lưu khóa hoặc token trên trình duyệt.</p>
          </div>
          <button id="refresh-all-btn" class="btn btn-secondary btn-sm" type="button">Làm mới trạng thái</button>
        </div>

        <div class="connectors-grid">
          ${state.connectors.map(renderConnectorCard).join('')}
        </div>
      </section>

      <!-- 2. Tải video một lần & Soạn đăng chéo -->
      <section aria-labelledby="heading-composer">
        <div class="panel-section-head">
          <div>
            <span class="panel-kicker">02 · Tải lên một lần &amp; Đăng chéo</span>
            <h2 id="heading-composer" class="panel-title">Tải video và cấu hình đích đăng</h2>
            <p class="panel-desc">Video được lưu tại kho riêng tư (<code>${escapeHtml(state.session.storage?.driver || 'local')}</code>), tối đa ${maxMb} MB và tự động dọn tệp tạm sau ${retentionHours} giờ khi không còn tác vụ đang chạy.</p>
          </div>
        </div>

        <div class="composer-grid">
          <!-- Cột trái: Upload + Preview + Thư viện tệp tạm -->
          <div class="card">
            <h3 style="font-size:0.98rem; margin-bottom:0.85rem;">1. Tệp video nguồn</h3>

            <div id="video-dropzone" class="dropzone">
              <input id="video-file-input" type="file" accept="video/mp4,video/quicktime,video/webm" ${state.uploading ? 'disabled' : ''} />
              <p class="dropzone-title">Kéo thả video vào đây hoặc bấm để chọn tệp</p>
              <p class="dropzone-sub">Hỗ trợ MP4, MOV, WebM · Tối đa ${maxMb} MB · Kiểm tra chữ ký tệp ở backend</p>
            </div>

            ${
              state.uploading
                ? `
                  <div style="margin-top:0.85rem;">
                    <div id="upload-progress-text" style="font-size:0.82rem; color:var(--text-secondary);">Đang tải lên máy chủ riêng: ${state.uploadPercent}%</div>
                    <div class="progress-track"><div id="upload-progress-fill" class="progress-fill" style="width:${state.uploadPercent}%"></div></div>
                  </div>
                `
                : ''
            }

            ${
              selectedVideo
                ? `
                  <div class="video-preview-wrap">
                    <video class="video-preview-el" controls preload="metadata" src="${escapeHtml(selectedVideo.streamUrl)}"></video>
                  </div>
                  <div class="video-specs">
                    <span class="pill pill-muted">${escapeHtml(selectedVideo.originalName)}</span>
                    <span class="pill pill-muted">${formatBytes(selectedVideo.sizeBytes)}</span>
                    <span class="pill pill-muted">Thời lượng: ${formatDuration(selectedVideo.durationSec)}</span>
                    ${renderVideoAspectHint(selectedVideo)}
                  </div>
                `
                : `<p style="margin-top:0.9rem; font-size:0.84rem; color:var(--text-muted);">Chưa có video nào được chọn. Tải một video để xem trước và bắt đầu đăng chéo.</p>`
            }

            ${
              state.videos.length > 0
                ? `
                  <div class="video-library">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <strong style="font-size:0.84rem;">Video đang lưu tạm trên máy chủ (${state.videos.length})</strong>
                      <span style="font-size:0.76rem; color:var(--text-muted);">Tự dọn sau ${retentionHours}h</span>
                    </div>
                    ${state.videos
                      .map(
                        (v) => `
                          <div class="video-lib-item ${v.id === state.selectedVideoId ? 'is-selected' : ''}">
                            <button type="button" class="video-lib-name" style="text-align:left; flex:1;" data-select-video="${escapeHtml(v.id)}">
                              ${escapeHtml(v.originalName)} (${formatBytes(v.sizeBytes)})
                            </button>
                            <button type="button" class="btn btn-danger btn-sm" data-delete-video="${escapeHtml(v.id)}" aria-label="Xóa video ${escapeHtml(v.originalName)}">Xóa</button>
                          </div>
                        `,
                      )
                      .join('')}
                  </div>
                `
                : ''
            }
          </div>

          <!-- Cột phải: Metadata chung + Tuỳ chỉnh riêng từng nền tảng -->
          <div class="card">
            <h3 style="font-size:0.98rem; margin-bottom:0.85rem;">2. Metadata chung &amp; Chọn nền tảng</h3>

            <div style="display:flex; flex-direction:column; gap:0.85rem; margin-bottom:1.15rem;">
              <div class="field">
                <label for="common-title">Tiêu đề chung</label>
                <input id="common-title" class="input" type="text" value="${escapeHtml(state.form.commonTitle)}" placeholder="Ví dụ: Tự động hóa CI/CD với Docker và GitHub Actions" />
              </div>
              <div class="field">
                <label for="common-caption">Mô tả / Caption chung</label>
                <textarea id="common-caption" class="textarea" placeholder="Nội dung mô tả và hashtag dùng mặc định cho các nền tảng đã chọn...">${escapeHtml(state.form.commonCaption)}</textarea>
              </div>
              <div class="field">
                <label for="common-tags">Thẻ / Tags (phân tách bằng dấu phẩy, dùng cho YouTube)</label>
                <input id="common-tags" class="input" type="text" value="${escapeHtml(state.form.commonTags)}" placeholder="devops, docker, cicd" />
              </div>
            </div>

            <div>
              ${renderPlatformTargetPanel('facebook')}
              ${renderPlatformTargetPanel('youtube')}
              ${renderPlatformTargetPanel('tiktok')}
            </div>

            <div class="submit-bar">
              <span style="font-size:0.82rem; color:var(--text-muted);">
                Mỗi nền tảng chạy thành một tác vụ độc lập — lỗi ở kênh này không làm dừng kênh khác.
              </span>
              <button id="open-publish-btn" class="btn btn-primary" type="button" ${state.uploading ? 'disabled' : ''}>
                Tải lên và đăng
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Hàng đợi & Lịch sử tác vụ độc lập -->
      <section aria-labelledby="heading-jobs">
        <div class="panel-section-head">
          <div>
            <span class="panel-kicker">03 · Theo dõi tiến trình từng nền tảng</span>
            <h2 id="heading-jobs" class="panel-title">Hàng đợi &amp; Lịch sử đăng</h2>
            <p class="panel-desc">Hiển thị trạng thái chờ, đang tải, đang xử lý, đã đăng, đã gửi bản nháp hoặc thất bại; hỗ trợ thử lại an toàn không tạo bài trùng.</p>
          </div>
          <button id="refresh-jobs-btn" class="btn btn-secondary btn-sm" type="button">Cập nhật danh sách</button>
        </div>

        <div id="jobs-section-body">
          ${renderJobsMarkup()}
        </div>
      </section>
    </main>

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
        await loadDashboardData();
        render();
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });
}

function bindEvents() {
  // Login form
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const username = document.getElementById('login-username')?.value || '';
      const password = document.getElementById('login-password')?.value || '';
      const submitBtn = document.getElementById('login-submit-btn');
      if (submitBtn) submitBtn.disabled = true;
      try {
        await apiFetch('/api/admin/login', {
          method: 'POST',
          json: { username, password },
        });
        state.session = await apiFetch('/api/admin/session');
        state.flash = null;
        await loadDashboardData();
        render();
      } catch (err) {
        setFlash('err', err.message);
      }
    });
    return;
  }

  // Header actions
  document.getElementById('admin-theme-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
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
    state.flash = { type: 'ok', text: 'Đã đăng xuất khỏi khu vực quản trị.' };
    render();
  });

  document.getElementById('refresh-all-btn')?.addEventListener('click', async () => {
    try {
      await loadDashboardData();
      render();
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  document.getElementById('refresh-jobs-btn')?.addEventListener('click', async () => {
    try {
      const res = await apiFetch('/api/admin/jobs');
      state.jobs = res.jobs || [];
      renderJobsOnlyOrFull();
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  // OAuth Connect / Disconnect / Facebook Page select
  document.querySelectorAll('[data-oauth-connect]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const platform = btn.getAttribute('data-oauth-connect');
      btn.disabled = true;
      try {
        const res = await apiFetch(`/api/admin/connectors/${platform}/oauth-start`, {
          method: 'POST',
        });
        if (res.authorizeUrl) {
          window.location.href = res.authorizeUrl;
        }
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
        await loadDashboardData();
        setFlash('ok', `Đã ngắt kết nối và thu hồi phiên cục bộ của ${PLATFORM_META[platform].name}.`);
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
      await loadDashboardData();
      setFlash('ok', `Đã chọn Facebook Page: ${res.selectedPage.name}.`);
    } catch (err) {
      setFlash('err', err.message);
    }
  });

  // Video Dropzone & File input
  const dropzone = document.getElementById('video-dropzone');
  const fileInput = document.getElementById('video-file-input');
  if (dropzone && fileInput) {
    fileInput.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (file) handleVideoUpload(file);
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
      if (file) handleVideoUpload(file);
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
        await loadDashboardData();
        setFlash('ok', 'Đã xóa tệp video tạm khỏi kho lưu trữ riêng tư.');
      } catch (err) {
        setFlash('err', err.message);
      }
    });
  });

  // Common metadata inputs
  document.getElementById('common-title')?.addEventListener('input', (ev) => {
    state.form.commonTitle = ev.target.value;
  });
  document.getElementById('common-caption')?.addEventListener('input', (ev) => {
    state.form.commonCaption = ev.target.value;
  });
  document.getElementById('common-tags')?.addEventListener('input', (ev) => {
    state.form.commonTags = ev.target.value;
  });

  // Per-platform toggles & fields
  document.querySelectorAll('[data-target-enable]').forEach((cb) => {
    cb.addEventListener('change', (ev) => {
      const platform = cb.getAttribute('data-target-enable');
      state.form.targets[platform].enabled = ev.target.checked;
      render();
    });
  });

  document.querySelectorAll('[data-target-field]').forEach((el) => {
    const evtName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evtName, (ev) => {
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

  // Publish confirmation
  document.getElementById('open-publish-btn')?.addEventListener('click', openPublishConfirmation);
  document.getElementById('modal-cancel-btn')?.addEventListener('click', () => {
    state.confirmPayload = null;
    render();
  });
  document.getElementById('modal-confirm-btn')?.addEventListener('click', submitPublishBatch);

  bindJobActions();
}

function render() {
  const root = document.getElementById('admin-app');
  if (!root) return;

  if (state.loading) {
    root.innerHTML = `<div class="login-shell"><p style="color:var(--text-secondary);">Đang kiểm tra phiên quản trị...</p></div>`;
    return;
  }

  root.innerHTML = state.session?.authenticated ? renderWorkspace() : renderLoginScreen();
  bindEvents();
}

init();
