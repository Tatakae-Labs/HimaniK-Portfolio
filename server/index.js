import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import {
  ROOT_DIR,
  STORAGE_DIR,
  db,
  getSetting,
  upsertSetting,
  safeJsonParse,
  slugify,
  logActivity,
  getStorageStats,
} from './db.js';
import { seedDatabase } from './seed.js';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  setSessionCookie,
  clearSessionCookie,
  readUserFromCookie,
  requireAuth,
  requireCsrf,
  requireRole,
} from './auth.js';
import {
  ALLOWED_IMAGE_EXT,
  ALLOWED_VIDEO_EXT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  processAndSaveImage,
  findMediaReferences,
  replaceMediaReferences,
  deleteLocalFileByStorageKey,
} from './mediaUtils.js';
import {
  getPublicCloudinaryStatus,
  saveCloudinaryConfig,
  uploadVideoToCloudinary,
  deleteCloudinaryVideo,
  getCloudinaryConfig,
} from './cloudinary.js';
import {
  pushDatabaseToCloudinary,
  pullLatestIfStale,
  uploadImageToCloudinary,
  deleteCloudinaryImage,
} from './cloudinarySync.js';
import { parseVideoEmbed, getAutoThumbnail } from '../src/utils/videoEmbed.js';

const IS_DEV = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
const PORT = Number(process.env.PORT || 4173);

// Run idempotent seed on startup
seedDatabase();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Automatically sync SQLite snapshot with Cloudinary on Vercel
app.use(async (req, res, next) => {
  const isApi = req.path.startsWith('/api/admin/') || req.path.startsWith('/api/public/');
  if (process.env.VERCEL && isApi) {
    // Pull latest DB snapshot if another serverless container wrote a newer version
    await pullLatestIfStale().catch(() => {});
  }

  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const isApiWrite =
    isMutation &&
    (req.path.startsWith('/api/admin/') || req.path.startsWith('/api/public/inquiries'));
  if (!isApiWrite) return next();

  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 400 && process.env.VERCEL) {
      pushDatabaseToCloudinary()
        .catch(() => {})
        .finally(() => origJson(body));
      return res;
    }
    if (res.statusCode < 400) {
      // Local dev: sync asynchronously in background
      pushDatabaseToCloudinary().catch(() => {});
    }
    return origJson(body);
  };
  return next();
});

// Static storage for uploaded images and videos
app.use(
  '/storage',
  express.static(STORAGE_DIR, {
    maxAge: '7d',
    dotfiles: 'deny',
  })
);

// Rate limiters
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many inquiries submitted. Please try again shortly.' },
});

// Multer temp storage on disk (handles images up to 10MB and videos up to 100MB)
const uploadDir = path.join(os.tmpdir(), 'hk-cms-uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: MAX_VIDEO_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_IMAGE_EXT.has(ext) || ALLOWED_VIDEO_EXT.has(ext)) {
      return cb(null, true);
    }
    return cb(
      new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, SVG, MP4, WebM.')
    );
  },
});

function cleanupTempFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
  }
}

function getClientIp(req) {
  return (
    req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    ''
  );
}

function mapProjectRow(row) {
  if (!row) return null;
  const media = safeJsonParse(row.media_json, []);
  return {
    id: row.id,
    slug: row.slug || row.id,
    section: row.section,
    title: row.title,
    subtitle: row.subtitle || '',
    role: row.role || 'production-designer',
    roleCategory: row.role || 'production-designer',
    category: row.category || '',
    format: row.format || '',
    year: row.year || '',
    description: row.description || '',
    director: row.director || (row.section !== 'commercial' ? row.subtitle : ''),
    imageUrl: row.image_url || '',
    videoUrl: row.video_url || '',
    embedUrl: row.embed_url || '',
    tier: row.tier || 'tier-1',
    videoThumbnailSrc: row.image_url || '',
    videoSrc: row.video_url || '',
    behanceUrl: row.behance_url || 'https://www.behance.net/himanikhandag',
    client: row.section === 'commercial' ? row.subtitle : '',
    media,
    views: Number(row.views || 0),
    likes: Number(row.likes || 0),
    isFeatured: Boolean(row.is_featured),
    status: row.status,
    sortOrder: Number(row.sort_order || 0),
  };
}

function mapPageRow(row, mode = 'published') {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    navLabel: row.nav_label || row.title,
    metaTitle: row.meta_title || '',
    metaDescription: row.meta_description || '',
    ogImage: row.og_image || '',
    canonicalUrl: row.canonical_url || '',
    status: row.status,
    isVisible: Boolean(row.is_visible),
    isSystem: Boolean(row.is_system),
    sortOrder: Number(row.sort_order || 0),
    sections: safeJsonParse(
      mode === 'draft' ? row.draft_sections : row.published_sections,
      []
    ),
    draftSections: safeJsonParse(row.draft_sections, []),
    publishedSections: safeJsonParse(row.published_sections, []),
  };
}

function mapExtraRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    pageSlug: row.page_slug,
    type: row.type,
    title: row.title,
    subtitle: row.subtitle || '',
    body: row.body || '',
    meta: safeJsonParse(row.meta_json, {}),
    isEnabled: Boolean(row.is_enabled),
    status: row.status,
    sortOrder: Number(row.sort_order || 0),
  };
}

// ============================================================================
// SEO: DYNAMIC /sitemap.xml & /robots.txt
// ============================================================================
app.get('/robots.txt', (_req, res) => {
  const seo = getSetting('seoSettings', 'published') || {};
  const baseUrl = (seo.canonicalBaseUrl || `http://127.0.0.1:${PORT}`).replace(/\/+$/, '');
  const content =
    seo.robotsTxt ||
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
  res.type('text/plain').send(content);
});

