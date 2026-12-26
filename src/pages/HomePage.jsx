import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import {
  BEHANCE_PROFILE_URL,
  getProductionDesignerSlides,
} from '../data/behancePortfolio';

const STATS = [
  { value: '2018', label: 'Industry Journey Began (Bombay)' },
  { value: '100+', label: 'Commercials Executed' },
  { value: '7–8', label: 'Films & Web Series' },
];

export default function HomePage() {
  const featuredCommercials = getProductionDesignerSlides('commercial').slice(0, 2);
  const featuredNarrative = getProductionDesignerSlides('movies-web-series').slice(0, 2);

  return (
    <PageTransition>
      {/* 1. Full-Viewport Dark Editorial Hero (Strict Monochrome, No Stock Photos) */}
      <section className="relative -mt-20 flex min-h-screen items-end overflow-hidden border-b border-[#2A2A2A] bg-[#0A0A0A] pb-16 pt-32 md:pb-24">
        {/* Subtle Architectural Monochrome Backdrop */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.06),transparent_55%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1A1A1A_1px,transparent_1px),linear-gradient(to_bottom,#1A1A1A_1px,transparent_1px)] bg-[size:6rem_6rem] opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/50 to-transparent" />
        </div>

        {/* Hero Typography & CTAs */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl"
          >
            <p className="font-display text-xs font-medium uppercase tracking-[0.24em] text-[#9E9E9E]">
              Production Designer &amp; Architect — Mumbai / Nagpur
            </p>
            <h1 className="mt-5 font-display text-5xl font-medium leading-[0.95] tracking-editorial text-white sm:text-7xl lg:text-[6.5rem]">
              Crafting Visual Worlds.
            </h1>
            <p className="mt-6 max-w-xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
              Architectural precision meets cinematic storytelling across television
              commercials, feature films, and OTT originals.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/commercial"
                className="group inline-flex items-center gap-3 bg-white px-7 py-3.5 font-display text-xs font-medium uppercase tracking-[0.18em] text-[#0A0A0A] transition-colors hover:bg-[#E5E5E5]"
              >
                Explore Commercials
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/movies-web-series"
                className="group inline-flex items-center gap-3 border border-[#2A2A2A] bg-[#141414]/80 px-7 py-3.5 font-display text-xs font-medium uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
              >
                Movies &amp; Web Series
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. About Me Section (Exact Copy with 2 Years) */}
      <section className="border-b border-[#2A2A2A] bg-[#0A0A0A] py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-4"
            >
              <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
                01 / Profile
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium tracking-editorial text-white sm:text-4xl">
                About Me
              </h2>
              <div className="mt-6 h-[1px] w-12 bg-white/40" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="space-y-6 text-base font-light leading-[1.8] text-[#D4D4D4] sm:text-lg lg:col-span-8"
            >
              <p>
                I’m Himani Khandagale, a Mumbai-based Production Designer and an architect
                from Nagpur, with a passion for visual storytelling and creating
                distinctive spaces.
              </p>
              <p>
                My journey in the film and advertising industry began in Bombay in 2018,
                starting with set design and evolving into set decoration. Over the years,
                I’ve worked on 100+ commercials and 7–8 films and web series, gaining
                experience across diverse formats and visual styles.
              </p>
              <p>
                With a strong foundation in architecture, art direction and spatial
                design, I bring together creative vision, aesthetics and execution. Over the
                past 2 years, I’ve been independently taking on projects as a Production
                Designer, transforming concepts into thoughtfully crafted visual worlds.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Highlights / Stats Strip */}
      <section className="border-b border-[#2A2A2A] bg-[#141414]">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="grid grid-cols-1 divide-y divide-[#2A2A2A] md:grid-cols-3 md:divide-x md:divide-y-0">
            {STATS.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="py-12 md:px-10 md:first:pl-0 md:last:pr-0"
              >
                <p className="font-display text-4xl font-medium tracking-editorial text-white sm:text-5xl">
                  {stat.value}
                </p>
                <p className="mt-2 font-display text-xs uppercase tracking-[0.18em] text-[#9E9E9E]">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Selected Work Preview */}
      <section className="bg-[#0A0A0A] py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="flex flex-col justify-between gap-6 border-b border-[#2A2A2A] pb-8 md:flex-row md:items-end">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
                02 / Behance Archive
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium tracking-editorial text-white sm:text-4xl">
                Selected Works
              </h2>
            </div>

            <a
              href={BEHANCE_PROFILE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-[#2A2A2A] px-5 py-2.5 font-display text-xs uppercase tracking-[0.16em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
            >
              Behance Portfolio <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Commercials Card */}
            <Link
              to="/commercial"
              className="group flex flex-col justify-between border border-[#2A2A2A] bg-[#141414] p-8 transition-colors hover:border-white/40"
            >
              <div>
                <span className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  01 / Advertising &amp; Brand Films
                </span>
                <h3 className="mt-3 font-display text-2xl font-medium text-white sm:text-3xl">
                  Commercial Work
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9E9E9E]">
                  {featuredCommercials.length > 0
                    ? 'Explore the 3D Production Designer showcase and Set Decorator archive.'
                    : 'Explore commercial production design and set decoration.'}
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.18em] text-white">
                Open Commercial Showcase{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>

            {/* Movies & Web Series Card */}
            <Link
              to="/movies-web-series"
              className="group flex flex-col justify-between border border-[#2A2A2A] bg-[#141414] p-8 transition-colors hover:border-white/40"
            >
              <div>
                <span className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  02 / Cinema &amp; OTT Originals
                </span>
                <h3 className="mt-3 font-display text-2xl font-medium text-white sm:text-3xl">
                  Movies &amp; Web Series
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9E9E9E]">
                  {featuredNarrative.length > 0
                    ? 'Explore narrative Production Design reels and Set Decoration credits.'
                    : 'Explore feature films and web series.'}
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.18em] text-white">
                Open Narrative Showcase{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
