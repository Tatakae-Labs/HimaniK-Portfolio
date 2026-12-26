import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export default function Footer() {
  const { siteInfo, pages } = useSite();
  const behanceUrl =
    siteInfo?.socialLinks?.behance || 'https://www.behance.net/himanikhandag';

  const navLinks = (pages || [])
    .filter((p) => p.isVisible)
    .map((p) => ({
      label: p.navLabel || p.title.toUpperCase(),
      path: p.slug === 'home' ? '/' : `/${p.slug}`,
    }));

  return (
    <footer className="border-t border-[#262626] bg-[#0A0A0A] text-[#888888]">
      <div className="mx-auto max-w-7xl px-6 py-14 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <Link
              to="/"
              className="font-display text-sm font-medium tracking-[0.18em] text-white"
            >
              {siteInfo?.brandName || 'HIMANI KHANDAGALE'}
            </Link>
            <p className="mt-3 max-w-sm text-sm font-light leading-relaxed text-[#888888]">
              {siteInfo?.footerTagline ||
                'Production Designer & Architect crafting distinctive visual worlds for commercials, feature films, and web series across Mumbai and Nagpur.'}
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <p className="font-display text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5F5F5]">
              Navigation
            </p>
            <ul className="mt-4 space-y-2.5 text-xs tracking-[0.12em]">
              {navLinks.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-4">
            <p className="font-display text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5F5F5]">
              Direct Contact
            </p>
            <ul className="mt-4 space-y-2.5 text-xs tracking-[0.08em]">
              <li>
                <a
                  href={`tel:${(siteInfo?.phone || '+918600524946').replace(/\s+/g, '')}`}
                  className="transition-colors hover:text-white"
                >
                  {siteInfo?.phone || '+91 8600524946'}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteInfo?.email || 'himanikhandagale@gmail.com'}`}
                  className="transition-colors hover:text-white uppercase"
                >
                  {siteInfo?.email || 'HIMANIKHANDAGALE@GMAIL.COM'}
                </a>
              </li>
              <li className="pt-1">
                <a
                  href={behanceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white transition-opacity hover:opacity-75"
                >
                  BEHANCE PORTFOLIO <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#262626] pt-8 text-xs tracking-[0.08em] text-[#666666] sm:flex-row sm:items-center">
          <p>{siteInfo?.footerText || '© 2026 Himani Khandagale. All rights reserved.'}</p>
          <p>{siteInfo?.location || 'Mumbai & Nagpur, India'}</p>
        </div>
      </div>
    </footer>
  );
}
