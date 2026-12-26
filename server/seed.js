import fs from 'node:fs';
import path from 'node:path';
import { db, ROOT_DIR, IMAGES_DIR, upsertSetting, logActivity } from './db.js';
import { hashPassword } from './auth.js';
import { DEFAULT_CLOUDINARY_CLOUD_NAME } from './cloudinary.js';

const BEHANCE_PROFILE_URL = 'https://www.behance.net/himanikhandag';

const DEFAULT_SITE_INFO = {
  brandName: 'HIMANI KHANDAGALE',
  fullName: 'Himani Khandagale',
  title: 'Production Designer (PD)',
  heroEyebrow: 'Production Designer (PD)',
  heroHeading: 'Crafting Visual Worlds.',
  heroSubheading:
    'Architectural precision meets cinematic storytelling across television commercials, feature films, and OTT originals.',
  bioParagraphs: [
    'I’m Himani Khandagale, a Mumbai-based Production Designer and an architect from Nagpur, with a passion for visual storytelling and creating distinctive spaces.',
    'My journey in the film and advertising industry began in Bombay in 2018, starting with set design and evolving into set decoration. Over the years, I’ve worked on 100+ commercials and 10 films and web series, gaining experience across diverse formats and visual styles.',
    'With a strong foundation in architecture, art direction and spatial design, I bring together creative vision, aesthetics and execution. Over the past 2 years, I’ve been independently taking on projects as a Production Designer (PD), transforming concepts into thoughtfully crafted visual worlds.',
  ],
  stats: [
    { value: '8 Years', label: 'Experience · Industry Journey Began 2018' },
    { value: '100+', label: 'Commercials Executed' },
    { value: '10', label: 'Films & Web Series' },
  ],
  availability:
    'Available for independent Production Design, Art Direction, and Set Design commissions across commercials, feature films, and web series.',
  location: 'Mumbai, India',
  email: 'himanikhandagale@gmail.com',
  phone: '+91 8600524946',
  avatarUrl: '',
  bannerUrl: '',
  socialLinks: {
    behance: BEHANCE_PROFILE_URL,
    instagram: '',
    linkedin: '',
    imdb: '',
    vimeo: '',
  },
  footerText: '© 2026 Himani Khandagale. All rights reserved.',
  footerTagline:
    'Production Designer (PD) crafting distinctive visual worlds for commercials, feature films, and web series.',
};

const DEFAULT_DESIGN_SETTINGS = {
  accentColor: '#FFFFFF',
  backgroundColor: '#0A0A0A',
  surfaceColor: '#141414',
  fontPairing: 'clash', // clash | inter | playfair | space
  buttonRadius: 'sharp', // sharp | subtle | pill
  sectionSpacing: 'comfortable', // compact | comfortable | airy
  logoUrl: '',
  faviconUrl: '',
};

const DEFAULT_SEO_SETTINGS = {
  metaTitle: 'Himani Khandagale — Production Designer (PD)',
  metaDescription:
    'Portfolio of Himani Khandagale, a Mumbai-based Production Designer (PD). Over 100+ commercials, feature films, and web series.',
  ogImage: '',
  canonicalBaseUrl: 'http://127.0.0.1:4173',
  robotsTxt: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: http://127.0.0.1:4173/sitemap.xml\n`,
};

const DEFAULT_CATEGORIES = {
  sections: [
    { id: 'commercial', label: 'Commercial Work', description: 'Television commercials, digital films & brand campaigns.' },
    { id: 'movies-web-series', label: 'Movies & Web Series', description: 'Narrative cinema, OTT originals & long-form storytelling.' },
  ],
  roles: [
    { id: 'production-designer', label: 'Production Designer' },
    { id: 'set-decorator', label: 'Set Decorator' },
  ],
  customCategories: [],
};

