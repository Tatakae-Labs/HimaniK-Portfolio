import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';

const DB_PUBLIC_ID = 'himanik-portfolio/db/cms.sqlite';

async function hydrateDbFromCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'nciz3do6';
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiKey || !apiSecret) return;

  const dataDir = path.join(os.tmpdir(), 'hk-cms', 'data');
  const dbPath = path.join(dataDir, 'cms.sqlite');
  fs.mkdirSync(dataDir, { recursive: true });

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  try {
    const resource = await cloudinary.api.resource(DB_PUBLIC_ID, {
      resource_type: 'raw',
    });
    if (resource?.secure_url) {
      const response = await fetch(`${resource.secure_url}?t=${Date.now()}`);
      if (response.ok) {
        const buf = Buffer.from(await response.arrayBuffer());
        if (buf.length >= 4096) {
          fs.writeFileSync(dbPath, buf);
          console.log(`[CloudinaryDB] Hydrated cms.sqlite (${buf.length} bytes) before startup.`);
        }
      }
    }
  } catch (err) {
    if (err?.error?.http_code !== 404 && err?.http_code !== 404) {
      console.warn('[CloudinaryDB] Cold-start pull skipped:', err?.message || err);
    }
  }
}

await hydrateDbFromCloudinary();
const { default: app } = await import('../server/index.js');

export default app;
