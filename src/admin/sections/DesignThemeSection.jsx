import { useEffect, useState } from 'react';
import { Globe, Save } from 'lucide-react';
import { apiRequest } from '../api';
import { Field, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/AdminUI';

export default function DesignThemeSection({ notify, refreshPublicSite }) {
  const [design, setDesign] = useState(null);

  useEffect(() => {
    apiRequest('/api/admin/settings/designSettings')
      .then((d) => setDesign(d.draft || d.published || {}))
      .catch((err) => notify(err.message, 'error'));
  }, []);

  const save = async (publish) => {
    try {
      await apiRequest('/api/admin/settings/designSettings', {
        method: 'PUT',
        body: { value: design, publish },
      });
      notify(publish ? 'Design theme published live!' : 'Design draft saved.');
      if (publish && refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (!design) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Appearance</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            Design &amp; Theme
          </h2>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => save(false)} className={btnSecondaryCls}>
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button type="button" onClick={() => save(true)} className={btnPrimaryCls}>
            <Globe className="h-3.5 w-3.5" /> Publish Live
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 border border-[#262626] bg-[#141414] p-6 md:grid-cols-2">
        <Field label="Brand Accent Color">
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={design.accentColor || '#FFFFFF'}
              onChange={(e) => setDesign({ ...design, accentColor: e.target.value })}
              className="h-10 w-14 cursor-pointer border border-[#2A2A2A] bg-transparent"
            />
            <input
              className={inputCls}
              value={design.accentColor || '#FFFFFF'}
              onChange={(e) => setDesign({ ...design, accentColor: e.target.value })}
            />
          </div>
        </Field>

        <Field label="Typography Pairing">
          <select
            className={inputCls}
            value={design.fontPairing || 'clash'}
            onChange={(e) => setDesign({ ...design, fontPairing: e.target.value })}
          >
            <option value="clash">Clash Display (Editorial Default)</option>
            <option value="inter">Inter (Modern Clean)</option>
            <option value="space">Space Grotesk (Architectural)</option>
            <option value="playfair">Playfair Display (Classic Cinema)</option>
          </select>
        </Field>

        <Field label="Button Radius">
          <select
            className={inputCls}
            value={design.buttonRadius || 'sharp'}
            onChange={(e) => setDesign({ ...design, buttonRadius: e.target.value })}
          >
            <option value="sharp">Sharp (0px — Brutalist Editorial)</option>
            <option value="subtle">Subtle (6px)</option>
            <option value="pill">Pill (Rounded)</option>
          </select>
        </Field>

        <Field label="Section Spacing">
          <select
            className={inputCls}
            value={design.sectionSpacing || 'comfortable'}
            onChange={(e) => setDesign({ ...design, sectionSpacing: e.target.value })}
          >
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
            <option value="airy">Airy</option>
          </select>
        </Field>

        <Field label="Logo URL (optional)">
          <input
            className={inputCls}
            placeholder="https://... or /storage/images/logo.webp"
            value={design.logoUrl || ''}
            onChange={(e) => setDesign({ ...design, logoUrl: e.target.value })}
          />
        </Field>

        <Field label="Favicon URL (optional)">
          <input
            className={inputCls}
            placeholder="https://... or /storage/images/favicon.webp"
            value={design.faviconUrl || ''}
            onChange={(e) => setDesign({ ...design, faviconUrl: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}