app.get('/sitemap.xml', (_req, res) => {
  const seo = getSetting('seoSettings', 'published') || {};
  const baseUrl = (seo.canonicalBaseUrl || `http://127.0.0.1:${PORT}`).replace(/\/+$/, '');
  const pages = db
    .prepare(`SELECT slug, is_system FROM pages WHERE status = 'published' AND is_visible = 1 ORDER BY sort_order ASC`)
    .all();

  const urls = pages.map((pg) => {
    const loc = pg.slug === 'home' ? `${baseUrl}/` : `${baseUrl}/${pg.slug}`;
    return `  <url>\n    <loc>${loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${pg.slug === 'home' ? '1.0' : '0.8'}</priority>\n  </url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// ============================================================================
// PUBLIC API
// ============================================================================
app.get('/api/public/site', (req, res) => {
  const wantsPreview = req.query.preview === '1';
  const authUser = wantsPreview ? readUserFromCookie(req) : null;
  const isPreview = Boolean(wantsPreview && authUser);
  const mode = isPreview ? 'draft' : 'published';

  // Explicitly pick non-secret settings (NEVER leak vimeo_secret or cloudinary_settings secrets)
  const siteInfo = getSetting('siteInfo', mode) || {};
  const designSettings = getSetting('designSettings', mode) || {};
  const seoSettings = getSetting('seoSettings', mode) || {};
  const categories = getSetting('categories', mode) || { sections: [], roles: [], customCategories: [] };

  const pagesRows = isPreview
    ? db.prepare('SELECT * FROM pages ORDER BY sort_order ASC, id ASC').all()
    : db
        .prepare(`SELECT * FROM pages WHERE status = 'published' AND is_visible = 1 ORDER BY sort_order ASC, id ASC`)
        .all();

  const projectRows = isPreview
    ? db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, rowid ASC').all()
    : db
        .prepare(`SELECT * FROM projects WHERE status = 'published' ORDER BY sort_order ASC, rowid ASC`)
        .all();

  const extrasRows = isPreview
    ? db.prepare('SELECT * FROM extras ORDER BY sort_order ASC, id ASC').all()
    : db
        .prepare(`SELECT * FROM extras WHERE status = 'published' AND is_enabled = 1 ORDER BY sort_order ASC, id ASC`)
        .all();

  return res.json({
    preview: isPreview,
    siteInfo,
    designSettings,
    seoSettings,
    categories,
    pages: pagesRows.map((p) => mapPageRow(p, mode)),
    projects: projectRows.map(mapProjectRow),
    extras: extrasRows.map(mapExtraRow),
  });
});

app.post('/api/public/projects/:id/view', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('UPDATE projects SET views = views + 1 WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Project not found.' });
  }
  const row = db.prepare('SELECT views, likes FROM projects WHERE id = ?').get(id);
  return res.json({ id, views: row.views, likes: row.likes });
});

app.post('/api/public/projects/:id/like', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('UPDATE projects SET likes = likes + 1 WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Project not found.' });
  }
  const row = db.prepare('SELECT views, likes FROM projects WHERE id = ?').get(id);
  return res.json({ id, views: row.views, likes: row.likes });
});

app.post('/api/public/inquiries', inquiryLimiter, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const projectType = String(req.body?.projectType || req.body?.project_type || 'Commercial').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please provide your name.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!message || message.length < 10) {
    return res.status(400).json({ error: 'Please provide a message of at least 10 characters.' });
  }

  const info = db
    .prepare(
      `INSERT INTO inquiries (name, email, project_type, message, status) VALUES (?, ?, ?, ?, 'new')`
    )
    .run(name, email, projectType, message);

  return res.status(201).json({
    id: Number(info.lastInsertRowid),
    message: 'Inquiry received successfully.',
  });
});

// ============================================================================
// AUTH API
// ============================================================================
app.post('/api/auth/login', loginLimiter, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signSessionToken(user);
  setSessionCookie(res, token);

  logActivity({
    user,
    action: 'auth.login',
    entityType: 'user',
    entityId: user.id,
    details: 'Signed in to admin dashboard',
    ip: getClientIp(req),
  });

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar_url: user.avatar_url || '',
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const user = readUserFromCookie(req);
  if (user) {
    logActivity({
      user,
      action: 'auth.logout',
      entityType: 'user',
      entityId: user.id,
      ip: getClientIp(req),
    });
  }
  clearSessionCookie(res);
  return res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = readUserFromCookie(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }
  return res.json({ user });
});

// ============================================================================
// ADMIN API (Protected by security headers + requireAuth + requireCsrf)
// ============================================================================
const admin = express.Router();
admin.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});
admin.use(requireAuth, requireCsrf);

// --- Admin Root Check ---
admin.get('/', (req, res) => {
  return res.json({
    ok: true,
    user: { id: req.user.id, email: req.user.email, name: req.user.name, role: req.user.role },
  });
});

// --- Overview ---
admin.get('/overview', (_req, res) => {
  const projectsCount = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const publishedProjectsCount = db
    .prepare(`SELECT COUNT(*) as c FROM projects WHERE status = 'published'`)
    .get().c;
  const pagesCount = db.prepare('SELECT COUNT(*) as c FROM pages').get().c;
  const mediaCount = db.prepare('SELECT COUNT(*) as c FROM media').get().c;
  const unreadInquiries = db
    .prepare(`SELECT COUNT(*) as c FROM inquiries WHERE status = 'new'`)
    .get().c;
  const totalInquiries = db.prepare('SELECT COUNT(*) as c FROM inquiries').get().c;
  const engagement = db
    .prepare('SELECT COALESCE(SUM(views), 0) as views, COALESCE(SUM(likes), 0) as likes FROM projects')
    .get();
  const recentLogs = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT 10')
    .all();

  return res.json({
    counts: {
      projects: projectsCount,
      publishedProjects: publishedProjectsCount,
      pages: pagesCount,
      media: mediaCount,
      unreadInquiries,
      totalInquiries,
      totalViews: engagement.views,
      totalLikes: engagement.likes,
    },
    storage: getStorageStats(),
    cloudinary: getPublicCloudinaryStatus(),
    recentLogs,
  });
});

// --- Settings (siteInfo, designSettings, seoSettings, categories) ---
const ALLOWED_PUBLIC_SETTING_KEYS = new Set([
  'siteInfo',
  'designSettings',
  'seoSettings',
  'categories',
]);

admin.get('/settings/:key', (req, res) => {
  const { key } = req.params;
  if (!ALLOWED_PUBLIC_SETTING_KEYS.has(key)) {
    return res.status(404).json({ error: 'Setting not found.' });
  }
  const row = db
    .prepare('SELECT draft_value, published_value, updated_at FROM site_settings WHERE key = ?')
    .get(key);
  return res.json({
    key,
    draft: safeJsonParse(row?.draft_value, {}),
    published: safeJsonParse(row?.published_value, {}),
    updatedAt: row?.updated_at || null,
  });
});

admin.put('/settings/:key', (req, res) => {
  const { key } = req.params;
  if (!ALLOWED_PUBLIC_SETTING_KEYS.has(key)) {
    return res.status(404).json({ error: 'Setting not found.' });
  }
  const { value, publish = false } = req.body || {};
  if (!value || typeof value !== 'object') {
    return res.status(400).json({ error: 'Setting value object is required.' });
  }

  if (publish) {
    upsertSetting(key, { draft: value, published: value });
  } else {
    upsertSetting(key, { draft: value });
  }

  logActivity({
    user: req.user,
    action: publish ? `settings.publish.${key}` : `settings.draft.${key}`,
    entityType: 'setting',
    entityId: key,
    details: publish ? `Published ${key} live` : `Saved draft for ${key}`,
    ip: getClientIp(req),
  });

  const row = db
    .prepare('SELECT draft_value, published_value, updated_at FROM site_settings WHERE key = ?')
    .get(key);
  return res.json({
    key,
    draft: safeJsonParse(row.draft_value, {}),
    published: safeJsonParse(row.published_value, {}),
    updatedAt: row.updated_at,
  });
});

admin.post('/settings/:key/publish', (req, res) => {
  const { key } = req.params;
  if (!ALLOWED_PUBLIC_SETTING_KEYS.has(key)) {
    return res.status(404).json({ error: 'Setting not found.' });
  }
  const draft = getSetting(key, 'draft');
  if (!draft) {
    return res.status(404).json({ error: 'Draft not found.' });
  }
  upsertSetting(key, { draft, published: draft });
  logActivity({
    user: req.user,
    action: `settings.publish.${key}`,
    entityType: 'setting',
    entityId: key,
    details: `Published draft ${key} live`,
    ip: getClientIp(req),
  });
  return res.json({ key, draft, published: draft });
});

// --- Categories CRUD ---
admin.put('/categories/rename', (req, res) => {
  const oldName = String(req.body?.oldName || '').trim();
  const newName = String(req.body?.newName || '').trim();
  if (!oldName || !newName) {
    return res.status(400).json({ error: 'Both oldName and newName are required.' });
  }
  const current = getSetting('categories', 'published') || {
    sections: [],
    roles: [],
    customCategories: [],
  };
  const custom = Array.isArray(current.customCategories) ? current.customCategories : [];
  const nextCustom = Array.from(
    new Set(custom.map((c) => (c === oldName ? newName : c)).concat(custom.includes(oldName) ? [] : [newName]))
  );
  const next = { ...current, customCategories: nextCustom };
  upsertSetting('categories', { draft: next, published: next });
  const result = db
    .prepare('UPDATE projects SET category = ? WHERE category = ?')
    .run(newName, oldName);
  logActivity({
    user: req.user,
    action: 'category.rename',
    entityType: 'category',
    details: `${oldName} → ${newName} (${result.changes} project(s) updated)`,
    ip: getClientIp(req),
  });
  return res.json({ categories: next, updatedProjects: result.changes });
});

admin.delete('/categories/:name', (req, res) => {
  const name = decodeURIComponent(req.params.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Category name required.' });
  const current = getSetting('categories', 'published') || {
    sections: [],
    roles: [],
    customCategories: [],
  };
  const nextCustom = (current.customCategories || []).filter((c) => c !== name);
  const next = { ...current, customCategories: nextCustom };
  upsertSetting('categories', { draft: next, published: next });
  const result = db
    .prepare(`UPDATE projects SET category = '' WHERE category = ?`)
    .run(name);
  logActivity({
    user: req.user,
    action: 'category.delete',
    entityType: 'category',
    details: `Deleted "${name}" (${result.changes} project(s) cleared)`,
    ip: getClientIp(req),
  });
  return res.json({ categories: next, clearedProjects: result.changes });
});

// --- Projects Bulk ---
admin.post('/projects/bulk', (req, res) => {
  const { ids, action, value } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No project IDs selected.' });
  }
  const cleanIds = ids.map(String);
  const placeholders = cleanIds.map(() => '?').join(',');
  let affected = 0;

  if (action === 'publish' || action === 'draft') {
    affected = db
      .prepare(`UPDATE projects SET status = ? WHERE id IN (${placeholders})`)
      .run(action === 'publish' ? 'published' : 'draft', ...cleanIds).changes;
  } else if (action === 'setCategory') {
    affected = db
      .prepare(`UPDATE projects SET category = ? WHERE id IN (${placeholders})`)
      .run(String(value || '').trim(), ...cleanIds).changes;
  } else if (action === 'setSection') {
    affected = db
      .prepare(`UPDATE projects SET section = ? WHERE id IN (${placeholders})`)
      .run(String(value || 'commercial'), ...cleanIds).changes;
  } else if (action === 'setRole') {
    affected = db
      .prepare(`UPDATE projects SET role = ? WHERE id IN (${placeholders})`)
      .run(String(value || 'production-designer'), ...cleanIds).changes;
  } else if (action === 'feature' || action === 'unfeature') {
    affected = db
      .prepare(`UPDATE projects SET is_featured = ? WHERE id IN (${placeholders})`)
      .run(action === 'feature' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'delete') {
    affected = db
      .prepare(`DELETE FROM projects WHERE id IN (${placeholders})`)
      .run(...cleanIds).changes;
  } else {
    return res.status(400).json({ error: `Unsupported bulk action: ${action}` });
  }

  logActivity({
    user: req.user,
    action: `project.bulk_${action}`,
    entityType: 'project',
    details: `${affected} project(s) updated${value ? ` → ${value}` : ''}`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, affected });
});

// --- Projects ---
admin.get('/projects', (req, res) => {
  const { section, category, role, status } = req.query;
  const clauses = [];
  const params = [];
  if (section) {
    clauses.push('section = ?');
    params.push(String(section));
  }
  if (category) {
    clauses.push('category = ?');
    params.push(String(category));
  }
  if (role) {
    clauses.push('role = ?');
    params.push(String(role));
  }
  if (status) {
    clauses.push('status = ?');
    params.push(String(status));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM projects ${where} ORDER BY sort_order ASC, rowid ASC`)
    .all(...params);
  return res.json({ projects: rows.map(mapProjectRow) });
});

admin.post('/projects', (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Project title is required.' });

  const id = String(b.id || `${slugify(title)}-${Date.now().toString(36)}`);
  const slug = slugify(b.slug || title) || id;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM projects').get().m;
  const media = Array.isArray(b.media) ? b.media : [];
  const coverImg =
    b.imageUrl ||
    media.find((m) => m.isCover && m.kind === 'image')?.url ||
    media.find((m) => m.kind === 'image')?.url ||
    '';
  const rawVideoUrl = String(b.videoUrl || media.find((m) => m.kind === 'video')?.url || '').trim();
  let mainVid = rawVideoUrl;
  let safeEmbedUrl = '';

  // Auto-detect if user pasted a YouTube/Vimeo link into the Direct Video URL field
  const rawEmbedInput = String(b.embedUrl || '').trim();
  if (rawEmbedInput) {
    const parsed = parseVideoEmbed(rawEmbedInput);
    if (!parsed?.valid) {
      return res.status(400).json({ error: parsed?.error || 'Invalid video embed URL or code.' });
    }
    safeEmbedUrl = parsed.embedUrl;
  } else if (rawVideoUrl) {
    const autoEmbed = parseVideoEmbed(rawVideoUrl);
    if (autoEmbed?.valid) {
      safeEmbedUrl = autoEmbed.embedUrl;
      mainVid = '';
    }
  }

  const finalCoverImg =
    coverImg || getAutoThumbnail({ imageUrl: '', videoUrl: mainVid, embedUrl: safeEmbedUrl });

  const director = String(b.director || '').trim();
  const tier = b.tier === 'tier-2' ? 'tier-2' : 'tier-1';

  db.prepare(`
    INSERT INTO projects (
      id, slug, section, title, subtitle, role, category, format, year, description,
      director, image_url, video_url, embed_url, tier, behance_url, media_json, is_featured, status, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    slug,
    String(b.section || 'commercial'),
    title,
    String(b.subtitle || b.client || director || ''),
    String(b.role || b.roleCategory || 'production-designer'),
    String(b.category || ''),
    String(b.format || ''),
    String(b.year || new Date().getFullYear()),
    String(b.description || ''),
    director,
    finalCoverImg,
    mainVid,
    safeEmbedUrl,
    tier,
    String(b.behanceUrl || 'https://www.behance.net/himanikhandag'),
    JSON.stringify(media),
    b.isFeatured ? 1 : 0,
    b.status === 'draft' ? 'draft' : 'published',
    Number(b.sortOrder ?? maxOrder + 1)
  );

  const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  logActivity({
    user: req.user,
    action: 'project.create',
    entityType: 'project',
    entityId: id,
    details: title,
    ip: getClientIp(req),
  });
  return res.status(201).json({ project: mapProjectRow(created) });
});

admin.put('/projects/reorder', (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds)) {
    return res.status(400).json({ error: 'orderedIds array required.' });
  }
  const stmt = db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?');
  orderedIds.forEach((id, idx) => stmt.run(idx + 1, String(id)));
  logActivity({
    user: req.user,
    action: 'project.reorder',
    entityType: 'project',
    details: `Reordered ${orderedIds.length} projects`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

admin.put('/projects/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found.' });

  const b = req.body || {};
  const media = Array.isArray(b.media)
    ? b.media
    : safeJsonParse(existing.media_json, []);

  const coverSlide = media.find((m) => m.isCover);
  const nextImageUrl =
    b.imageUrl !== undefined
      ? String(b.imageUrl)
      : coverSlide && coverSlide.kind === 'image'
        ? coverSlide.url
        : existing.image_url;
  const nextVideoUrl =
    b.videoUrl !== undefined
      ? String(b.videoUrl)
      : media.find((m) => m.kind === 'video')?.url ?? existing.video_url;

  let finalVideoUrl = nextVideoUrl;
  let nextEmbedUrl = existing.embed_url || '';
  if (b.embedUrl !== undefined) {
    const rawEmbed = String(b.embedUrl || '').trim();
    if (!rawEmbed) {
      nextEmbedUrl = '';
    } else {
      const parsed = parseVideoEmbed(rawEmbed);
      if (!parsed?.valid) {
        return res.status(400).json({ error: parsed?.error || 'Invalid video embed URL or code.' });
      }
      nextEmbedUrl = parsed.embedUrl;
    }
  } else if (b.videoUrl !== undefined) {
    const autoEmbed = parseVideoEmbed(String(b.videoUrl || '').trim());
    if (autoEmbed?.valid) {
      nextEmbedUrl = autoEmbed.embedUrl;
      finalVideoUrl = '';
    }
  }

  const finalImageUrl =
    nextImageUrl || getAutoThumbnail({ imageUrl: '', videoUrl: finalVideoUrl, embedUrl: nextEmbedUrl });

  db.prepare(`
    UPDATE projects SET
      slug = ?, section = ?, title = ?, subtitle = ?, role = ?, category = ?,
      format = ?, year = ?, description = ?, director = ?, image_url = ?, video_url = ?,
      embed_url = ?, tier = ?, behance_url = ?, media_json = ?, is_featured = ?, status = ?, sort_order = ?
    WHERE id = ?
  `).run(
    b.slug !== undefined ? slugify(b.slug) || existing.slug : existing.slug,
    b.section !== undefined ? String(b.section) : existing.section,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.subtitle !== undefined ? String(b.subtitle) : existing.subtitle,
    b.role !== undefined ? String(b.role) : b.roleCategory !== undefined ? String(b.roleCategory) : existing.role,
    b.category !== undefined ? String(b.category) : existing.category,
    b.format !== undefined ? String(b.format) : existing.format,
    b.year !== undefined ? String(b.year) : existing.year,
    b.description !== undefined ? String(b.description) : existing.description,
    b.director !== undefined ? String(b.director).trim() : existing.director || '',
    finalImageUrl,
    finalVideoUrl,
    nextEmbedUrl,
    b.tier === 'tier-2' ? 'tier-2' : b.tier === 'tier-1' ? 'tier-1' : existing.tier || 'tier-1',
    b.behanceUrl !== undefined ? String(b.behanceUrl) : existing.behance_url,
    JSON.stringify(media),
    b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : existing.is_featured,
    b.status === 'draft' ? 'draft' : b.status === 'published' ? 'published' : existing.status,
    b.sortOrder !== undefined ? Number(b.sortOrder) : existing.sort_order,
    id
  );

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  logActivity({
    user: req.user,
    action: 'project.update',
    entityType: 'project',
    entityId: id,
    details: updated.title,
    ip: getClientIp(req),
  });
  return res.json({ project: mapProjectRow(updated) });
});

admin.delete('/projects/:id', (req, res) => {
  const { id } = req.params;
  const decodedId = decodeURIComponent(id || '');
  const existing = db.prepare('SELECT id, title FROM projects WHERE id = ? OR slug = ?').get(decodedId, decodedId);
  if (!existing) {
    // Still return 404 clearly if genuinely absent
    return res.status(404).json({ error: 'Project not found.' });
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(existing.id);
  logActivity({
    user: req.user,
    action: 'project.delete',
    entityType: 'project',
    entityId: existing.id,
    details: existing.title,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, id: existing.id });
});

// --- Extras Bulk ---
admin.post('/extras/bulk', (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No item IDs selected.' });
  }
  const cleanIds = ids.map(Number).filter(Boolean);
  const placeholders = cleanIds.map(() => '?').join(',');
  let affected = 0;

  if (action === 'publish' || action === 'draft') {
    affected = db
      .prepare(`UPDATE extras SET status = ? WHERE id IN (${placeholders})`)
      .run(action === 'publish' ? 'published' : 'draft', ...cleanIds).changes;
  } else if (action === 'enable' || action === 'disable') {
    affected = db
      .prepare(`UPDATE extras SET is_enabled = ? WHERE id IN (${placeholders})`)
      .run(action === 'enable' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'feature' || action === 'unfeature') {
    affected = db
      .prepare(`UPDATE projects SET is_featured = ? WHERE id IN (${placeholders})`)
      .run(action === 'feature' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'delete') {
    affected = db
      .prepare(`DELETE FROM extras WHERE id IN (${placeholders})`)
      .run(...cleanIds).changes;
  } else {
    return res.status(400).json({ error: `Unsupported bulk action: ${action}` });
  }

  logActivity({
    user: req.user,
    action: `extra.bulk_${action}`,
    entityType: 'extra',
    details: `${affected} extra block(s)`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, affected });
});

// --- Extras (FAQs, Testimonials, Team) ---
admin.get('/extras', (req, res) => {
  const { type } = req.query;
  const rows = type
    ? db.prepare('SELECT * FROM extras WHERE type = ? ORDER BY sort_order ASC, id ASC').all(String(type))
    : db.prepare('SELECT * FROM extras ORDER BY type ASC, sort_order ASC, id ASC').all();
  return res.json({ extras: rows.map(mapExtraRow) });
});

admin.post('/extras', (req, res) => {
  const b = req.body || {};
  const type = ['faq', 'testimonial', 'team'].includes(b.type) ? b.type : 'faq';
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Title is required.' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM extras WHERE type = ?').get(type).m;

  const info = db
    .prepare(
      `INSERT INTO extras (page_slug, type, title, subtitle, body, meta_json, is_enabled, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.pageSlug || 'global'),
      type,
      title,
      String(b.subtitle || ''),
      String(b.body || ''),
      JSON.stringify(b.meta || {}),
      b.isEnabled === false ? 0 : 1,
      b.status === 'draft' ? 'draft' : 'published',
      Number(b.sortOrder ?? maxOrder + 1)
    );

  const created = db.prepare('SELECT * FROM extras WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'extra.create',
    entityType: 'extra',
    entityId: created.id,
    details: `${type}: ${title}`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ extra: mapExtraRow(created) });
});

