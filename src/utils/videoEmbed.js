/**
 * Shared safe Behance-style video embed parser & validator.
 * Allows YouTube, Vimeo, Dailymotion, Loom, Wistia, and Behance HTTPS embeds only.
 * Strips all unsafe HTML, <script> tags, event handlers, and javascript: URIs.
 */

const ALLOWED_IFRAME_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'player.vimeo.com',
  'vimeo.com',
  'www.dailymotion.com',
  'geo.dailymotion.com',
  'www.loom.com',
  'fast.wistia.net',
  'www.behance.net',
];

export function extractIframeSrc(input = '') {
  const raw = String(input || '').trim();
  if (!raw) return '';
  // If user pasted an <iframe> embed code, extract only its src attribute
  if (/<iframe/i.test(raw)) {
    const match = raw.match(/<iframe[^>]*\ssrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    return match ? (match[1] || match[2] || match[3] || '').trim() : '';
  }
  return raw;
}

export function parseVideoEmbed(input = '') {
  const candidate = extractIframeSrc(input);
  if (!candidate) return null;

  // Block dangerous schemes immediately
  if (/^(javascript|data|vbscript):/i.test(candidate)) {
    return { valid: false, error: 'Unsafe URL scheme rejected.' };
  }

  let url;
  try {
    url = new URL(candidate);
  } catch {
    return { valid: false, error: 'Please paste a valid HTTPS video URL or iframe embed code.' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { valid: false, error: 'Only HTTPS video URLs are allowed.' };
  }

  const host = url.hostname.toLowerCase();

  // YouTube (watch, shorts, youtu.be, embed)
  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\/+/, '').split('/')[0];
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        valid: true,
        platform: 'YouTube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      };
    }
  }
  if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com' || host === 'www.youtube-nocookie.com' || host === 'youtube-nocookie.com') {
    let id = '';
    if (url.pathname.startsWith('/embed/')) {
      id = url.pathname.split('/embed/')[1]?.split(/[/?#]/)[0] || '';
    } else if (url.pathname.startsWith('/shorts/')) {
      id = url.pathname.split('/shorts/')[1]?.split(/[/?#]/)[0] || '';
    } else {
      id = url.searchParams.get('v') || '';
    }
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        valid: true,
        platform: 'YouTube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      };
    }
  }

  // Vimeo (vimeo.com/123456 or player.vimeo.com/video/123456)
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const match = url.pathname.match(/\/(?:video\/)?(\d{5,15})/);
    if (match) {
      return {
        valid: true,
        platform: 'Vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
      };
    }
  }

  // Dailymotion
  if (host === 'dai.ly') {
    const id = url.pathname.replace(/^\/+/, '').split('/')[0];
    if (id && /^[a-zA-Z0-9]+$/.test(id)) {
      return {
        valid: true,
        platform: 'Dailymotion',
        embedUrl: `https://www.dailymotion.com/embed/video/${id}`,
      };
    }
  }
  if (host === 'www.dailymotion.com' || host === 'dailymotion.com' || host === 'geo.dailymotion.com') {
    const match = url.pathname.match(/\/(?:embed\/)?video\/([a-zA-Z0-9]+)/);
    if (match) {
      return {
        valid: true,
        platform: 'Dailymotion',
        embedUrl: `https://www.dailymotion.com/embed/video/${match[1]}`,
      };
    }
  }

  // Loom
  if (host === 'www.loom.com' || host === 'loom.com') {
    const match = url.pathname.match(/\/(?:share|embed)\/([a-zA-Z0-9]+)/);
    if (match) {
      return {
        valid: true,
        platform: 'Loom',
        embedUrl: `https://www.loom.com/embed/${match[1]}`,
      };
    }
  }

  // Wistia
  if (host === 'fast.wistia.net' && url.pathname.startsWith('/embed/iframe/')) {
    return {
      valid: true,
      platform: 'Wistia',
      embedUrl: `https://fast.wistia.net${url.pathname}`,
    };
  }

  // Behance Embed
  if (host === 'www.behance.net' || host === 'behance.net') {
    if (url.pathname.startsWith('/embed/project/')) {
      return {
        valid: true,
        platform: 'Behance',
        embedUrl: `https://www.behance.net${url.pathname}`,
      };
    }
  }

  // Reject any other untrusted host
  if (!ALLOWED_IFRAME_HOSTS.includes(host)) {
    return {
      valid: false,
      error: `Unsupported video platform (${host}). Supported: YouTube, Vimeo, Dailymotion, Loom, Wistia, Behance.`,
    };
  }

  return {
    valid: true,
    platform: host.replace(/^www\./, ''),
    embedUrl: `https://${host}${url.pathname}${url.search}`,
  };
}

export function isEmbedVideoUrl(url = '') {
  const parsed = parseVideoEmbed(url);
  return Boolean(parsed?.valid);
}
