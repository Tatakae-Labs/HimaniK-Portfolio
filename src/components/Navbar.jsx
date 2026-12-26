import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export default function Navbar() {
  const { pathname } = useLocation();
  const { siteInfo, pages, designSettings } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = (pages || [])
    .filter((p) => p.isVisible)
    .map((p) => ({
      label: p.navLabel || p.title.toUpperCase(),
      path: p.slug === 'home' ? '/' : `/${p.slug}`,
    }));

  const behanceUrl =
    siteInfo?.socialLinks?.behance || 'https://www.behance.net/himanikhandag';

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-20 border-b border-[#262626] bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6 md:px-10">
          {/* Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-3 font-display text-sm font-medium tracking-[0.18em] text-white transition-opacity hover:opacity-80 sm:text-base"
          >
            {designSettings?.logoUrl ? (
              <img
                src={designSettings.logoUrl}
                alt={siteInfo?.brandName || 'HIMANI KHANDAGALE'}
                className="h-7 w-auto object-contain"
              />
            ) : (
              siteInfo?.brandName || 'HIMANI KHANDAGALE'
            )}
          </Link>

          {/* Desktop Horizontal Menu */}
          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary Navigation">
            {navLinks.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative py-1.5 font-display text-xs font-medium tracking-[0.16em] transition-colors duration-300 ${
                    isActive ? 'text-white' : 'text-[#888888] hover:text-[#F5F5F5]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-underline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute bottom-0 left-0 right-0 h-[1px] bg-white"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center p-2 text-[#F5F5F5] transition-opacity hover:opacity-75 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0A0A0A] px-6 pb-10 pt-28 md:hidden"
          >
            <nav className="flex flex-col gap-6" aria-label="Mobile Navigation">
              {navLinks.map((item, idx) => {
                const isActive = pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-baseline justify-between border-b border-[#262626] pb-4 font-display text-2xl font-normal tracking-tight transition-colors ${
                      isActive ? 'text-white' : 'text-[#888888]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs tracking-[0.2em] text-[#555555]">
                      0{idx + 1}
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-4 border-t border-[#262626] pt-6 text-xs tracking-[0.12em] text-[#888888]">
              <p className="uppercase text-[#F5F5F5]">{siteInfo?.location || 'Mumbai & Nagpur, India'}</p>
              <div className="flex flex-col gap-2">
                <a href={`tel:${(siteInfo?.phone || '+918600524946').replace(/\s+/g, '')}`} className="hover:text-white">
                  {siteInfo?.phone || '+91 8600524946'}
                </a>
                <a href={`mailto:${siteInfo?.email || 'himanikhandagale@gmail.com'}`} className="hover:text-white uppercase">
                  {siteInfo?.email || 'HIMANIKHANDAGALE@GMAIL.COM'}
                </a>
                <a
                  href={behanceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white"
                >
                  BEHANCE <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
