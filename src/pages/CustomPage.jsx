import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useSite } from '../context/SiteContext';

export default function CustomPage() {
  const { slug } = useParams();
  const { pages, extras } = useSite();
  const page = pages.find((p) => p.slug === slug);

  if (!page) {
    return (
      <PageTransition>
        <section className="mx-auto max-w-4xl px-6 py-28 text-center md:px-10">
          <p className="font-display text-xs uppercase tracking-[0.22em] text-[#888888]">
            404 / Page Not Found
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-editorial text-white">
            This page does not exist.
          </h1>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 border border-[#2A2A2A] px-6 py-3 font-display text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
          >
            <ArrowLeft className="h-4 w-4" /> Back Home
          </Link>
        </section>
      </PageTransition>
    );
  }

  const pageExtras = extras.filter((e) => e.pageSlug === page.slug);

  return (
    <PageTransition>
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-14 md:px-10 md:pt-20">
        <div className="border-b border-[#2A2A2A] pb-10">
          <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
            {page.navLabel || page.title}
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-editorial text-white sm:text-6xl">
            {page.title}
          </h1>
          {page.metaDescription && (
            <p className="mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
              {page.metaDescription}
            </p>
          )}
        </div>

        <div className="mt-12 space-y-12">
          {(page.sections || []).map((section) => (
            <div key={section.id} className="border border-[#262626] bg-[#141414] p-8">
              {section.heading && (
                <h2 className="font-display text-2xl font-medium tracking-tight text-white">
                  {section.heading}
                </h2>
              )}
              {section.body && (
                <p className="mt-4 whitespace-pre-line text-sm font-light leading-relaxed text-[#D4D4D4] sm:text-base">
                  {section.body}
                </p>
              )}
              {section.imageUrl && (
                <img
                  src={section.imageUrl}
                  alt={section.heading || page.title}
                  className="mt-6 w-full border border-[#2A2A2A] object-cover"
                />
              )}
              {section.ctaLabel && section.ctaUrl && (
                <a
                  href={section.ctaUrl}
                  className="mt-6 inline-flex items-center border border-white bg-white px-6 py-3 font-display text-xs font-medium uppercase tracking-[0.18em] text-[#0A0A0A] transition-colors hover:bg-[#E5E5E5]"
                >
                  {section.ctaLabel}
                </a>
              )}
            </div>
          ))}

          {pageExtras.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {pageExtras.map((ex) => (
                <div key={ex.id} className="border border-[#262626] bg-[#111111] p-6">
                  <p className="font-display text-[10px] uppercase tracking-[0.2em] text-[#888888]">
                    {ex.type} {ex.subtitle ? `· ${ex.subtitle}` : ''}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-medium text-white">
                    {ex.title}
                  </h3>
                  <p className="mt-2 text-sm font-light leading-relaxed text-[#A3A3A3]">
                    {ex.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
