/**
 * site.js — Site Widget Renderer
 * Reads from window.CMS and builds every section's DOM.
 * No jQuery. No framework. Pure vanilla JS.
 */

/* ── Cursor ── */
const Cursor = (() => {
  const dot  = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;
  let mx = 0, my = 0, rx = 0, ry = 0;
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.left = mx + 'px';
    dot.style.top  = my + 'px';
  });
  (function tick() {
    rx += (mx - rx) * 0.1;
    ry += (my - ry) * 0.1;
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
    requestAnimationFrame(tick);
  })();
})();

/* ── Scroll Reveal ── */
const ScrollReveal = (() => {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.08 });

  return {
    observe: () => document.querySelectorAll('.reveal').forEach(el => io.observe(el)),
  };
})();

/* ── Toast ── */
const Toast = (() => {
  const el = document.getElementById('toast');
  let timer;
  return {
    show(msg, icon = '✅') {
      if (!el) return;
      el.innerHTML = `<span style="font-size:16px">${icon}</span><span>${msg}</span>`;
      el.classList.add('is-visible');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('is-visible'), 3200);
    },
  };
})();

/* ── Video Modal ── */
const VideoModal = (() => {
  const modal = document.getElementById('video-modal');
  if (!modal) return { open: () => {} };

  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });
  document.getElementById('modal-close')?.addEventListener('click', close);

  function close() { modal.classList.remove('is-open'); }

  return {
    open(projectId) {
      const p = CMS.projects.find(x => x.id === projectId);
      if (!p) return;
      document.getElementById('modal-title').textContent = p.title;
      document.getElementById('modal-category').textContent = p.category;
      document.getElementById('modal-year').textContent = p.year;
      document.getElementById('modal-emoji').textContent = p.emoji;
      document.getElementById('modal-url').textContent = p.video || 'Add a video URL via Admin Panel';
      modal.classList.add('is-open');
    },
  };
})();

/* ── Projects Widget ── */
const ProjectsWidget = (() => {
  let activeFilter = 'All';

  function getFilters() {
    const cats = [...new Set(CMS.projects.map(p => p.category))];
    return ['All', ...cats];
  }

  function renderFilters() {
    const el = document.getElementById('projects-filters');
    if (!el) return;
    el.innerHTML = getFilters()
      .map(cat => `
        <button
          class="filter-btn ${cat === activeFilter ? 'is-active' : ''}"
          data-filter="${cat}"
        >${cat}</button>
      `).join('');

    el.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        renderFilters();
        renderGrid();
        ScrollReveal.observe();
      });
    });
  }

  function renderGrid() {
    const el = document.getElementById('projects-grid');
    if (!el) return;
    const list = CMS.projects.filter(p =>
      p.status === 'published' &&
      (activeFilter === 'All' || p.category === activeFilter)
    );
    el.innerHTML = list.map(p => `
      <div class="project-card reveal" data-id="${p.id}">
        ${p.featured ? '<div class="project-card__featured-tag">★ Featured</div>' : ''}
        <div class="project-card__thumb">
          <div class="project-card__bg" style="background:${CMS.gradients[p.color] || CMS.gradients.warm}">
            ${p.emoji}
          </div>
          <div class="project-card__overlay"></div>
          <div class="project-card__play">&#9654;</div>
        </div>
        <div class="project-card__info">
          <div class="project-card__cats">
            <span class="project-card__cat">${p.category}</span>
          </div>
          <div class="project-card__title">${p.title}</div>
          <div class="project-card__year">${p.year}</div>
        </div>
      </div>
    `).join('');

    el.querySelectorAll('.project-card').forEach(card => {
      card.addEventListener('click', () => {
        VideoModal.open(parseInt(card.dataset.id));
      });
    });
  }

  return {
    init() {
      renderFilters();
      renderGrid();
    },
  };
})();

