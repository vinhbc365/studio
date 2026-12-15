import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { renderHeroVisual } from './components/heroVisual.js';
import {
  escapeHtml,
  isPlaceholderValue,
  isValidEmail,
  isValidHttpUrl,
} from './utils/validators.js';

const ICONS = {
  sun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`,
  menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  close: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6l-12 12"/></svg>`,
  info: `<svg class="sample-notice-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11.5 12h1v4h1"/></svg>`,
  arrowUpRight: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>`,
  mail: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
};

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getJourneyNavLabel(journey) {
  const hasRealExperiences =
    Array.isArray(journey.experiences) && journey.experiences.length > 0;
  return hasRealExperiences ? 'Kinh nghiệm' : 'Trọng tâm';
}

function renderSampleNotice(text) {
  return `
    <div class="sample-notice" role="note">
      ${ICONS.info}
      <span>${escapeHtml(text)}</span>
    </div>
  `;
}

function renderHeader(data) {
  const navItems = [
    { href: '#gioi-thieu', label: 'Giới thiệu' },
    { href: '#ky-nang', label: 'Kỹ năng' },
    { href: '#du-an', label: 'Dự án' },
    { href: '#hanh-trinh', label: getJourneyNavLabel(data.journey) },
  ];

  const desktopLinks = navItems
    .map(
      (item) =>
        `<a class="nav-link" href="${item.href}" data-nav-link>${escapeHtml(item.label)}</a>`,
    )
    .join('');

  const mobileLinks = navItems
    .map(
      (item) =>
        `<li><a class="mobile-nav-link" href="${item.href}" data-mobile-link>${escapeHtml(item.label)}</a></li>`,
    )
    .join('');

  return `
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand-link" href="#dau-trang" aria-label="${escapeHtml(data.profile.name)} — Trang chủ">
          <span class="brand-mark" aria-hidden="true">${escapeHtml(getInitials(data.profile.name))}</span>
          <span>${escapeHtml(data.profile.name)}</span>
        </a>

        <nav class="desktop-nav" aria-label="Điều hướng chính">
          ${desktopLinks}
        </nav>

        <div class="header-actions">
          <button
            id="theme-toggle-btn"
            class="theme-toggle"
            type="button"
            aria-label="Chuyển đổi giao diện sáng tối"
            title="Chuyển đổi giao diện sáng/tối"
          ></button>

          <a class="btn btn-primary btn-sm desktop-cta" href="#lien-he">Liên hệ</a>

          <button
            id="mobile-menu-btn"
            class="menu-toggle"
            type="button"
            aria-expanded="false"
            aria-controls="mobile-nav-panel"
            aria-label="Mở menu điều hướng"
          >
            ${ICONS.menu}
          </button>
        </div>
      </div>

      <nav id="mobile-nav-panel" class="mobile-nav" aria-label="Điều hướng di động" hidden>
        <ul class="mobile-nav-list">
          ${mobileLinks}
          <li>
            <a class="btn btn-primary mobile-nav-cta" href="#lien-he" data-mobile-link>Liên hệ</a>
          </li>
        </ul>
      </nav>
    </header>
  `;
}

function renderHero(data) {
  const { hero } = data;
  return `
    <section id="dau-trang" class="hero-section">
      <div class="container hero-grid">
        <div class="hero-content">
          <p class="hero-eyebrow">${escapeHtml(hero.eyebrow)}</p>
          <h1 class="hero-title">${escapeHtml(hero.headline)}</h1>
          <p class="hero-role-sub">Tự động hóa · Độ tin cậy · Vận hành hệ thống</p>
          <p class="hero-description">${escapeHtml(hero.valueProposition)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(hero.primaryCta.href)}">
              ${escapeHtml(hero.primaryCta.label)}
            </a>
            <a class="btn btn-secondary" href="${escapeHtml(hero.secondaryCta.href)}">
              ${escapeHtml(hero.secondaryCta.label)}
            </a>
          </div>
        </div>

        <div class="hero-visual">
          ${renderHeroVisual(hero.diagramStages)}
        </div>
      </div>
    </section>
  `;
}

function renderAbout(data) {
  const { about, profile } = data;
  const hasAvatar = !isPlaceholderValue(profile.avatarUrl);

  const paragraphsHtml = about.paragraphs
    .map((p) => `<p class="about-paragraph">${escapeHtml(p)}</p>`)
    .join('');

  const principlesHtml = about.principles
    .map(
      (item) => `
        <li class="principle-item">
          <h3 class="principle-title">${escapeHtml(item.title)}</h3>
          <p class="principle-desc">${escapeHtml(item.description)}</p>
        </li>
      `,
    )
    .join('');

  return `
    <section id="gioi-thieu" class="section" data-reveal>
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">01 · Giới thiệu</span>
          <h2 class="section-title">${escapeHtml(about.sectionTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(about.sectionSubtitle)}</p>
        </div>

        ${about.isSample ? renderSampleNotice(about.sampleNotice) : ''}

        <div class="about-grid">
          <div class="about-body">
            ${
              hasAvatar
                ? `<img class="about-avatar" src="${escapeHtml(profile.avatarUrl)}" alt="${escapeHtml(profile.avatarAlt)}" loading="lazy" />`
                : ''
            }
            ${paragraphsHtml}
          </div>

          <div>
            <ul class="principles-list">
              ${principlesHtml}
            </ul>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderSkills(data) {
  const { skills } = data;

  const cardsHtml = skills.groups
    .map((group) => {
      const tagsHtml = group.items
        .map((skill) => `<li class="skill-tag">${escapeHtml(skill)}</li>`)
        .join('');

      return `
        <article class="skill-card">
          <div class="skill-card-head">
            <h3 class="skill-card-title">${escapeHtml(group.category)}</h3>
            ${
              skills.isSample && group.note
                ? `<span class="skill-card-note">${escapeHtml(group.note)}</span>`
                : ''
            }
          </div>
          <ul class="skill-tags">
            ${tagsHtml}
          </ul>
        </article>
      `;
    })
    .join('');

  return `
    <section id="ky-nang" class="section" data-reveal>
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">02 · Kỹ năng</span>
          <h2 class="section-title">${escapeHtml(skills.sectionTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(skills.sectionSubtitle)}</p>
        </div>

        ${skills.isSample ? renderSampleNotice(skills.sampleNotice) : ''}

        <div class="skills-grid">
          ${cardsHtml}
        </div>
      </div>
    </section>
  `;
}

function renderProjectLinkSlot(label, url) {
  if (isValidHttpUrl(url)) {
    return `
      <a
        class="project-link-btn"
        href="${escapeHtml(url.trim())}"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>${escapeHtml(label)}</span>
        ${ICONS.arrowUpRight}
      </a>
    `;
  }

  return `
    <div class="project-link-pending" aria-label="${escapeHtml(label)} chưa được cấu hình">
      <span>${escapeHtml(label)}</span>
      <code>${escapeHtml(url || 'Chưa cấu hình')}</code>
    </div>
  `;
}

function renderProjects(data) {
  const { projects } = data;

  const cardsHtml = projects.items
    .map((project) => {
      const techHtml = project.technologies
        .map((tech) => `<li class="project-tech-chip">${escapeHtml(tech)}</li>`)
        .join('');

      return `
        <article class="project-card">
          <div class="project-card-top">
            ${
              project.isSample
                ? `<span class="sample-badge">${escapeHtml(project.badge || 'Cần thay bằng dự án thật')}</span>`
                : ''
            }
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
          </div>

          <dl class="project-meta">
            <div class="project-meta-row">
              <dt>Mục tiêu</dt>
              <dd>${escapeHtml(project.goal)}</dd>
            </div>
            <div class="project-meta-row">
              <dt>Vai trò</dt>
              <dd>${escapeHtml(project.role)}</dd>
            </div>
            <div class="project-meta-row">
              <dt>Công nghệ</dt>
              <dd>
                <ul class="project-tech-list">${techHtml}</ul>
              </dd>
            </div>
            <div class="project-meta-row">
              <dt>Kết quả</dt>
              <dd>${escapeHtml(project.outcome)}</dd>
            </div>
          </dl>

          <div class="project-links">
            ${renderProjectLinkSlot('Mã nguồn', project.repoUrl)}
            ${renderProjectLinkSlot('Demo / Tài liệu', project.demoUrl)}
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <section id="du-an" class="section" data-reveal>
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">03 · Dự án</span>
          <h2 class="section-title">${escapeHtml(projects.sectionTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(projects.sectionSubtitle)}</p>
        </div>

        <div class="projects-grid">
          ${cardsHtml}
        </div>
      </div>
    </section>
  `;
}

function renderJourney(data) {
  const { journey } = data;
  const hasExperiences =
    Array.isArray(journey.experiences) && journey.experiences.length > 0;

  if (hasExperiences) {
    const timelineHtml = journey.experiences
      .map(
        (exp) => `
          <article class="experience-item">
            <p class="experience-period">${escapeHtml(exp.period)}</p>
            <div>
              <h3 class="experience-role">${escapeHtml(exp.role)}</h3>
              <p class="experience-org">${escapeHtml(exp.organization)}</p>
              <p class="experience-summary">${escapeHtml(exp.summary)}</p>
            </div>
          </article>
        `,
      )
      .join('');

    return `
      <section id="hanh-trinh" class="section" data-reveal>
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">04 · Hành trình</span>
            <h2 class="section-title">${escapeHtml(journey.experienceSectionTitle)}</h2>
            <p class="section-subtitle">${escapeHtml(journey.experienceSectionSubtitle)}</p>
          </div>

          <div class="experience-list">
            ${timelineHtml}
          </div>
        </div>
      </section>
    `;
  }

  const focusHtml = journey.focusAreas
    .map(
      (item) => `
        <article class="focus-card">
          <span class="focus-index" aria-hidden="true">${escapeHtml(item.index)}</span>
          <div class="focus-content">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.description)}</p>
          </div>
        </article>
      `,
    )
    .join('');

  return `
    <section id="hanh-trinh" class="section" data-reveal>
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">04 · Định hướng</span>
          <h2 class="section-title">${escapeHtml(journey.focusSectionTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(journey.focusSectionSubtitle)}</p>
        </div>

        ${journey.focusIsSample ? renderSampleNotice(journey.focusSampleNotice) : ''}

        <div class="focus-grid">
          ${focusHtml}
        </div>
      </div>
    </section>
  `;
}

function renderEmailChannel(email) {
  const valid = isValidEmail(email);

  if (valid) {
    const cleanEmail = email.trim();
    return `
      <div class="contact-card is-active">
        <div class="contact-card-info">
          <span class="contact-card-label">Email</span>
          <span class="contact-card-desc">Gửi thư trực tiếp để trao đổi công việc hoặc dự án</span>
          <span class="contact-card-value">${escapeHtml(cleanEmail)}</span>
        </div>
        <div class="contact-card-actions">
          <a class="btn btn-primary btn-sm" href="mailto:${encodeURIComponent(cleanEmail)}">
            ${ICONS.mail}
            <span>Gửi email</span>
          </a>
          <button
            id="copy-email-btn"
            class="btn btn-secondary btn-sm"
            type="button"
            data-copy-email="${escapeHtml(cleanEmail)}"
          >
            ${ICONS.copy}
            <span>Sao chép</span>
          </button>
          <span id="copy-email-status" class="copy-feedback" role="status" aria-live="polite"></span>
        </div>
      </div>
    `;
  }

  return `
    <div class="contact-card" aria-label="Email liên hệ chưa được cấu hình">
      <div class="contact-card-info">
        <span class="contact-card-label">Email</span>
        <span class="contact-card-desc">Thay giá trị <code>YOUR_EMAIL</code> trong <code>src/data/portfolio.js</code> để bật liên kết <code>mailto:</code></span>
        <span class="contact-card-value">${escapeHtml(email || 'YOUR_EMAIL')}</span>
      </div>
      <div class="contact-card-actions">
        <span class="status-pending">Chưa gắn email</span>
      </div>
    </div>
  `;
}

function renderSocialChannel(channel) {
  const valid = isValidHttpUrl(channel.url);

  if (valid) {
    const cleanUrl = channel.url.trim();
    return `
      <div class="contact-card is-active">
        <div class="contact-card-info">
          <span class="contact-card-label">${escapeHtml(channel.label)}</span>
          <span class="contact-card-desc">${escapeHtml(channel.description)}</span>
          <span class="contact-card-value">${escapeHtml(cleanUrl)}</span>
        </div>
        <div class="contact-card-actions">
          <a
            class="btn btn-secondary btn-sm"
            href="${escapeHtml(cleanUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Mở ${escapeHtml(channel.label)}</span>
            ${ICONS.arrowUpRight}
          </a>
        </div>
      </div>
    `;
  }

  return `
    <div class="contact-card" aria-label="${escapeHtml(channel.label)} chưa được cấu hình">
      <div class="contact-card-info">
        <span class="contact-card-label">${escapeHtml(channel.label)}</span>
        <span class="contact-card-desc">${escapeHtml(channel.description)}</span>
        <span class="contact-card-value">${escapeHtml(channel.url || 'Chưa cấu hình')}</span>
      </div>
      <div class="contact-card-actions">
        <span class="status-pending">Chưa gắn URL</span>
      </div>
    </div>
  `;
}

function renderContact(data) {
  const { contact } = data;
  const socialChannelsHtml = contact.links.map(renderSocialChannel).join('');

  return `
    <section id="lien-he" class="section" data-reveal>
      <div class="container contact-layout">
        <div>
          <span class="section-kicker">05 · Liên hệ</span>
          <h2 class="section-title">${escapeHtml(contact.sectionTitle)}</h2>
          <p class="section-subtitle">${escapeHtml(contact.sectionSubtitle)}</p>
          <p class="contact-note">${escapeHtml(contact.note)}</p>
        </div>

        <div class="contact-channels">
          ${renderEmailChannel(contact.email)}
          ${socialChannelsHtml}
        </div>
      </div>
    </section>
  `;
}

function renderFooter(data) {
  const currentYear = new Date().getFullYear();
  const journeyLabel = getJourneyNavLabel(data.journey);

  return `
    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-identity">
          <span class="footer-name">${escapeHtml(data.profile.name)} · ${escapeHtml(data.profile.role)}</span>
          <span class="footer-copy">© ${currentYear} ${escapeHtml(data.profile.name)}. ${escapeHtml(data.footer.copyrightNote)}</span>
        </div>

        <nav class="footer-nav" aria-label="Điều hướng chân trang">
          <a href="#dau-trang">Đầu trang</a>
          <a href="#gioi-thieu">Giới thiệu</a>
          <a href="#ky-nang">Kỹ năng</a>
          <a href="#du-an">Dự án</a>
          <a href="#hanh-trinh">${escapeHtml(journeyLabel)}</a>
          <a href="#lien-he">Liên hệ</a>
        </nav>
      </div>
    </footer>
  `;
}

function syncDocumentMetadata(profile) {
  document.title = profile.siteTitle;
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute('content', profile.siteDescription);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', profile.siteTitle);

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', profile.siteDescription);

  if (isValidHttpUrl(profile.siteUrl)) {
    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', profile.siteUrl.trim());
  }
}

function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle-btn');
  if (!btn) return;

  const updateThemeUi = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    btn.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối',
    );
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#0c1219' : '#f7f9fb');
    }
  };

  const initialTheme =
    document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  updateThemeUi(initialTheme);

  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    updateThemeUi(next);
    try {
      localStorage.setItem('portfolio-theme', next);
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  });
}

function setupMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-btn');
  const panel = document.getElementById('mobile-nav-panel');
  if (!toggleBtn || !panel) return;

  const setOpen = (isOpen, restoreFocus = false) => {
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    toggleBtn.setAttribute(
      'aria-label',
      isOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng',
    );
    toggleBtn.innerHTML = isOpen ? ICONS.close : ICONS.menu;
    panel.hidden = !isOpen;
    panel.classList.toggle('is-open', isOpen);
    if (!isOpen && restoreFocus) {
      toggleBtn.focus();
    }
  };

  toggleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!isExpanded);
  });

  panel.querySelectorAll('[data-mobile-link]').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false, true);
    }
  });

  document.addEventListener('click', (event) => {
    if (toggleBtn.getAttribute('aria-expanded') !== 'true') return;
    if (!panel.contains(event.target) && !toggleBtn.contains(event.target)) {
      setOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
    }
  });
}

function setupCopyEmail() {
  const copyBtn = document.getElementById('copy-email-btn');
  const statusEl = document.getElementById('copy-email-status');
  if (!copyBtn || !statusEl) return;

  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.getAttribute('data-copy-email');
    if (!email) return;

    try {
      await navigator.clipboard.writeText(email);
      statusEl.textContent = 'Đã sao chép';
    } catch {
      statusEl.textContent = 'Không thể tự sao chép';
    }

    window.setTimeout(() => {
      statusEl.textContent = '';
    }, 2500);
  });
}

function setupScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (sections.length === 0 || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === activeId);
        });
      });
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
}

function setupScrollReveal() {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = Array.from(document.querySelectorAll('[data-reveal]'));

  if (prefersReduced || !('IntersectionObserver' in window)) {
    return;
  }

  document.documentElement.classList.add('js-reveal-ready');

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );

  targets.forEach((target) => {
    const rect = target.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      target.classList.add('is-visible');
    } else {
      observer.observe(target);
    }
  });
}

function mountApp() {
  const root = document.getElementById('app');
  if (!root) return;

  syncDocumentMetadata(portfolioData.profile);

  root.innerHTML = `
    ${renderHeader(portfolioData)}
    <main id="noi-dung-chinh">
      ${renderHero(portfolioData)}
      ${renderAbout(portfolioData)}
      ${renderSkills(portfolioData)}
      ${renderProjects(portfolioData)}
      ${renderJourney(portfolioData)}
      ${renderContact(portfolioData)}
    </main>
    ${renderFooter(portfolioData)}
  `;

  setupThemeToggle();
  setupMobileMenu();
  setupCopyEmail();
  setupScrollSpy();
  setupScrollReveal();
}

mountApp();