const DEFAULT_PAGES = [
  {
    slug: 'home',
    title: 'Home',
    nav_label: 'ABOUT US',
    meta_title: 'Himani Khandagale — Production Designer (PD)',
    meta_description:
      'Portfolio of Himani Khandagale, a Mumbai-based Production Designer (PD).',
    status: 'published',
    is_visible: 1,
    is_system: 1,
    sort_order: 0,
    sections: [
      { id: 'hero', type: 'hero', heading: 'Crafting Visual Worlds.', body: 'Architectural precision meets cinematic storytelling across television commercials, feature films, and OTT originals.' },
      { id: 'about', type: 'text', heading: 'About Me', body: 'Mumbai-based Production Designer (PD).' },
    ],
  },
  {
    slug: 'commercial',
    title: 'Commercial Work',
    nav_label: 'COMMERCIAL',
    meta_title: 'Commercial Work — Himani Khandagale',
    meta_description: '100+ television commercials, digital films & brand campaigns.',
    status: 'published',
    is_visible: 1,
    is_system: 1,
    sort_order: 1,
    sections: [
      { id: 'comm-header', type: 'header', heading: 'COMMERCIAL WORK', body: '100+ television commercials, digital films & brand campaigns crafted across diverse visual styles.' },
    ],
  },
  {
    slug: 'movies-web-series',
    title: 'Movies & Web Series',
    nav_label: 'MOVIES & WEB SERIES',
    meta_title: 'Movies & Web Series — Himani Khandagale',
    meta_description: 'Narrative cinema, OTT originals, and long-form spatial storytelling.',
    status: 'published',
    is_visible: 1,
    is_system: 1,
    sort_order: 2,
    sections: [
      { id: 'mov-header', type: 'header', heading: 'MOVIES & WEB SERIES', body: 'Narrative cinema, OTT originals, and long-form spatial storytelling.' },
    ],
  },
  {
    slug: 'features',
    title: 'Features',
    nav_label: 'FEATURES',
    meta_title: 'Features — Himani Khandagale',
    meta_description: 'Selected Production Designer (PD) and Set Decorator feature works.',
    status: 'published',
    is_visible: 1,
    is_system: 1,
    sort_order: 3,
    sections: [
      { id: 'feat-header', type: 'header', heading: 'FEATURES', body: 'Curated Production Designer (PD) and Set Decorator showcase.' },
    ],
  },
  {
    slug: 'contact',
    title: 'Contact Us',
    nav_label: 'CONTACT US',
    meta_title: 'Contact — Himani Khandagale',
    meta_description: 'Inquiries & collaborations for Production Design, Art Direction, and Set Design.',
    status: 'published',
    is_visible: 1,
    is_system: 1,
    sort_order: 4,
    sections: [
      { id: 'contact-header', type: 'header', heading: 'Let’s Build a World Together.', body: 'Available for independent Production Design, Art Direction, and Set Design commissions.' },
    ],
  },
];

