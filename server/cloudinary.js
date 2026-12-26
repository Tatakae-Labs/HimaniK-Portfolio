import { v2 as cloudinary } from 'cloudinary';
import { getSetting, upsertSetting } from './db.js';

export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'nciz3do6';

export function getCloudinaryConfig() {
  const stored = getSetting('cloudinary_settings', 'published') || {};
  const cloudName =
    stored.cloudName || process.env.CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const apiKey = stored.apiKey || process.env.CLOUDINARY_API_KEY || '';
  const apiSecret = stored.apiSecret || process.env.CLOUDINARY_API_SECRET || '';
  const uploadPreset = stored.uploadPreset || process.env.CLOUDINARY_UPLOAD_PRESET || '';
  const folder = stored.folder || 'himanik-portfolio/videos';
  const videoQuality = stored.videoQuality || 'auto:good';
  const maxWidth = Number(stored.maxWidth) || 1280;
  const autoCompress = stored.autoCompress !== false;

  const isSignedConfigured = Boolean(cloudName && apiKey && apiSecret);
  const isUnsignedConfigured = Boolean(cloudName && uploadPreset);

  return {
    cloudName,
    apiKey,
    apiSecret,
    uploadPreset,
    folder,
    videoQuality,
    maxWidth,
    autoCompress,
    configured: isSignedConfigured || isUnsignedConfigured,
    mode: isSignedConfigured ? 'signed' : isUnsignedConfigured ? 'unsigned' : 'unconfigured',
  };
}

export function getPublicCloudinaryStatus() {
  const cfg = getCloudinaryConfig();
  return {
    cloudName: cfg.cloudName,
    hasApiKey: Boolean(cfg.apiKey),
    hasApiSecret: Boolean(cfg.apiSecret),
    uploadPreset: cfg.uploadPreset,
    folder: cfg.folder,
    videoQuality: cfg.videoQuality,
    maxWidth: cfg.maxWidth,
    autoCompress: cfg.autoCompress,
    configured: cfg.configured,
    mode: cfg.mode,
    dashboardUrl: 'https://console.cloudinary.com/app/home',
  };
}

export function saveCloudinaryConfig(patch = {}) {
  const current = getSetting('cloudinary_settings', 'published') || {};
  const next = {
    cloudName: String(patch.cloudName ?? current.cloudName ?? DEFAULT_CLOUDINARY_CLOUD_NAME).trim(),
    apiKey:
      patch.apiKey === undefined || patch.apiKey === ''
        ? current.apiKey || ''
        : String(patch.apiKey).trim(),
    apiSecret:
      patch.apiSecret === undefined || patch.apiSecret === ''
        ? current.apiSecret || ''
        : String(patch.apiSecret).trim(),
    uploadPreset:
      patch.uploadPreset === undefined
        ? current.uploadPreset || ''
        : String(patch.uploadPreset).trim(),
    folder: String(patch.folder ?? current.folder ?? 'himanik-portfolio/videos').trim(),
    videoQuality: String(patch.videoQuality ?? current.videoQuality ?? 'auto:good').trim(),
    maxWidth: Number(patch.maxWidth ?? current.maxWidth ?? 1280) || 1280,
    autoCompress:
      patch.autoCompress === undefined ? current.autoCompress !== false : Boolean(patch.autoCompress),
  };

  if (patch.clearSecrets) {
    next.apiKey = '';
    next.apiSecret = '';
  }

  upsertSetting('cloudinary_settings', { draft: next, published: next });
  return getPublicCloudinaryStatus();
}

export function buildOptimizedVideoUrl(publicId, cfg) {
  if (!publicId || !cfg?.cloudName) return '';
  const quality = cfg.videoQuality || 'auto:good';
  const maxWidth = Number(cfg.maxWidth) || 1280;
  const transforms = cfg.autoCompress
    ? `f_auto,vc_auto,q_${quality},c_limit,w_${maxWidth}`
    : 'f_auto,vc_auto';
  return `https://res.cloudinary.com/${cfg.cloudName}/video/upload/${transforms}/${publicId}`;
}

export async function uploadVideoToCloudinary(filePath, { originalName = '', folder } = {}) {
  const cfg = getCloudinaryConfig();
  if (!cfg.configured) {
    throw new Error(
      `Cloudinary (${cfg.cloudName}) is not fully configured yet. Add API Key + API Secret (or an Unsigned Upload Preset) in Media Library → Cloudinary Settings.`
    );
  }

  const targetFolder = folder || cfg.folder || 'himanik-portfolio/videos';
  const cleanName = originalName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  if (cfg.mode === 'signed') {
    cloudinary.config({
      cloud_name: cfg.cloudName,
      api_key: cfg.apiKey,
      api_secret: cfg.apiSecret,
      secure: true,
    });

    const uploadOptions = {
      resource_type: 'video',
      folder: targetFolder,
      public_id: cleanName ? `${cleanName}-${Date.now()}` : `video-${Date.now()}`,
      overwrite: false,
      unique_filename: true,
    };

    if (cfg.autoCompress) {
      uploadOptions.eager = [
        {
          fetch_format: 'mp4',
          video_codec: 'auto',
          quality: cfg.videoQuality || 'auto:good',
          width: cfg.maxWidth || 1280,
          crop: 'limit',
        },
      ];
      uploadOptions.eager_async = true;
    }

    const result = await cloudinary.uploader.upload(filePath, uploadOptions);
    const optimizedUrl = buildOptimizedVideoUrl(result.public_id, cfg) || result.secure_url;

    return {
      publicId: result.public_id,
      url: optimizedUrl,
      rawUrl: result.secure_url,
      format: result.format || 'mp4',
      bytes: result.bytes || 0,
      width: result.width || null,
      height: result.height || null,
      duration: result.duration || null,
      storageKey: `cloudinary:${result.public_id}`,
      cloudName: cfg.cloudName,
    };
  }

  // Unsigned preset upload fallback
  const fs = await import('node:fs');
  const blob = new Blob([fs.readFileSync(filePath)]);
  const formData = new FormData();
  formData.append('file', blob, originalName || 'video.mp4');
  formData.append('upload_preset', cfg.uploadPreset);
  if (targetFolder) formData.append('folder', targetFolder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloudName}/video/upload`,
    { method: 'POST', body: formData }
  );
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result?.error?.message || 'Cloudinary unsigned upload failed.');
  }

  const optimizedUrl = buildOptimizedVideoUrl(result.public_id, cfg) || result.secure_url;
  return {
    publicId: result.public_id,
    url: optimizedUrl,
    rawUrl: result.secure_url,
    format: result.format || 'mp4',
    bytes: result.bytes || 0,
    width: result.width || null,
    height: result.height || null,
    duration: result.duration || null,
    storageKey: `cloudinary:${result.public_id}`,
    cloudName: cfg.cloudName,
  };
}

export async function deleteCloudinaryVideo(publicId) {
  const cfg = getCloudinaryConfig();
  if (cfg.mode !== 'signed' || !publicId) return false;
  try {
    cloudinary.config({
      cloud_name: cfg.cloudName,
      api_key: cfg.apiKey,
      api_secret: cfg.apiSecret,
      secure: true,
    });
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
    return res?.result === 'ok';
  } catch (err) {
    console.warn('[Cloudinary] Delete failed:', err.message);
    return false;
  }
}
