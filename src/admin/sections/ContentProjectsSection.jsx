import { useEffect, useState, useRef } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit3,
  Upload,
  FolderOpen,
  Star,
  Globe,
  Save,
  Film,
  Image as ImageIcon,
} from 'lucide-react';
import { apiRequest, uploadDirectToCloudinary, uploadWithProgress } from '../api';
import { parseVideoEmbed } from '../../utils/videoEmbed';
import {
  Badge,
  BulkActionBar,
  Field,
  Modal,
  MediaPickerModal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/AdminUI';

const EMPTY_PROJECT = {
  id: '',
  title: '',
  subtitle: '',
  director: '',
  section: 'commercial',
  role: 'production-designer',
  category: 'Commercials',
  format: 'Advertisement',
  year: String(new Date().getFullYear()),
  description: '',
  behanceUrl: 'https://www.behance.net/himanikhandag',
  imageUrl: '',
  videoUrl: '',
  embedUrl: '',
  tier: 'tier-1',
  isFeatured: false,
  status: 'published',
  media: [],
};

export default function ContentProjectsSection({ notify, confirm, refreshPublicSite }) {
  const [subTab, setSubTab] = useState('projects'); // siteInfo | projects | extras
  const [siteInfo, setSiteInfo] = useState(null);
  const [seoSettings, setSeoSettings] = useState(null);
  const [designSettings, setDesignSettings] = useState(null);
  const [categories, setCategories] = useState({ sections: [], roles: [], customCategories: [] });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [projects, setProjects] = useState([]);
  const [extras, setExtras] = useState([]);

  const [filterSection, setFilterSection] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingProject, setEditingProject] = useState(null);
  const [pickerState, setPickerState] = useState({ open: false, target: '' });
  const [uploadingSlide, setUploadingSlide] = useState(false);
  const slideFileRef = useRef(null);

  const [editingExtra, setEditingExtra] = useState(null);
  const [showCatModal, setShowCatModal] = useState(false);
  const [renamingCat, setRenamingCat] = useState({ oldName: '', newName: '' });
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  const [bulkCategory, setBulkCategory] = useState('');
  const [selectedExtraIds, setSelectedExtraIds] = useState([]);

  const loadAll = async () => {
    try {
      const [si, cat, pr, ex, seo, ds] = await Promise.all([
        apiRequest('/api/admin/settings/siteInfo'),
        apiRequest('/api/admin/settings/categories'),
        apiRequest('/api/admin/projects'),
        apiRequest('/api/admin/extras'),
        apiRequest('/api/admin/settings/seoSettings'),
        apiRequest('/api/admin/settings/designSettings'),
      ]);
      setSiteInfo(si.draft || si.published || {});
      setSeoSettings(seo.draft || seo.published || {});
      setDesignSettings(ds.draft || ds.published || {});
      setCategories(cat.draft || cat.published || { sections: [], roles: [], customCategories: [] });
      setProjects(pr.projects || []);
      setExtras(ex.extras || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveSiteInfo = async (publish) => {
    try {
      const reqs = [
        apiRequest('/api/admin/settings/siteInfo', {
          method: 'PUT',
          body: { value: siteInfo, publish },
        }),
      ];
      if (seoSettings) {
        reqs.push(
          apiRequest('/api/admin/settings/seoSettings', {
            method: 'PUT',
            body: { value: seoSettings, publish },
          })
        );
      }
      if (designSettings) {
        reqs.push(
          apiRequest('/api/admin/settings/designSettings', {
            method: 'PUT',
            body: { value: designSettings, publish },
          })
        );
      }
      await Promise.all(reqs);
      notify(publish ? 'Site content, favicon & SEO published live!' : 'Site info saved as draft.');
      if (publish && refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addCategory = async () => {
    const label = newCategoryName.trim();
    if (!label) return;
    const next = {
      ...categories,
      customCategories: Array.from(new Set([...(categories.customCategories || []), label])),
    };
    try {
      await apiRequest('/api/admin/settings/categories', {
        method: 'PUT',
        body: { value: next, publish: true },
      });
      setCategories(next);
      setNewCategoryName('');
      notify(`Added category "${label}".`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const renameCategory = async (oldName, newName) => {
    const trimmed = (newName || '').trim();
    if (!trimmed || trimmed === oldName) {
      setRenamingCat({ oldName: '', newName: '' });
      return;
    }
    try {
      const res = await apiRequest('/api/admin/categories/rename', {
        method: 'PUT',
        body: { oldName, newName: trimmed },
      });
      setCategories(res.categories);
      setRenamingCat({ oldName: '', newName: '' });
      notify(`Renamed "${oldName}" → "${trimmed}" (${res.updatedProjects} project(s) updated).`);
      await loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteCategory = (catName) => {
    confirm({
      title: 'Delete Category',
      message: `Remove category "${catName}"? Projects using it will have their category cleared.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          const res = await apiRequest(`/api/admin/categories/${encodeURIComponent(catName)}`, {
            method: 'DELETE',
          });
          setCategories(res.categories);
          if (filterCategory === catName) setFilterCategory('all');
          notify(`Deleted category "${catName}".`);
          await loadAll();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  const allCategories = Array.from(
    new Set([
      'Advertising',
      'Narrative',
      'Set Decoration',
      ...(categories.customCategories || []),
      ...projects.map((p) => p.category).filter(Boolean),
    ])
  );

  const allYears = Array.from(
    new Set(projects.map((p) => String(p.year || '').trim()).filter(Boolean))
  ).sort((a, b) => b.localeCompare(a));

  const filteredProjects = projects.filter((p) => {
    if (filterSection !== 'all' && p.section !== filterSection) return false;
    if (filterCategory !== 'all' && p.category !== filterCategory) return false;
    if (filterRole !== 'all' && p.role !== filterRole) return false;
    if (filterYear !== 'all' && String(p.year || '') !== filterYear) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${p.title} ${p.subtitle} ${p.director || ''} ${p.category} ${p.role} ${p.format} ${p.year}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const saveProject = async (e) => {
    e.preventDefault();
    try {
      if (projects.some((p) => p.id === editingProject.id)) {
        await apiRequest(`/api/admin/projects/${encodeURIComponent(editingProject.id)}`, {
          method: 'PUT',
          body: editingProject,
        });
        notify('Project updated.');
      } else {
        await apiRequest('/api/admin/projects', {
          method: 'POST',
          body: editingProject,
        });
        notify('Project created.');
      }
      setEditingProject(null);
      await loadAll();
      if (refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleProjectStatus = async (p) => {
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await apiRequest(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      notify(`Project set to ${nextStatus}.`);
      await loadAll();
      if (refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleProjectFeatured = async (p) => {
    const nextFeatured = !p.isFeatured;
    try {
      await apiRequest(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        body: { isFeatured: nextFeatured },
      });
      notify(
        nextFeatured
          ? `"${p.title}" featured in carousel!`
          : `Removed "${p.title}" from carousel.`
      );
      await loadAll();
      if (refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const moveProject = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= projects.length) return;
    const next = [...projects];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setProjects(next);
    try {
      await apiRequest('/api/admin/projects/reorder', {
        method: 'PUT',
        body: { orderedIds: next.map((p) => p.id) },
      });
      notify('Project order saved.');
      if (refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteProject = (p) => {
    confirm({
      title: 'Delete Project',
      message: `Are you sure you want to delete "${p.title}"? This action cannot be undone.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await apiRequest(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
            method: 'DELETE',
          });
          setProjects((prev) => prev.filter((item) => item.id !== p.id));
          setSelectedProjectIds((prev) => prev.filter((id) => id !== p.id));
          if (editingProject?.id === p.id) setEditingProject(null);
          notify('Project deleted.');
          await loadAll();
          if (refreshPublicSite) refreshPublicSite();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  const handleSlideUpload = async (file) => {
    if (!file || !editingProject) return;
    setUploadingSlide(true);
    try {
      let uploaded;
      try {
        uploaded = await uploadDirectToCloudinary(file, editingProject.section || 'projects');
      } catch {
        const fd = new FormData();
        fd.append('files', file);
        fd.append('folder', editingProject.section || 'projects');
        const res = await uploadWithProgress('/api/admin/media/upload', fd);
        uploaded = res.items?.[0];
        if (!uploaded) throw new Error(res.errors?.[0] || 'Upload failed.');
      }

      const slide = {
        id: `slide-${Date.now()}`,
        kind: uploaded.kind,
        url: uploaded.url,
        caption: uploaded.original_name,
        isCover: uploaded.kind === 'image' && (editingProject.media || []).length === 0,
      };
      setEditingProject((prev) => ({
        ...prev,
        imageUrl: uploaded.kind === 'image' && !prev.imageUrl ? uploaded.url : prev.imageUrl,
        videoUrl: uploaded.kind === 'video' ? uploaded.url : prev.videoUrl,
        media: [...(prev.media || []), slide],
      }));
      notify(
        uploaded.kind === 'video'
          ? 'Video uploaded & compressed directly via Cloudinary!'
          : 'Slide uploaded successfully.'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingSlide(false);
    }
  };

  const setCoverSlide = (slideId) => {
    setEditingProject((prev) => {
      const nextMedia = (prev.media || []).map((m) => ({
        ...m,
        isCover: m.id === slideId,
      }));
      const cover = nextMedia.find((m) => m.id === slideId);
      return {
        ...prev,
        media: nextMedia,
        imageUrl: cover && cover.kind === 'image' ? cover.url : prev.imageUrl,
      };
    });
  };

  const saveExtra = async (e) => {
    e.preventDefault();
    try {
      if (editingExtra.id) {
        await apiRequest(`/api/admin/extras/${editingExtra.id}`, {
          method: 'PUT',
          body: editingExtra,
        });
        notify('Item updated.');
      } else {
        await apiRequest('/api/admin/extras', {
          method: 'POST',
          body: editingExtra,
        });
        notify('Item created.');
      }
      setEditingExtra(null);
      await loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteExtra = (ex) => {
    confirm({
      title: 'Delete Block',
      message: `Delete "${ex.title}"?`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await apiRequest(`/api/admin/extras/${ex.id}`, { method: 'DELETE' });
        notify('Block deleted.');
        loadAll();
      },
    });
  };

  const toggleProjectSelect = (id) =>
    setSelectedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const runProjectsBulk = async (action, value) => {
    if (!selectedProjectIds.length) return;
    const exec = async () => {
      try {
        const res = await apiRequest('/api/admin/projects/bulk', {
          method: 'POST',
          body: { ids: selectedProjectIds, action, value },
        });
        notify(`Updated ${res.affected} project(s).`);
        setSelectedProjectIds([]);
        await loadAll();
        if (refreshPublicSite) refreshPublicSite();
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    if (action === 'delete') {
      confirm({
        title: 'Delete Selected Projects',
        message: `Permanently delete ${selectedProjectIds.length} selected project(s)?`,
        danger: true,
        confirmLabel: 'Delete All',
        onConfirm: exec,
      });
    } else {
      await exec();
    }
  };

  const toggleExtraSelect = (id) =>
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const runExtrasBulk = async (action) => {
    if (!selectedExtraIds.length) return;
    const exec = async () => {
      try {
        const res = await apiRequest('/api/admin/extras/bulk', {
          method: 'POST',
          body: { ids: selectedExtraIds, action },
        });
        notify(`Updated ${res.affected} item(s).`);
        setSelectedExtraIds([]);
        await loadAll();
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    if (action === 'delete') {
      confirm({
        title: 'Delete Selected Blocks',
        message: `Permanently delete ${selectedExtraIds.length} selected block(s)?`,
        danger: true,
        confirmLabel: 'Delete All',
        onConfirm: exec,
      });
    } else {
      await exec();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Content</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            Content &amp; Projects
          </h2>
        </div>
        <div className="flex gap-2">
          {[
            { id: 'projects', label: 'Projects' },
            { id: 'siteInfo', label: 'Site Info' },
            { id: 'extras', label: 'FAQs / Testimonials / Team' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`border px-3 py-2 text-xs uppercase tracking-[0.12em] transition-colors ${
                subTab === tab.id
                  ? 'border-white bg-white text-[#0A0A0A]'
                  : 'border-[#2A2A2A] bg-[#141414] text-[#A3A3A3] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SITE INFO TAB */}
      {subTab === 'siteInfo' && siteInfo && (
        <div className="space-y-6 border border-[#262626] bg-[#141414] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-4">
            <h3 className="text-sm font-medium text-white">Site Profile &amp; Contact Info</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => saveSiteInfo(false)} className={btnSecondaryCls}>
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => saveSiteInfo(true)} className={btnPrimaryCls}>
                <Globe className="h-3.5 w-3.5" /> Publish Live
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Brand Name">
              <input
                className={inputCls}
                value={siteInfo.brandName || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, brandName: e.target.value })}
              />
            </Field>
            <Field label="Title / Role">
              <input
                className={inputCls}
                value={siteInfo.title || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, title: e.target.value })}
              />
            </Field>
            <Field label="Hero Eyebrow">
              <input
                className={inputCls}
                value={siteInfo.heroEyebrow || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, heroEyebrow: e.target.value })}
              />
            </Field>
            <Field label="Hero Heading">
              <input
                className={inputCls}
                value={siteInfo.heroHeading || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, heroHeading: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <input
                className={inputCls}
                value={siteInfo.email || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, email: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <input
                className={inputCls}
                value={siteInfo.phone || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, phone: e.target.value })}
              />
            </Field>
            <Field label="Location">
              <input
                className={inputCls}
                value={siteInfo.location || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, location: e.target.value })}
              />
            </Field>
            <Field label="Behance URL">
              <input
                className={inputCls}
                value={siteInfo.socialLinks?.behance || ''}
                onChange={(e) =>
                  setSiteInfo({
                    ...siteInfo,
                    socialLinks: { ...(siteInfo.socialLinks || {}), behance: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Avatar URL">
              <input
                className={inputCls}
                value={siteInfo.avatarUrl || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, avatarUrl: e.target.value })}
              />
            </Field>
            <Field label="Hero Banner URL">
              <input
                className={inputCls}
                value={siteInfo.bannerUrl || ''}
                onChange={(e) => setSiteInfo({ ...siteInfo, bannerUrl: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Hero Subheading">
            <textarea
              rows={2}
              className={inputCls}
              value={siteInfo.heroSubheading || ''}
              onChange={(e) => setSiteInfo({ ...siteInfo, heroSubheading: e.target.value })}
            />
          </Field>

          <Field label="Availability Copy">
            <textarea
              rows={2}
              className={inputCls}
              value={siteInfo.availability || ''}
              onChange={(e) => setSiteInfo({ ...siteInfo, availability: e.target.value })}
            />
          </Field>

          <Field label="Bio Paragraphs (one per line)">
            <textarea
              rows={6}
              className={inputCls}
              value={(siteInfo.bioParagraphs || []).join('\n\n')}
              onChange={(e) =>
                setSiteInfo({
                  ...siteInfo,
                  bioParagraphs: e.target.value.split(/\n{2,}/).filter(Boolean),
                })
              }
            />
          </Field>

          <Field label="Footer Text">
            <input
              className={inputCls}
              value={siteInfo.footerText || ''}
              onChange={(e) => setSiteInfo({ ...siteInfo, footerText: e.target.value })}
            />
          </Field>

          <Field label="Footer Tagline">
            <textarea
              rows={2}
              className={inputCls}
              value={siteInfo.footerTagline || ''}
              onChange={(e) => setSiteInfo({ ...siteInfo, footerTagline: e.target.value })}
            />
          </Field>

          {/* Browser Tab, Favicon & Meta Description */}
          <div className="space-y-4 border-t border-[#262626] pt-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
              Favicon, Logo &amp; Meta Description
            </span>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Browser Tab Title (Meta Title)">
                <input
                  className={inputCls}
                  placeholder="Himani Khandagale — Production Designer (PD)"
                  value={seoSettings?.metaTitle || ''}
                  onChange={(e) =>
                    setSeoSettings({ ...(seoSettings || {}), metaTitle: e.target.value })
                  }
                />
              </Field>
              <Field label="Favicon URL">
                <div className="flex items-center gap-2">
                  {designSettings?.faviconUrl && (
                    <img
                      src={designSettings.faviconUrl}
                      alt="Favicon preview"
                      className="h-9 w-9 shrink-0 border border-[#2A2A2A] bg-black object-contain p-1"
                    />
                  )}
                  <input
                    className={inputCls}
                    placeholder="https://... or /storage/images/favicon.png"
                    value={designSettings?.faviconUrl || ''}
                    onChange={(e) =>
                      setDesignSettings({ ...(designSettings || {}), faviconUrl: e.target.value })
                    }
                  />
                </div>
              </Field>
              <Field label="Navbar Logo URL (optional)">
                <input
                  className={inputCls}
                  placeholder="Leave blank to show brand name text"
                  value={designSettings?.logoUrl || ''}
                  onChange={(e) =>
                    setDesignSettings({ ...(designSettings || {}), logoUrl: e.target.value })
                  }
                />
              </Field>
              <Field label="Share / OG Image URL (optional)">
                <input
                  className={inputCls}
                  placeholder="https://... image shown on WhatsApp/LinkedIn share"
                  value={seoSettings?.ogImage || ''}
                  onChange={(e) =>
                    setSeoSettings({ ...(seoSettings || {}), ogImage: e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Site Description (Meta Description)">
              <textarea
                rows={2}
                className={inputCls}
                placeholder="Portfolio description shown on Google and social links"
                value={seoSettings?.metaDescription || ''}
                onChange={(e) =>
                  setSeoSettings({ ...(seoSettings || {}), metaDescription: e.target.value })
                }
              />
            </Field>
          </div>

          {/* Homepage Headings, Buttons & Cards */}
          <div className="space-y-4 border-t border-[#262626] pt-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
              Homepage Headings, Buttons &amp; Cards
            </span>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Hero Primary Button">
                <input
                  className={inputCls}
                  placeholder="Explore Commercials"
                  value={siteInfo.heroPrimaryCta || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, heroPrimaryCta: e.target.value })}
                />
              </Field>
              <Field label="Hero Secondary Button">
                <input
                  className={inputCls}
                  placeholder="Movies & Web Series"
                  value={siteInfo.heroSecondaryCta || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, heroSecondaryCta: e.target.value })}
                />
              </Field>
              <Field label="Portfolio Eyebrow">
                <input
                  className={inputCls}
                  placeholder="01 / Portfolio"
                  value={siteInfo.portfolioEyebrow || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, portfolioEyebrow: e.target.value })}
                />
              </Field>
              <Field label="Portfolio Heading">
                <input
                  className={inputCls}
                  placeholder="Selected Works"
                  value={siteInfo.portfolioHeading || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, portfolioHeading: e.target.value })}
                />
              </Field>
              <Field label="Behance Button Label">
                <input
                  className={inputCls}
                  placeholder="Behance Portfolio"
                  value={siteInfo.behanceLabel || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, behanceLabel: e.target.value })}
                />
              </Field>
              <Field label="About Eyebrow">
                <input
                  className={inputCls}
                  placeholder="02 / Profile"
                  value={siteInfo.aboutEyebrow || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, aboutEyebrow: e.target.value })}
                />
              </Field>
              <Field label="About Heading">
                <input
                  className={inputCls}
                  placeholder="About Me"
                  value={siteInfo.aboutHeading || ''}
                  onChange={(e) => setSiteInfo({ ...siteInfo, aboutHeading: e.target.value })}
                />
              </Field>
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#888888]">
                Portfolio Cards (3 Cards)
              </span>
              {[
                {
                  to: '/commercial',
                  eyebrow: '01 / Advertising & Brand Films',
                  title: 'Commercial Work',
                  description:
                    '100+ television commercials and brand films crafted as Production Designer (PD).',
                  cta: 'Open Commercials',
                },
                {
                  to: '/movies-web-series',
                  eyebrow: '02 / Cinema & OTT Originals',
                  title: 'Movies & Web Series',
                  description: '10 films and series across long-form narrative storytelling.',
                  cta: 'Open Narrative',
                },
                {
                  to: '/features',
                  eyebrow: '03 / PD & Set Decorator',
                  title: 'Features',
                  description:
                    'Selected Production Designer (PD) and Set Decorator feature works.',
                  cta: 'Open Features',
                },
              ].map((fallbackCard, idx) => {
                const cards =
                  Array.isArray(siteInfo.workCards) && siteInfo.workCards.length === 3
                    ? siteInfo.workCards
                    : [
                        { to: '/commercial', eyebrow: '01 / Advertising & Brand Films', title: 'Commercial Work', description: '100+ television commercials and brand films crafted as Production Designer (PD).', cta: 'Open Commercials' },
                        { to: '/movies-web-series', eyebrow: '02 / Cinema & OTT Originals', title: 'Movies & Web Series', description: '10 films and series across long-form narrative storytelling.', cta: 'Open Narrative' },
                        { to: '/features', eyebrow: '03 / PD & Set Decorator', title: 'Features', description: 'Selected Production Designer (PD) and Set Decorator feature works.', cta: 'Open Features' },
                      ];
                const card = { ...fallbackCard, ...(cards[idx] || {}) };
                const updateCard = (patch) => {
                  const next = cards.map((c, i) => (i === idx ? { ...card, ...patch } : c));
                  setSiteInfo({ ...siteInfo, workCards: next });
                };
                return (
                  <div
                    key={fallbackCard.to}
                    className="grid grid-cols-1 gap-3 border border-[#262626] bg-[#0A0A0A] p-3 md:grid-cols-2"
                  >
                    <Field label={`Card ${idx + 1} Eyebrow`}>
                      <input
                        className={inputCls}
                        value={card.eyebrow || ''}
                        onChange={(e) => updateCard({ eyebrow: e.target.value })}
                      />
                    </Field>
                    <Field label={`Card ${idx + 1} Title`}>
                      <input
                        className={inputCls}
                        value={card.title || ''}
                        onChange={(e) => updateCard({ title: e.target.value })}
                      />
                    </Field>
                    <Field label={`Card ${idx + 1} Description`}>
                      <input
                        className={inputCls}
                        value={card.description || ''}
                        onChange={(e) => updateCard({ description: e.target.value })}
                      />
                    </Field>
                    <Field label={`Card ${idx + 1} Button Label`}>
                      <input
                        className={inputCls}
                        value={card.cta || ''}
                        onChange={(e) => updateCard({ cta: e.target.value })}
                      />
                    </Field>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Social Links CRUD */}
          <div className="space-y-3 border-t border-[#262626] pt-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
              Social Links
            </span>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {['instagram', 'linkedin', 'imdb', 'vimeo'].map((key) => (
                <Field key={key} label={key.toUpperCase()}>
                  <input
                    className={inputCls}
                    placeholder={`https://${key}.com/...`}
                    value={siteInfo.socialLinks?.[key] || ''}
                    onChange={(e) =>
                      setSiteInfo({
                        ...siteInfo,
                        socialLinks: { ...(siteInfo.socialLinks || {}), [key]: e.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </div>
          </div>

          {/* Highlights / Stats CRUD */}
          <div className="space-y-3 border-t border-[#262626] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
                Homepage Stats Strip
              </span>
              <button
                type="button"
                onClick={() =>
                  setSiteInfo({
                    ...siteInfo,
                    stats: [...(siteInfo.stats || []), { value: '', label: '' }],
                  })
                }
                className={btnSecondaryCls}
              >
                <Plus className="h-3.5 w-3.5" /> Add Stat
              </button>
            </div>
            <div className="space-y-2">
              {(siteInfo.stats || []).map((st, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2">
                  <input
                    className="w-32 border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white"
                    placeholder="Value (e.g. 100+)"
                    value={st.value || ''}
                    onChange={(e) => {
                      const next = [...(siteInfo.stats || [])];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setSiteInfo({ ...siteInfo, stats: next });
                    }}
                  />
                  <input
                    className="flex-1 border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white"
                    placeholder="Label"
                    value={st.label || ''}
                    onChange={(e) => {
                      const next = [...(siteInfo.stats || [])];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSiteInfo({ ...siteInfo, stats: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSiteInfo({
                        ...siteInfo,
                        stats: (siteInfo.stats || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="border border-[#2A2A2A] p-2 text-[#888888] hover:border-red-500/40 hover:text-red-400"
                    title="Delete stat"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROJECTS TAB */}
      {subTab === 'projects' && (
        <div className="space-y-4">
          <div className="space-y-3 border border-[#262626] bg-[#141414] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, director, category, role, or year…"
                className="min-w-[240px] flex-1 border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#666666] outline-none focus:border-white"
              />
              <button
                type="button"
                onClick={() => setEditingProject({ ...EMPTY_PROJECT })}
                className={btnPrimaryCls}
              >
                <Plus className="h-3.5 w-3.5" /> New Project
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
                className="border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Sections</option>
                <option value="commercial">Commercials</option>
                <option value="movies-web-series">Films &amp; Web Series</option>
                <option value="features">Features</option>
              </select>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Roles</option>
                <option value="production-designer">Production Designer (PD)</option>
                <option value="set-decorator">Set Decorator</option>
                <option value="art-director">Art Director</option>
                <option value="set-designer">Set Designer</option>
                <option value="other">Other</option>
              </select>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Categories</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Years</option>
                {allYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <div className="flex items-center gap-1 border-l border-[#2A2A2A] pl-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category…"
                  className="w-32 border border-[#2A2A2A] bg-[#0A0A0A] px-2.5 py-2 text-xs text-white"
                />
                <button type="button" onClick={addCategory} className={btnSecondaryCls}>
                  Add
                </button>
                <button type="button" onClick={() => setShowCatModal(true)} className={btnSecondaryCls}>
                  Manage
                </button>
              </div>
            </div>
          </div>

          <BulkActionBar
            count={selectedProjectIds.length}
            onClear={() => setSelectedProjectIds([])}
          >
            <button type="button" onClick={() => runProjectsBulk('feature')} className={btnSecondaryCls}>
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Feature
            </button>
            <button type="button" onClick={() => runProjectsBulk('unfeature')} className={btnSecondaryCls}>
              Unfeature
            </button>
            <button type="button" onClick={() => runProjectsBulk('publish')} className={btnSecondaryCls}>
              Publish
            </button>
            <button type="button" onClick={() => runProjectsBulk('draft')} className={btnSecondaryCls}>
              Draft
            </button>
            <select
              value={bulkCategory}
              onChange={(e) => {
                const v = e.target.value;
                setBulkCategory('');
                if (v) runProjectsBulk('setCategory', v);
              }}
              className="border border-[#2A2A2A] bg-[#0A0A0A] px-2.5 py-2 text-xs text-white"
            >
              <option value="">Move Category…</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => runProjectsBulk('delete')}
              className="border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
            >
              Delete
            </button>
          </BulkActionBar>

          <div className="overflow-x-auto border border-[#262626] bg-[#141414]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#262626] bg-[#0E0E0E] text-[10px] uppercase tracking-[0.16em] text-[#888888]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all projects"
                      checked={
                        filteredProjects.length > 0 &&
                        filteredProjects.every((p) => selectedProjectIds.includes(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedProjectIds(filteredProjects.map((p) => p.id));
                        } else {
                          setSelectedProjectIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-3 py-3 text-center">Carousel</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Section / Role</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Stats</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F1F1F]">
                {filteredProjects.map((p) => {
                  const fullIdx = projects.findIndex((item) => item.id === p.id);
                  const isSelected = selectedProjectIds.includes(p.id);
                  return (
                    <tr key={p.id} className={isSelected ? 'bg-[#1D1D1D]' : 'hover:bg-[#191919]'}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleProjectSelect(p.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveProject(fullIdx, -1)}
                            className="p-1 text-[#888888] hover:text-white"
                            title="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveProject(fullIdx, 1)}
                            className="p-1 text-[#888888] hover:text-white"
                            title="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleProjectFeatured(p)}
                          title={p.isFeatured ? 'Featured in Carousel (click to remove)' : 'Mark as Featured in Carousel'}
                          className={`inline-flex items-center justify-center rounded p-1 transition-colors ${
                            p.isFeatured
                              ? 'text-amber-400 hover:text-amber-300'
                              : 'text-[#555555] hover:text-amber-300'
                          }`}
                        >
                          <Star className={`h-4 w-4 ${p.isFeatured ? 'fill-current' : ''}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-16 shrink-0 overflow-hidden border border-[#2A2A2A] bg-[#0A0A0A]">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#555555]">
                                <Film className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-white">{p.title}</p>
                            <p className="text-[11px] text-[#888888]">
                              {p.year} {p.format ? `· ${p.format}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#A3A3A3]">
                        <div>{p.section}</div>
                        <div className="text-[10px] text-[#666666]">{p.role}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{p.category || 'General'}</Badge>
                      </td>
                      <td className="px-4 py-3 text-[#888888]">
                        {p.views} views · {p.likes} likes
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => toggleProjectStatus(p)}>
                          <Badge tone={p.status === 'published' ? 'green' : 'amber'}>
                            {p.status}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingProject({ ...p, media: p.media || [] })}
                            className="p-1.5 text-[#A3A3A3] hover:text-white"
                            title="Edit"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProject(p)}
                            className="p-1.5 text-[#A3A3A3] hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXTRAS TAB */}
      {subTab === 'extras' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-[#A3A3A3]">
              <input
                type="checkbox"
                checked={extras.length > 0 && extras.every((e) => selectedExtraIds.includes(e.id))}
                onChange={(e) =>
                  setSelectedExtraIds(e.target.checked ? extras.map((x) => x.id) : [])
                }
              />
              Select All
            </label>
            <div className="flex gap-2">
              {['faq', 'testimonial', 'team'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setEditingExtra({
                      type,
                      pageSlug: 'home',
                      title: '',
                      subtitle: '',
                      body: '',
                      isEnabled: true,
                      status: 'published',
                    })
                  }
                  className={btnSecondaryCls}
                >
                  <Plus className="h-3.5 w-3.5" /> Add {type}
                </button>
              ))}
            </div>
          </div>

          <BulkActionBar count={selectedExtraIds.length} onClear={() => setSelectedExtraIds([])}>
            <button type="button" onClick={() => runExtrasBulk('publish')} className={btnSecondaryCls}>Publish</button>
            <button type="button" onClick={() => runExtrasBulk('draft')} className={btnSecondaryCls}>Draft</button>
            <button type="button" onClick={() => runExtrasBulk('enable')} className={btnSecondaryCls}>Enable</button>
            <button type="button" onClick={() => runExtrasBulk('disable')} className={btnSecondaryCls}>Disable</button>
            <button
              type="button"
              onClick={() => runExtrasBulk('delete')}
              className="border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
            >
              Delete
            </button>
          </BulkActionBar>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {extras.map((ex) => {
              const isSelected = selectedExtraIds.includes(ex.id);
              return (
              <div key={ex.id} className={`border p-5 ${isSelected ? 'border-white bg-[#1A1A1A]' : 'border-[#262626] bg-[#141414]'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleExtraSelect(ex.id)}
                      />
                      <Badge tone="blue">{ex.type}</Badge>
                      <Badge tone={ex.status === 'published' ? 'green' : 'amber'}>{ex.status}</Badge>
                    </div>
                    <h4 className="pt-1 font-medium text-white">{ex.title}</h4>
                    {ex.subtitle && <p className="text-xs text-[#888888]">{ex.subtitle}</p>}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingExtra(ex)}
                      className="p-1.5 text-[#888888] hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExtra(ex)}
                      className="p-1.5 text-[#888888] hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#A3A3A3]">{ex.body}</p>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PROJECT EDITOR MODAL */}
      <Modal
        open={Boolean(editingProject)}
        title={editingProject?.id ? 'Edit Project' : 'New Project'}
        onClose={() => setEditingProject(null)}
        maxWidth="max-w-4xl"
      >
        {editingProject && (
          <form onSubmit={saveProject} className="space-y-5">
            {/* Core: Title & Category (Behance-style quick post) */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <Field label="Project Title">
                  <input
                    required
                    placeholder="e.g. Nike Air Campaign"
                    className={inputCls}
                    value={editingProject.title}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Category">
                <select
                  className={inputCls}
                  value={editingProject.section}
                  onChange={(e) => setEditingProject({ ...editingProject, section: e.target.value })}
                >
                  <option value="commercial">Commercials</option>
                  <option value="movies-web-series">Films &amp; Web Series</option>
                  <option value="features">Features</option>
                </select>
              </Field>
            </div>

            {/* Cover Image */}
            <Field label="Cover Image" hint="Optional if using a video link">
              <div className="flex items-center gap-2">
                {editingProject.imageUrl && (
                  <img
                    src={editingProject.imageUrl}
                    alt=""
                    className="h-10 w-16 shrink-0 border border-[#2A2A2A] bg-black object-cover"
                  />
                )}
                <input
                  className={inputCls}
                  placeholder="Paste image URL or pick from Media Library"
                  value={editingProject.imageUrl || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, imageUrl: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setPickerState({ open: true, target: 'imageUrl', kind: 'image' })}
                  className={btnSecondaryCls}
                  title="Pick from Media Library"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>
              </div>
            </Field>

            {/* Single Smart Video / Embed Link */}
            <div className="space-y-2 border border-[#262626] bg-[#0A0A0A] p-4">
              <Field
                label="Video or Embed Link"
                hint="YouTube, Vimeo, Behance, MP4, Cloudinary, or <iframe>"
              >
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    placeholder="Paste any video URL, MP4 link, or <iframe> embed code"
                    value={editingProject.embedUrl || editingProject.videoUrl || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const trimmed = val.trim();
                      const isDirectFile =
                        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(trimmed) ||
                        (/res\.cloudinary\.com\/.+\/video\//i.test(trimmed) && !trimmed.startsWith('<'));
                      if (!trimmed) {
                        setEditingProject({ ...editingProject, embedUrl: '', videoUrl: '' });
                      } else if (isDirectFile) {
                        setEditingProject({ ...editingProject, videoUrl: val, embedUrl: '' });
                      } else {
                        setEditingProject({ ...editingProject, embedUrl: val, videoUrl: '' });
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPickerState({ open: true, target: 'videoUrl', kind: 'video' })}
                    className={btnSecondaryCls}
                    title="Pick video from Media Library"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Field>
              {(() => {
                if (!editingProject.embedUrl?.trim()) return null;
                const parsed = parseVideoEmbed(editingProject.embedUrl);
                if (!parsed?.valid) {
                  return (
                    <p className="text-xs text-red-400">
                      {parsed?.error || 'Invalid video embed URL.'}
                    </p>
                  );
                }
                return (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-emerald-400">
                      <span>✓ Ready to embed ({parsed.platform})</span>
                      <button
                        type="button"
                        onClick={() => setEditingProject({ ...editingProject, embedUrl: parsed.embedUrl })}
                        className="underline hover:text-white"
                      >
                        Clean URL
                      </button>
                    </div>
                    <div className="relative aspect-video w-full overflow-hidden border border-[#2A2A2A] bg-black">
                      <iframe
                        src={parsed.embedUrl}
                        title="Embed preview"
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowFullScreen
                        sandbox="allow-scripts allow-same-origin allow-presentation"
                        className="h-full w-full border-0"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>

            <Field label="Description" hint="Optional">
              <textarea
                rows={3}
                className={inputCls}
                placeholder="Tell the story behind this project..."
                value={editingProject.description || ''}
                onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
              />
            </Field>

            {/* Optional Credits (collapsed by default for effortless posting) */}
            <details className="group border border-[#262626] bg-[#0A0A0A]" open={Boolean(editingProject.id)}>
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#A3A3A3] transition-colors hover:text-white">
                <span>Credits &amp; Details (Optional)</span>
                <span className="text-[10px] text-[#666666] group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <div className="grid grid-cols-1 gap-4 border-t border-[#262626] p-4 md:grid-cols-2">
                <Field label="Production House">
                  <input
                    className={inputCls}
                    placeholder="Production house name"
                    value={editingProject.subtitle || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, subtitle: e.target.value })}
                  />
                </Field>
                <Field label="Director">
                  <input
                    className={inputCls}
                    placeholder="Director name"
                    value={editingProject.director || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, director: e.target.value })}
                  />
                </Field>
                <Field label="Year">
                  <input
                    className={inputCls}
                    placeholder="e.g. 2025"
                    value={editingProject.year || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, year: e.target.value })}
                  />
                </Field>
                <Field label="Role">
                  <select
                    className={inputCls}
                    value={editingProject.role}
                    onChange={(e) => setEditingProject({ ...editingProject, role: e.target.value })}
                  >
                    <option value="production-designer">Production Designer (PD)</option>
                    <option value="set-decorator">Set Decorator</option>
                    <option value="art-director">Art Director</option>
                    <option value="set-designer">Set Designer</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Format">
                  <select
                    className={inputCls}
                    value={editingProject.format || 'Advertisement'}
                    onChange={(e) => setEditingProject({ ...editingProject, format: e.target.value })}
                  >
                    <option value="Advertisement">Advertisement</option>
                    <option value="Short Film">Short Film</option>
                    <option value="Feature Film">Feature Film</option>
                    <option value="Web Series">Web Series</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
                <Field label="Tag">
                  <input
                    list="cms-categories"
                    className={inputCls}
                    placeholder="e.g. Luxury, Automotive"
                    value={editingProject.category || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                  />
                  <datalist id="cms-categories">
                    {allCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </Field>
              </div>
            </details>

            {/* Multi-Slide Media Manager */}
            <div className="space-y-3 border border-[#262626] bg-[#0A0A0A] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
                  Project Slides (Images &amp; Videos)
                </span>
                <div className="flex gap-2">
                  <input
                    ref={slideFileRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => handleSlideUpload(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={uploadingSlide}
                    onClick={() => slideFileRef.current?.click()}
                    className={btnSecondaryCls}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingSlide ? 'Uploading…' : 'Upload Slide'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerState({ open: true, target: 'slide', kind: '' })}
                    className={btnSecondaryCls}
                  >
                    <FolderOpen className="h-3.5 w-3.5" /> Media Library
                  </button>
                </div>
              </div>

              {(editingProject.media || []).length === 0 ? (
                <p className="py-4 text-center text-xs text-[#666666]">
                  No slides attached yet. Upload an image/video or pick from the Media Library.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(editingProject.media || []).map((slide) => (
                    <div
                      key={slide.id}
                      className={`flex gap-3 border p-2.5 ${
                        slide.isCover ? 'border-white bg-[#161616]' : 'border-[#262626] bg-[#111111]'
                      }`}
                    >
                      <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden bg-black">
                        {slide.kind === 'image' ? (
                          <img src={slide.url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Film className="h-5 w-5 text-[#888888]" />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between gap-1.5">
                        <input
                          className="w-full border border-[#262626] bg-[#0A0A0A] px-2 py-1 text-xs text-white"
                          placeholder="Caption…"
                          value={slide.caption || ''}
                          onChange={(e) =>
                            setEditingProject((prev) => ({
                              ...prev,
                              media: prev.media.map((m) =>
                                m.id === slide.id ? { ...m, caption: e.target.value } : m
                              ),
                            }))
                          }
                        />
                        <div className="flex items-center justify-between text-[10px]">
                          <button
                            type="button"
                            onClick={() => setCoverSlide(slide.id)}
                            className={`inline-flex items-center gap-1 uppercase tracking-wider ${
                              slide.isCover ? 'text-amber-300' : 'text-[#888888] hover:text-white'
                            }`}
                          >
                            <Star className={`h-3 w-3 ${slide.isCover ? 'fill-current' : ''}`} />
                            {slide.isCover ? 'Cover' : 'Set Cover'}
                          </button>
                          <span className="inline-flex items-center gap-1 text-[#666666]">
                            {slide.kind === 'image' ? <ImageIcon className="h-3 w-3" /> : <Film className="h-3 w-3" />}
                            {slide.kind}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProject((prev) => ({
                                ...prev,
                                media: prev.media.filter((m) => m.id !== slide.id),
                              }))
                            }
                            className="text-red-400 hover:text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#262626] pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={editingProject.status}
                  onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value })}
                  className="border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-xs text-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#D4D4D4]">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProject.isFeatured)}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, isFeatured: e.target.checked })
                    }
                    className="accent-amber-400"
                  />
                  <Star className={`h-3.5 w-3.5 ${editingProject.isFeatured ? 'fill-amber-400 text-amber-400' : 'text-[#888888]'}`} />
                  Featured in Carousel
                </label>
              </div>
              <div className="flex gap-2">
                {editingProject.id && projects.some((p) => p.id === editingProject.id) && (
                  <button
                    type="button"
                    onClick={() => deleteProject(editingProject)}
                    className="inline-flex items-center gap-1.5 border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className={btnSecondaryCls}
                >
                  Cancel
                </button>
                <button type="submit" className={btnPrimaryCls}>
                  Save Project
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* CATEGORIES CRUD MODAL */}
      <Modal
        open={showCatModal}
        title="Manage Categories (Rename / Delete)"
        onClose={() => {
          setShowCatModal(false);
          setRenamingCat({ oldName: '', newName: '' });
        }}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {allCategories.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#666666]">No categories yet.</p>
          ) : (
            allCategories.map((cat) => {
              const isRenaming = renamingCat.oldName === cat;
              const count = projects.filter((p) => p.category === cat).length;
              return (
                <div
                  key={cat}
                  className="flex items-center justify-between gap-3 border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-xs"
                >
                  {isRenaming ? (
                    <input
                      autoFocus
                      className="flex-1 border border-white bg-[#141414] px-2 py-1 text-white outline-none"
                      value={renamingCat.newName}
                      onChange={(e) => setRenamingCat({ oldName: cat, newName: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && renameCategory(cat, renamingCat.newName)}
                    />
                  ) : (
                    <div>
                      <span className="font-medium text-white">{cat}</span>
                      <span className="ml-2 text-[10px] text-[#666666]">{count} project(s)</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    {isRenaming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => renameCategory(cat, renamingCat.newName)}
                          className="text-emerald-400 hover:underline"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingCat({ oldName: '', newName: '' })}
                          className="text-[#888888] hover:text-white"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setRenamingCat({ oldName: cat, newName: cat })}
                          className="p-1 text-[#888888] hover:text-white"
                          title="Rename category"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCategory(cat)}
                          className="p-1 text-[#888888] hover:text-red-400"
                          title="Delete category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      {/* EXTRA EDITOR MODAL */}
      <Modal
        open={Boolean(editingExtra)}
        title={editingExtra?.id ? `Edit ${editingExtra.type}` : `Add ${editingExtra?.type || 'Block'}`}
        onClose={() => setEditingExtra(null)}
        maxWidth="max-w-xl"
      >
        {editingExtra && (
          <form onSubmit={saveExtra} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select
                  className={inputCls}
                  value={editingExtra.type}
                  onChange={(e) => setEditingExtra({ ...editingExtra, type: e.target.value })}
                >
                  <option value="faq">FAQ</option>
                  <option value="testimonial">Testimonial</option>
                  <option value="team">Team</option>
                </select>
              </Field>
              <Field label="Page Slug">
                <input
                  className={inputCls}
                  placeholder="home / contact / global"
                  value={editingExtra.pageSlug || 'global'}
                  onChange={(e) => setEditingExtra({ ...editingExtra, pageSlug: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Title / Question / Name">
              <input
                required
                className={inputCls}
                value={editingExtra.title}
                onChange={(e) => setEditingExtra({ ...editingExtra, title: e.target.value })}
              />
            </Field>
            <Field label="Subtitle / Role / Label">
              <input
                className={inputCls}
                value={editingExtra.subtitle || ''}
                onChange={(e) => setEditingExtra({ ...editingExtra, subtitle: e.target.value })}
              />
            </Field>
            <Field label="Body">
              <textarea
                rows={4}
                className={inputCls}
                value={editingExtra.body || ''}
                onChange={(e) => setEditingExtra({ ...editingExtra, body: e.target.value })}
              />
            </Field>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-4 text-xs">
                <select
                  className="border border-[#2A2A2A] bg-[#0A0A0A] px-2.5 py-1.5 text-white"
                  value={editingExtra.status || 'published'}
                  onChange={(e) => setEditingExtra({ ...editingExtra, status: e.target.value })}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
                <label className="flex items-center gap-2 text-[#D4D4D4]">
                  <input
                    type="checkbox"
                    checked={editingExtra.isEnabled !== false}
                    onChange={(e) => setEditingExtra({ ...editingExtra, isEnabled: e.target.checked })}
                  />
                  Enabled
                </label>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditingExtra(null)} className={btnSecondaryCls}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimaryCls}>
                  Save
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <MediaPickerModal
        open={pickerState.open}
        kindFilter={pickerState.kind || ''}
        onClose={() => setPickerState({ open: false, target: '' })}
        onSelect={(item) => {
          if (pickerState.target === 'imageUrl') {
            setEditingProject((prev) => ({ ...prev, imageUrl: item.url }));
          } else if (pickerState.target === 'videoUrl') {
            setEditingProject((prev) => ({ ...prev, videoUrl: item.url }));
          } else if (pickerState.target === 'slide') {
            setEditingProject((prev) => ({
              ...prev,
              media: [
                ...(prev.media || []),
                {
                  id: `slide-${Date.now()}`,
                  kind: item.kind,
                  url: item.url,
                  caption: item.caption || item.original_name,
                  isCover: false,
                },
              ],
            }));
          }
        }}
      />
    </div>
  );
}
