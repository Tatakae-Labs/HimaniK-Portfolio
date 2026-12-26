export async function apiRequest(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
    body:
      options.body && !isFormData && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function uploadWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        const err = new Error(data.error || `Upload failed (${xhr.status})`);
        err.status = xhr.status;
        err.data = data;
        reject(err);
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.send(formData);
  });
}

export function formatBytes(bytes = 0) {
  const b = Number(bytes) || 0;
  if (b === 0) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Direct signed browser -> Cloudinary upload.
 * Bypasses Vercel's 4.5 MB serverless request body limit so large videos & images upload directly.
 */
export async function uploadDirectToCloudinary(file, folder = 'general', onProgress) {
  const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|svg|gif)$/i.test(file.name);
  const resourceType = isImage ? 'image' : 'video';

  // 1. Get short-lived signed upload ticket from our server
  const sig = await apiRequest('/api/admin/cloudinary/sign', {
    method: 'POST',
    body: { folder, resourceType },
  });

  // 2. Upload file directly to Cloudinary with live XHR progress
  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sig.apiKey);
  fd.append('timestamp', String(sig.timestamp));
  fd.append('signature', sig.signature);
  fd.append('folder', sig.folder);

  const cldRes = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/${resourceType}/upload`, true);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data?.error?.message || `Cloudinary upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Network error uploading directly to Cloudinary.'));
    xhr.send(fd);
  });

  // 3. Register metadata in SQLite (tiny JSON payload, syncs DB snapshot to Cloudinary)
  const registered = await apiRequest('/api/admin/media/register', {
    method: 'POST',
    body: {
      publicId: cldRes.public_id,
      secureUrl: cldRes.secure_url,
      kind: resourceType,
      folder,
      originalName: file.name,
      format: cldRes.format,
      bytes: cldRes.bytes,
      width: cldRes.width,
      height: cldRes.height,
    },
  });

  return registered.item;
}
