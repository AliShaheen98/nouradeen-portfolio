/**
 * admin.js — CMS Admin Panel Logic
 * كل save يكتب على CMSStore (localStorage)
 * الموقع يتحدث تلقائياً عند فتحه في تاب آخر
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
    dashboard: 'Dashboard', analytics: 'Analytics', projects: 'Projects',
    services: 'Services', partners: 'Partners', hero: 'Hero Section',
    about: 'About', 'contact-info': 'Contact Info', media: 'Media Library',
    theme: 'Theme & Design', seo: 'SEO Settings', messages: 'Messages',
  };
  const ON_SHOW = {
    dashboard: () => DashboardPanel.render(),
    analytics: () => AnalyticsPanel.render(),
    projects:  () => ProjectsPanel.render(),
    services:  () => ServicesPanel.render(),
    partners:  () => PartnersPanel.render(),
    messages:  () => MessagesPanel.render(),
    media:     () => MediaPanel.render(),
  };
  return {
    show(id, triggerEl) {
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('is-active'));
      document.getElementById('panel-' + id)?.classList.add('is-active');
      document.querySelectorAll('.sidebar__item').forEach(i => i.classList.remove('is-active'));
      if (triggerEl) { triggerEl.classList.add('is-active'); }
      else { document.querySelectorAll('.sidebar__item[data-panel="' + id + '"]').forEach(i => i.classList.add('is-active')); }
      document.getElementById('topbar-title').textContent = TITLES[id] || id;
      document.getElementById('topbar-sub').textContent   = id;
      ON_SHOW[id]?.();
    },
  };
})();

/* ── Dashboard ── */
const DashboardPanel = (() => {
  function miniBar(id, color, vals) {
    const el = document.getElementById(id); if (!el) return;
    const max = Math.max(...vals);
    el.innerHTML = vals.map(v => `<div class="mini-bar" style="height:${(v/max)*100}%;background:${color}"></div>`).join('');
  }
  return {
    render() {
      const { projects } = CMSStore.get();
      const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setText('dash-total',    projects.length);
      setText('dash-featured', projects.filter(p => p.featured).length);
      setText('dash-live',     projects.filter(p => p.status === 'published').length);
      setText('sb-proj-badge', projects.length);
      miniBar('mb-projects', 'var(--a-red)',   [2,4,3,6,5,8,projects.length]);
      miniBar('mb-views',    'var(--a-blue)',  [120,200,180,340,280,420,380]);
      miniBar('mb-msgs',     'var(--a-green)', [1,3,2,5,4,8,3]);
      miniBar('mb-featured', 'var(--a-amber)', [1,1,2,2,2,2,projects.filter(p=>p.featured).length]);
      const tbody = document.querySelector('#dash-recent tbody');
      if (tbody) {
        tbody.innerHTML = projects.slice(0,4).map(p => `
          <tr>
            <td><strong>${p.title}</strong></td>
            <td style="color:var(--a-text-2);font-size:12px">${p.category}</td>
            <td><span class="pill ${p.status==='published'?'pill-green':'pill-amber'}">${p.status}</span></td>
            <td>${p.featured?'<span class="pill pill-blue">★ Yes</span>':'<span style="color:var(--a-text-3);font-size:12px">—</span>'}</td>
          </tr>`).join('');
      }
    },
  };
})();