admin.put('/extras/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM extras WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found.' });
  const b = req.body || {};

  db.prepare(
    `UPDATE extras SET page_slug = ?, type = ?, title = ?, subtitle = ?, body = ?, meta_json = ?, is_enabled = ?, status = ?, sort_order = ?
     WHERE id = ?`
  ).run(
    b.pageSlug !== undefined ? String(b.pageSlug) : existing.page_slug,
    ['faq', 'testimonial', 'team'].includes(b.type) ? b.type : existing.type,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.subtitle !== undefined ? String(b.subtitle) : existing.subtitle,
    b.body !== undefined ? String(b.body) : existing.body,
    b.meta !== undefined ? JSON.stringify(b.meta) : existing.meta_json,
    b.isEnabled !== undefined ? (b.isEnabled ? 1 : 0) : existing.is_enabled,
    b.status === 'draft' ? 'draft' : b.status === 'published' ? 'published' : existing.status,
    b.sortOrder !== undefined ? Number(b.sortOrder) : existing.sort_order,
    id
  );

  const updated = db.prepare('SELECT * FROM extras WHERE id = ?').get(id);
  logActivity({
    user: req.user,
    action: 'extra.update',
    entityType: 'extra',
    entityId: id,
    details: updated.title,
    ip: getClientIp(req),
  });
  return res.json({ extra: mapExtraRow(updated) });
});

