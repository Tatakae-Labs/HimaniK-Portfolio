import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_DIR = __dirname;
export const ROOT_DIR = path.resolve(__dirname, '..');
const IS_VERCEL = Boolean(process.env.VERCEL);
export const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'hk-cms', 'data')
  : path.join(SERVER_DIR, 'data');
export const STORAGE_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'hk-cms', 'storage')
  : path.join(SERVER_DIR, 'storage');
export const IMAGES_DIR = path.join(STORAGE_DIR, 'images');
export const VIDEOS_DIR = path.join(STORAGE_DIR, 'videos');
export const DB_PATH = path.join(DATA_DIR, 'cms.sqlite');

export function ensureDirectories() {
  for (const dir of [DATA_DIR, STORAGE_DIR, IMAGES_DIR, VIDEOS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

ensureDirectories();

export let db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

export function reopenDb() {
  try {
    db.close();
  } catch {
    // ignore close errors
  }
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  initSchema();
  return db;
}

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
      avatar_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      draft_value TEXT NOT NULL DEFAULT '{}',
      published_value TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      nav_label TEXT NOT NULL DEFAULT '',
      meta_title TEXT DEFAULT '',
      meta_description TEXT DEFAULT '',
      og_image TEXT DEFAULT '',
      canonical_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
      is_visible INTEGER NOT NULL DEFAULT 1,
      is_system INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      draft_sections TEXT NOT NULL DEFAULT '[]',
      published_sections TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      slug TEXT DEFAULT '',
      section TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'production-designer',
      category TEXT DEFAULT '',
      format TEXT DEFAULT '',
      year TEXT DEFAULT '',
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      video_url TEXT DEFAULT '',
      behance_url TEXT DEFAULT '',
      media_json TEXT NOT NULL DEFAULT '[]',
      views INTEGER NOT NULL DEFAULT 0,
      likes INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS extras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_slug TEXT NOT NULL DEFAULT 'global',
      type TEXT NOT NULL CHECK (type IN ('faq', 'testimonial', 'team')),
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      body TEXT DEFAULT '',
      meta_json TEXT NOT NULL DEFAULT '{}',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      folder TEXT NOT NULL DEFAULT 'general',
      kind TEXT NOT NULL CHECK (kind IN ('image', 'video')),
      mime_type TEXT NOT NULL DEFAULT '',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      width INTEGER DEFAULT NULL,
      height INTEGER DEFAULT NULL,
      alt_text TEXT DEFAULT '',
      caption TEXT DEFAULT '',
      storage_key TEXT NOT NULL,
      url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      project_type TEXT NOT NULL DEFAULT 'Commercial',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT DEFAULT '',
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_projects_section_sort ON projects(section, sort_order);
    CREATE INDEX IF NOT EXISTS idx_pages_sort ON pages(sort_order);
    CREATE INDEX IF NOT EXISTS idx_extras_type_sort ON extras(type, sort_order);
    CREATE INDEX IF NOT EXISTS idx_media_folder_kind ON media(folder, kind);
    CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_logs_created ON activity_logs(created_at DESC);
  `);

  // Safe migrations for existing SQLite databases
  const migrations = [
    'ALTER TABLE projects ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE projects ADD COLUMN director TEXT DEFAULT '';",
    "ALTER TABLE projects ADD COLUMN embed_url TEXT DEFAULT '';",
    "ALTER TABLE projects ADD COLUMN tier TEXT DEFAULT 'tier-1';",
  ];
  for (const sql of migrations) {
    try {
      db.exec(sql);
    } catch {
      // column already exists
    }
  }
  const featuredCount = db.prepare('SELECT COUNT(*) as c FROM projects WHERE is_featured = 1').get().c;
  if (featuredCount === 0) {
    db.exec(`UPDATE projects SET is_featured = 1 WHERE role = 'production-designer';`);
  }

  // Ensure newer system page defaults & updated stat labels on existing persisted DBs
  try {
    const pagesCount = db.prepare('SELECT COUNT(*) as c FROM pages').get().c;
    if (pagesCount > 0) {
      const featuresRow = db.prepare('SELECT slug FROM pages WHERE slug = ?').get('features');
      if (!featuresRow) {
        const featSections = JSON.stringify([
          {
            id: 'feat-header',
            type: 'header',
            heading: 'FEATURES',
            body: 'Curated Production Designer (PD) and Set Decorator showcase.',
          },
        ]);
        db.prepare(`
          INSERT INTO pages (
            slug, title, nav_label, meta_title, meta_description, og_image, canonical_url,
            status, is_visible, is_system, sort_order, draft_sections, published_sections
          ) VALUES (?, ?, ?, ?, ?, '', '', 'published', 1, 1, 3, ?, ?)
        `).run(
          'features',
          'Features',
          'FEATURES',
          'Features — Himani Khandagale',
          'Selected Production Designer (PD) and Set Decorator feature works.',
          featSections,
          featSections
        );
      }

      db.prepare(`
        UPDATE pages
        SET nav_label = 'CONTACT US', title = 'Contact Us', sort_order = 4
        WHERE slug = 'contact' AND UPPER(TRIM(nav_label)) = 'CONTACT'
      `).run();
    }

    const siteRow = db
      .prepare('SELECT draft_value, published_value FROM site_settings WHERE key = ?')
      .get('siteInfo');
    if (siteRow) {
      const patchSiteInfo = (raw) => {
        try {
          const obj = JSON.parse(raw);
          if (!obj || typeof obj !== 'object') return { changed: false, json: raw };
          let changed = false;
          if (Array.isArray(obj.stats)) {
            obj.stats = obj.stats.map((s) => {
              if (!s) return s;
              const label = String(s.label || '');
              const val = String(s.value || '');
              if (val === '2018' || /industry journey|bombay/i.test(label)) {
                changed = true;
                return { value: '8 Years', label: 'Years of Experience' };
              }
              if (
                label === 'Films, Movies & Web Series' ||
                label === 'Films & Web Series' ||
                val === '7–8' ||
                val === '7-8'
              ) {
                changed = true;
                return { value: '10', label: 'Films and Series' };
              }
              return s;
            });
          }
          if (obj.location && /mumbai/i.test(obj.location)) {
            obj.location = 'Nagpur, India';
            changed = true;
          }
          const targetBio = [
            'I’m Himani Khandagale, a Mumbai-based Production Designer and an architect from Nagpur, with a passion for visual storytelling and creating distinctive spaces.',
            'My journey in the film and advertising industry began in Bombay in 2018, starting with set design and evolving into set decoration. Over the years, I’ve worked on 100+ commercials and 10 films and web series, gaining experience across diverse formats and visual styles.',
            'With a strong foundation in architecture, art direction and spatial design, I bring together creative vision, aesthetics and execution. Over the past 2 years, I’ve been independently taking on projects as a Production Designer, transforming concepts into thoughtfully crafted visual worlds.',
          ];
          if (JSON.stringify(obj.bioParagraphs) !== JSON.stringify(targetBio)) {
            obj.bioParagraphs = targetBio;
            changed = true;
          }
          return { changed, json: changed ? JSON.stringify(obj) : raw };
        } catch {
          return { changed: false, json: raw };
        }
      };

      const d = patchSiteInfo(siteRow.draft_value);
      const p = patchSiteInfo(siteRow.published_value);
      if (d.changed || p.changed) {
        db.prepare(`
          UPDATE site_settings
          SET draft_value = ?, published_value = ?, updated_at = ?
          WHERE key = 'siteInfo'
        `).run(d.json, p.json, new Date().toISOString());
      }
    }
  } catch {
    // ignore migration error if tables are not yet populated
  }
}

initSchema();

export function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function slugify(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getSetting(key, mode = 'published') {
  const row = db
    .prepare('SELECT draft_value, published_value FROM site_settings WHERE key = ?')
    .get(key);
  if (!row) return null;
  return safeJsonParse(mode === 'draft' ? row.draft_value : row.published_value, null);
}

export function upsertSetting(key, { draft, published }) {
  const existing = db
    .prepare('SELECT key, draft_value, published_value FROM site_settings WHERE key = ?')
    .get(key);

  const nextDraft =
    draft !== undefined
      ? JSON.stringify(draft)
      : existing
        ? existing.draft_value
        : JSON.stringify(published ?? {});
  const nextPublished =
    published !== undefined
      ? JSON.stringify(published)
      : existing
        ? existing.published_value
        : nextDraft;

  if (existing) {
    db.prepare(
      `UPDATE site_settings
       SET draft_value = ?, published_value = ?, updated_at = datetime('now')
       WHERE key = ?`
    ).run(nextDraft, nextPublished, key);
  } else {
    db.prepare(
      `INSERT INTO site_settings (key, draft_value, published_value, updated_at)
       VALUES (?, ?, ?, datetime('now'))`
    ).run(key, nextDraft, nextPublished);
  }
}

export function logActivity({ user, action, entityType = '', entityId = '', details = '', ip = '' }) {
  try {
    const detailStr = typeof details === 'string' ? details : JSON.stringify(details);
    db.prepare(
      `INSERT INTO activity_logs (user_id, user_email, action, entity_type, entity_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      user?.id ?? null,
      user?.email ?? 'system',
      action,
      entityType,
      String(entityId ?? ''),
      detailStr,
      ip
    );
  } catch (err) {
    console.error('[AuditLog] Failed to record activity:', err.message);
  }
}

export function getDirectorySizeBytes(dirPath) {
  let total = 0;
  if (!fs.existsSync(dirPath)) return 0;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += getDirectorySizeBytes(full);
    } else if (entry.isFile()) {
      try {
        total += fs.statSync(full).size;
      } catch {
        // ignore transient errors
      }
    }
  }
  return total;
}

export function getStorageStats() {
  const imagesBytes = getDirectorySizeBytes(IMAGES_DIR);
  const videosBytes = getDirectorySizeBytes(VIDEOS_DIR);
  const dbBytes = fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0;
  const totalBytes = imagesBytes + videosBytes;
  return {
    imagesBytes,
    videosBytes,
    dbBytes,
    totalBytes,
    totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    imagesMB: Number((imagesBytes / (1024 * 1024)).toFixed(2)),
    videosMB: Number((videosBytes / (1024 * 1024)).toFixed(2)),
  };
}
