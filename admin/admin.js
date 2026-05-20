/**
 * admin.js — CMS Admin Panel Logic
 * All panel rendering and interactions.
 * Reads/writes to window.CMS (shared with site.js via cms-data.js).
 */

/* ── Admin Toast ── */
const AdminToast = (() => {
  const el = document.getElementById('admin-toast');
  let timer;
  return {
    show(msg, icon = '✅') {
      if (!el) return;
      el.innerHTML = `<span style="font-size:18px">${icon}</span><span>${msg}</span>`;
      el.classList.add('is-visible');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('is-visible'), 3200);
    },
  };
})();

/* ── Panel Navigation ── */
const PanelNav = (() => {
  const TITLES = {
    dashboard:    'Dashboard',
    analytics:    'Analytics',
    projects:     'Projects',
    services:     'Services',
    partners:     'Partners',
    hero:         'Hero Section',
    about:        'About',
    'contact-info': 'Contact Info',
    media:        'Media Library',
    theme:        'Theme & Design',
    seo:          'SEO Settings',
    messages:     'Messages',
  };

  const ON_SHOW = {
    dashboard:  () => DashboardPanel.render(),
    analytics:  () => AnalyticsPanel.render(),
    projects:   () => ProjectsPanel.render(),
    services:   () => ServicesPanel.render(),
    partners:   () => PartnersPanel.render(),
    messages:   () => MessagesPanel.render(),
    media:      () => MediaPanel.render(),
  };

  return {
    show(id, triggerEl) {
      // Panels
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('is-active'));
      document.getElementById('panel-' + id)?.classList.add('is-active');
      // Sidebar items
      document.querySelectorAll('.sidebar__item').forEach(i => i.classList.remove('is-active'));
      if (triggerEl) {
        triggerEl.classList.add('is-active');
      } else {
        document.querySelectorAll('.sidebar__item').forEach(i => {
          if (i.dataset.panel === id) i.classList.add('is-active');
        });
      }
      // Topbar
      document.getElementById('topbar-title').textContent = TITLES[id] || id;
      document.getElementById('topbar-sub').textContent = id;
      // Run init callback
      ON_SHOW[id]?.();
    },
  };
})();

/* ── Dashboard ── */
const DashboardPanel = (() => {
  function makeMiniBar(containerId, color, values) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const max = Math.max(...values);
    el.innerHTML = values
      .map(v => `<div class="mini-bar" style="height:${(v / max) * 100}%;background:${color}"></div>`)
      .join('');
  }

  return {
    render() {
      const { projects } = CMS;
      // Counters
      document.getElementById('dash-total').textContent   = projects.length;
      document.getElementById('dash-featured').textContent = projects.filter(p => p.featured).length;
      document.getElementById('dash-live').textContent    = projects.filter(p => p.status === 'published').length;
      document.getElementById('sb-proj-badge').textContent = projects.length;

      // Mini bars
      makeMiniBar('mb-projects', 'var(--a-red)',   [2, 4, 3, 6, 5, 8, projects.length]);
      makeMiniBar('mb-views',    'var(--a-blue)',  [120, 200, 180, 340, 280, 420, 380]);
      makeMiniBar('mb-msgs',     'var(--a-green)', [1, 3, 2, 5, 4, 8, 3]);
      makeMiniBar('mb-featured', 'var(--a-amber)', [1, 1, 2, 2, 2, 2, projects.filter(p => p.featured).length]);

      // Recent table
      const tbody = document.querySelector('#dash-recent tbody');
      if (tbody) {
        tbody.innerHTML = projects.slice(0, 4).map(p => `
          <tr>
            <td><strong>${p.title}</strong></td>
            <td style="color:var(--a-text-2);font-size:12px">${p.category}</td>
            <td><span class="pill ${p.status === 'published' ? 'pill-green' : 'pill-amber'}">${p.status}</span></td>
            <td>${p.featured
              ? '<span class="pill pill-blue">★ Yes</span>'
              : '<span style="color:var(--a-text-3);font-size:12px">—</span>'}</td>
          </tr>`).join('');
      }
    },
  };
})();