const DEFAULT_PROJECTS = [
  {
    id: 'comm-pd-01',
    slug: 'commercial-pd-01',
    title: 'Behance Commercial Reel 01',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2025',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-01/thumb.jpg',
    video_url: '/behance/commercial-pd-01/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 1,
  },
  {
    id: 'comm-pd-02',
    slug: 'commercial-pd-02',
    title: 'Behance Commercial Reel 02',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2025',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-02/thumb.jpg',
    video_url: '/behance/commercial-pd-02/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 2,
  },
  {
    id: 'comm-pd-03',
    slug: 'commercial-pd-03',
    title: 'Behance Commercial Reel 03',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2024',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-03/thumb.jpg',
    video_url: '/behance/commercial-pd-03/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 3,
  },
  {
    id: 'comm-pd-04',
    slug: 'commercial-pd-04',
    title: 'Behance Commercial Reel 04',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2024',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-04/thumb.jpg',
    video_url: '/behance/commercial-pd-04/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 4,
  },
  {
    id: 'comm-pd-05',
    slug: 'commercial-pd-05',
    title: 'Behance Commercial Reel 05',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2024',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-05/thumb.jpg',
    video_url: '/behance/commercial-pd-05/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 5,
  },
  {
    id: 'comm-pd-06',
    slug: 'commercial-pd-06',
    title: 'Behance Commercial Reel 06',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'production-designer',
    category: 'Advertising',
    format: 'TVC / Commercial',
    year: '2023',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-pd-06/thumb.jpg',
    video_url: '/behance/commercial-pd-06/video.mp4',
    description: 'Production Design reel sourced from Himani Khandagale’s Behance profile.',
    sort_order: 6,
  },
  {
    id: 'comm-sd-01',
    slug: 'commercial-sd-01',
    title: 'Behance Set Decoration 01',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'set-decorator',
    category: 'Set Decoration',
    format: 'TVC / Commercial',
    year: '2023',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-sd-01/thumb.jpg',
    video_url: '/behance/commercial-sd-01/video.mp4',
    description: 'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
    sort_order: 7,
  },
  {
    id: 'comm-sd-02',
    slug: 'commercial-sd-02',
    title: 'Behance Set Decoration 02',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'set-decorator',
    category: 'Set Decoration',
    format: 'TVC / Commercial',
    year: '2022',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-sd-02/thumb.jpg',
    video_url: '/behance/commercial-sd-02/video.mp4',
    description: 'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
    sort_order: 8,
  },
  {
    id: 'comm-sd-03',
    slug: 'commercial-sd-03',
    title: 'Behance Set Decoration 03',
    subtitle: 'Brand / Campaign from Behance',
    section: 'commercial',
    role: 'set-decorator',
    category: 'Set Decoration',
    format: 'TVC / Commercial',
    year: '2022',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/commercial-sd-03/thumb.jpg',
    video_url: '/behance/commercial-sd-03/video.mp4',
    description: 'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
    sort_order: 9,
  },
  {
    id: 'narrative-pd-01',
    slug: 'narrative-pd-01',
    title: 'Behance Film / Series 01',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'production-designer',
    category: 'Narrative',
    format: 'Feature Film',
    year: '2025',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-pd-01/thumb.jpg',
    video_url: '/behance/narrative-pd-01/video.mp4',
    description: 'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 10,
  },
  {
    id: 'narrative-pd-02',
    slug: 'narrative-pd-02',
    title: 'Behance Film / Series 02',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'production-designer',
    category: 'Narrative',
    format: 'Web Series',
    year: '2024',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-pd-02/thumb.jpg',
    video_url: '/behance/narrative-pd-02/video.mp4',
    description: 'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 11,
  },
  {
    id: 'narrative-pd-03',
    slug: 'narrative-pd-03',
    title: 'Behance Film / Series 03',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'production-designer',
    category: 'Narrative',
    format: 'Feature Film',
    year: '2024',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-pd-03/thumb.jpg',
    video_url: '/behance/narrative-pd-03/video.mp4',
    description: 'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 12,
  },
  {
    id: 'narrative-pd-04',
    slug: 'narrative-pd-04',
    title: 'Behance Film / Series 04',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'production-designer',
    category: 'Narrative',
    format: 'Web Series',
    year: '2023',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-pd-04/thumb.jpg',
    video_url: '/behance/narrative-pd-04/video.mp4',
    description: 'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 13,
  },
  {
    id: 'narrative-sd-01',
    slug: 'narrative-sd-01',
    title: 'Behance Narrative Set Decoration 01',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'set-decorator',
    category: 'Set Decoration',
    format: 'Web Series',
    year: '2023',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-sd-01/thumb.jpg',
    video_url: '/behance/narrative-sd-01/video.mp4',
    description: 'Set Decoration narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 14,
  },
  {
    id: 'narrative-sd-02',
    slug: 'narrative-sd-02',
    title: 'Behance Narrative Set Decoration 02',
    subtitle: 'Director Credit from Behance',
    section: 'movies-web-series',
    role: 'set-decorator',
    category: 'Set Decoration',
    format: 'Feature Film',
    year: '2022',
    behance_url: BEHANCE_PROFILE_URL,
    image_url: '/behance/narrative-sd-02/thumb.jpg',
    video_url: '/behance/narrative-sd-02/video.mp4',
    description: 'Set Decoration narrative work sourced from Himani Khandagale’s Behance profile.',
    sort_order: 15,
  },
];

function importPublicImagesIfPresent() {
  const publicImagesDir = path.join(ROOT_DIR, 'public', 'images');
  if (!fs.existsSync(publicImagesDir)) return 0;

  let imported = 0;
  const files = fs.readdirSync(publicImagesDir);
  const existingStmt = db.prepare('SELECT id FROM media WHERE original_name = ? LIMIT 1');
  const insertStmt = db.prepare(`
    INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, alt_text, caption, storage_key, url)
    VALUES (?, ?, 'seed', 'image', ?, ?, ?, '', ?, ?)
  `);

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'].includes(ext)) continue;
    const full = path.join(publicImagesDir, file);
    if (!fs.statSync(full).isFile()) continue;
    if (existingStmt.get(file)) continue;

    const dest = path.join(IMAGES_DIR, file);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(full, dest);
    }
    const stat = fs.statSync(dest);
    const mimeMap = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.gif': 'image/gif',
    };
    insertStmt.run(
      file,
      file,
      mimeMap[ext] || 'image/jpeg',
      stat.size,
      file.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      `images/${file}`,
      `/storage/images/${file}`
    );
    imported += 1;
  }
  return imported;
}