/* ── Services Widget ── */
const ServicesWidget = (() => ({
  init() {
    const el = document.getElementById('services-grid');
    if (!el) return;
    const active = CMS.services.filter(s => s.active);
    el.innerHTML = active.map(s => `
      <div class="service-card reveal">
        <div class="service-card__icon">${s.iconSvg}</div>
        <div class="service-card__tag">${s.tag}</div>
        <div class="service-card__name">${s.name}</div>
        <div class="service-card__desc">${s.desc}</div>
        <div class="service-card__footer">
          <span class="service-card__cta">${s.cta}</span>
          <div class="service-card__arrow">&#8594;</div>
        </div>
      </div>
    `).join('');
  },
}))();

/* ── Partners Widget ── */
const PartnersWidget = (() => ({
  init() {
    const el = document.getElementById('partners-grid');
    if (!el) return;
    el.innerHTML = CMS.partners.map(name => `
      <div class="partner-card reveal">
        ${CMS.svgAssets.logoMini}
        <span class="partner-card__name">${name}</span>
      </div>
    `).join('');
  },
}))();

/* ── Hero Widget ── */
const HeroWidget = (() => ({
  init() {
    const h = CMS.hero;
    const s = CMS.site;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hero-badge',   h.badge);
    set('hero-name',    h.heading);
    set('hero-role',    h.role);
    set('hero-desc',    h.desc);
    set('hero-grade',   h.grade);
    // Buttons
    const btnPrimary   = document.getElementById('hero-btn-primary');
    const btnSecondary = document.getElementById('hero-btn-secondary');
    if (btnPrimary)   btnPrimary.textContent   = h.ctaPrimary;
    if (btnSecondary) btnSecondary.textContent = h.ctaSecondary;
    // Circle SVG art
    const artEl = document.getElementById('hero-circle-art');
    if (artEl) artEl.innerHTML = CMS.svgAssets.circleArtLarge;
    // Video card click
    document.getElementById('hero-video-card')?.addEventListener('click', () => {
      const first = CMS.projects.find(p => p.status === 'published');
      if (first) VideoModal.open(first.id);
    });
  },
}))();

/* ── About Widget ── */
const AboutWidget = (() => ({
  init() {
    const a = CMS.about;
    // Highlight in title
    const titleEl = document.getElementById('about-title');
    if (titleEl) {
      titleEl.innerHTML = `We're <span class="section-title--accent" id="about-highlight">${a.highlight}</span>, crafting innovative solutions`;
    }
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('about-desc', a.desc);
    // Stats
    const statsEl = document.getElementById('about-stats');
    if (statsEl) {
      statsEl.innerHTML = a.stats.map(st => `
        <div class="about__stat">
          <div class="about__stat-number">${st.number}</div>
          <div class="about__stat-label">${st.label}</div>
        </div>
      `).join('');
    }
    // Circle art
    const artEl = document.getElementById('about-circle-art');
    if (artEl) artEl.innerHTML = CMS.svgAssets.circleArtSmall;
  },
}))();

/* ── Navbar & Footer Logos ── */
const LogoWidget = (() => ({
  init() {
    const nav    = document.getElementById('logo-nav');
    const footer = document.getElementById('logo-footer');
    if (nav)    nav.innerHTML    = CMS.svgAssets.logoFull;
    if (footer) footer.innerHTML = CMS.svgAssets.logoMedium;
    // Footer info
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const s = CMS.site;
    set('footer-email',     s.email);
    set('footer-phone',     s.phone);
    set('footer-location',  s.location);
    set('footer-copyright', s.copyright);
    set('contact-email',    s.email);
    set('contact-phone',    s.phone);
    set('contact-location', s.location);
  },
}))();

/* ── Contact Form ── */
const ContactForm = (() => ({
  init() {
    document.getElementById('contact-form')?.addEventListener('submit', e => {
      e.preventDefault();
      Toast.show("Message sent! I'll reply within 24 hours.", '✅');
      e.target.reset();
    });
  },
}))();

/* ── Bootstrap ── */
document.addEventListener('DOMContentLoaded', () => {
  LogoWidget.init();
  HeroWidget.init();
  AboutWidget.init();
  ServicesWidget.init();
  ProjectsWidget.init();
  PartnersWidget.init();
  ContactForm.init();
  ScrollReveal.observe();
});