/* ── Projects Panel ── */
const ProjectsPanel = (() => {
  let editingId   = null;
  let pickedColor = 'warm';

  function renderTable(filterCat = '') {
    const list = filterCat
      ? CMS.projects.filter(p => p.category === filterCat)
      : CMS.projects;
    document.getElementById('proj-count').textContent = `(${list.length})`;
    document.getElementById('projects-tbody').innerHTML = list.map((p, i) => `
      <tr>
        <td style="color:var(--a-text-3);font-size:12px">${i + 1}</td>
        <td><div class="td-thumb" style="background:${CMS.gradients[p.color] || CMS.gradients.warm}">${p.emoji}</div></td>
        <td>
          <div style="font-weight:600">${p.title}</div>
          ${p.client ? `<div style="font-size:11px;color:var(--a-text-3)">${p.client}</div>` : ''}
        </td>
        <td style="color:var(--a-text-2);font-size:12px">${p.category}</td>
        <td style="color:var(--a-text-3)">${p.year}</td>
        <td>${p.featured
          ? '<span class="pill pill-blue">★ Featured</span>'
          : '<span style="color:var(--a-text-3);font-size:11px">—</span>'}</td>
        <td><span class="pill ${p.status === 'published' ? 'pill-green' : 'pill-amber'}">${p.status}</span></td>
        <td>
          <div class="td-actions">
            <button class="btn btn-outline" style="padding:5px 10px;font-size:11px" onclick="ProjectsPanel.edit(${p.id})">✏ Edit</button>
            <button class="btn btn-danger"  style="padding:5px 10px;font-size:11px" onclick="ProjectsPanel.delete(${p.id})">🗑</button>
          </div>
        </td>
      </tr>`).join('');
  }

  function openForm() {
    document.getElementById('proj-form-card').style.display = 'block';
    document.getElementById('proj-form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeForm() {
    document.getElementById('proj-form-card').style.display = 'none';
    editingId = null;
  }
  function updatePreview() {
    document.getElementById('pf-emoji-preview').textContent =
      document.getElementById('pf-emoji').value || '🎬';
  }
  function pickColor(el) {
    pickedColor = el.dataset.color;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('is-active'));
    el.classList.add('is-active');
    document.getElementById('pf-preview').style.background = CMS.gradients[pickedColor];
  }

  return {
    render()          { renderTable(); DashboardPanel.render(); },
    filterBy(cat)     { renderTable(cat); },
    openAdd() {
      editingId = null; pickedColor = 'warm';
      document.getElementById('pf-form-title').textContent = 'Add New Project';
      ['pf-title','pf-year','pf-video','pf-client','pf-tags'].forEach(id => {
        document.getElementById(id).value = '';
      });
      document.getElementById('pf-year').value = '2025';
      document.getElementById('pf-emoji').value = '🎬';
      document.getElementById('pf-featured').checked = false;
      document.getElementById('pf-status').value = 'published';
      document.getElementById('pf-preview').style.background = CMS.gradients.warm;
      document.getElementById('pf-emoji-preview').textContent = '🎬';
      document.querySelectorAll('.color-swatch').forEach(s =>
        s.classList.toggle('is-active', s.dataset.color === 'warm'));
      openForm();
    },
    edit(id) {
      const p = CMS.projects.find(x => x.id === id);
      if (!p) return;
      editingId = id; pickedColor = p.color;
      document.getElementById('pf-form-title').textContent = 'Edit Project';
      document.getElementById('pf-title').value   = p.title;
      document.getElementById('pf-year').value    = p.year;
      document.getElementById('pf-video').value   = p.video || '';
      document.getElementById('pf-emoji').value   = p.emoji;
      document.getElementById('pf-client').value  = p.client || '';
      document.getElementById('pf-featured').checked = p.featured;
      document.getElementById('pf-status').value  = p.status;
      document.getElementById('pf-cat').value     = p.category;
      document.getElementById('pf-preview').style.background = CMS.gradients[p.color];
      document.getElementById('pf-emoji-preview').textContent = p.emoji;
      document.querySelectorAll('.color-swatch').forEach(s =>
        s.classList.toggle('is-active', s.dataset.color === p.color));
      openForm();
    },
    closeForm,
    pickColor,
    updatePreview,
    save() {
      const title = document.getElementById('pf-title').value.trim();
      if (!title) { AdminToast.show('Please enter a project title', '⚠️'); return; }
      const data = {
        title,
        year:     document.getElementById('pf-year').value || '2025',
        category: document.getElementById('pf-cat').value,
        status:   document.getElementById('pf-status').value,
        featured: document.getElementById('pf-featured').checked,
        color:    pickedColor,
        emoji:    document.getElementById('pf-emoji').value || '🎬',
        video:    document.getElementById('pf-video').value,
        client:   document.getElementById('pf-client').value,
      };
      if (editingId) {
        const idx = CMS.projects.findIndex(p => p.id === editingId);
        CMS.projects[idx] = { ...data, id: editingId };
        AdminToast.show('Project updated!', '✅');
      } else {
        CMS.projects.unshift({ ...data, id: Date.now() });
        AdminToast.show('Project added!', '🎬');
      }
      closeForm();
      renderTable();
      DashboardPanel.render();
    },
    delete(id) {
      if (!confirm('Delete this project?')) return;
      CMS.projects = CMS.projects.filter(p => p.id !== id);
      renderTable();
      DashboardPanel.render();
      AdminToast.show('Project deleted', '🗑️');
    },
  };
})();