admin.delete('/extras/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT title FROM extras WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found.' });
  db.prepare('DELETE FROM extras WHERE id = ?').run(id);
  logActivity({
    user: req.user,
    action: 'extra.delete',
    entityType: 'extra',
    entityId: id,
    details: existing.title,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

// --- Pages Bulk ---
admin.post('/pages/bulk', (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No page IDs selected.' });
  }
  const cleanIds = ids.map(Number).filter(Boolean);
  const placeholders = cleanIds.map(() => '?').join(',');
  let affected = 0;
  let skippedSystem = 0;

  if (action === 'publish') {
    affected = db
      .prepare(`UPDATE pages SET status = 'published', published_sections = draft_sections WHERE id IN (${placeholders})`)
      .run(...cleanIds).changes;
  } else if (action === 'draft') {
    affected = db
      .prepare(`UPDATE pages SET status = 'draft' WHERE id IN (${placeholders})`)
      .run(...cleanIds).changes;
  } else if (action === 'show' || action === 'hide') {
    affected = db
      .prepare(`UPDATE pages SET is_visible = ? WHERE id IN (${placeholders})`)
      .run(action === 'show' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'feature' || action === 'unfeature') {
    affected = db
      .prepare(`UPDATE projects SET is_featured = ? WHERE id IN (${placeholders})`)
      .run(action === 'feature' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'delete') {
    const sysCount = db
      .prepare(`SELECT COUNT(*) as c FROM pages WHERE id IN (${placeholders}) AND is_system = 1`)
      .get(...cleanIds).c;
    skippedSystem = sysCount;
    affected = db
      .prepare(`DELETE FROM pages WHERE id IN (${placeholders}) AND is_system = 0`)
      .run(...cleanIds).changes;
  } else {
    return res.status(400).json({ error: `Unsupported bulk action: ${action}` });
  }

  logActivity({
    user: req.user,
    action: `page.bulk_${action}`,
    entityType: 'page',
    details: `${affected} page(s)${skippedSystem ? ` (${skippedSystem} system skipped)` : ''}`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, affected, skippedSystem });
});

// --- Pages ---
admin.get('/pages', (_req, res) => {
  const rows = db.prepare('SELECT * FROM pages ORDER BY sort_order ASC, id ASC').all();
  return res.json({ pages: rows.map((r) => mapPageRow(r, 'draft')) });
});

admin.post('/pages', (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const slug = slugify(b.slug || title);
  if (!title || !slug) return res.status(400).json({ error: 'Title and valid slug are required.' });
  if (db.prepare('SELECT id FROM pages WHERE slug = ?').get(slug)) {
    return res.status(409).json({ error: `A page with slug "/${slug}" already exists.` });
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM pages').get().m;
  const sectionsJson = JSON.stringify(Array.isArray(b.sections) ? b.sections : []);
  const status = b.status === 'published' ? 'published' : 'draft';

  const info = db
    .prepare(
      `INSERT INTO pages (
        slug, title, nav_label, meta_title, meta_description, og_image, canonical_url,
        status, is_visible, is_system, sort_order, draft_sections, published_sections
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .run(
      slug,
      title,
      String(b.navLabel || title.toUpperCase()),
      String(b.metaTitle || title),
      String(b.metaDescription || ''),
      String(b.ogImage || ''),
      String(b.canonicalUrl || ''),
      status,
      b.isVisible === false ? 0 : 1,
      Number(b.sortOrder ?? maxOrder + 1),
      sectionsJson,
      status === 'published' ? sectionsJson : '[]'
    );

  const created = db.prepare('SELECT * FROM pages WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'page.create',
    entityType: 'page',
    entityId: created.id,
    details: `/${slug}`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ page: mapPageRow(created, 'draft') });
});

admin.put('/pages/reorder', (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds)) {
    return res.status(400).json({ error: 'orderedIds array required.' });
  }
  const stmt = db.prepare('UPDATE pages SET sort_order = ? WHERE id = ?');
  orderedIds.forEach((id, idx) => stmt.run(idx, Number(id)));
  logActivity({
    user: req.user,
    action: 'page.reorder',
    entityType: 'page',
    details: `Reordered ${orderedIds.length} pages`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

admin.put('/pages/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Page not found.' });
  const b = req.body || {};
  const publishNow = Boolean(b.publish);

  const nextSlug = existing.is_system
    ? existing.slug
    : b.slug !== undefined
      ? slugify(b.slug) || existing.slug
      : existing.slug;

  const nextDraftSections =
    b.sections !== undefined
      ? JSON.stringify(Array.isArray(b.sections) ? b.sections : [])
      : existing.draft_sections;
  const nextPublishedSections = publishNow ? nextDraftSections : existing.published_sections;
  const nextStatus = publishNow
    ? 'published'
    : b.status === 'draft' || b.status === 'published'
      ? b.status
      : existing.status;

  db.prepare(
    `UPDATE pages SET
      slug = ?, title = ?, nav_label = ?, meta_title = ?, meta_description = ?,
      og_image = ?, canonical_url = ?, status = ?, is_visible = ?, sort_order = ?,
      draft_sections = ?, published_sections = ?
     WHERE id = ?`
  ).run(
    nextSlug,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.navLabel !== undefined ? String(b.navLabel) : existing.nav_label,
    b.metaTitle !== undefined ? String(b.metaTitle) : existing.meta_title,
    b.metaDescription !== undefined ? String(b.metaDescription) : existing.meta_description,
    b.ogImage !== undefined ? String(b.ogImage) : existing.og_image,
    b.canonicalUrl !== undefined ? String(b.canonicalUrl) : existing.canonical_url,
    nextStatus,
    b.isVisible !== undefined ? (b.isVisible ? 1 : 0) : existing.is_visible,
    b.sortOrder !== undefined ? Number(b.sortOrder) : existing.sort_order,
    nextDraftSections,
    nextPublishedSections,
    id
  );

  const updated = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  logActivity({
    user: req.user,
    action: publishNow ? 'page.publish' : 'page.update',
    entityType: 'page',
    entityId: id,
    details: `/${updated.slug}`,
    ip: getClientIp(req),
  });
  return res.json({ page: mapPageRow(updated, 'draft') });
});

admin.post('/pages/:id/duplicate', (req, res) => {
  const id = Number(req.params.id);
  const src = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  if (!src) return res.status(404).json({ error: 'Page not found.' });
  const newSlug = `${src.slug}-copy-${Date.now().toString(36).slice(-4)}`;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM pages').get().m;

  const info = db
    .prepare(
      `INSERT INTO pages (
        slug, title, nav_label, meta_title, meta_description, og_image, canonical_url,
        status, is_visible, is_system, sort_order, draft_sections, published_sections
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', 0, 0, ?, ?, '[]')`
    )
    .run(
      newSlug,
      `${src.title} (Copy)`,
      `${src.nav_label || src.title} COPY`,
      src.meta_title,
      src.meta_description,
      src.og_image,
      '',
      maxOrder + 1,
      src.draft_sections
    );

  const created = db.prepare('SELECT * FROM pages WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'page.duplicate',
    entityType: 'page',
    entityId: created.id,
    details: `Duplicated from /${src.slug}`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ page: mapPageRow(created, 'draft') });
});

admin.delete('/pages/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Page not found.' });
  if (existing.is_system) {
    return res.status(400).json({ error: 'System pages cannot be deleted. You can hide them instead.' });
  }
  db.prepare('DELETE FROM pages WHERE id = ?').run(id);
  logActivity({
    user: req.user,
    action: 'page.delete',
    entityType: 'page',
    entityId: id,
    details: `/${existing.slug}`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

// --- Media Bulk ---
admin.post('/media/bulk', async (req, res) => {
  const { ids, action, folder, force = false } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No media IDs selected.' });
  }
  const cleanIds = ids.map(Number).filter(Boolean);
  const placeholders = cleanIds.map(() => '?').join(',');

  if (action === 'moveFolder') {
    const target = slugify(folder || 'general') || 'general';
    const affected = db
      .prepare(`UPDATE media SET folder = ? WHERE id IN (${placeholders})`)
      .run(target, ...cleanIds).changes;
    logActivity({
      user: req.user,
      action: 'media.bulk_move',
      entityType: 'media',
      details: `Moved ${affected} file(s) to ${target}`,
      ip: getClientIp(req),
    });
    return res.json({ ok: true, affected });
  }

  if (action === 'delete') {
    const rows = db.prepare(`SELECT * FROM media WHERE id IN (${placeholders})`).all(...cleanIds);
    let deleted = 0;
    const blocked = [];

    for (const item of rows) {
      const refs = findMediaReferences(item.url);
      if (refs.length > 0 && !force) {
        blocked.push({ id: item.id, name: item.original_name, count: refs.length });
        continue;
      }
      if (item.storage_key?.startsWith('cloudinary:')) {
        await deleteCloudinaryVideo(item.storage_key.replace('cloudinary:', ''));
      } else if (item.storage_key?.startsWith('cloudinary-img:')) {
        await deleteCloudinaryImage(item.storage_key.replace('cloudinary-img:', ''));
      } else {
        deleteLocalFileByStorageKey(item.storage_key);
      }
      db.prepare('DELETE FROM media WHERE id = ?').run(item.id);
      deleted += 1;
    }

    logActivity({
      user: req.user,
      action: 'media.bulk_delete',
      entityType: 'media',
      details: `Deleted ${deleted} file(s)${blocked.length ? `, ${blocked.length} skipped (in use)` : ''}`,
      ip: getClientIp(req),
    });
    return res.json({ ok: true, affected: deleted, blocked });
  }

  return res.status(400).json({ error: `Unsupported bulk action: ${action}` });
});

// --- Media Library ---
admin.get('/media', (req, res) => {
  const { folder, kind, q } = req.query;
  const clauses = [];
  const params = [];
  if (folder && folder !== 'all') {
    clauses.push('folder = ?');
    params.push(String(folder));
  }
  if (kind && (kind === 'image' || kind === 'video')) {
    clauses.push('kind = ?');
    params.push(String(kind));
  }
  if (q) {
    clauses.push('(original_name LIKE ? OR alt_text LIKE ? OR caption LIKE ? OR filename LIKE ?)');
    const like = `%${String(q).trim()}%`;
    params.push(like, like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const items = db.prepare(`SELECT * FROM media ${where} ORDER BY id DESC`).all(...params);
  const folders = db
    .prepare('SELECT DISTINCT folder FROM media ORDER BY folder ASC')
    .all()
    .map((r) => r.folder);

  return res.json({
    items: items.map((item) => ({
      ...item,
      references: findMediaReferences(item.url),
    })),
    folders,
    storage: getStorageStats(),
  });
});

admin.post('/media/upload', (req, res) => {
  upload.array('files', 20)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Upload failed.' });
    }
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'No files provided.' });
    }

    const folder = slugify(req.body?.folder || 'general') || 'general';
    const cloudCfg = getCloudinaryConfig();
    const results = [];
    const errors = [];

    for (const file of files) {
      try {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const isImage = ALLOWED_IMAGE_EXT.has(ext);
        const isVideo = ALLOWED_VIDEO_EXT.has(ext);

        if (isImage) {
          if (file.size > MAX_IMAGE_BYTES) {
            throw new Error(`${file.originalname}: image exceeds 10 MB limit.`);
          }
          let saved;
          if (process.env.VERCEL && cloudCfg.mode === 'signed') {
            saved = await uploadImageToCloudinary(file.path, {
              originalName: file.originalname,
              folder,
            });
          } else {
            const buffer = fs.readFileSync(file.path);
            saved = await processAndSaveImage(buffer, file.originalname);
          }
          const info = db
            .prepare(
              `INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, width, height, alt_text, caption, storage_key, url)
               VALUES (?, ?, ?, 'image', ?, ?, ?, ?, ?, '', ?, ?)`
            )
            .run(
              saved.filename,
              file.originalname,
              folder,
              saved.mimeType,
              saved.sizeBytes,
              saved.width,
              saved.height,
              file.originalname.replace(/\.[^/.]+$/, ''),
              saved.storageKey,
              saved.url
            );
          results.push(db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid));
        } else if (isVideo) {
          if (file.size > MAX_VIDEO_BYTES) {
            throw new Error(`${file.originalname}: video exceeds 100 MB limit.`);
          }
          if (!cloudCfg.configured) {
            throw new Error(
              `Cloudinary (${cloudCfg.cloudName}) is required for video uploads. Add API Key + API Secret (or an Unsigned Upload Preset) in Media Library → Cloudinary Settings.`
            );
          }
          const cld = await uploadVideoToCloudinary(file.path, {
            originalName: file.originalname,
            folder: `${cloudCfg.folder || 'himanik-portfolio'}/${folder}`,
          });
          const saved = {
            filename: cld.publicId,
            mimeType: `video/${cld.format || 'mp4'}`,
            sizeBytes: cld.bytes || file.size,
            width: cld.width,
            height: cld.height,
            storageKey: cld.storageKey,
            url: cld.url,
          };

          const info = db
            .prepare(
              `INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, width, height, alt_text, caption, storage_key, url)
               VALUES (?, ?, ?, 'video', ?, ?, ?, ?, ?, '', ?, ?)`
            )
            .run(
              saved.filename,
              file.originalname,
              folder,
              saved.mimeType,
              saved.sizeBytes,
              saved.width,
              saved.height,
              file.originalname.replace(/\.[^/.]+$/, ''),
              saved.storageKey,
              saved.url
            );
          results.push(db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid));
        } else {
          throw new Error(`${file.originalname}: unsupported file format.`);
        }
      } catch (e) {
        errors.push(e.message);
      } finally {
        cleanupTempFile(file.path);
      }
    }

    if (results.length > 0) {
      logActivity({
        user: req.user,
        action: 'media.upload',
        entityType: 'media',
        details: `Uploaded ${results.length} file(s) to ${folder}`,
        ip: getClientIp(req),
      });
    }

    return res.status(results.length > 0 ? 201 : 400).json({
      items: results,
      errors,
      usedCloudinary: Boolean(cloudCfg.configured),
    });
  });
});

