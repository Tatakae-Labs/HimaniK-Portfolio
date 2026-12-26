import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { IMAGES_DIR, db } from './db.js';

export const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);
export const ALLOWED_VIDEO_EXT = new Set(['.mp4', '.webm']);
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export function sanitizeBaseName(name = 'file') {
  return String(name)
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'asset';
}

export function sanitizeSvgContent(svgText) {
  return String(svgText)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<script[\s\S]*?\/>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

export async function processAndSaveImage(buffer, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const base = sanitizeBaseName(originalName);
  const stamp = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

  if (ext === '.svg') {
    const filename = `${base}-${stamp}.svg`;
    const destPath = path.join(IMAGES_DIR, filename);
    const cleaned = sanitizeSvgContent(buffer.toString('utf8'));
    fs.writeFileSync(destPath, cleaned, 'utf8');
    const stat = fs.statSync(destPath);
    return {
      filename,
      mimeType: 'image/svg+xml',
      sizeBytes: stat.size,
      width: null,
      height: null,
      storageKey: `images/${filename}`,
      url: `/storage/images/${filename}`,
    };
  }

  const filename = `${base}-${stamp}.webp`;
  const destPath = path.join(IMAGES_DIR, filename);
  const image = sharp(buffer).rotate();
  const info = await image
    .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(destPath);

  return {
    filename,
    mimeType: 'image/webp',
    sizeBytes: info.size,
    width: info.width || null,
    height: info.height || null,
    storageKey: `images/${filename}`,
    url: `/storage/images/${filename}`,
  };
}

export function findMediaReferences(url) {
  if (!url) return [];
  const refs = [];

  const projects = db
    .prepare('SELECT id, title, image_url, video_url, media_json FROM projects')
    .all();
  for (const p of projects) {
    if (
      p.image_url === url ||
      p.video_url === url ||
      (p.media_json && p.media_json.includes(url))
    ) {
      refs.push({ type: 'project', id: p.id, label: p.title });
    }
  }

  const pages = db
    .prepare('SELECT id, title, slug, og_image, draft_sections, published_sections FROM pages')
    .all();
  for (const pg of pages) {
    if (
      pg.og_image === url ||
      (pg.draft_sections && pg.draft_sections.includes(url)) ||
      (pg.published_sections && pg.published_sections.includes(url))
    ) {
      refs.push({ type: 'page', id: pg.id, label: pg.title || pg.slug });
    }
  }

  const settings = db
    .prepare('SELECT key, draft_value, published_value FROM site_settings')
    .all();
  for (const s of settings) {
    if (
      (s.draft_value && s.draft_value.includes(url)) ||
      (s.published_value && s.published_value.includes(url))
    ) {
      refs.push({ type: 'setting', id: s.key, label: s.key });
    }
  }

  const extras = db.prepare('SELECT id, title, meta_json FROM extras').all();
  for (const ex of extras) {
    if (ex.meta_json && ex.meta_json.includes(url)) {
      refs.push({ type: 'extra', id: ex.id, label: ex.title });
    }
  }

  return refs;
}

export function replaceMediaReferences(oldUrl, newUrl) {
  if (!oldUrl || !newUrl || oldUrl === newUrl) return 0;
  let updated = 0;

  const projects = db
    .prepare('SELECT id, image_url, video_url, media_json FROM projects')
    .all();
  const updateProject = db.prepare(
    'UPDATE projects SET image_url = ?, video_url = ?, media_json = ? WHERE id = ?'
  );
  for (const p of projects) {
    const nextImg = p.image_url === oldUrl ? newUrl : p.image_url;
    const nextVid = p.video_url === oldUrl ? newUrl : p.video_url;
    const nextMedia = p.media_json ? p.media_json.split(oldUrl).join(newUrl) : p.media_json;
    if (nextImg !== p.image_url || nextVid !== p.video_url || nextMedia !== p.media_json) {
      updateProject.run(nextImg, nextVid, nextMedia, p.id);
      updated += 1;
    }
  }

  const pages = db
    .prepare('SELECT id, og_image, draft_sections, published_sections FROM pages')
    .all();
  const updatePage = db.prepare(
    'UPDATE pages SET og_image = ?, draft_sections = ?, published_sections = ? WHERE id = ?'
  );
  for (const pg of pages) {
    const nextOg = pg.og_image === oldUrl ? newUrl : pg.og_image;
    const nextDraft = pg.draft_sections ? pg.draft_sections.split(oldUrl).join(newUrl) : pg.draft_sections;
    const nextPub = pg.published_sections ? pg.published_sections.split(oldUrl).join(newUrl) : pg.published_sections;
    if (nextOg !== pg.og_image || nextDraft !== pg.draft_sections || nextPub !== pg.published_sections) {
      updatePage.run(nextOg, nextDraft, nextPub, pg.id);
      updated += 1;
    }
  }

  const settings = db
    .prepare('SELECT key, draft_value, published_value FROM site_settings')
    .all();
  const updateSetting = db.prepare(
    `UPDATE site_settings SET draft_value = ?, published_value = ?, updated_at = datetime('now') WHERE key = ?`
  );
  for (const s of settings) {
    const nextDraft = s.draft_value ? s.draft_value.split(oldUrl).join(newUrl) : s.draft_value;
    const nextPub = s.published_value ? s.published_value.split(oldUrl).join(newUrl) : s.published_value;
    if (nextDraft !== s.draft_value || nextPub !== s.published_value) {
      updateSetting.run(nextDraft, nextPub, s.key);
      updated += 1;
    }
  }

  return updated;
}

export function deleteLocalFileByStorageKey(storageKey) {
  if (!storageKey || storageKey.startsWith('external:') || storageKey.startsWith('cloudinary:') || storageKey.startsWith('vimeo:')) {
    return;
  }
  const fullPath = path.join(path.dirname(IMAGES_DIR), storageKey);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore
    }
  }
}