/* ── Services Panel ── */
const ServicesPanel = (() => ({
  render() {
    document.getElementById('services-list').innerHTML = CMS.services.map(s => `
      <div class="card" style="margin-bottom:16px" id="svc-card-${s.id}">
        <div class="card__header">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="font-size:22px">${s.icon || '⚡'}</span>
            <div>
              <div class="card__title">${s.name}</div>
              <div style="font-size:11px;color:var(--a-text-3)">${s.tag}</div>
            </div>
            <span class="pill ${s.active ? 'pill-green' : 'pill-amber'}" style="margin-left:8px">
              ${s.active ? 'Active' : 'Hidden'}
            </span>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-outline" style="font-size:11px;padding:5px 10px"
              onclick="ServicesPanel.toggleEdit(${s.id})">✏ Edit</button>
            <button class="btn btn-danger" style="font-size:11px;padding:5px 10px"
              onclick="ServicesPanel.delete(${s.id})">🗑</button>
          </div>
        </div>
        <div id="svc-view-${s.id}" class="card__body">
          <p style="font-size:13px;color:var(--a-text-2);line-height:1.65">${s.desc}</p>
        </div>
        <div id="svc-edit-${s.id}" style="display:none;padding:20px;border-top:1px solid var(--a-border)">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Name</label>
              <input type="text" class="form-input" id="se-name-${s.id}" value="${s.name}">
            </div>
            <div class="form-group">
              <label class="form-label">Icon Emoji</label>
              <input type="text" class="form-input" id="se-icon-${s.id}" value="${s.icon || '⚡'}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Tag</label>
            <input type="text" class="form-input" id="se-tag-${s.id}" value="${s.tag}">
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="form-input form-textarea" id="se-desc-${s.id}">${s.desc}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">CTA Button</label>
            <input type="text" class="form-input" id="se-cta-${s.id}" value="${s.cta}">
          </div>
          <div class="form-row">
            <div class="form-row__label">Show on site</div>
            <label class="toggle">
              <input type="checkbox" id="se-active-${s.id}" ${s.active ? 'checked' : ''}>
              <div class="toggle__slider"></div>
            </label>
          </div>
          <div style="display:flex;gap:8px;margin-top:16px">
            <button class="btn btn-primary" onclick="ServicesPanel.save(${s.id})">💾 Save</button>
            <button class="btn btn-ghost"   onclick="ServicesPanel.toggleEdit(${s.id})">Cancel</button>
          </div>
        </div>
      </div>`).join('');
  },
  toggleEdit(id) {
    const v = document.getElementById('svc-view-' + id);
    const e = document.getElementById('svc-edit-' + id);
    const isEditing = e.style.display !== 'none';
    v.style.display = isEditing ? 'block' : 'none';
    e.style.display = isEditing ? 'none'  : 'block';
  },
  save(id) {
    const s = CMS.services.find(x => x.id === id);
    if (!s) return;
    s.name   = document.getElementById('se-name-'   + id).value;
    s.icon   = document.getElementById('se-icon-'   + id).value;
    s.tag    = document.getElementById('se-tag-'    + id).value;
    s.desc   = document.getElementById('se-desc-'   + id).value;
    s.cta    = document.getElementById('se-cta-'    + id).value;
    s.active = document.getElementById('se-active-' + id).checked;
    this.render();
    AdminToast.show('Service updated!', '✅');
  },
  delete(id) {
    CMS.services = CMS.services.filter(s => s.id !== id);
    this.render();
    AdminToast.show('Service deleted', '🗑️');
  },
  add() {
    const ns = { id: Date.now(), icon: '⚡', tag: 'New', name: 'New Service', desc: 'Description...', cta: 'Contact Me', active: true };
    CMS.services.push(ns);
    this.render();
    setTimeout(() => this.toggleEdit(ns.id), 50);
    AdminToast.show('Service added', '✅');
  },
}))();

