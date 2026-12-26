import { useState, useMemo } from 'react';
import PageTransition from '../components/PageTransition';
import Glass3DSlider from '../components/Glass3DSlider';
import SetDecoratorReveal from '../components/SetDecoratorReveal';
import LightboxModal from '../components/LightboxModal';
import { SliderSkeleton, GridSkeleton } from '../components/Skeletons';
import { useSite } from '../context/SiteContext';

export default function CommercialPage() {
  const { projects, loaded } = useSite();

  const commercialProjects = useMemo(
    () => projects.filter((p) => p.section === 'commercial'),
    [projects]
  );

  const productionDesignerSlides = useMemo(() => {
    const featured = commercialProjects.filter((p) => p.isFeatured);
    const list =
      featured.length > 0
        ? featured
        : commercialProjects.filter(
            (p) => (p.role || p.roleCategory) === 'production-designer'
          );
    return list.slice(0, 6);
  }, [commercialProjects]);

  const setDecoratorProjects = useMemo(
    () =>
      commercialProjects.filter(
        (p) => !productionDesignerSlides.some((s) => s.id === p.id)
      ),
    [commercialProjects, productionDesignerSlides]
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
            Tier 01 / Production Designer (Max 6 Slides)
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-editorial text-white sm:text-6xl">
            COMMERCIAL WORK
          </h1>
          <p className="mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#9E9E9E] sm:text-base">
            100+ television commercials, digital films &amp; brand campaigns crafted
            across diverse visual styles.
          </p>
        </div>

        <div className="mt-12">
          {!loaded ? (
            <SliderSkeleton />
          ) : (
            <Glass3DSlider
              projects={productionDesignerSlides}
              onSelectProject={(_, idx) => openModal(productionDesignerSlides, idx)}
            />
          )}
        </div>

        {!loaded ? (
          <div className="mt-14">
            <GridSkeleton count={3} />
          </div>
        ) : (
          <SetDecoratorReveal
            projects={setDecoratorProjects}
            onSelectProject={(_, idx) => openModal(setDecoratorProjects, idx)}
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
