export type ProjectSection = 'commercial' | 'movies-web-series';
export type RoleCategory = 'production-designer' | 'set-decorator';

export interface BehanceProject {
  id: string;
  slug: string;
  title: string;
  section: ProjectSection;
  roleCategory: RoleCategory;
  behanceUrl: string;
  videoThumbnailSrc: string;
  videoSrc: string;
  format?: string;
  client?: string;
  director?: string;
  productionHouse?: string;
  year?: string;
  description?: string;
}

export const BEHANCE_PROFILE_URL = 'https://www.behance.net/himanikhandag';
export const MAX_SLIDER_ITEMS = 6;

/**
 * Single source-of-truth manifest for Himani Khandagale's Behance portfolio.
 *
 * Asset convention:
 * - Place each Behance video's extracted thumbnail at: public/behance/<slug>/thumb.jpg
 *   (referenced at runtime as `/behance/<slug>/thumb.jpg`)
 * - Place each Behance video at: public/behance/<slug>/video.mp4
 *   (referenced at runtime as `/behance/<slug>/video.mp4`)
 */
export const behancePortfolio: BehanceProject[] = [
  // =========================================================================
  // COMMERCIAL — PRODUCTION DESIGNER (Capped at 6 slides in Glass3DSlider)
  // =========================================================================
  {
    id: 'comm-pd-01',
    slug: 'commercial-pd-01',
    title: 'Behance Commercial Reel 01',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-01/thumb.jpg',
    videoSrc: '/behance/commercial-pd-01/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2025',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-pd-02',
    slug: 'commercial-pd-02',
    title: 'Behance Commercial Reel 02',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-02/thumb.jpg',
    videoSrc: '/behance/commercial-pd-02/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2025',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-pd-03',
    slug: 'commercial-pd-03',
    title: 'Behance Commercial Reel 03',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-03/thumb.jpg',
    videoSrc: '/behance/commercial-pd-03/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2024',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-pd-04',
    slug: 'commercial-pd-04',
    title: 'Behance Commercial Reel 04',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-04/thumb.jpg',
    videoSrc: '/behance/commercial-pd-04/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2024',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-pd-05',
    slug: 'commercial-pd-05',
    title: 'Behance Commercial Reel 05',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-05/thumb.jpg',
    videoSrc: '/behance/commercial-pd-05/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2024',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-pd-06',
    slug: 'commercial-pd-06',
    title: 'Behance Commercial Reel 06',
    section: 'commercial',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-pd-06/thumb.jpg',
    videoSrc: '/behance/commercial-pd-06/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2023',
    description:
      'Production Design reel sourced from Himani Khandagale’s Behance profile.',
  },

  // =========================================================================
  // COMMERCIAL — SET DECORATOR (Revealed via "SEE MORE" toggle)
  // =========================================================================
  {
    id: 'comm-sd-01',
    slug: 'commercial-sd-01',
    title: 'Behance Set Decoration 01',
    section: 'commercial',
    roleCategory: 'set-decorator',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-sd-01/thumb.jpg',
    videoSrc: '/behance/commercial-sd-01/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2023',
    description:
      'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-sd-02',
    slug: 'commercial-sd-02',
    title: 'Behance Set Decoration 02',
    section: 'commercial',
    roleCategory: 'set-decorator',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-sd-02/thumb.jpg',
    videoSrc: '/behance/commercial-sd-02/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2022',
    description:
      'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'comm-sd-03',
    slug: 'commercial-sd-03',
    title: 'Behance Set Decoration 03',
    section: 'commercial',
    roleCategory: 'set-decorator',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/commercial-sd-03/thumb.jpg',
    videoSrc: '/behance/commercial-sd-03/video.mp4',
    client: 'Brand / Campaign from Behance',
    year: '2022',
    description:
      'Set Decoration project sourced from Himani Khandagale’s Behance profile.',
  },

  // =========================================================================
  // MOVIES & WEB SERIES — PRODUCTION DESIGNER (Capped at 6 slides)
  // =========================================================================
  {
    id: 'narrative-pd-01',
    slug: 'narrative-pd-01',
    title: 'Behance Film / Series 01',
    section: 'movies-web-series',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-pd-01/thumb.jpg',
    videoSrc: '/behance/narrative-pd-01/video.mp4',
    format: 'Feature Film',
    director: 'Director Credit from Behance',
    year: '2025',
    description:
      'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'narrative-pd-02',
    slug: 'narrative-pd-02',
    title: 'Behance Film / Series 02',
    section: 'movies-web-series',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-pd-02/thumb.jpg',
    videoSrc: '/behance/narrative-pd-02/video.mp4',
    format: 'Web Series',
    director: 'Director Credit from Behance',
    year: '2024',
    description:
      'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'narrative-pd-03',
    slug: 'narrative-pd-03',
    title: 'Behance Film / Series 03',
    section: 'movies-web-series',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-pd-03/thumb.jpg',
    videoSrc: '/behance/narrative-pd-03/video.mp4',
    format: 'Feature Film',
    director: 'Director Credit from Behance',
    year: '2024',
    description:
      'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'narrative-pd-04',
    slug: 'narrative-pd-04',
    title: 'Behance Film / Series 04',
    section: 'movies-web-series',
    roleCategory: 'production-designer',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-pd-04/thumb.jpg',
    videoSrc: '/behance/narrative-pd-04/video.mp4',
    format: 'Web Series',
    director: 'Director Credit from Behance',
    year: '2023',
    description:
      'Production Design narrative work sourced from Himani Khandagale’s Behance profile.',
  },

  // =========================================================================
  // MOVIES & WEB SERIES — SET DECORATOR (Revealed via "SEE MORE" toggle)
  // =========================================================================
  {
    id: 'narrative-sd-01',
    slug: 'narrative-sd-01',
    title: 'Behance Narrative Set Decoration 01',
    section: 'movies-web-series',
    roleCategory: 'set-decorator',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-sd-01/thumb.jpg',
    videoSrc: '/behance/narrative-sd-01/video.mp4',
    format: 'Web Series',
    director: 'Director Credit from Behance',
    year: '2023',
    description:
      'Set Decoration narrative work sourced from Himani Khandagale’s Behance profile.',
  },
  {
    id: 'narrative-sd-02',
    slug: 'narrative-sd-02',
    title: 'Behance Narrative Set Decoration 02',
    section: 'movies-web-series',
    roleCategory: 'set-decorator',
    behanceUrl: BEHANCE_PROFILE_URL,
    videoThumbnailSrc: '/behance/narrative-sd-02/thumb.jpg',
    videoSrc: '/behance/narrative-sd-02/video.mp4',
    format: 'Feature Film',
    director: 'Director Credit from Behance',
    year: '2022',
    description:
      'Set Decoration narrative work sourced from Himani Khandagale’s Behance profile.',
  },
];

