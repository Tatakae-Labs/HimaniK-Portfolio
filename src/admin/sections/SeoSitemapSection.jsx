import { useEffect, useState } from 'react';
import { ExternalLink, Globe, Save } from 'lucide-react';
import { apiRequest } from '../api';
import { Field, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/AdminUI';

export default function SeoSitemapSection({ notify, refreshPublicSite }) {
  const [seo, setSeo] = useState(null);

  useEffect(() => {
    apiRequest('/api/admin/settings/seoSettings')
      .then((d) => setSeo(d.draft || d.published || {}))
      .catch((err) => notify(err.message, 'error'));
  }, []);

  const save = async (publish) => {
    try {
      await apiRequest('/api/admin/settings/seoSettings', {
        method: 'PUT',
        body: { value: seo, publish },
      });
      notify(publish ? 'SEO settings published!' : 'SEO draft saved.');
      if (publish && refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (!seo) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Search</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            SEO &amp; Sitemap
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="h-3.5 w-3.5" /> /sitemap.xml
          </a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="h-3.5 w-3.5" /> /robots.txt
          </a>
          <button type="button" onClick={() => save(false)} className={btnSecondaryCls}>
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button type="button" onClick={() => save(true)} className={btnPrimaryCls}>
            <Globe className="h-3.5 w-3.5" /> Publish
          </button>
        </div>
      </div>

      <div className="space-y-5 border border-[#262626] bg-[#141414] p-6">
        <Field label="Default Meta Title">
          <input
            className={inputCls}
            value={seo.metaTitle || ''}
            onChange={(e) => setSeo({ ...seo, metaTitle: e.target.value })}
          />
        </Field>
        <Field label="Default Meta Description">
          <textarea
            rows={3}
            className={inputCls}
            value={seo.metaDescription || ''}
            onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Default OG Image URL">
            <input
              className={inputCls}
              value={seo.ogImage || ''}
              onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
            />
          </Field>
          <Field label="Canonical Base URL">
            <input
              className={inputCls}
              value={seo.canonicalBaseUrl || ''}
              onChange={(e) => setSeo({ ...seo, canonicalBaseUrl: e.target.value })}
            />
          </Field>
        </div>
        <Field label="robots.txt Content">
          <textarea
            rows={6}
            className={`${inputCls} font-mono text-xs`}
            value={seo.robotsTxt || ''}
            onChange={(e) => setSeo({ ...seo, robotsTxt: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}
