import fs from 'node:fs';
import { v2 as cloudinary } from 'cloudinary';
import { DB_PATH, db, reopenDb, initSchema } from './db.js';
import { getCloudinaryConfig } from './cloudinary.js';

const DB_PUBLIC_ID = 'himanik-portfolio/db/cms.sqlite';
let syncedOnBoot = false;
let syncInFlight = null;
let lastKnownVersion = 0;

function configureSdk() {
  const cfg = getCloudinaryConfig();
  if (cfg.mode !== 'signed') return null;
  cloudinary.config({
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: cfg.apiSecret,
    secure: true,
  });
  return cfg;
}

export async function pullDatabaseFromCloudinary() {
  if (syncedOnBoot) return false;
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const cfg = configureSdk();
    if (!cfg) {
      syncedOnBoot = true;
      return false;
    }
    try {
      const resource = await cloudinary.api.resource(DB_PUBLIC_ID, {
        resource_type: 'raw',
      });
      if (!resource?.secure_url) {
        syncedOnBoot = true;
        return false;
      }
      const cacheBustUrl = `${resource.secure_url}?t=${Date.now()}`;
      const res = await fetch(cacheBustUrl);
      if (!res.ok) {
        syncedOnBoot = true;
        return false;
      }
      const arrayBuf = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      if (buf.length < 4096) {
        syncedOnBoot = true;
        return false;
      }

      // Close WAL safely by writing snapshot bytes
      fs.writeFileSync(DB_PATH, buf);
      // Remove stale WAL/SHM if present
      for (const ext of ['-wal', '-shm']) {
        const p = `${DB_PATH}${ext}`;
        if (fs.existsSync(p)) {
          try {
            fs.unlinkSync(p);
          } catch {
            // ignore
          }
        }
      }
      initSchema();
      console.log(`[CloudinaryDB] Restored cms.sqlite (${buf.length} bytes) from Cloudinary.`);
      syncedOnBoot = true;
      return true;
    } catch (err) {
      // 404 simply means no snapshot has been uploaded yet
      if (err?.error?.http_code !== 404 && err?.http_code !== 404) {
        console.warn('[CloudinaryDB] Pull skipped:', err?.message || err);
      }
      syncedOnBoot = true;
      return false;
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export async function pullLatestIfStale() {
  const cfg = configureSdk();
  if (!cfg) return false;
  try {
    const resource = await cloudinary.api.resource(DB_PUBLIC_ID, {
      resource_type: 'raw',
    });
    if (!resource?.secure_url) return false;
    const remoteVersion = Number(resource.version || 0);
    if (remoteVersion && remoteVersion === lastKnownVersion) {
      return false;
    }
    const cacheBustUrl = `${resource.secure_url}?t=${Date.now()}`;
    const res = await fetch(cacheBustUrl);
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 4096) return false;

    for (const ext of ['-wal', '-shm']) {
      const p = `${DB_PATH}${ext}`;
      if (fs.existsSync(p)) {
        try {
          fs.unlinkSync(p);
        } catch {
          // ignore
        }
      }
    }
    fs.writeFileSync(DB_PATH, buf);
    reopenDb();
    lastKnownVersion = remoteVersion;
    return true;
  } catch {
    return false;
  }
}

export async function pushDatabaseToCloudinary() {
  const cfg = configureSdk();
  if (!cfg) return false;
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    if (!fs.existsSync(DB_PATH)) return false;
    const result = await cloudinary.uploader.upload(DB_PATH, {
      resource_type: 'raw',
      public_id: DB_PUBLIC_ID,
      overwrite: true,
      invalidate: true,
      type: 'upload',
    });
    if (result?.version) lastKnownVersion = Number(result.version);
    return true;
  } catch (err) {
    console.warn('[CloudinaryDB] Push failed:', err?.message || err);
    return false;
  }
}

export async function uploadImageToCloudinary(filePath, { originalName = '', folder = 'images' } = {}) {
  const cfg = configureSdk();
  if (!cfg) {
    throw new Error(
      'Cloudinary signed credentials (API Key + API Secret) are required to upload images.'
    );
  }
  const cleanName = originalName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  const result = await cloudinary.uploader.upload(filePath, {
    resource_type: 'image',
    folder: `himanik-portfolio/${folder}`,
    public_id: cleanName ? `${cleanName}-${Date.now()}` : `img-${Date.now()}`,
    overwrite: false,
    unique_filename: true,
  });

  const optimizedUrl = `https://res.cloudinary.com/${cfg.cloudName}/image/upload/f_auto,q_auto,c_limit,w_1920/${result.public_id}`;

  return {
    filename: result.public_id,
    mimeType: `image/${result.format || 'webp'}`,
    sizeBytes: result.bytes || 0,
    width: result.width || null,
    height: result.height || null,
    storageKey: `cloudinary-img:${result.public_id}`,
    url: optimizedUrl,
  };
}

export async function deleteCloudinaryImage(publicId) {
  const cfg = configureSdk();
  if (!cfg || !publicId) return false;
  try {
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return res?.result === 'ok';
  } catch {
    return false;
  }
}
