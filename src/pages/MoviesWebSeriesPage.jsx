import { useState, useMemo } from 'react';
import PageTransition from '../components/PageTransition';
import Glass3DSlider from '../components/Glass3DSlider';
import MediaGalleryView from '../components/MediaGalleryView';
import LightboxModal from '../components/LightboxModal';
import { SliderSkeleton, GridSkeleton } from '../components/Skeletons';
import { useSite } from '../context/SiteContext';

export default function MoviesWebSeriesPage() {
  const { projects, loaded } = useSite();

  const narrativeProjects = useMemo(
    () => projects.filter((p) => p.section === 'movies-web-series'),
    [projects]
  );

  // Featured Carousel: STRICTLY Production Designer (PD) role only
  const featuredPdSlides = useMemo(() => {
    const explicit = narrativeProjects.filter(
      (p) => (p.role || p.roleCategory) === 'production-designer' && p.isFeatured
    );
    if (explicit.length > 0) return explicit.slice(0, 6);
    return narrativeProjects
      .filter((p) => (p.role || p.roleCategory) === 'production-designer')
      .slice(0, 6);
  }, [narrativeProjects]);

  const galleryProjects = useMemo(
    () =>
      narrativeProjects.filter(
        (p) => !featuredPdSlides.some((s) => s.id === p.id)
      ),
    [narrativeProjects, featuredPdSlides]
  );

  const [modalList, setModalList] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);

  const openModal = (list, index) => {
    setModalList(list);
    setActiveIndex(index);
  };

  return (
    <PageTransition>
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-14 md:px-10 md:pt-20">
        <div className="border-b border-[#2A2A2A] pb-10">
          <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
            Tier 01 / Production Designer (PD)
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-editorial text-white sm:text-6xl">
            MOVIES &amp; WEB SERIES
          </h1>
          <p className="mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
            10 feature films, OTT originals, and long-form spatial storytelling.
          </p>
        </div>

        <div className="mt-12">
          {!loaded ? (
            <SliderSkeleton />
          ) : (
            <Glass3DSlider
              projects={featuredPdSlides}
              onSelectProject={(_, idx) => openModal(featuredPdSlides, idx)}
            />
          )}
        </div>

        {!loaded ? (
          <div className="mt-14">
            <GridSkeleton count={3} />
          </div>
        ) : (
          <MediaGalleryView
            projects={galleryProjects.length > 0 ? galleryProjects : narrativeProjects}
            heading="Films & Series Videos & Photos"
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
