import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  Image as ImageIcon,
  FileText,
  Palette,
  Search,
  Inbox,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { apiRequest } from './api';
import { useSite } from '../context/SiteContext';
import { ToastContainer, ConfirmDialog, Field, btnPrimaryCls, inputCls } from './components/AdminUI';
import OverviewSection from './sections/OverviewSection';
import ContentProjectsSection from './sections/ContentProjectsSection';
import MediaLibrarySection from './sections/MediaLibrarySection';
import PagesManagerSection from './sections/PagesManagerSection';
import DesignThemeSection from './sections/DesignThemeSection';
import SeoSitemapSection from './sections/SeoSitemapSection';
import InquiriesAccountSection from './sections/InquiriesAccountSection';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'content', label: 'Content & Projects', icon: FolderKanban },
  { id: 'media', label: 'Media Library', icon: ImageIcon },
  { id: 'pages', label: 'Pages Manager', icon: FileText },
  { id: 'design', label: 'Design & Theme', icon: Palette },
  { id: 'seo', label: 'SEO & Sitemap', icon: Search },
  { id: 'inquiries', label: 'Inquiries & Logs', icon: Inbox },
];

export default function AdminApp() {
  const { refreshSite } = useSite();
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({ open: false });

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const confirm = useCallback(({ title, message, confirmLabel, danger, onConfirm }) => {
    setConfirmState({
      open: true,
      title,
      message,
      confirmLabel,
      danger,
      onConfirm: async () => {
        setConfirmState({ open: false });
        await onConfirm();
      },
    });
  }, []);

  useEffect(() => {
    document.title = 'CMS Admin — Himani Khandagale';
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => setUser(d?.user || null))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const d = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: loginForm,
      });
      setUser(d.user);
      notify('Signed in successfully.');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    notify('Signed out.');
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-xs uppercase tracking-[0.22em] text-[#888888]">
        Verifying session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] px-6">
        <div className="w-full max-w-md border border-[#262626] bg-[#141414] p-8">
          <p className="font-display text-[11px] uppercase tracking-[0.22em] text-[#888888]">
            Himani Khandagale · Portfolio CMS
          </p>
          <h1 className="mt-2 font-display text-2xl font-medium text-white">
            Admin Sign In
          </h1>
          <p className="mt-2 text-xs text-[#888888]">
            Sign in with your administrator or editor credentials to manage content,
            Cloudinary video assets, pages, and inquiries.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {loginError && (
              <div className="border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {loginError}
              </div>
            )}
            <Field label="Email">
              <input
                type="email"
                required
                className={inputCls}
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="himanikhandagale1996@gmail.com"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                className={inputCls}
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="••••••••••••"
              />
            </Field>
            <button type="submit" disabled={loggingIn} className={`${btnPrimaryCls} w-full py-3`}>
              {loggingIn ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 border-t border-[#262626] pt-4 text-center">
            <a href="/" className="text-xs text-[#888888] hover:text-white">
              ← Back to Live Website
            </a>
          </div>
        </div>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-[#F5F5F5]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#262626] bg-[#0E0E0E] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#262626] px-5">
          <div>
            <p className="font-display text-xs font-medium tracking-[0.18em] text-white">
              HK · CMS ADMIN
            </p>
            <p className="text-[10px] text-[#666666]">SQLite + Cloudinary</p>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="text-[#888888] lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? 'bg-white font-medium text-[#0A0A0A]'
                    : 'text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#262626] p-4 text-xs">
          <div>
            <p className="truncate font-medium text-white">{user.name}</p>
            <p className="truncate text-[11px] text-[#666666]">
              {user.email} · {user.role}
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 border border-[#2A2A2A] py-2 text-[10px] uppercase tracking-[0.12em] text-[#D4D4D4] hover:border-white hover:text-white"
            >
              <ExternalLink className="h-3 w-3" /> Live Site
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 border border-[#2A2A2A] px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-[#D4D4D4] hover:border-red-500/40 hover:text-red-300"
            >
              <LogOut className="h-3 w-3" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#262626] bg-[#0A0A0A] px-6 lg:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} className="text-white">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-xs tracking-[0.18em] text-white">HK · CMS</span>
          <span className="w-5" />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6 md:p-10">
          {activeTab === 'overview' && (
            <OverviewSection onNavigate={setActiveTab} notify={notify} />
          )}
          {activeTab === 'content' && (
            <ContentProjectsSection
              notify={notify}
              confirm={confirm}
              refreshPublicSite={refreshSite}
            />
          )}
          {activeTab === 'media' && (
            <MediaLibrarySection user={user} notify={notify} confirm={confirm} />
          )}
          {activeTab === 'pages' && (
            <PagesManagerSection
              notify={notify}
              confirm={confirm}
              refreshPublicSite={refreshSite}
            />
          )}
          {activeTab === 'design' && (
            <DesignThemeSection notify={notify} refreshPublicSite={refreshSite} />
          )}
          {activeTab === 'seo' && (
            <SeoSitemapSection notify={notify} refreshPublicSite={refreshSite} />
          )}
          {activeTab === 'inquiries' && (
            <InquiriesAccountSection
              user={user}
              onUserUpdate={setUser}
              notify={notify}
              confirm={confirm}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        {...confirmState}
        onCancel={() => setConfirmState({ open: false })}
      />
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
