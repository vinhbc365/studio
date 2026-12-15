import { escapeHtml } from '../utils/validators.js';

/**
 * Đồ họa vector trừu tượng mô phỏng luồng hạ tầng & tự động hóa (Source -> CI/CD -> Cloud -> Observe).
 * Không chứa số liệu giả hay giao diện bảng điều khiển quản trị.
 *
 * @param {Array<{ id: string, label: string, detail: string }>} stages
 * @returns {string}
 */
export function renderHeroVisual(stages) {
  const safeStages = Array.isArray(stages) && stages.length === 4 ? stages : [];

  const stageItems = safeStages
    .map(
      (stage, index) => `
        <li class="topology-stage">
          <span class="topology-stage-index" aria-hidden="true">0${index + 1}</span>
          <div class="topology-stage-text">
            <span class="topology-stage-label">${escapeHtml(stage.label)}</span>
            <span class="topology-stage-detail">${escapeHtml(stage.detail)}</span>
          </div>
        </li>
      `,
    )
    .join('');

  return `
    <div class="hero-visual-frame" aria-label="Sơ đồ minh họa trừu tượng luồng tự động hóa và hạ tầng DevOps">
      <div class="hero-visual-canvas">
        <svg
          class="topology-svg"
          viewBox="0 0 480 280"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-labelledby="topology-title"
        >
          <title id="topology-title">Minh họa trừu tượng các nút kết nối hạ tầng và pipeline</title>
          <defs>
            <radialGradient id="nodeGlowPrimary" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.24" />
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="nodeGlowSecondary" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--accent-teal)" stop-opacity="0.22" />
              <stop offset="100%" stop-color="var(--accent-teal)" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="flowLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35" />
              <stop offset="50%" stop-color="var(--accent)" stop-opacity="0.85" />
              <stop offset="100%" stop-color="var(--accent-teal)" stop-opacity="0.7" />
            </linearGradient>
          </defs>

          <!-- Vòng kiến trúc đồng tâm nhẹ phía nền -->
          <circle cx="242" cy="140" r="118" stroke="var(--svg-ring)" stroke-width="1" stroke-dasharray="4 6" />
          <circle cx="242" cy="140" r="76" stroke="var(--svg-ring)" stroke-width="1" />

          <!-- Vùng ánh sáng dịu quanh các nút trọng tâm -->
          <circle cx="176" cy="140" r="52" fill="url(#nodeGlowPrimary)" />
          <circle cx="322" cy="108" r="46" fill="url(#nodeGlowSecondary)" />

          <!-- Đường kết nối luồng chính và nhánh song song -->
          <path
            d="M 68 140 C 106 140, 128 140, 176 140"
            stroke="url(#flowLine)"
            stroke-width="1.75"
            stroke-linecap="round"
          />
          <path
            d="M 176 140 C 228 140, 246 108, 322 108"
            stroke="url(#flowLine)"
            stroke-width="1.75"
            stroke-linecap="round"
          />
          <path
            d="M 176 140 C 228 140, 246 184, 322 184"
            stroke="var(--svg-line-muted)"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M 322 108 C 362 108, 378 140, 412 140"
            stroke="url(#flowLine)"
            stroke-width="1.75"
            stroke-linecap="round"
          />
          <path
            d="M 322 184 C 362 184, 378 140, 412 140"
            stroke="var(--svg-line-muted)"
            stroke-width="1.5"
            stroke-linecap="round"
          />

          <!-- Đường truyền tín hiệu chuyển động nhẹ (tự dừng khi prefers-reduced-motion) -->
          <path
            class="topology-flow-pulse"
            d="M 68 140 L 176 140 C 228 140, 246 108, 322 108 C 362 108, 378 140, 412 140"
            stroke="var(--accent)"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-dasharray="28 380"
          />

          <!-- Nút 1: Source -->
          <g transform="translate(68, 140)">
            <circle r="20" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1.5" />
            <circle r="6" fill="var(--accent)" />
          </g>

          <!-- Nút 2: Build / Pipeline -->
          <g transform="translate(176, 140)">
            <rect x="-24" y="-24" width="48" height="48" rx="14" fill="var(--bg-elevated)" stroke="var(--accent)" stroke-opacity="0.55" stroke-width="1.5" />
            <path d="M -8 -6 L 4 -6 M -8 0 L 8 0 M -8 6 L 2 6" stroke="var(--text)" stroke-width="2" stroke-linecap="round" />
          </g>

          <!-- Nút 3a: Cluster / Cloud chính -->
          <g transform="translate(322, 108)">
            <rect x="-26" y="-22" width="52" height="44" rx="12" fill="var(--bg-elevated)" stroke="var(--accent-teal)" stroke-opacity="0.55" stroke-width="1.5" />
            <circle cx="-9" cy="0" r="4" fill="var(--accent-teal)" />
            <circle cx="9" cy="-6" r="3.5" fill="var(--accent)" />
            <circle cx="9" cy="7" r="3.5" fill="var(--text-muted)" />
            <path d="M -5 -1 L 5 -5 M -5 1 L 5 6" stroke="var(--border-strong)" stroke-width="1.25" />
          </g>

          <!-- Nút 3b: Môi trường dự phòng / cấu hình -->
          <g transform="translate(322, 184)">
            <rect x="-22" y="-18" width="44" height="36" rx="10" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1.25" />
            <rect x="-10" y="-6" width="20" height="4" rx="2" fill="var(--text-muted)" fill-opacity="0.65" />
            <rect x="-10" y="2" width="13" height="4" rx="2" fill="var(--text-muted)" fill-opacity="0.4" />
          </g>

          <!-- Nút 4: Observe / Reliability -->
          <g transform="translate(412, 140)">
            <circle r="20" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1.5" />
            <path d="M -8 2 L -3 2 L 0 -5 L 3 6 L 6 2 L 9 2" stroke="var(--accent-teal)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </g>

          <!-- Chú thích tối giản trên sơ đồ -->
          <text x="68" y="182" text-anchor="middle" class="svg-caption">SOURCE</text>
          <text x="176" y="186" text-anchor="middle" class="svg-caption">PIPELINE</text>
          <text x="322" y="72" text-anchor="middle" class="svg-caption">CLOUD &amp; NODES</text>
          <text x="412" y="182" text-anchor="middle" class="svg-caption">OBSERVE</text>
        </svg>
      </div>

      ${stageItems ? `<ol class="topology-stage-list">${stageItems}</ol>` : ''}
    </div>
  `;
}
