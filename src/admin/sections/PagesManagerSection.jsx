import { useEffect, useState } from 'react';
import {
  Plus,
  Copy,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Edit3,
  Trash2,
  ExternalLink,
  Globe,
  Save,
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  Badge,
  BulkActionBar,
  Field,
  Modal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/AdminUI';

export default function PagesManagerSection({ notify, confirm, refreshPublicSite }) {
  const [pages, setPages] = useState([]);
  const [editing, setEditing] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const toggleSelect = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const runBulk = async (action) => {
    if (!selectedIds.length) return;
    const exec = async () => {
      try {
        const res = await apiRequest('/api/admin/pages/bulk', {
          method: 'POST',
          body: { ids: selectedIds, action },
        });
        notify(
          `Updated ${res.affected} page(s)${res.skippedSystem ? ` (${res.skippedSystem} system skipped)` : ''}.`
        );
        setSelectedIds([]);
        await loadPages();
        if (refreshPublicSite) refreshPublicSite();
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    if (action === 'delete') {
      confirm({
        title: 'Delete Selected Pages',
        message: `Delete selected custom pages? System pages will be skipped safely.`,
        danger: true,
        confirmLabel: 'Delete Custom',
        onConfirm: exec,
      });
    } else {
      await exec();
    }
  };

  const loadPages = async () => {
    try {
      const d = await apiRequest('/api/admin/pages');
      setPages(d.pages || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const savePage = async (publishNow = false) => {
    try {
      if (editing.id) {
        await apiRequest(`/api/admin/pages/${editing.id}`, {
          method: 'PUT',
          body: { ...editing, publish: publishNow },
        });
        notify(publishNow ? 'Page published live!' : 'Page saved as draft.');
      } else {
        await apiRequest('/api/admin/pages', {
          method: 'POST',
          body: { ...editing, status: publishNow ? 'published' : 'draft' },
        });
        notify('Page created.');
      }
      setEditing(null);
      await loadPages();
      if (refreshPublicSite) refreshPublicSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleVisible = async (p) => {
    await apiRequest(`/api/admin/pages/${p.id}`, {
      method: 'PUT',
      body: { isVisible: !p.isVisible },
    });
    notify(`${p.title} ${p.isVisible ? 'hidden' : 'visible'} in navigation.`);
    await loadPages();
    if (refreshPublicSite) refreshPublicSite();
  };

  const duplicatePage = async (p) => {
    await apiRequest(`/api/admin/pages/${p.id}/duplicate`, { method: 'POST' });
    notify(`Duplicated "${p.title}".`);
    await loadPages();
  };

  const movePage = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setPages(next);
    await apiRequest('/api/admin/pages/reorder', {
      method: 'PUT',
      body: { orderedIds: next.map((p) => p.id) },
    });
    notify('Navigation order saved.');
    if (refreshPublicSite) refreshPublicSite();
  };

  const deletePage = (p) => {
    confirm({
      title: 'Delete Custom Page',
      message: `Delete "/${p.slug}" permanently?`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await apiRequest(`/api/admin/pages/${p.id}`, { method: 'DELETE' });
          notify('Page deleted.');
          await loadPages();
          if (refreshPublicSite) refreshPublicSite();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  const addSection = (type = 'text') => {
    setEditing((prev) => ({
      ...prev,
      sections: [
        ...(prev.sections || []),
        { id: `sec-${Date.now()}`, type, heading: '', body: '', imageUrl: '', ctaLabel: '', ctaUrl: '' },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Structure</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            Pages Manager
          </h2>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              navLabel: '',
              metaTitle: '',
              metaDescription: '',
              isVisible: true,
              status: 'draft',
              sections: [{ id: `sec-${Date.now()}`, type: 'hero', heading: '', body: '' }],
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" /> New Custom Page
        </button>
      </div>

      <BulkActionBar count={selectedIds.length} onClear={() => setSelectedIds([])}>
        <button type="button" onClick={() => runBulk('publish')} className={btnSecondaryCls}>Publish</button>
        <button type="button" onClick={() => runBulk('draft')} className={btnSecondaryCls}>Draft</button>
        <button type="button" onClick={() => runBulk('show')} className={btnSecondaryCls}>Show</button>
        <button type="button" onClick={() => runBulk('hide')} className={btnSecondaryCls}>Hide</button>
        <button
          type="button"
          onClick={() => runBulk('delete')}
          className="border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
        >
          Delete Custom
        </button>
      </BulkActionBar>

      <div className="overflow-x-auto border border-[#262626] bg-[#141414]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#262626] bg-[#0E0E0E] text-[10px] uppercase tracking-[0.16em] text-[#888888]">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={pages.length > 0 && pages.every((p) => selectedIds.includes(p.id))}
                  onChange={(e) => setSelectedIds(e.target.checked ? pages.map((p) => p.id) : [])}
                />
              </th>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Page</th>
              <th className="px-4 py-3">Nav Label</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F1F1F]">
            {pages.map((p, idx) => (
              <tr key={p.id} className={selectedIds.includes(p.id) ? 'bg-[#1D1D1D]' : 'hover:bg-[#191919]'}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggleSelect(p.id)}
                  />
                </td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => movePage(idx, -1)} className="p-1 text-[#888888] hover:text-white">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => movePage(idx, 1)} className="p-1 text-[#888888] hover:text-white">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{p.title}</span>
                    {p.isSystem && <Badge tone="blue">System</Badge>}
                  </div>
                  <span className="text-[11px] text-[#666666]">/{p.slug === 'home' ? '' : p.slug}</span>
                </td>
                <td className="px-4 py-3 text-[#A3A3A3]">{p.navLabel}</td>
                <td className="px-4 py-3">
                  <Badge tone={p.status === 'published' ? 'green' : 'amber'}>{p.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <a
                      href={`/?preview=1#/${p.slug === 'home' ? '' : p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Preview draft"
                      className="p-1.5 text-[#888888] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button type="button" onClick={() => toggleVisible(p)} className="p-1.5 text-[#888888] hover:text-white" title="Toggle visibility">
                      {p.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button type="button" onClick={() => duplicatePage(p)} className="p-1.5 text-[#888888] hover:text-white" title="Duplicate">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setEditing({ ...p, sections: p.draftSections || p.sections || [] })} className="p-1.5 text-[#888888] hover:text-white" title="Edit">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {!p.isSystem && (
                      <button type="button" onClick={() => deletePage(p)} className="p-1.5 text-[#888888] hover:text-red-400" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(editing)} title={editing?.id ? `Edit Page: ${editing.title}` : 'New Custom Page'} onClose={() => setEditing(null)} maxWidth="max-w-3xl">
        {editing && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Title">
                <input className={inputCls} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </Field>
              <Field label="Slug" hint={editing.isSystem ? 'Locked for system page' : 'URL path'}>
                <input
                  className={inputCls}
                  disabled={editing.isSystem}
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                />
              </Field>
              <Field label="Nav Label">
                <input className={inputCls} value={editing.navLabel || ''} onChange={(e) => setEditing({ ...editing, navLabel: e.target.value })} />
              </Field>
              <Field label="Meta Title">
                <input className={inputCls} value={editing.metaTitle || ''} onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })} />
              </Field>
            </div>
            <Field label="Meta Description">
              <textarea rows={2} className={inputCls} value={editing.metaDescription || ''} onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="OG Image URL">
                <input className={inputCls} placeholder="https://..." value={editing.ogImage || ''} onChange={(e) => setEditing({ ...editing, ogImage: e.target.value })} />
              </Field>
              <Field label="Canonical URL">
                <input className={inputCls} placeholder="https://..." value={editing.canonicalUrl || ''} onChange={(e) => setEditing({ ...editing, canonicalUrl: e.target.value })} />
              </Field>
            </div>

            <div className="space-y-3 border border-[#262626] bg-[#0A0A0A] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white">
                  Reusable Sections
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => addSection('hero')} className={btnSecondaryCls}>+ Hero</button>
                  <button type="button" onClick={() => addSection('text')} className={btnSecondaryCls}>+ Text</button>
                  <button type="button" onClick={() => addSection('cta')} className={btnSecondaryCls}>+ CTA</button>
                </div>
              </div>
              {(editing.sections || []).map((sec, i) => (
                <div key={sec.id} className="space-y-2 border border-[#262626] bg-[#141414] p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge>{sec.type}</Badge>
                      <button
                        type="button"
                        onClick={() => {
                          if (i === 0) return;
                          setEditing((prev) => {
                            const next = [...prev.sections];
                            const [m] = next.splice(i, 1);
                            next.splice(i - 1, 0, m);
                            return { ...prev, sections: next };
                          });
                        }}
                        className="text-[#888888] hover:text-white"
                        title="Move section up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (i >= editing.sections.length - 1) return;
                          setEditing((prev) => {
                            const next = [...prev.sections];
                            const [m] = next.splice(i, 1);
                            next.splice(i + 1, 0, m);
                            return { ...prev, sections: next };
                          });
                        }}
                        className="text-[#888888] hover:text-white"
                        title="Move section down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing((prev) => ({
                          ...prev,
                          sections: prev.sections.filter((s) => s.id !== sec.id),
                        }))
                      }
                      className="text-[11px] text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    className={inputCls}
                    placeholder="Section heading"
                    value={sec.heading || ''}
                    onChange={(e) =>
                      setEditing((prev) => {
                        const next = [...prev.sections];
                        next[i] = { ...next[i], heading: e.target.value };
                        return { ...prev, sections: next };
                      })
                    }
                  />
                  <textarea
                    rows={2}
                    className={inputCls}
                    placeholder="Section copy…"
                    value={sec.body || ''}
                    onChange={(e) =>
                      setEditing((prev) => {
                        const next = [...prev.sections];
                        next[i] = { ...next[i], body: e.target.value };
                        return { ...prev, sections: next };
                      })
                    }
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      className={inputCls}
                      placeholder="Image URL (optional)"
                      value={sec.imageUrl || ''}
                      onChange={(e) =>
                        setEditing((prev) => {
                          const next = [...prev.sections];
                          next[i] = { ...next[i], imageUrl: e.target.value };
                          return { ...prev, sections: next };
                        })
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="CTA Label (optional)"
                      value={sec.ctaLabel || ''}
                      onChange={(e) =>
                        setEditing((prev) => {
                          const next = [...prev.sections];
                          next[i] = { ...next[i], ctaLabel: e.target.value };
                          return { ...prev, sections: next };
                        })
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="CTA URL (optional)"
                      value={sec.ctaUrl || ''}
                      onChange={(e) =>
                        setEditing((prev) => {
                          const next = [...prev.sections];
                          next[i] = { ...next[i], ctaUrl: e.target.value };
                          return { ...prev, sections: next };
                        })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#262626] pt-4">
              <button type="button" onClick={() => savePage(false)} className={btnSecondaryCls}>
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => savePage(true)} className={btnPrimaryCls}>
                <Globe className="h-3.5 w-3.5" /> Publish Live
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