/**
 * Tier A helper: filters Production Designer projects by section and caps to 6 slides.
 */
export function getProductionDesignerSlides(
  section: ProjectSection,
  items: BehanceProject[] = behancePortfolio
): BehanceProject[] {
  return items
    .filter(
      (item) =>
        item.section === section && item.roleCategory === 'production-designer'
    )
    .slice(0, MAX_SLIDER_ITEMS);
}

/**
 * Tier B helper: filters Set Decorator projects by section.
 */
export function getSetDecoratorProjects(
  section: ProjectSection,
  items: BehanceProject[] = behancePortfolio
): BehanceProject[] {
  return items.filter(
    (item) => item.section === section && item.roleCategory === 'set-decorator'
  );
}

/**
 * Development-mode guard: logs a clear console warning if any entry lacks a
 * `/behance/` (or `/public/behance/`) asset path or uses a non-Behance URL.
 */
export function validateBehanceManifest(
  items: BehanceProject[] = behancePortfolio
): void {
  if (!import.meta.env.DEV) return;

  items.forEach((item) => {
    const hasValidBehanceUrl =
      typeof item.behanceUrl === 'string' &&
      item.behanceUrl.startsWith('https://www.behance.net/himanikhandag');

    const hasValidThumb =
      typeof item.videoThumbnailSrc === 'string' &&
      (item.videoThumbnailSrc.startsWith('/behance/') ||
        item.videoThumbnailSrc.startsWith('/public/behance/'));

    const hasValidVideo =
      typeof item.videoSrc === 'string' &&
      (item.videoSrc.startsWith('/behance/') ||
        item.videoSrc.startsWith('/public/behance/') ||
        item.videoSrc.startsWith('https://www.behance.net/'));

    if (!hasValidBehanceUrl) {
      console.warn(
        `[BehanceManifest] Project "${item.id}" uses a non-Behance URL: ${item.behanceUrl}`
      );
    }
    if (!hasValidThumb) {
      console.warn(
        `[BehanceManifest] Project "${item.id}" lacks a /public/behance/ thumbnail path: ${item.videoThumbnailSrc}`
      );
    }
    if (!hasValidVideo) {
      console.warn(
        `[BehanceManifest] Project "${item.id}" lacks a /public/behance/ video path or Behance embed: ${item.videoSrc}`
      );
    }
  });
}

validateBehanceManifest();