export function seedDatabase() {
  // 1. Default admin user
  const adminEmail = 'himanikhandagale1996@gmail.com';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')`
    ).run(adminEmail, 'Himani Khandagale', hashPassword('himanikhandagale1996@gmail.com'));
    console.log('[Seed] Created default admin account:', adminEmail);
  }

  // 2. Site settings
  const hasSetting = (key) =>
    Boolean(db.prepare('SELECT key FROM site_settings WHERE key = ?').get(key));

  if (!hasSetting('siteInfo')) {
    upsertSetting('siteInfo', { draft: DEFAULT_SITE_INFO, published: DEFAULT_SITE_INFO });
  }
  if (!hasSetting('designSettings')) {
    upsertSetting('designSettings', {
      draft: DEFAULT_DESIGN_SETTINGS,
      published: DEFAULT_DESIGN_SETTINGS,
    });
  }
  if (!hasSetting('seoSettings')) {
    upsertSetting('seoSettings', {
      draft: DEFAULT_SEO_SETTINGS,
      published: DEFAULT_SEO_SETTINGS,
    });
  }
  if (!hasSetting('categories')) {
    upsertSetting('categories', {
      draft: DEFAULT_CATEGORIES,
      published: DEFAULT_CATEGORIES,
    });
  }
  if (!hasSetting('cloudinary_settings')) {
    const cloudDefaults = {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
      uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET || '',
      folder: 'himanik-portfolio/videos',
      videoQuality: 'auto:good',
      maxWidth: 1280,
      autoCompress: true,
    };
    upsertSetting('cloudinary_settings', {
      draft: cloudDefaults,
      published: cloudDefaults,
    });
  }

  // 3. Pages
  const pageCount = db.prepare('SELECT COUNT(*) as count FROM pages').get().count;
  if (pageCount === 0) {
    const insertPage = db.prepare(`
      INSERT INTO pages (
        slug, title, nav_label, meta_title, meta_description, og_image, canonical_url,
        status, is_visible, is_system, sort_order, draft_sections, published_sections
      ) VALUES (?, ?, ?, ?, ?, '', '', ?, ?, ?, ?, ?, ?)
    `);
    for (const p of DEFAULT_PAGES) {
      const sectionsJson = JSON.stringify(p.sections);
      insertPage.run(
        p.slug,
        p.title,
        p.nav_label,
        p.meta_title,
        p.meta_description,
        p.status,
        p.is_visible,
        p.is_system,
        p.sort_order,
        sectionsJson,
        sectionsJson
      );
    }
    console.log(`[Seed] Seeded ${DEFAULT_PAGES.length} system pages.`);
  }

  // 4. Projects
  const projectCount = db.prepare('SELECT COUNT(*) as count FROM projects').get().count;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        id, slug, section, title, subtitle, role, category, format, year, description,
        image_url, video_url, behance_url, media_json, views, likes, status, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'published', ?)
    `);
    for (const p of DEFAULT_PROJECTS) {
      const mediaSlides = [
        ...(p.video_url
          ? [{ id: `${p.id}-vid`, kind: 'video', url: p.video_url, poster: p.image_url, caption: p.title, isCover: false }]
          : []),
        ...(p.image_url
          ? [{ id: `${p.id}-img`, kind: 'image', url: p.image_url, caption: `${p.title} Thumbnail`, isCover: true }]
          : []),
      ];
      insertProject.run(
        p.id,
        p.slug,
        p.section,
        p.title,
        p.subtitle,
        p.role,
        p.category,
        p.format,
        p.year,
        p.description,
        p.image_url,
        p.video_url,
        p.behance_url,
        JSON.stringify(mediaSlides),
        p.sort_order
      );
    }
    console.log(`[Seed] Seeded ${DEFAULT_PROJECTS.length} portfolio projects.`);
  }

  // 5. Extras (sample FAQ / Testimonial / Team)
  const extrasCount = db.prepare('SELECT COUNT(*) as count FROM extras').get().count;
  if (extrasCount === 0) {
    const insertExtra = db.prepare(`
      INSERT INTO extras (page_slug, type, title, subtitle, body, meta_json, is_enabled, status, sort_order)
      VALUES (?, ?, ?, ?, ?, '{}', 1, 'published', ?)
    `);
    insertExtra.run(
      'contact',
      'faq',
      'What regions do you travel to for shoots?',
      'Availability',
      'Based in Mumbai, and available for production design assignments across India and international locations.',
      1
    );
    insertExtra.run(
      'home',
      'testimonial',
      'Remarkable spatial instinct and calm execution on set.',
      'Commercial Director, Mumbai',
      'Himani translates a brief into tactile, camera-ready environments while staying disciplined with timelines and budgets.',
      1
    );
    insertExtra.run(
      'home',
      'team',
      'Himani Khandagale',
      'Production Designer (PD)',
      'Independent Production Designer with 100+ commercials and 10 films and web series since 2018.',
      1
    );
  }

  // 6. Import public/images assets if present
  const importedMedia = importPublicImagesIfPresent();
  if (importedMedia > 0) {
    console.log(`[Seed] Imported ${importedMedia} assets from public/images/.`);
  }

  if (!existingAdmin) {
    logActivity({
      user: { id: null, email: 'system' },
      action: 'database.seed',
      entityType: 'system',
      details: 'Initialized CMS database with default admin, pages, projects, and settings.',
    });
  }
}
