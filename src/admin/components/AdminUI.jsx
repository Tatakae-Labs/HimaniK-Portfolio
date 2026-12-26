import { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Image as ImageIcon, Film } from 'lucide-react';
import { apiRequest, formatBytes } from '../api';

export function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 border px-4 py-3 text-xs shadow-2xl backdrop-blur-md ${
            t.type === 'error'
              ? 'border-red-500/40 bg-[#1A0D0D]/95 text-red-100'
              : 'border-white/20 bg-[#141414]/95 text-white'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span className="flex-1 leading-relaxed">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[#888888] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md border border-[#2A2A2A] bg-[#141414] p-6 shadow-2xl">
        <h3 className="font-display text-lg font-medium text-white">{title}</h3>
        <p className="mt-2 text-sm text-[#A3A3A3]">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="border border-[#2A2A2A] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#D4D4D4] hover:border-white hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] ${
              danger
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'bg-white text-[#0A0A0A] hover:bg-[#E5E5E5]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, maxWidth = 'max-w-3xl', children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full ${maxWidth} flex-col border border-[#2A2A2A] bg-[#111111] shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#262626] px-6 py-4">
          <h3 className="font-display text-base font-medium uppercase tracking-[0.14em] text-white">
            {title}
          </h3>
          <button type="button" onClick={onClose} className="text-[#888888] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#A3A3A3]">
          {label}
        </label>
        {hint && <span className="text-[10px] text-[#666666]">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export const inputCls =
  'w-full border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-[#555555] outline-none transition-colors focus:border-white';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#0A0A0A] transition-colors hover:bg-[#E5E5E5] disabled:opacity-50';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 border border-[#2A2A2A] bg-[#141414] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:border-white disabled:opacity-50';

export function Badge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'border-[#2A2A2A] bg-[#1A1A1A] text-[#D4D4D4]',
    green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    red: 'border-red-500/30 bg-red-500/10 text-red-300',
    blue: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  };
  return (
    <span className={`inline-flex items-center border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${tones[tone] || tones.neutral}`}>
      {children}
    </span>
  );
}

export function BulkActionBar({ count, onClear, children }) {
  if (!count) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-white/25 bg-[#181818] px-4 py-2.5 text-xs shadow-lg">
      <div className="flex items-center gap-3">
        <span className="font-medium text-white">{count} selected</span>
        <button
          type="button"
          onClick={onClear}
          className="text-[11px] uppercase tracking-[0.12em] text-[#888888] hover:text-white"
        >
          Clear
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function MediaPickerModal({ open, onClose, onSelect, kindFilter = '' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (kindFilter) params.set('kind', kindFilter);
    if (q) params.set('q', q);
    apiRequest(`/api/admin/media?${params.toString()}`)
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open, kindFilter, q]);

  return (
    <Modal open={open} title="Select From Media Library" onClose={onClose} maxWidth="max-w-4xl">
      <div className="mb-4 flex gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search media by filename, alt text, or caption…"
          className={inputCls}
        />
      </div>
      {loading ? (
        <p className="py-12 text-center text-xs uppercase tracking-[0.18em] text-[#888888]">
          Loading media…
        </p>
      ) : items.length === 0 ? (
        <p className="py-12 text-center text-xs text-[#888888]">
          No matching media items found. Upload files in the Media Library first.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item);
                onClose();
              }}
              className="group overflow-hidden border border-[#2A2A2A] bg-[#0A0A0A] text-left transition-colors hover:border-white"
            >
              <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-[#141414]">
                {item.kind === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.alt_text || item.original_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Film className="h-7 w-7 text-[#888888] group-hover:text-white" />
                )}
                <span className="absolute right-1.5 top-1.5 bg-black/75 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white">
                  {item.kind === 'image' ? <ImageIcon className="h-3 w-3" /> : 'VID'}
                </span>
              </div>
              <div className="p-2">
                <p className="truncate text-xs text-white">{item.original_name}</p>
                <p className="text-[10px] text-[#666666]">{formatBytes(item.size_bytes)}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