/* ── Partners Panel ── */
const PartnersPanel = (() => ({
  render() {
    document.getElementById('partners-count').textContent = `(${CMS.partners.length})`;
    document.getElementById('partners-admin-grid').innerHTML = CMS.partners.map((name, i) => `
      <div style="padding:12px 14px;background:var(--a-dark-4);border:1px solid var(--a-border);border-radius:10px;display:flex;align-items:center;gap:8px">
        <div style="width:28px;height:28px;background:var(--a-red);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;flex-shrink:0">N</div>
        <input type="text" class="form-input" value="${name}" style="flex:1;padding:5px 8px;font-size:12px"
          onchange="CMS.partners[${i}]=this.value">
        <button class="btn btn-danger" style="padding:4px 8px;font-size:11px"
          onclick="PartnersPanel.remove(${i})">✕</button>
      </div>`).join('');
  },
  remove(i) {
    CMS.partners.splice(i, 1);
    this.render();
    AdminToast.show('Partner removed', '🗑️');
  },
  add() {
    CMS.partners.push('New Partner');
    this.render();
    AdminToast.show('Partner added', '✅');
  },
}))();

/* ── Hero Editor ── */
const HeroEditor = (() => ({
  livePreview() {
    document.getElementById('hlp-name').textContent  = document.getElementById('h-name').value  || 'Nouradeen';
    document.getElementById('hlp-role').textContent  = document.getElementById('h-role').value  || '';
    document.getElementById('hlp-bio').textContent   = document.getElementById('h-bio').value   || '';
    document.getElementById('hlp-badge').textContent = document.getElementById('h-badge').value || '';
  },
  apply() { AdminToast.show('Hero section updated! Preview on site.', '✅'); },
}))();

/* ── About Editor ── */
const AboutEditor = (() => ({
  apply() { AdminToast.show('About section updated!', '✅'); },
}))();

/* ── Contact Editor ── */
const ContactEditor = (() => ({
  apply() { AdminToast.show('Contact information updated!', '✅'); },
}))();

/* ── Analytics Panel ── */
const AnalyticsPanel = (() => ({
  render() {
    const chartEl = document.getElementById('analytics-chart');
    if (!chartEl) return;
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const vals = [320, 480, 420, 680, 560, 820, 740];
    const max  = Math.max(...vals);
    chartEl.innerHTML = days.map((d, i) => `
      <div class="chart-bar-wrap">
        <div class="chart-bar" style="height:${(vals[i]/max)*100}%;background:var(--a-red);opacity:${i===5?1:.5}"></div>
        <div class="chart-label">${d}</div>
      </div>`).join('');

    const topEl = document.getElementById('top-projects-chart');
    if (topEl) {
      topEl.innerHTML = CMS.projects.slice(0, 4).map((p, i) => {
        const widths = [100, 78, 64, 45];
        const views  = [1240, 968, 795, 560];
        return `<div>
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px">
            <span style="font-weight:500">${p.title}</span>
            <span style="color:var(--a-text-2)">${views[i]}</span>
          </div>
          <div style="height:4px;background:var(--a-dark-4);border-radius:2px">
            <div style="height:100%;width:${widths[i]}%;background:var(--a-red);border-radius:2px;opacity:0.6"></div>
          </div>
        </div>`;
      }).join('');
    }
  },
}))();

/* ── Media Panel ── */
const MediaPanel = (() => {
  const ITEMS = [
    { emoji: '🌅', name: 'hero-bg.jpg' }, { emoji: '🌆', name: 'project-1.jpg' },
    { emoji: '🏙️', name: 'project-2.jpg' }, { emoji: '✨', name: 'project-3.jpg' },
    { emoji: '🎨', name: 'about-bg.jpg' }, { emoji: '🔴', name: 'logo.png' },
    { emoji: '🖼️', name: 'og-image.jpg' }, { emoji: '🌊', name: 'thumbnail-4.jpg' },
    { emoji: '🔥', name: 'banner-1.jpg' }, { emoji: '💫', name: 'icon-set.svg' },
  ];
  return {
    render() {
      const el = document.getElementById('media-grid');
      if (!el) return;
      el.innerHTML =
        `<div class="media-item media-item--upload"
          onclick="AdminToast.show('Connect Cloudinary to enable uploads','☁️')">
          <span style="font-size:28px">+</span>
          <span style="font-size:10px">Upload</span>
        </div>` +
        ITEMS.map(m => `
          <div class="media-item"
            onclick="this.classList.toggle('is-selected');AdminToast.show('${m.name}','🖼️')">
            <div class="media-item__check">✓</div>
            <span>${m.emoji}</span>
            <div class="media-item__label">${m.name}</div>
          </div>`).join('');
    },
  };
})();