admin.post('/media/external', (req, res) => {
  const url = String(req.body?.url || '').trim();
  const kind = req.body?.kind === 'image' ? 'image' : 'video';
  const name = String(req.body?.originalName || req.body?.name || url.split('/').pop() || 'External Media').trim();
  const folder = slugify(req.body?.folder || 'external') || 'external';
  const altText = String(req.body?.altText || name).trim();
  const caption = String(req.body?.caption || '').trim();

  if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
    return res.status(400).json({ error: 'Please enter a valid http(s) URL or root-relative path.' });
  }

  const info = db
    .prepare(
      `INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, alt_text, caption, storage_key, url)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
    )
    .run(
      name,
      name,
      folder,
      kind,
      kind === 'video' ? 'video/mp4' : 'image/webp',
      altText,
      caption,
      `external:${url.slice(0, 80)}`,
      url
    );

  const created = db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'media.external_link',
    entityType: 'media',
    entityId: created.id,
    details: url,
    ip: getClientIp(req),
  });
  return res.status(201).json({ item: created });
});

admin.put('/media/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Media item not found.' });
  const b = req.body || {};

  db.prepare(
    `UPDATE media SET original_name = ?, folder = ?, alt_text = ?, caption = ? WHERE id = ?`
  ).run(
    b.original_name !== undefined ? String(b.original_name).trim() : existing.original_name,
    b.folder !== undefined ? slugify(b.folder) || 'general' : existing.folder,
    b.alt_text !== undefined ? String(b.alt_text) : existing.alt_text,
    b.caption !== undefined ? String(b.caption) : existing.caption,
    id
  );
  const updated = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  return res.json({ item: updated });
});

admin.post('/media/:id/replace', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Media item not found.' });

  upload.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'Replacement file required.' });

    try {
      const ext = path.extname(file.originalname || '').toLowerCase();
      let saved;
      let kind = existing.kind;
      if (ALLOWED_IMAGE_EXT.has(ext)) {
        kind = 'image';
        saved = await processAndSaveImage(fs.readFileSync(file.path), file.originalname);
      } else if (ALLOWED_VIDEO_EXT.has(ext)) {
        kind = 'video';
        const cloudCfg = getCloudinaryConfig();
        if (!cloudCfg.configured) {
          throw new Error(
            `Cloudinary (${cloudCfg.cloudName}) is required for video uploads. Configure API Key + Secret or an Unsigned Upload Preset first.`
          );
        }
        const cld = await uploadVideoToCloudinary(file.path, {
          originalName: file.originalname,
          folder: `${cloudCfg.folder || 'himanik-portfolio'}/${existing.folder}`,
        });
        saved = {
          filename: cld.publicId,
          mimeType: `video/${cld.format || 'mp4'}`,
          sizeBytes: cld.bytes || file.size,
          width: cld.width,
          height: cld.height,
          storageKey: cld.storageKey,
          url: cld.url,
        };
      } else {
        throw new Error('Unsupported replacement file format.');
      }

      const oldUrl = existing.url;
      const updatedRefs = replaceMediaReferences(oldUrl, saved.url);

      if (existing.storage_key?.startsWith('cloudinary:')) {
        await deleteCloudinaryVideo(existing.storage_key.replace('cloudinary:', ''));
      } else {
        deleteLocalFileByStorageKey(existing.storage_key);
      }

      db.prepare(
        `UPDATE media SET filename = ?, original_name = ?, kind = ?, mime_type = ?, size_bytes = ?, width = ?, height = ?, storage_key = ?, url = ?
         WHERE id = ?`
      ).run(
        saved.filename,
        file.originalname,
        kind,
        saved.mimeType,
        saved.sizeBytes,
        saved.width,
        saved.height,
        saved.storageKey,
        saved.url,
        id
      );

      const updated = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
      logActivity({
        user: req.user,
        action: 'media.replace',
        entityType: 'media',
        entityId: id,
        details: `Replaced ${existing.original_name} (${updatedRefs} references updated)`,
        ip: getClientIp(req),
      });
      return res.json({ item: updated, updatedReferences: updatedRefs });
    } catch (e) {
      return res.status(400).json({ error: e.message });
    } finally {
      cleanupTempFile(file.path);
    }
  });
});

admin.delete('/media/:id', async (req, res) => {
  const id = Number(req.params.id);
  const force = req.query.force === '1';
  const existing = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Media item not found.' });

  const refs = findMediaReferences(existing.url);
  if (refs.length > 0 && !force) {
    return res.status(409).json({
      error: `This file is currently used in ${refs.length} place(s). Remove references or confirm forced delete.`,
      references: refs,
    });
  }

  if (existing.storage_key?.startsWith('cloudinary:')) {
    await deleteCloudinaryVideo(existing.storage_key.replace('cloudinary:', ''));
  } else if (existing.storage_key?.startsWith('cloudinary-img:')) {
    await deleteCloudinaryImage(existing.storage_key.replace('cloudinary-img:', ''));
  } else {
    deleteLocalFileByStorageKey(existing.storage_key);
  }

  db.prepare('DELETE FROM media WHERE id = ?').run(id);
  logActivity({
    user: req.user,
    action: 'media.delete',
    entityType: 'media',
    entityId: id,
    details: existing.original_name,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

// --- Cloudinary Direct Signed Upload (bypasses Vercel 4.5 MB body limit) ---
admin.post('/cloudinary/sign', async (req, res) => {
  const cfg = getCloudinaryConfig();
  if (cfg.mode !== 'signed') {
    return res.status(400).json({
      error: `Cloudinary (${cfg.cloudName}) signed credentials are required for direct uploads.`,
    });
  }
  const { v2: cloudinary } = await import('cloudinary');
  const folder = `${cfg.folder || 'himanik-portfolio'}/${slugify(req.body?.folder || 'general') || 'general'}`;
  const resourceType = req.body?.resourceType === 'image' ? 'image' : 'video';
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = { timestamp, folder };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, cfg.apiSecret);
  return res.json({
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    timestamp,
    signature,
    folder,
    resourceType,
    videoQuality: cfg.videoQuality || 'auto:good',
    maxWidth: cfg.maxWidth || 1280,
    autoCompress: cfg.autoCompress !== false,
  });
});

admin.post('/media/register', (req, res) => {
  const b = req.body || {};
  const publicId = String(b.publicId || '').trim();
  const rawUrl = String(b.secureUrl || b.url || '').trim();
  const kind = b.kind === 'image' ? 'image' : 'video';
  const folder = slugify(b.folder || 'general') || 'general';
  const originalName = String(b.originalName || publicId || 'asset').trim();
  const format = String(b.format || (kind === 'image' ? 'webp' : 'mp4')).trim();
  const sizeBytes = Number(b.bytes || 0);
  const width = b.width ? Number(b.width) : null;
  const height = b.height ? Number(b.height) : null;

  if (!publicId || !rawUrl) {
    return res.status(400).json({ error: 'publicId and secureUrl are required.' });
  }

  const cfg = getCloudinaryConfig();
  const optimizedUrl =
    kind === 'video'
      ? `https://res.cloudinary.com/${cfg.cloudName}/video/upload/f_auto,vc_auto,q_${cfg.videoQuality || 'auto:good'},c_limit,w_${cfg.maxWidth || 1280}/${publicId}`
      : `https://res.cloudinary.com/${cfg.cloudName}/image/upload/f_auto,q_auto,c_limit,w_1920/${publicId}`;

  const storageKey = kind === 'video' ? `cloudinary:${publicId}` : `cloudinary-img:${publicId}`;

  const info = db
    .prepare(
      `INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, width, height, alt_text, caption, storage_key, url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
    )
    .run(
      publicId,
      originalName,
      folder,
      kind,
      `${kind}/${format}`,
      sizeBytes,
      width,
      height,
      originalName.replace(/\.[^/.]+$/, ''),
      storageKey,
      optimizedUrl
    );

  const item = db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'media.direct_upload',
    entityType: 'media',
    entityId: item.id,
    details: `${originalName} → Cloudinary (${cfg.cloudName})`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ item });
});

// --- Cloudinary Video Compression & Upload ---
admin.get('/cloudinary/status', (_req, res) => {
  return res.json(getPublicCloudinaryStatus());
});

admin.put('/cloudinary/config', requireRole('admin'), (req, res) => {
  const status = saveCloudinaryConfig(req.body || {});
  logActivity({
    user: req.user,
    action: 'cloudinary.config',
    entityType: 'setting',
    entityId: 'cloudinary_settings',
    details: `Cloud: ${status.cloudName}, Mode: ${status.mode}`,
    ip: getClientIp(req),
  });
  return res.json(status);
});

admin.post('/cloudinary/upload', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'Video file is required.' });
    const folder = slugify(req.body?.folder || 'videos') || 'videos';
    const caption = String(req.body?.caption || '');

    try {
      const cfg = getCloudinaryConfig();
      const cld = await uploadVideoToCloudinary(file.path, {
        originalName: file.originalname,
        folder: `${cfg.folder || 'himanik-portfolio/videos'}/${folder}`,
      });

      const info = db
        .prepare(
          `INSERT INTO media (filename, original_name, folder, kind, mime_type, size_bytes, width, height, alt_text, caption, storage_key, url)
           VALUES (?, ?, ?, 'video', ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          cld.publicId,
          file.originalname,
          folder,
          `video/${cld.format || 'mp4'}`,
          cld.bytes || file.size,
          cld.width,
          cld.height,
          file.originalname.replace(/\.[^/.]+$/, ''),
          caption,
          cld.storageKey,
          cld.url
        );

      const item = db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
      logActivity({
        user: req.user,
        action: 'cloudinary.upload',
        entityType: 'media',
        entityId: item.id,
        details: `Uploaded compressed video ${file.originalname} to Cloudinary (${cld.cloudName})`,
        ip: getClientIp(req),
      });
      return res.status(201).json({ item, cloudinary: cld });
    } catch (e) {
      return res.status(400).json({ error: e.message });
    } finally {
      cleanupTempFile(file.path);
    }
  });
});

