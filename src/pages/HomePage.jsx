import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { NeuralNoise } from '../components/ui/neural-noise';
import { useSite } from '../context/SiteContext';

export default function HomePage() {
  const { siteInfo } = useSite();

  const stats = siteInfo?.stats || [
    { value: '8 Years', label: 'Years of Experience' },
    { value: '100+', label: 'Commercials Executed' },
    { value: '10', label: 'Films, Movies & Web Series' },
  ];

  const bioParagraphs = siteInfo?.bioParagraphs || [];
  const behanceUrl =
    siteInfo?.socialLinks?.behance || 'https://www.behance.net/himanikhandag';

  return (
    <PageTransition>
      {/* 1. Full-Viewport Dark Editorial Hero */}
      <section className="relative -mt-20 flex min-h-screen items-end overflow-hidden border-b border-[#2A2A2A] bg-[#0A0A0A] pb-16 pt-32 md:pb-24">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {siteInfo?.bannerUrl && (
            <img
              src={siteInfo.bannerUrl}
              alt=""
              className="h-full w-full object-cover opacity-20 grayscale"
            />
          )}
          <NeuralNoise
            color={[0.88, 0.88, 0.92]}
            opacity={0.72}
            speed={0.00055}
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/35 to-[#0A0A0A]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/75 via-[#0A0A0A]/20 to-transparent" />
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
              Production Designer (PD)
            </p>
            <h1 className="mt-5 font-display text-5xl font-medium leading-[0.95] tracking-editorial text-white sm:text-7xl lg:text-[6.5rem]">
              {siteInfo?.heroHeading || 'Crafting Visual Worlds.'}
            </h1>
            <p className="mt-6 max-w-xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
              {siteInfo?.heroSubheading ||
                'Architectural precision meets cinematic storytelling across television commercials, feature films, and OTT originals.'}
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

      {/* 2. About Me Section (Nagpur retained ONLY here) */}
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
              {bioParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Industrial Journey / Highlights Strip */}
      <section className="border-b border-[#2A2A2A] bg-[#141414]">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="grid grid-cols-1 divide-y divide-[#2A2A2A] md:grid-cols-3 md:divide-x md:divide-y-0">
            {stats.map((stat, idx) => (
              <motion.div
                key={`${stat.label}-${idx}`}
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

      {/* 4. Selected Work Links */}
      <section className="bg-[#0A0A0A] py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="flex flex-col justify-between gap-6 border-b border-[#2A2A2A] pb-8 md:flex-row md:items-end">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
                02 / Portfolio
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium tracking-editorial text-white sm:text-4xl">
                Selected Works
              </h2>
            </div>

            <a
              href={behanceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-[#2A2A2A] px-5 py-2.5 font-display text-xs uppercase tracking-[0.16em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
            >
              Behance Portfolio <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            <Link
              to="/commercial"
              className="group flex flex-col justify-between border border-[#2A2A2A] bg-[#141414] p-8 transition-colors hover:border-white/40"
            >
              <div>
                <span className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  01 / Advertising &amp; Brand Films
                </span>
                <h3 className="mt-3 font-display text-2xl font-medium text-white">
                  Commercial Work
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9E9E9E]">
                  100+ television commercials and brand films crafted as Production Designer (PD).
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.18em] text-white">
                Open Commercials{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>

            <Link
              to="/movies-web-series"
              className="group flex flex-col justify-between border border-[#2A2A2A] bg-[#141414] p-8 transition-colors hover:border-white/40"
            >
              <div>
                <span className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  02 / Cinema &amp; OTT Originals
                </span>
                <h3 className="mt-3 font-display text-2xl font-medium text-white">
                  Movies &amp; Web Series
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9E9E9E]">
                  10 feature films and web series across long-form narrative storytelling.
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.18em] text-white">
                Open Narrative{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>

            <Link
              to="/features"
              className="group flex flex-col justify-between border border-[#2A2A2A] bg-[#141414] p-8 transition-colors hover:border-white/40"
            >
              <div>
                <span className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  03 / PD &amp; Set Decorator
                </span>
                <h3 className="mt-3 font-display text-2xl font-medium text-white">
                  Features
                </h3>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9E9E9E]">
                  Selected Production Designer (PD) and Set Decorator feature works.
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.18em] text-white">
                Open Features{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