/* ── Messages Panel ── */
const MessagesPanel = (() => {
  const MESSAGES = [
    { id:1, name:'Ahmed Al-Rashid', email:'ahmed@company.ae', subject:'Brand Identity Project',   msg:"Hi! I saw your work and I'd love to discuss a branding project.", date:'May 17', read:false, avatar:'A' },
    { id:2, name:'Sara Hassan',     email:'sara@studio.com',  subject:'Motion Graphics Collab',    msg:"We're looking for a motion designer for ongoing partnership.",    date:'May 16', read:false, avatar:'S' },
    { id:3, name:'Mark Johnson',    email:'mark@agency.io',   subject:'Social Media Package',      msg:"Can you share your packages and pricing?",                        date:'May 15', read:false, avatar:'M' },
    { id:4, name:'Lisa Park',       email:'lisa@creative.co', subject:'Freelance Motion Work',     msg:"Are you available from June?",                                    date:'May 14', read:true,  avatar:'L' },
    { id:5, name:'Carlos Mendez',   email:'carlos@brand.mx',  subject:'Brand Package Quote',       msg:"Requesting a quote for a complete brand package.",                date:'May 12', read:true,  avatar:'C' },
  ];

  function renderList() {
    document.getElementById('messages-list').innerHTML = MESSAGES.map(m => `
      <div class="message-card ${!m.read ? 'message-card--unread' : ''}"
        onclick="MessagesPanel.open(${m.id})">
        ${!m.read
          ? '<div class="unread-dot"></div>'
          : '<div style="width:8px;flex-shrink:0"></div>'}
        <div class="message-card__avatar">${m.avatar}</div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div class="message-card__name">${m.name}</div>
            <div class="message-card__date">${m.date}</div>
          </div>
          <div class="message-card__subject">${m.subject}</div>
          <div class="message-card__preview">${m.msg}</div>
        </div>
      </div>`).join('');
  }

  return {
    render: renderList,
    open(id) {
      const m = MESSAGES.find(x => x.id === id);
      if (!m) return;
      m.read = true;
      document.getElementById('msg-detail-body').innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
          <div style="width:44px;height:44px;border-radius:10px;background:var(--a-dark-5);display:flex;align-items:center;justify-content:center;font-size:18px;font-family:var(--a-fn-d);font-weight:700;color:var(--a-text-2)">${m.avatar}</div>
          <div>
            <div style="font-weight:600;font-size:15px">${m.name}</div>
            <div style="font-size:12px;color:var(--a-text-2)">${m.email}</div>
          </div>
        </div>
        <div style="font-size:12px;color:var(--a-text-3);margin-bottom:6px">Subject</div>
        <div style="font-weight:600;font-size:14px;margin-bottom:16px">${m.subject}</div>
        <div style="font-size:12px;color:var(--a-text-3);margin-bottom:6px">Message</div>
        <div style="font-size:14px;color:var(--a-text-2);line-height:1.7;padding:14px;background:var(--a-dark-4);border-radius:10px;margin-bottom:20px">${m.msg}</div>
        <div style="font-size:11px;color:var(--a-text-3);margin-bottom:16px">${m.date}</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-primary" style="justify-content:center"
            onclick="AdminToast.show('Opening email client...','📧')">↩ Reply via Email</button>
          <button class="btn btn-outline" style="justify-content:center"
            onclick="AdminToast.show('Marked as spam','🚫')">Mark as Spam</button>
        </div>`;
      renderList();
    },
  };
})();

/* ── Theme Panel ── */
const ThemePanel = (() => ({
  applyColor(color, el) {
    if (!color) return;
    document.documentElement.style.setProperty('--a-red', color);
    document.getElementById('custom-color-hex').value = color;
    try { document.getElementById('custom-color-pick').value = color; } catch (e) { /* noop */ }
    if (el) {
      document.querySelectorAll('.theme-preset').forEach(p => p.classList.remove('is-active'));
      el.classList.add('is-active');
    }
    AdminToast.show('Accent color applied: ' + color, '🎨');
  },
}))();

/* ── Bootstrap ── */
document.addEventListener('DOMContentLoaded', () => {
  // Wire up all sidebar nav buttons
  document.querySelectorAll('.sidebar__item[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => PanelNav.show(btn.dataset.panel, btn));
  });
  // Initial load
  PanelNav.show('dashboard');
});

// Expose to inline HTML onclick handlers (progressive enhancement)
window.PanelNav      = PanelNav;
window.ProjectsPanel = ProjectsPanel;
window.ServicesPanel = ServicesPanel;
window.PartnersPanel = PartnersPanel;
window.HeroEditor    = HeroEditor;
window.AboutEditor   = AboutEditor;
window.ContactEditor = ContactEditor;
window.ThemePanel    = ThemePanel;
window.AdminToast    = AdminToast;
window.MessagesPanel = MessagesPanel;