// --- Inquiries Bulk ---
admin.post('/inquiries/bulk', (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No inquiry IDs selected.' });
  }
  const cleanIds = ids.map(Number).filter(Boolean);
  const placeholders = cleanIds.map(() => '?').join(',');
  let affected = 0;

  if (action === 'resolve' || action === 'reopen') {
    affected = db
      .prepare(`UPDATE inquiries SET status = ? WHERE id IN (${placeholders})`)
      .run(action === 'resolve' ? 'resolved' : 'new', ...cleanIds).changes;
  } else if (action === 'feature' || action === 'unfeature') {
    affected = db
      .prepare(`UPDATE projects SET is_featured = ? WHERE id IN (${placeholders})`)
      .run(action === 'feature' ? 1 : 0, ...cleanIds).changes;
  } else if (action === 'delete') {
    affected = db
      .prepare(`DELETE FROM inquiries WHERE id IN (${placeholders})`)
      .run(...cleanIds).changes;
  } else {
    return res.status(400).json({ error: `Unsupported bulk action: ${action}` });
  }

  logActivity({
    user: req.user,
    action: `inquiry.bulk_${action}`,
    entityType: 'inquiry',
    details: `${affected} inquiry(ies)`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, affected });
});

// --- Inquiries ---
admin.get('/inquiries', (req, res) => {
  const { status } = req.query;
  const rows = status && ['new', 'resolved'].includes(String(status))
    ? db.prepare('SELECT * FROM inquiries WHERE status = ? ORDER BY created_at DESC, id DESC').all(String(status))
    : db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC, id DESC').all();
  return res.json({ inquiries: rows });
});

