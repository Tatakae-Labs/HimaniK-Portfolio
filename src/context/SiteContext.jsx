import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const BEHANCE_PROFILE_URL = 'https://www.behance.net/himanikhandag';

const FALLBACK_SITE = {
  preview: false,
  siteInfo: {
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
      'With a strong foundation in architecture, art direction and spatial design, I bring together creative vision, aesthetics and execution. Over the past 2 years, I’ve been independently taking on projects as a Production Designer, transforming concepts into thoughtfully crafted visual worlds.',
    ],
    stats: [
      { value: '8 Years', label: 'Years of Experience' },
      { value: '100+', label: 'Commercials Executed' },
      { value: '10', label: 'Films and Series' },
    ],
    availability:
      'Available for independent Production Design, Art Direction, and Set Design commissions across commercials, feature films, and web series.',
    location: 'Nagpur, India',
    email: 'himanikhandagale@gmail.com',
    phone: '+91 8600524946',
    socialLinks: { behance: BEHANCE_PROFILE_URL },
    footerText: '© 2026 Himani Khandagale. All rights reserved.',
    footerTagline:
      'Production Designer (PD) crafting distinctive visual worlds for commercials, feature films, and web series.',
  },
  designSettings: {
    accentColor: '#FFFFFF',
    fontPairing: 'clash',
    buttonRadius: 'sharp',
    sectionSpacing: 'comfortable',
    logoUrl: '',
    faviconUrl: '',
  },
  seoSettings: {
    metaTitle: 'Himani Khandagale — Production Designer (PD)',
    metaDescription:
      'Portfolio of Himani Khandagale, a Mumbai-based Production Designer (PD).',
  },
  categories: { sections: [], roles: [], customCategories: [] },
  pages: [
    { slug: 'home', title: 'Home', navLabel: 'ABOUT US', isVisible: true, isSystem: true, sections: [] },
    { slug: 'commercial', title: 'Commercial Work', navLabel: 'COMMERCIAL', isVisible: true, isSystem: true, sections: [] },
    { slug: 'movies-web-series', title: 'Movies & Web Series', navLabel: 'MOVIES & WEB SERIES', isVisible: true, isSystem: true, sections: [] },
    { slug: 'features', title: 'Features', navLabel: 'FEATURES', isVisible: true, isSystem: true, sections: [] },
    { slug: 'contact', title: 'Contact Us', navLabel: 'CONTACT US', isVisible: true, isSystem: true, sections: [] },
  ],
  projects: [],
  extras: [],
};

const FONT_MAP = {
  clash: "'Clash Display', system-ui, -apple-system, sans-serif",
  inter: "'Inter', system-ui, -apple-system, sans-serif",
  playfair: "'Playfair Display', Georgia, serif",
  space: "'Space Grotesk', system-ui, sans-serif",
};

const RADIUS_MAP = {
  sharp: '0px',
  subtle: '6px',
  pill: '9999px',
};

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [site, setSite] = useState(FALLBACK_SITE);
  const [loaded, setLoaded] = useState(false);

  const fetchSite = useCallback(async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const isPreview = params.get('preview') === '1';
      const url = isPreview ? '/api/public/site?preview=1' : '/api/public/site';
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load site data');
      const data = await res.json();
      setSite({
        ...FALLBACK_SITE,
        ...data,
        siteInfo: { ...FALLBACK_SITE.siteInfo, ...(data.siteInfo || {}) },
        designSettings: { ...FALLBACK_SITE.designSettings, ...(data.designSettings || {}) },
        seoSettings: { ...FALLBACK_SITE.seoSettings, ...(data.seoSettings || {}) },
      });
    } catch {
      // Keep fallback data if API is unavailable during standalone static dev
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchSite();
  }, [fetchSite]);

  // Apply designSettings & seoSettings dynamically to document
  useEffect(() => {
    const d = site.designSettings || {};
    const root = document.documentElement;
    if (d.accentColor) root.style.setProperty('--cms-accent', d.accentColor);
    if (d.buttonRadius) root.style.setProperty('--cms-radius', RADIUS_MAP[d.buttonRadius] || '0px');
    if (d.fontPairing && FONT_MAP[d.fontPairing]) {
      root.style.setProperty('--cms-font', FONT_MAP[d.fontPairing]);
    }

    const seo = site.seoSettings || {};
    const ensureMeta = (selector, attrs, content) => {
      if (!content) return;
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    if (seo.metaTitle && !window.location.pathname.startsWith('/admin')) {
      document.title = seo.metaTitle;
    }
    if (seo.metaDescription) {
      ensureMeta('meta[name="description"]', { name: 'description' }, seo.metaDescription);
      ensureMeta('meta[property="og:description"]', { property: 'og:description' }, seo.metaDescription);
      ensureMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, seo.metaDescription);
    }
    if (seo.metaTitle) {
      ensureMeta('meta[property="og:title"]', { property: 'og:title' }, seo.metaTitle);
      ensureMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, seo.metaTitle);
    }
    if (seo.ogImage) {
      ensureMeta('meta[property="og:image"]', { property: 'og:image' }, seo.ogImage);
      ensureMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, seo.ogImage);
    }
    if (d.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = d.faviconUrl;

      let apple = document.querySelector("link[rel='apple-touch-icon']");
      if (!apple) {
        apple = document.createElement('link');
        apple.rel = 'apple-touch-icon';
        document.head.appendChild(apple);
      }
      apple.href = d.faviconUrl;
    }
  }, [site.designSettings, site.seoSettings]);

  const trackView = useCallback(async (projectId) => {
    try {
      const res = await fetch(`/api/public/projects/${encodeURIComponent(projectId)}/view`, {
        method: 'POST',
      });
      if (!res.ok) return null;
      const data = await res.json();
      setSite((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, views: data.views, likes: data.likes } : p
        ),
      }));
      return data;
    } catch {
      return null;
    }
  }, []);

  const trackLike = useCallback(async (projectId) => {
    try {
      const res = await fetch(`/api/public/projects/${encodeURIComponent(projectId)}/like`, {
        method: 'POST',
      });
      if (!res.ok) return null;
      const data = await res.json();
      setSite((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, views: data.views, likes: data.likes } : p
        ),
      }));
      return data;
    } catch {
      return null;
    }
  }, []);

  const submitInquiry = useCallback(async (payload) => {
    const res = await fetch('/api/public/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not submit inquiry.');
    }
    return data;
  }, []);

  return (
    <SiteContext.Provider
      value={{
        ...site,
        loaded,
        refreshSite: fetchSite,
        trackView,
        trackLike,
        submitInquiry,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSite must be used inside SiteProvider');
  }
  return ctx;
}
