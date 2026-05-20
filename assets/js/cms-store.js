/**
 * cms-store.js — Persistent CMS Store
 * =====================================
 * مسؤول عن:
 *   1. تحميل البيانات من localStorage (إن وُجدت)
 *   2. fallback للبيانات الافتراضية (DEFAULT_CMS)
 *   3. حفظ أي تغيير في localStorage فوراً
 *   4. إشعار التابات الأخرى بالتغيير عبر storage event
 *
 * الاستخدام:
 *   CMSStore.get()           → يرجع CMS الكامل
 *   CMSStore.save(data)      → يحفظ ويُشعر باقي التابات
 *   CMSStore.update(fn)      → يعدّل ويحفظ: update(cms => { cms.hero.heading = 'X' })
 *   CMSStore.reset()         → يمسح localStorage ويرجع للافتراضي
 *   CMSStore.onChange(fn)    → يستمع للتغييرات من تابات أخرى
 */

const STORAGE_KEY = 'nouradeen_cms_v1';

/* ── Default Content ── */
const DEFAULT_CMS = {
  site: {
    name:      'Nouradeen',
    tagline:   'Motion Graphic Designer',
    email:     'hello@nouradeen.com',
    phone:     '+970 599 000 000',
    location:  'Palestine · Available Worldwide',
    copyright: '© 2025 Lift Media. All rights reserved',
  },

  hero: {
    badge:        'Available for Projects',
    heading:      'Nouradeen',
    role:         'Motion Graphic Designer',
    desc:         'Crafting cinematic visual identities and motion experiences that push creative boundaries — from bold brand films to immersive 3D campaigns built to be unforgettable.',
    grade:        'A+',
    ctaPrimary:   'View My Work',
    ctaSecondary: "Let's Collaborate",
  },

  about: {
    highlight: 'expert brand builders',
    desc:      'Grow brands through bold and strategic creative, focused on searching new ways to showcase user content on digital support and envisioning the future arts.',
    stats: [
      { number: '50+', label: 'Projects Delivered' },
      { number: '30+', label: 'Happy Clients' },
      { number: '4+',  label: 'Years Experience' },
      { number: '10+', label: 'Awards' },
    ],
  },

  projects: [
    { id: 1, title: 'Brand Motion Identity',  year: '2025', category: 'Motion Graphics', status: 'published', featured: true,  color: 'warm',   emoji: '🌅', video: '', client: 'Acme Studio' },
    { id: 2, title: '3D Product Showcase',    year: '2025', category: '3D Design',       status: 'published', featured: false, color: 'blue',   emoji: '🏙️', video: '', client: 'TechBrand' },
    { id: 3, title: 'Corporate Rebrand Film', year: '2024', category: 'Branding',        status: 'published', featured: true,  color: 'dark',   emoji: '🌆', video: '', client: 'Mega Corp' },
    { id: 4, title: 'Social Campaign VFX',    year: '2024', category: 'Visual Effects',  status: 'published', featured: false, color: 'gold',   emoji: '✨', video: '', client: '' },
  ],

  services: [
    { id: 1, iconSvg: '<svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/></svg>', tag: 'Creative',         name: 'Branding',           desc: 'We craft unique brand identities that leave a lasting impression, from striking logos to powerful brand strategies that position you above the competition.', cta: 'Contact Me', active: true },
    { id: 2, iconSvg: '<svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>',                                              tag: 'Movement',         name: 'Motion Graphic',     desc: 'Bring your brand to life with cinematic motion graphics that captivate audiences, tell stories, and leave unforgettable impressions across every platform.',  cta: 'Show More',  active: true },
    { id: 3, iconSvg: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>', tag: 'Connect Language', name: 'Social Media Design', desc: 'Strategic, scroll-stopping visual content designed to grow your social presence, engage your audience, and convert followers into loyal customers.',            cta: 'Contact Me', active: true },
  ],

  partners: [
    'Lift Media', 'CreativeHub', 'PixelStudio',
    'MotionLab',  'BrandCo',    'DesignX',
    'ArtHouse',   'VisionFX',   'NovaBrand',
  ],

  gradients: {
    warm:   'linear-gradient(135deg,#ff6b6b,#ff8e53)',
    purple: 'linear-gradient(135deg,#667eea,#764ba2)',
    dark:   'linear-gradient(135deg,#1a1a2e,#16213e)',
    blue:   'linear-gradient(135deg,#2193b0,#6dd5ed)',
    gold:   'linear-gradient(135deg,#f7971e,#ffd200)',
    teal:   'linear-gradient(135deg,#11998e,#38ef7d)',
    pink:   'linear-gradient(135deg,#f953c6,#b91d73)',
    mint:   'linear-gradient(135deg,#43e97b,#38f9d7)',
  },

  svgAssets: {
    logoFull: `<svg width="162" height="14" viewBox="0 0 365 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M112.388 7.13471L105.253 0L98.1182 7.13471L105.253 14.2694L112.388 7.13471Z" fill="#ED153F"/><path d="M94.8193 24.7047L87.6846 17.57L80.5499 24.7047L87.6846 31.8394L94.8193 24.7047Z" fill="#ED153F"/><path d="M112.94 15.9215V26.9015H103.13C100.43 26.9015 98.01 25.2615 97.01 22.7615L95.1 17.9915C94.6 16.7415 93.39 15.9215 92.04 15.9215H80V4.94152H89.81C92.5 4.94152 94.93 6.58152 95.93 9.08152L97.84 13.8515C98.34 15.1015 99.55 15.9215 100.9 15.9215H112.95H112.94Z" fill="#ED153F"/><path d="M157.29 10.8947C151.93 10.8947 148.87 14.5747 148.87 19.5347C148.87 24.8247 151.57 28.1847 157.06 28.1847C162.55 28.1847 165.48 24.4047 165.48 19.3747C165.48 14.3447 162.65 10.8947 157.29 10.8947ZM157.13 24.9947C154.7 24.9947 153.51 22.8247 153.51 19.4347C153.51 16.0447 154.76 14.0447 157.23 14.0447C159.7 14.0447 160.84 16.0547 160.84 19.4347C160.84 22.8147 159.56 24.9947 157.13 24.9947Z" fill="#EFEFEF"/><path d="M189.47 17.8447V11.3147H185.36V27.7847H189.83V21.7047C189.9 18.0847 191.05 16.2447 194.37 16.2447H195.59V11.0547H195.16C191.49 11.0547 189.95 14.3647 189.47 17.8447Z" fill="#EFEFEF"/><path d="M241.93 10.8947C237 10.8947 233.91 14.1147 233.91 19.6047C233.91 25.0947 236.93 28.1847 242 28.1847C245.32 28.1847 247.49 26.7747 248.84 24.8947L246.11 22.8847C245.45 24.1047 244.04 24.9247 242.4 24.9247C240.16 24.9247 238.59 23.5747 238.36 20.4547H249.31L249.37 19.0447C249.37 14.3447 247.17 10.8947 241.94 10.8947H241.93ZM244.92 17.9247H238.45C238.61 15.0347 239.96 13.9447 241.83 13.9447C244.1 13.9447 244.92 15.4947 244.92 17.7947V17.9247Z" fill="#EFEFEF"/><path d="M259.34 10.8947C254.41 10.8947 251.32 14.1147 251.32 19.6047C251.32 25.0947 254.35 28.1847 259.41 28.1847C262.73 28.1847 264.9 26.7747 266.25 24.8947L263.52 22.8847C262.86 24.1047 261.45 24.9247 259.8 24.9247C257.56 24.9247 255.99 23.5747 255.76 20.4547H266.71L266.77 19.0447C266.77 14.3447 264.57 10.8947 259.34 10.8947ZM262.33 17.9247H255.86C256.02 15.0347 257.37 13.9447 259.24 13.9447C261.51 13.9447 262.33 15.4947 262.33 17.7947V17.9247Z" fill="#EFEFEF"/><path d="M279.84 10.9247C277.05 10.9247 274.97 12.7347 274.12 15.6947H273.89V11.3247H269.71V27.7847H274.21V19.4347C274.28 16.2147 275.95 14.6647 277.83 14.6647C279.31 14.6647 280.3 15.3547 280.3 18.0547V27.7847H284.8V16.8747C284.8 12.8347 282.99 10.9247 279.84 10.9247Z" fill="#EFEFEF"/><path d="M205.27 10.9547C201.72 10.9547 198.86 12.4647 197.68 14.8647L201 16.6747C201.56 15.3947 202.84 14.2447 204.85 14.2447C206.86 14.2447 207.71 15.2047 207.71 16.8447V17.2047C207.55 17.5647 206.26 17.9247 203.47 18.4847C200.02 19.1747 197.55 20.4547 197.55 23.5447C197.55 26.2747 199.36 28.1447 202.51 28.1447C204.88 28.1447 207.01 26.8347 207.74 24.4347V27.7847H212.01V17.0647C212.01 13.0847 209.88 10.9447 205.27 10.9447V10.9547ZM207.7 22.0347C207.41 23.9747 205.73 25.0947 204.02 25.0947C202.9 25.0947 201.94 24.4047 201.94 23.0247C201.94 21.5047 203.13 20.7047 205.39 20.0347C206.55 19.6847 206.9 19.5547 207.69 19.2947V22.0347H207.7Z" fill="#EFEFEF"/><path d="M226.66 3.65471V14.4247C226 12.5547 224.43 10.8247 221.6 10.8247C217.88 10.8247 214.96 13.5847 214.96 19.4747C214.96 24.9047 217.49 28.0547 221.34 28.0547C224.27 28.0547 226.26 26.0147 226.83 23.3747V27.7947H230.97V3.65471H226.66ZM226.76 19.7347C226.76 22.1647 225.41 24.8247 223.01 24.8247C220.61 24.8247 219.62 22.6247 219.62 19.1747C219.62 15.7247 221 13.9747 223.1 13.9747C225.8 13.9747 226.75 16.1747 226.75 18.6447V19.7347H226.76Z" fill="#EFEFEF"/><path d="M177.91 11.3147V20.0247C177.84 22.5247 176.43 24.4647 174.69 24.4647C173.11 24.4647 172.52 23.6447 172.52 21.1147V11.3147H168.05V21.8647C168.05 26.1347 169.69 28.0747 173.08 28.0747C176.33 28.1047 177.85 25.1147 178.11 23.3747H178.24V27.7847H182.42V11.3147H177.91Z" fill="#EFEFEF"/><path d="M141.92 6.02471V19.5147H141.16L139.85 17.3647L132.95 6.02471H127.95V27.7847H132.22V12.1447L134.1 15.1247L140.81 25.8147L142.05 27.7847H146.29V6.02471H141.92Z" fill="#EFEFEF"/></svg>`,
    logoMedium: `<svg width="134" height="12" viewBox="0 0 365 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M112.388 7.13471L105.253 0L98.1182 7.13471L105.253 14.2694L112.388 7.13471Z" fill="#ED153F"/><path d="M94.8193 24.7047L87.6846 17.57L80.5499 24.7047L87.6846 31.8394L94.8193 24.7047Z" fill="#ED153F"/><path d="M112.94 15.9215V26.9015H103.13C100.43 26.9015 98.01 25.2615 97.01 22.7615L95.1 17.9915C94.6 16.7415 93.39 15.9215 92.04 15.9215H80V4.94152H89.81C92.5 4.94152 94.93 6.58152 95.93 9.08152L97.84 13.8515C98.34 15.1015 99.55 15.9215 100.9 15.9215H112.95H112.94Z" fill="#ED153F"/><path d="M141.92 6.02471V19.5147H141.16L132.95 6.02471H127.95V27.7847H132.22V12.1447L140.81 25.8147L142.05 27.7847H146.29V6.02471H141.92Z" fill="#EFEFEF"/><path d="M157.29 10.8947C151.93 10.8947 148.87 14.5747 148.87 19.5347C148.87 24.8247 151.57 28.1847 157.06 28.1847C162.55 28.1847 165.48 24.4047 165.48 19.3747C165.48 14.3447 162.65 10.8947 157.29 10.8947ZM157.13 24.9947C154.7 24.9947 153.51 22.8247 153.51 19.4347C153.51 16.0447 154.76 14.0447 157.23 14.0447C159.7 14.0447 160.84 16.0547 160.84 19.4347C160.84 22.8147 159.56 24.9947 157.13 24.9947Z" fill="#EFEFEF"/><path d="M177.91 11.3147V20.0247C177.84 22.5247 176.43 24.4647 174.69 24.4647C173.11 24.4647 172.52 23.6447 172.52 21.1147V11.3147H168.05V21.8647C168.05 26.1347 169.69 28.0747 173.08 28.0747C176.33 28.1047 177.85 25.1147 178.11 23.3747H178.24V27.7847H182.42V11.3147H177.91Z" fill="#EFEFEF"/></svg>`,
    logoMini: `<svg width="50" height="11" viewBox="0 0 365 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M112.388 7.13471L105.253 0L98.1182 7.13471L105.253 14.2694L112.388 7.13471Z" fill="#ED153F"/><path d="M94.8193 24.7047L87.6846 17.57L80.5499 24.7047L87.6846 31.8394L94.8193 24.7047Z" fill="#ED153F"/><path d="M112.94 15.9215V26.9015H103.13C100.43 26.9015 98.01 25.2615 97.01 22.7615L95.1 17.9915C94.6 16.7415 93.39 15.9215 92.04 15.9215H80V4.94152H89.81C92.5 4.94152 94.93 6.58152 95.93 9.08152L97.84 13.8515C98.34 15.1015 99.55 15.9215 100.9 15.9215H112.95H112.94Z" fill="#ED153F"/><path d="M141.92 6.02471V19.5147H141.16L132.95 6.02471H127.95V27.7847H132.22V12.1447L140.81 25.8147L142.05 27.7847H146.29V6.02471H141.92Z" fill="#EFEFEF"/></svg>`,
    circleArtLarge: `<svg width="240" height="240" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="clip-large"><circle cx="120" cy="120" r="118"/></clipPath></defs><g clip-path="url(#clip-large)"><rect width="240" height="240" fill="#18181e"/><rect y="0" width="240" height="17" fill="#242428"/><rect y="19" width="240" height="21" fill="rgba(180,10,35,0.78)"/><rect y="43" width="240" height="13" fill="#101014"/><rect y="59" width="240" height="23" fill="#2c2c32"/><rect y="85" width="240" height="15" fill="rgba(180,10,35,0.62)"/><rect y="103" width="240" height="19" fill="#1e1e24"/><rect y="125" width="240" height="21" fill="#363640"/><rect y="149" width="240" height="15" fill="rgba(180,10,35,0.70)"/><rect y="167" width="240" height="19" fill="#101014"/><rect y="189" width="240" height="22" fill="#2c2c32"/><rect y="214" width="240" height="26" fill="#1a1a20"/><circle cx="44" cy="30" r="4.5" fill="#fff" opacity=".36"/><circle cx="88" cy="22" r="3.5" fill="#fff" opacity=".26"/><circle cx="152" cy="30" r="5" fill="#fff" opacity=".33"/><circle cx="60" cy="95" r="6" fill="rgba(220,10,40,.88)"/><circle cx="120" cy="91" r="4.5" fill="#fff" opacity=".36"/><circle cx="182" cy="98" r="5.5" fill="rgba(200,10,35,.75)"/><circle cx="34" cy="158" r="5" fill="rgba(200,10,35,.65)"/><circle cx="105" cy="162" r="3.5" fill="#fff" opacity=".28"/><circle cx="200" cy="156" r="4" fill="#fff" opacity=".30"/><rect x="0" y="0" width="120" height="240" fill="rgba(18,18,24,0.60)"/></g></svg>`,
    circleArtSmall: `<svg width="185" height="185" viewBox="0 0 185 185" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="clip-small"><circle cx="92" cy="92" r="91"/></clipPath></defs><g clip-path="url(#clip-small)"><rect width="185" height="185" fill="#18181e"/><rect y="0" width="185" height="14" fill="#242428"/><rect y="16" width="185" height="18" fill="rgba(180,10,35,0.72)"/><rect y="37" width="185" height="11" fill="#101014"/><rect y="51" width="185" height="19" fill="#2c2c32"/><rect y="73" width="185" height="12" fill="rgba(180,10,35,0.56)"/><rect y="88" width="185" height="16" fill="#1e1e24"/><rect y="107" width="185" height="19" fill="#363640"/><rect y="129" width="185" height="13" fill="rgba(180,10,35,0.64)"/><rect y="145" width="185" height="16" fill="#101014"/><rect y="164" width="185" height="21" fill="#2c2c32"/><circle cx="33" cy="25" r="3.5" fill="#fff" opacity=".33"/><circle cx="92" cy="78" r="3.5" fill="#fff" opacity=".33"/><circle cx="46" cy="80" r="5" fill="rgba(210,10,38,.84)"/><circle cx="146" cy="83" r="4.5" fill="rgba(190,10,35,.72)"/><rect x="0" y="0" width="92" height="185" fill="rgba(18,18,24,0.56)"/></g></svg>`,
  },
};

/* ── Store API ── */
const CMSStore = (() => {
  const listeners = [];

  /* Deep merge: يحافظ على المفاتيح الجديدة من DEFAULT لو ما موجودة في المحفوظ */
  function deepMerge(target, source) {
    const out = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        out[key] = deepMerge(target[key], source[key]);
      } else if (!(key in target)) {
        out[key] = source[key];
      }
    }
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_CMS));
      const saved = JSON.parse(raw);
      /* merge: بيانات المحفوظة تأخذ الأولوية، لكن مفاتيح جديدة من DEFAULT تُضاف */
      return deepMerge(saved, DEFAULT_CMS);
    } catch (e) {
      console.warn('[CMSStore] Failed to load from localStorage, using defaults.', e);
      return JSON.parse(JSON.stringify(DEFAULT_CMS));
    }
  }

  function persist(data) {
    try {
      /* لا نحفظ svgAssets و gradients لأنها ثابتة وتأخذ مساحة كبيرة */
      const toSave = { ...data };
      delete toSave.svgAssets;
      delete toSave.gradients;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      console.warn('[CMSStore] Failed to save to localStorage.', e);
    }
  }

  /* الـ cache المحلي */
  let _cache = null;

  /* استمع لتغييرات من تابات أخرى */
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    _cache = null; /* أعد التحميل */
    const fresh = get();
    listeners.forEach(fn => fn(fresh));
  });

  return {
    /** يرجع نسخة كاملة من CMS (مع SVG + gradients دائماً) */
    get() {
      if (!_cache) {
        const stored = load();
        /* دائماً نضيف svgAssets و gradients من DEFAULT */
        _cache = {
          ...stored,
          svgAssets: DEFAULT_CMS.svgAssets,
          gradients:  DEFAULT_CMS.gradients,
        };
      }
      return _cache;
    },

    /** يحفظ data كاملاً */
    save(data) {
      _cache = {
        ...data,
        svgAssets: DEFAULT_CMS.svgAssets,
        gradients:  DEFAULT_CMS.gradients,
      };
      persist(_cache);
      /* أشعر التابات الأخرى */
      try {
        localStorage.setItem(STORAGE_KEY + '_ping', Date.now());
        localStorage.removeItem(STORAGE_KEY + '_ping');
      } catch (_) {}
    },

    /** يُعدّل جزء من CMS ويحفظ: update(cms => { cms.hero.heading = 'X' }) */
    update(fn) {
      const current = this.get();
      fn(current);
      this.save(current);
    },

    /** يمسح كل شيء ويرجع للافتراضي */
    reset() {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      _cache = null;
      return this.get();
    },

    /** يستمع للتغييرات القادمة من تابات أخرى */
    onChange(fn) {
      listeners.push(fn);
      return () => listeners.splice(listeners.indexOf(fn), 1);
    },

    /** للـ debug */
    debug() {
      console.table({
        'Projects':  this.get().projects.length,
        'Services':  this.get().services.length,
        'Partners':  this.get().partners.length,
        'Stored KB': (JSON.stringify(this.get()).length / 1024).toFixed(1),
      });
    },
  };
})();

/* اجعلها global */
window.CMSStore = CMSStore;

/* CMS يشير دائماً للمخزن الحي (للـ backward compatibility) */
Object.defineProperty(window, 'CMS', {
  get: () => CMSStore.get(),
  set: (v) => CMSStore.save(v),
  configurable: true,
});