admin.post('/inquiries', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const projectType = String(req.body?.project_type || req.body?.projectType || 'Commercial').trim();
  const message = String(req.body?.message || '').trim();
  const status = req.body?.status === 'resolved' ? 'resolved' : 'new';

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const info = db
    .prepare(
      `INSERT INTO inquiries (name, email, project_type, message, status) VALUES (?, ?, ?, ?, ?)`
    )
    .run(name, email, projectType, message, status);
  const created = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(info.lastInsertRowid);
  logActivity({
    user: req.user,
    action: 'inquiry.create',
    entityType: 'inquiry',
    entityId: created.id,
    details: `${name} (${projectType})`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ inquiry: created });
});

admin.put('/inquiries/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });
  const b = req.body || {};

  const nextName = b.name !== undefined ? String(b.name).trim() : existing.name;
  const nextEmail = b.email !== undefined ? String(b.email).trim() : existing.email;
  const nextType =
    b.project_type !== undefined
      ? String(b.project_type).trim()
      : b.projectType !== undefined
        ? String(b.projectType).trim()
        : existing.project_type;
  const nextMessage = b.message !== undefined ? String(b.message).trim() : existing.message;
  const nextStatus =
    b.status === 'resolved' ? 'resolved' : b.status === 'new' ? 'new' : existing.status;

  db.prepare(
    `UPDATE inquiries SET name = ?, email = ?, project_type = ?, message = ?, status = ? WHERE id = ?`
  ).run(nextName, nextEmail, nextType, nextMessage, nextStatus, id);

  const updated = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id);
  logActivity({
    user: req.user,
    action: 'inquiry.update',
    entityType: 'inquiry',
    entityId: id,
    details: `${nextName} (${nextStatus})`,
    ip: getClientIp(req),
  });
  return res.json({ ok: true, inquiry: updated, id, status: nextStatus });
});

