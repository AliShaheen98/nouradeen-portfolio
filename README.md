# Nouradeen Portfolio — Project Documentation

**Designed & Built by Lift Media**

---

## 📁 Project Structure

```
nouradeen-portfolio/
│
├── index.html                  ← Main portfolio site
│
├── assets/
│   ├── css/
│   │   ├── tokens.css          ← Design tokens: colors, fonts, spacing, animations
│   │   ├── components.css      ← Reusable UI: buttons, navbar, modal, footer, toast
│   │   └── sections.css        ← Page sections: hero, about, services, projects, partners, contact
│   │
│   └── js/
│       ├── cms-data.js         ← Single Source of Truth: ALL site content lives here
│       └── site.js             ← Site renderer: reads CMS data → builds DOM
│
├── admin/
│   ├── admin.html              ← CMS Admin Panel
│   ├── admin.css               ← Admin-only styles
│   └── admin.js                ← Admin panel logic: all panel widgets
│
└── public/                     ← Static assets (images, fonts, favicons)
```

---

## 🚀 How To Deploy (Free Hosting)

### Netlify (Recommended)
1. Go to [netlify.com](https://netlify.com)
2. Drag & drop the `nouradeen-portfolio/` folder
3. Done — live in 30 seconds ✅

### Vercel
1. Go to [vercel.com](https://vercel.com)
2. Import → drag folder or connect GitHub repo
3. Deploy → Done ✅

### GitHub Pages
1. Create a GitHub repo
2. Upload all files
3. Settings → Pages → Deploy from main branch ✅

---

## ✏️ How To Edit Content

All content is in **one file**: `assets/js/cms-data.js`

### Change your name / role / bio
```js
// assets/js/cms-data.js
hero: {
  heading: 'YourName',      // ← change this
  role:    'Your Title',    // ← and this
  desc:    'Your bio...',   // ← and this
}
```

### Add a project
```js
projects: [
  {
    id:       5,
    title:    'My New Project',
    year:     '2025',
    category: 'Motion Graphics',
    status:   'published',   // 'published' | 'draft'
    featured: true,
    color:    'blue',        // warm | purple | dark | blue | gold | teal | pink | mint
    emoji:    '🎥',
    video:    'https://youtube.com/watch?v=YOUR_ID',
    client:   'Client Name',
  },
  // ...
]
```

### Add a partner
```js
partners: ['Lift Media', 'YourNewPartner', ...]
```

---

## 🎨 Customize Colors

Change the accent color globally in `assets/css/tokens.css`:
```css
:root {
  --red: #ED153F;  /* ← Change to any color */
}
```

---

## 🔗 Admin Panel

Access at: `your-site.com/admin/admin.html`

**Panels:**
- Dashboard — overview & quick actions
- Projects — add/edit/delete portfolio projects
- Services — manage offered services
- Partners — manage partner logos
- Hero Editor — live preview editing
- About — edit about content
- Contact Info — update contact details
- Media Library — Cloudinary-ready upload UI
- Theme — change accent color & fonts
- SEO — meta tags & Open Graph
- Messages — read contact form submissions

---

## ⚡ Tech Stack

| Layer     | Technology                |
|-----------|---------------------------|
| Markup    | Semantic HTML5            |
| Styles    | Pure CSS3 (no framework)  |
| Scripts   | Vanilla JavaScript (ES6+) |
| Fonts     | Google Fonts (Outfit + Inter) |
| Icons     | SVG (inline, no dependency) |
| Hosting   | Any static host           |

**Zero dependencies. Zero npm. Zero build step.**  
Upload and it works.

---

## 🔮 Production Upgrade Path

When ready to scale:
- **Frontend:** Next.js + React + Framer Motion
- **Backend:** Node.js + Express or Next.js API routes
- **Database:** MongoDB or PostgreSQL
- **Media:** Cloudinary (add your API key to admin.js)
- **Auth:** JWT or NextAuth for admin login
- **Deploy:** Vercel + PlanetScale or Railway

---

*© 2025 Lift Media · Nouradeen Portfolio*
