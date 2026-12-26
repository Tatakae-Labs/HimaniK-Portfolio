import { useState, useMemo } from 'react';
import PageTransition from '../components/PageTransition';
import MediaGalleryView from '../components/MediaGalleryView';
import LightboxModal from '../components/LightboxModal';
import { GridSkeleton } from '../components/Skeletons';
import { useSite } from '../context/SiteContext';

const ALLOWED_FEATURE_ROLES = new Set(['production-designer', 'set-decorator']);

export default function FeaturesPage() {
  const { projects, loaded } = useSite();

  // Features strictly displays Production Designer (PD) and Set Decorator ONLY, excluding Tier 02
  const featureProjects = useMemo(
    () =>
      projects.filter((p) => {
        const role = p.role || p.roleCategory;
        const isAllowedRole = ALLOWED_FEATURE_ROLES.has(role);
        const isNotTier2 = p.tier !== 'tier-2';
        return isAllowedRole && isNotTier2;
      }),
    [projects]
  );

  const [roleFilter, setRoleFilter] = useState('all'); // all | production-designer | set-decorator
  const [modalList, setModalList] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);

  const filtered = useMemo(() => {
    if (roleFilter === 'all') return featureProjects;
    return featureProjects.filter((p) => (p.role || p.roleCategory) === roleFilter);
  }, [featureProjects, roleFilter]);

  const openModal = (list, idx) => {
    setModalList(list);
    setActiveIndex(idx);
  };

  return (
    <PageTransition>
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-14 md:px-10 md:pt-20">
        <div className="flex flex-col justify-between gap-6 border-b border-[#2A2A2A] pb-10 md:flex-row md:items-end">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
              Production Designer (PD) &amp; Set Decorator
            </p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-editorial text-white sm:text-6xl">
              FEATURES
            </h1>
            <p className="mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
              Selected feature showcase restricted strictly to Production Designer (PD) and
              Set Decorator credits.
            </p>
          </div>

          <div className="inline-flex border border-[#2A2A2A] bg-[#111111] p-0.5 text-[11px] uppercase tracking-[0.14em]">
            {[
              { id: 'all', label: 'All Roles' },
              { id: 'production-designer', label: 'Production Designer (PD)' },
              { id: 'set-decorator', label: 'Set Decorator' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-2 transition-colors ${
                  roleFilter === tab.id
                    ? 'bg-white font-medium text-[#0A0A0A]'
                    : 'text-[#888888] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {!loaded ? (
          <div className="mt-14">
            <GridSkeleton count={6} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-12 border border-[#2A2A2A] bg-[#141414] p-14 text-center">
            <p className="font-display text-xs uppercase tracking-[0.2em] text-[#9E9E9E]">
              No Production Designer (PD) or Set Decorator feature entries yet.
            </p>
          </div>
        ) : (
          <MediaGalleryView
            projects={filtered}
            heading="Featured Videos & Photos"
            onSelectItem={(list, idx) => openModal(list, idx)}
          />
        )}
      </section>

      <LightboxModal
        projects={modalList}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onSelectIndex={(idx) => setActiveIndex(idx)}
      />
    </PageTransition>
  );
}