admin.delete('/inquiries/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
  logActivity({
    user: req.user,
    action: 'inquiry.delete',
    entityType: 'inquiry',
    entityId: id,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

// --- Profile & RBAC Users ---
admin.put('/profile', (req, res) => {
  const name = String(req.body?.name || req.user.name).trim();
  const avatarUrl = String(req.body?.avatar_url ?? req.user.avatar_url ?? '').trim();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword) {
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!verifyPassword(currentPassword, row.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    db.prepare(
      `UPDATE users SET name = ?, avatar_url = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(name, avatarUrl, hashPassword(newPassword), req.user.id);
  } else {
    db.prepare(
      `UPDATE users SET name = ?, avatar_url = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(name, avatarUrl, req.user.id);
  }

  const updated = db
    .prepare('SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users WHERE id = ?')
    .get(req.user.id);

  logActivity({
    user: req.user,
    action: newPassword ? 'profile.password_change' : 'profile.update',
    entityType: 'user',
    entityId: req.user.id,
    ip: getClientIp(req),
  });
  return res.json({ user: updated });
});

admin.get('/users', requireRole('admin'), (_req, res) => {
  const users = db
    .prepare('SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users ORDER BY id ASC')
    .all();
  return res.json({ users });
});

admin.post('/users', requireRole('admin'), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');
  const role = req.body?.role === 'admin' ? 'admin' : 'editor';

  if (!email || !name || password.length < 8) {
    return res.status(400).json({
      error: 'Valid email, name, and password (min 8 chars) are required.',
    });
  }
  if (db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email)) {
    return res.status(409).json({ error: 'A user with this email already exists.' });
  }

  const info = db
    .prepare(`INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)`)
    .run(email, name, hashPassword(password), role);

  const created = db
    .prepare('SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users WHERE id = ?')
    .get(info.lastInsertRowid);

  logActivity({
    user: req.user,
    action: 'user.create',
    entityType: 'user',
    entityId: created.id,
    details: `${email} (${role})`,
    ip: getClientIp(req),
  });
  return res.status(201).json({ user: created });
});

admin.put('/users/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'User not found.' });

  const b = req.body || {};
  const nextEmail = b.email !== undefined ? String(b.email).trim().toLowerCase() : existing.email;
  const nextName = b.name !== undefined ? String(b.name).trim() : existing.name;
  const nextRole = b.role === 'admin' ? 'admin' : b.role === 'editor' ? 'editor' : existing.role;
  const newPassword = String(b.password || '');

  if (!nextEmail || !nextName) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  const conflict = db
    .prepare('SELECT id FROM users WHERE lower(email) = ? AND id != ?')
    .get(nextEmail, id);
  if (conflict) {
    return res.status(409).json({ error: 'Another user already uses this email.' });
  }

  if (newPassword) {
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    db.prepare(
      `UPDATE users SET email = ?, name = ?, role = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextEmail, nextName, nextRole, hashPassword(newPassword), id);
  } else {
    db.prepare(
      `UPDATE users SET email = ?, name = ?, role = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextEmail, nextName, nextRole, id);
  }

  const updated = db
    .prepare('SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users WHERE id = ?')
    .get(id);
  logActivity({
    user: req.user,
    action: 'user.update',
    entityType: 'user',
    entityId: id,
    details: `${nextEmail} (${nextRole})${newPassword ? ' + password reset' : ''}`,
    ip: getClientIp(req),
  });
  return res.json({ user: updated });
});

admin.delete('/users/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }
  const existing = db.prepare('SELECT email FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'User not found.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logActivity({
    user: req.user,
    action: 'user.delete',
    entityType: 'user',
    entityId: id,
    details: existing.email,
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

// --- Audit Logs ---
admin.get('/logs', (req, res) => {
  const q = String(req.query?.q || '').trim();
  const limit = Math.min(Number(req.query?.limit || 100), 250);
  const rows = q
    ? db
        .prepare(
          `SELECT * FROM activity_logs
           WHERE user_email LIKE ? OR action LIKE ? OR entity_type LIKE ? OR details LIKE ?
           ORDER BY created_at DESC, id DESC LIMIT ?`
        )
        .all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, limit)
    : db
        .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT ?')
        .all(limit);
  return res.json({ logs: rows });
});

admin.post('/logs/bulk', requireRole('admin'), (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No log IDs selected.' });
  }
  const cleanIds = ids.map(Number).filter(Boolean);
  const placeholders = cleanIds.map(() => '?').join(',');
  const affected = db
    .prepare(`DELETE FROM activity_logs WHERE id IN (${placeholders})`)
    .run(...cleanIds).changes;
  return res.json({ ok: true, affected });
});

admin.delete('/logs/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM activity_logs WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Log entry not found.' });
  return res.json({ ok: true });
});

admin.delete('/logs', requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM activity_logs').run();
  logActivity({
    user: req.user,
    action: 'logs.clear',
    entityType: 'system',
    details: 'Cleared previous audit logs',
    ip: getClientIp(req),
  });
  return res.json({ ok: true });
});

app.use('/api/admin', admin);

export { app };
export default app;

// ============================================================================
// FRONTEND: VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD)
// ============================================================================
async function start() {
  if (IS_DEV) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/storage/')) {
          return next();
        }
        return res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.use((_req, res) => {
        res.status(503).send('Frontend build not found. Run "npm run build" first.');
      });
    }
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(
      `\n  Himani Khandagale CMS running (${IS_DEV ? 'DEV + Vite HMR' : 'PROD'})\n` +
        `  • Website:   http://127.0.0.1:${PORT}\n` +
        `  • Admin CMS: http://127.0.0.1:${PORT}/admin\n` +
        `  • Sitemap:   http://127.0.0.1:${PORT}/sitemap.xml\n` +
        `  • Cloudinary: nciz3do6 (${getPublicCloudinaryStatus().mode})\n`
    );
  });
}

if (!process.env.VERCEL) {
  start().catch((err) => {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}