/* ── Projects Panel ── */
const ProjectsPanel = (() => {
  let editingId = null, pickedColor = 'warm';

  function renderTable(filterCat = '') {
    const cms  = CMSStore.get();
    const list = filterCat ? cms.projects.filter(p => p.category === filterCat) : cms.projects;
    document.getElementById('proj-count').textContent = `(${list.length})`;
    document.getElementById('projects-tbody').innerHTML = list.map((p, i) => `
      <tr>
        <td style="color:var(--a-text-3);font-size:12px">${i+1}</td>
        <td><div class="td-thumb" style="background:${cms.gradients[p.color]||cms.gradients.warm}">${p.emoji}</div></td>
        <td>
          <div style="font-weight:600">${p.title}</div>
          ${p.client ? `<div style="font-size:11px;color:var(--a-text-3)">${p.client}</div>` : ''}
        </td>
        <td style="color:var(--a-text-2);font-size:12px">${p.category}</td>
        <td style="color:var(--a-text-3)">${p.year}</td>
        <td>${p.featured?'<span class="pill pill-blue">★ Featured</span>':'<span style="color:var(--a-text-3);font-size:11px">—</span>'}</td>
        <td><span class="pill ${p.status==='published'?'pill-green':'pill-amber'}">${p.status}</span></td>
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
  function closeForm() { document.getElementById('proj-form-card').style.display = 'none'; editingId = null; }

  return {
    render()      { renderTable(); DashboardPanel.render(); },
    filterBy(cat) { renderTable(cat); },
    openAdd() {
      editingId = null; pickedColor = 'warm';
      document.getElementById('pf-form-title').textContent = 'Add New Project';
      ['pf-title','pf-video','pf-client','pf-tags'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('pf-year').value = '2025';
      document.getElementById('pf-emoji').value = '🎬';
      document.getElementById('pf-featured').checked = false;
      document.getElementById('pf-status').value = 'published';
      document.getElementById('pf-preview').style.background = CMSStore.get().gradients.warm;
      document.getElementById('pf-emoji-preview').textContent = '🎬';
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.toggle('is-active', s.dataset.color === 'warm'));
      openForm();
    },
    edit(id) {
      const p = CMSStore.get().projects.find(x => x.id === id);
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
      document.getElementById('pf-preview').style.background = CMSStore.get().gradients[p.color];
      document.getElementById('pf-emoji-preview').textContent = p.emoji;
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.toggle('is-active', s.dataset.color === p.color));
      openForm();
    },
    closeForm,
    pickColor(el) {
      pickedColor = el.dataset.color;
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('is-active'));
      el.classList.add('is-active');
      document.getElementById('pf-preview').style.background = CMSStore.get().gradients[pickedColor];
    },
    updatePreview() {
      document.getElementById('pf-emoji-preview').textContent = document.getElementById('pf-emoji').value || '🎬';
    },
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
      CMSStore.update(cms => {
        if (editingId) {
          const idx = cms.projects.findIndex(p => p.id === editingId);
          cms.projects[idx] = { ...data, id: editingId };
        } else {
          cms.projects.unshift({ ...data, id: Date.now() });
        }
      });
      closeForm();
      renderTable();
      DashboardPanel.render();
      AdminToast.show(editingId ? 'Project updated!' : 'Project added!', '✅');
    },
    delete(id) {
      if (!confirm('Delete this project?')) return;
      CMSStore.update(cms => { cms.projects = cms.projects.filter(p => p.id !== id); });
      renderTable();
      DashboardPanel.render();
      AdminToast.show('Project deleted', '🗑️');
    },
  };
})();

/* ── Services Panel ── */
const ServicesPanel = (() => ({
  render() {
    const el = document.getElementById('services-list');
    if (!el) return;
    const services = CMSStore.get().services;
    el.innerHTML = services.map(s => `
      <div class="card" style="margin-bottom:16px" id="svc-card-${s.id}">
        <div class="card__header">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="font-size:22px">${s.icon || '⚡'}</span>
            <div>
              <div class="card__title">${s.name}</div>
              <div style="font-size:11px;color:var(--a-text-3)">${s.tag}</div>
            </div>
            <span class="pill ${s.active?'pill-green':'pill-amber'}" style="margin-left:8px">${s.active?'Active':'Hidden'}</span>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-outline" style="font-size:11px;padding:5px 10px" onclick="ServicesPanel.toggleEdit(${s.id})">✏ Edit</button>
            <button class="btn btn-danger"  style="font-size:11px;padding:5px 10px" onclick="ServicesPanel.delete(${s.id})">🗑</button>
          </div>
        </div>
        <div id="svc-view-${s.id}" class="card__body">
          <p style="font-size:13px;color:var(--a-text-2);line-height:1.65">${s.desc}</p>
        </div>
        <div id="svc-edit-${s.id}" style="display:none;padding:20px;border-top:1px solid var(--a-border)">
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Name</label><input type="text" class="form-input" id="se-name-${s.id}" value="${s.name}"></div>
            <div class="form-group"><label class="form-label">Icon Emoji</label><input type="text" class="form-input" id="se-icon-${s.id}" value="${s.icon||'⚡'}"></div>
          </div>
          <div class="form-group"><label class="form-label">Tag</label><input type="text" class="form-input" id="se-tag-${s.id}" value="${s.tag}"></div>
          <div class="form-group"><label class="form-label">Description</label><textarea class="form-input form-textarea" id="se-desc-${s.id}">${s.desc}</textarea></div>
          <div class="form-group"><label class="form-label">CTA Button</label><input type="text" class="form-input" id="se-cta-${s.id}" value="${s.cta}"></div>
          <div class="form-row">
            <div class="form-row__label">Show on site</div>
            <label class="toggle"><input type="checkbox" id="se-active-${s.id}" ${s.active?'checked':''}><div class="toggle__slider"></div></label>
          </div>
          <div style="display:flex;gap:8px;margin-top:16px">
            <button class="btn btn-primary" onclick="ServicesPanel.save(${s.id})">💾 Save</button>
            <button class="btn btn-ghost"   onclick="ServicesPanel.toggleEdit(${s.id})">Cancel</button>
          </div>
        </div>
      </div>`).join('');
  },
  toggleEdit(id) {
    const v = document.getElementById('svc-view-'+id);
    const e = document.getElementById('svc-edit-'+id);
    const editing = e.style.display !== 'none';
    v.style.display = editing ? 'block' : 'none';
    e.style.display = editing ? 'none'  : 'block';
  },
  save(id) {
    CMSStore.update(cms => {
      const s = cms.services.find(x => x.id === id);
      if (!s) return;
      s.name   = document.getElementById('se-name-'+id).value;
      s.icon   = document.getElementById('se-icon-'+id).value;
      s.tag    = document.getElementById('se-tag-'+id).value;
      s.desc   = document.getElementById('se-desc-'+id).value;
      s.cta    = document.getElementById('se-cta-'+id).value;
      s.active = document.getElementById('se-active-'+id).checked;
    });
    this.render();
    AdminToast.show('Service updated & synced to site!', '✅');
  },
  delete(id) {
    CMSStore.update(cms => { cms.services = cms.services.filter(s => s.id !== id); });
    this.render();
    AdminToast.show('Service deleted', '🗑️');
  },
  add() {
    const ns = { id: Date.now(), icon: '⚡', tag: 'New', name: 'New Service', desc: 'Description...', cta: 'Contact Me', active: true };
    CMSStore.update(cms => cms.services.push(ns));
    this.render();
    setTimeout(() => this.toggleEdit(ns.id), 50);
  },
}))();

/* ── Partners Panel ── */
const PartnersPanel = (() => ({
  render() {
    const partners = CMSStore.get().partners;
    document.getElementById('partners-count').textContent = `(${partners.length})`;
    document.getElementById('partners-admin-grid').innerHTML = partners.map((name, i) => `
      <div style="padding:12px 14px;background:var(--a-dark-4);border:1px solid var(--a-border);border-radius:10px;display:flex;align-items:center;gap:8px">
        <div style="width:28px;height:28px;background:var(--a-red);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;flex-shrink:0">N</div>
        <input type="text" class="form-input" value="${name}" style="flex:1;padding:5px 8px;font-size:12px"
          onchange="CMSStore.update(cms => cms.partners[${i}]=this.value)">
        <button class="btn btn-danger" style="padding:4px 8px;font-size:11px" onclick="PartnersPanel.remove(${i})">✕</button>
      </div>`).join('');
  },
  remove(i) {
    CMSStore.update(cms => cms.partners.splice(i,1));
    this.render();
    AdminToast.show('Partner removed', '🗑️');
  },
  add() {
    CMSStore.update(cms => cms.partners.push('New Partner'));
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
  apply() {
    CMSStore.update(cms => {
      cms.hero.heading      = document.getElementById('h-name').value;
      cms.hero.role         = document.getElementById('h-role').value;
      cms.hero.desc         = document.getElementById('h-bio').value;
      cms.hero.badge        = document.getElementById('h-badge').value;
      cms.hero.grade        = document.getElementById('h-grade').value;
      cms.hero.ctaPrimary   = document.getElementById('h-cta').value;
    });
    AdminToast.show('Hero updated & synced to site!', '✅');
  },
}))();

/* ── About Editor ── */
const AboutEditor = (() => ({
  apply() {
    CMSStore.update(cms => {
      cms.about.highlight = document.getElementById('a-highlight').value;
      cms.about.desc      = document.getElementById('a-desc').value;
    });
    AdminToast.show('About section updated & synced!', '✅');
  },
}))();

/* ── Contact Editor ── */
const ContactEditor = (() => ({
  apply() {
    CMSStore.update(cms => {
      cms.site.email    = document.getElementById('ci-email').value;
      cms.site.phone    = document.getElementById('ci-phone').value;
      cms.site.location = document.getElementById('ci-location').value;
    });
    AdminToast.show('Contact info updated & synced!', '✅');
  },
}))();

/* ── Analytics Panel ── */
const AnalyticsPanel = (() => ({
  render() {
    const chartEl = document.getElementById('analytics-chart');
    if (!chartEl) return;
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const vals = [320,480,420,680,560,820,740];
    const max  = Math.max(...vals);
    chartEl.innerHTML = days.map((d,i) => `
      <div class="chart-bar-wrap">
        <div class="chart-bar" style="height:${(vals[i]/max)*100}%;background:var(--a-red);opacity:${i===5?1:.5}"></div>
        <div class="chart-label">${d}</div>
      </div>`).join('');
    const topEl = document.getElementById('top-projects-chart');
    if (topEl) {
      topEl.innerHTML = CMSStore.get().projects.slice(0,4).map((p,i) => {
        const widths = [100,78,64,45], views = [1240,968,795,560];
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
    {emoji:'🌅',name:'hero-bg.jpg'},{emoji:'🌆',name:'project-1.jpg'},
    {emoji:'🏙️',name:'project-2.jpg'},{emoji:'✨',name:'project-3.jpg'},
    {emoji:'🎨',name:'about-bg.jpg'},{emoji:'🔴',name:'logo.png'},
    {emoji:'🖼️',name:'og-image.jpg'},{emoji:'🌊',name:'thumbnail-4.jpg'},
    {emoji:'🔥',name:'banner-1.jpg'},{emoji:'💫',name:'icon-set.svg'},
  ];
  return {
    render() {
      const el = document.getElementById('media-grid');
      if (!el) return;
      el.innerHTML =
        `<div class="media-item media-item--upload" onclick="AdminToast.show('Connect Cloudinary to enable uploads','☁️')">
          <span style="font-size:28px">+</span><span style="font-size:10px">Upload</span>
        </div>` +
        ITEMS.map(m => `
          <div class="media-item" onclick="this.classList.toggle('is-selected');AdminToast.show('${m.name}','🖼️')">
            <div class="media-item__check">✓</div>
            <span>${m.emoji}</span>
            <div class="media-item__label">${m.name}</div>
          </div>`).join('');
    },
  };
})();

/* ── Messages Panel ── */
const MessagesPanel = (() => {
  const MSGS = [
    {id:1,name:'Ahmed Al-Rashid',email:'ahmed@company.ae',subject:'Brand Identity Project',  msg:"Hi! I'd love to discuss a branding project.",    date:'May 17',read:false,avatar:'A'},
    {id:2,name:'Sara Hassan',    email:'sara@studio.com', subject:'Motion Graphics Collab',   msg:"Looking for a motion designer for partnership.", date:'May 16',read:false,avatar:'S'},
    {id:3,name:'Mark Johnson',   email:'mark@agency.io',  subject:'Social Media Package',     msg:"Can you share your pricing?",                   date:'May 15',read:false,avatar:'M'},
    {id:4,name:'Lisa Park',      email:'lisa@creative.co',subject:'Freelance Motion Work',    msg:"Are you available from June?",                  date:'May 14',read:true, avatar:'L'},
    {id:5,name:'Carlos Mendez',  email:'carlos@brand.mx', subject:'Brand Package Quote',      msg:"Requesting a quote for full brand package.",    date:'May 12',read:true, avatar:'C'},
  ];
  function renderList() {
    document.getElementById('messages-list').innerHTML = MSGS.map(m => `
      <div class="message-card ${!m.read?'message-card--unread':''}" onclick="MessagesPanel.open(${m.id})">
        ${!m.read?'<div class="unread-dot"></div>':'<div style="width:8px;flex-shrink:0"></div>'}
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
      const m = MSGS.find(x => x.id === id); if (!m) return;
      m.read = true;
      document.getElementById('msg-detail-body').innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
          <div style="width:44px;height:44px;border-radius:10px;background:var(--a-dark-5);display:flex;align-items:center;justify-content:center;font-size:18px;font-family:var(--a-fn-d);font-weight:700;color:var(--a-text-2)">${m.avatar}</div>
          <div><div style="font-weight:600;font-size:15px">${m.name}</div><div style="font-size:12px;color:var(--a-text-2)">${m.email}</div></div>
        </div>
        <div style="font-size:12px;color:var(--a-text-3);margin-bottom:6px">Subject</div>
        <div style="font-weight:600;font-size:14px;margin-bottom:16px">${m.subject}</div>
        <div style="font-size:14px;color:var(--a-text-2);line-height:1.7;padding:14px;background:var(--a-dark-4);border-radius:10px;margin-bottom:20px">${m.msg}</div>
        <div style="font-size:11px;color:var(--a-text-3);margin-bottom:16px">${m.date}</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-primary" style="justify-content:center" onclick="AdminToast.show('Opening email client...','📧')">↩ Reply via Email</button>
          <button class="btn btn-outline" style="justify-content:center" onclick="AdminToast.show('Marked as spam','🚫')">Mark as Spam</button>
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
    try { document.getElementById('custom-color-pick').value = color; } catch(e) {}
    if (el) {
      document.querySelectorAll('.theme-preset').forEach(p => p.classList.remove('is-active'));
      el.classList.add('is-active');
    }
    AdminToast.show('Accent color applied: ' + color, '🎨');
  },
}))();

/* ── Bootstrap ── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.sidebar__item[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => PanelNav.show(btn.dataset.panel, btn));
  });
  PanelNav.show('dashboard');
});

/* Expose globals */
window.PanelNav       = PanelNav;
window.ProjectsPanel  = ProjectsPanel;
window.ServicesPanel  = ServicesPanel;
window.PartnersPanel  = PartnersPanel;
window.HeroEditor     = HeroEditor;
window.AboutEditor    = AboutEditor;
window.ContactEditor  = ContactEditor;
window.ThemePanel     = ThemePanel;
window.AdminToast     = AdminToast;
window.MessagesPanel  = MessagesPanel;
