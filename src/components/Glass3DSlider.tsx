import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Pause, ArrowUpRight, Film } from 'lucide-react';
import { getAutoThumbnail } from '../utils/videoEmbed';
import type { BehanceProject } from '../data/behancePortfolio';

interface Glass3DSliderProps {
  projects: BehanceProject[];
  onSelectProject: (project: BehanceProject, index: number) => void;
}

export default function Glass3DSlider({
  projects,
  onSelectProject,
}: Glass3DSliderProps) {
  // Enforce strict 6-slide cap
  const slides = projects.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [readyVideos, setReadyVideos] = useState<Record<string, boolean>>({});
  const [autoPlay, setAutoPlay] = useState(true);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const dragStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeIndex >= slides.length && slides.length > 0) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  const handlePrev = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (!autoPlay || isStageHovered || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoPlay, isStageHovered, slides.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrev, handleNext]);

  if (slides.length === 0) {
    return (
      <div className="border border-[#2A2A2A] bg-[#141414] p-12 text-center">
        <p className="font-display text-sm uppercase tracking-[0.18em] text-[#9E9E9E]">
          No Production Designer entries available yet.
        </p>
      </div>
    );
  }

  const getRelativeOffset = (idx: number) => {
    const total = slides.length;
    let diff = idx - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div className="relative w-full select-none">
      {/* 3D Perspective Stage */}
      <div
        className="relative flex h-[320px] w-full items-center justify-center overflow-hidden sm:h-[430px] lg:h-[520px]"
        style={{ perspective: '1400px' }}
        onMouseEnter={() => setIsStageHovered(true)}
        onMouseLeave={() => {
          setIsStageHovered(false);
          setHoveredId(null);
        }}
        onPointerDown={(e) => {
          dragStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartX.current === null) return;
          const delta = e.clientX - dragStartX.current;
          dragStartX.current = null;
          if (Math.abs(delta) > 45) {
            if (delta < 0) handleNext();
            else handlePrev();
          }
        }}
      >
        {slides.map((project, idx) => {
          const offset = getRelativeOffset(idx);
          const isActive = offset === 0;
          const isAdjacent = Math.abs(offset) === 1;
          const isVisible = isActive || isAdjacent;

          if (!isVisible && slides.length > 3) return null;

          const translateX = offset * 58;
          const scale = isActive ? 1 : 0.87;
          const rotateY = offset === 0 ? 0 : offset < 0 ? 18 : -18;
          const zIndex = isActive ? 30 : isAdjacent ? 20 : 10;
          const opacity = isActive ? 1 : isAdjacent ? 0.48 : 0;
          const imgFailed = failedImages[project.id];
          const videoUrl = (project as any).videoUrl || project.videoSrc || '';
          const thumbUrl = getAutoThumbnail(project as any);
          const showVideoPreview =
            Boolean(videoUrl) &&
            !failedVideos[project.id] &&
            hoveredId === project.id &&
            isActive;

          return (
            <motion.div
              key={project.id}
              initial={false}
              animate={{
                x: `${translateX}%`,
                scale,
                rotateY,
                opacity,
              }}
              transition={{
                duration: 0.6,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                zIndex,
                transformStyle: 'preserve-3d',
              }}
              onMouseEnter={() => setHoveredId(project.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === project.id ? null : prev))}
              onClick={() => {
                if (isActive) {
                  onSelectProject(project, idx);
                } else {
                  setActiveIndex(idx);
                }
              }}
              className={`absolute aspect-[16/9] w-[88%] max-w-4xl overflow-hidden border bg-[#141414]/80 backdrop-blur-xl sm:w-[76%] lg:w-[70%] ${
                isActive
                  ? 'cursor-pointer border-white/20 shadow-[0_30px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.22)]'
                  : 'cursor-pointer border-white/10 grayscale'
              }`}
            >
              {/* Video Thumbnail / Fallback Surface */}
              {!imgFailed && thumbUrl ? (
                <>
                  {!loadedImages[project.id] && (
                    <div className="skeleton absolute inset-0" aria-hidden="true" />
                  )}
                  <img
                    src={thumbUrl}
                    alt={project.title}
                    draggable={false}
                    onLoad={() =>
                      setLoadedImages((prev) => ({ ...prev, [project.id]: true }))
                    }
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                    }
                    className={`h-full w-full object-cover transition-all duration-700 ${
                      loadedImages[project.id] ? 'opacity-100' : 'opacity-0'
                    } ${isActive ? 'scale-100 hover:scale-105' : 'scale-100'}`}
                  />
                </>
              ) : (
                <div
                  className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#232323] via-[#121212] to-[#080808] p-6 text-center transition-transform duration-700 ${
                    hoveredId === project.id && isActive ? 'scale-105' : 'scale-100'
                  }`}
                >
                  {/* Subtle Architectural Grid Placeholder */}
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:3rem_3rem]" />
                  <div
                    className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.12),transparent_65%)] transition-opacity duration-500 ${
                      hoveredId === project.id && isActive ? 'opacity-100' : 'opacity-40'
                    }`}
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur-md transition-all duration-300 ${
                        hoveredId === project.id && isActive
                          ? 'scale-110 border-white bg-white text-[#0A0A0A]'
                          : ''
                      }`}
                    >
                      {hoveredId === project.id && isActive ? (
                        <Play className="h-5 w-5 fill-current pl-0.5" />
                      ) : (
                        <Film className="h-5 w-5" />
                      )}
                    </div>
                    <span className="mt-4 font-display text-[10px] uppercase tracking-[0.24em] text-[#BDBDBD]">
                      {hoveredId === project.id && isActive
                        ? 'Previewing · Click to Play'
                        : 'Video Reel · Click to Play'}
                    </span>
                  </div>
                </div>
              )}

              {/* Hover-to-Preview Muted Autoplay Video */}
              {showVideoPreview && (
                <video
                  src={videoUrl}
                  poster={thumbUrl || undefined}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onCanPlay={() =>
                    setReadyVideos((prev) => ({ ...prev, [project.id]: true }))
                  }
                  onError={() =>
                    setFailedVideos((prev) => ({ ...prev, [project.id]: true }))
                  }
                  className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                    readyVideos[project.id] ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {/* Frosted Glass Scrim */}
              <div
                className={`absolute inset-0 transition-opacity duration-500 ${
                  isActive
                    ? 'bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/35 to-transparent opacity-100'
                    : 'bg-[#0A0A0A]/55 opacity-100'
                }`}
              />

              {/* Top Glass Bar Metadata */}
              {isActive && (
                <div className="absolute left-5 right-5 top-5 flex items-center justify-between sm:left-7 sm:right-7 sm:top-6">
                  <span className="border border-white/20 bg-[#0A0A0A]/45 px-3 py-1 font-display text-[10px] uppercase tracking-[0.2em] text-white backdrop-blur-md">
                    {String(idx + 1).padStart(2, '0')} /{' '}
                    {String(slides.length).padStart(2, '0')} &middot;{' '}
                    {project.section === 'commercial' ? 'Commercial' : project.format || 'Narrative'}
                  </span>

                  <span className="hidden items-center gap-1.5 border border-white/20 bg-[#0A0A0A]/45 px-3 py-1 font-display text-[10px] uppercase tracking-[0.2em] text-[#F5F5F5] backdrop-blur-md sm:inline-flex">
                    <Play className="h-3 w-3 fill-current" /> Video Reel
                  </span>
                </div>
              )}

              {/* Bottom Glass Caption & View Project Pill */}
              {isActive && (
                <div className="absolute bottom-5 left-5 right-5 flex flex-col justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7 sm:flex-row sm:items-end">
                  <div>
                    <p className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                      Production Designer {project.year ? `· ${project.year}` : ''}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-medium tracking-tight text-white sm:text-3xl">
                      {project.title}
                    </h3>
                    {(project.client || project.director) && (
                      <p className="mt-1 text-xs tracking-[0.08em] text-[#D4D4D4]">
                        {project.client || project.director}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectProject(project, idx);
                    }}
                    className="inline-flex w-fit items-center gap-2 border border-white/25 bg-white/10 px-5 py-2.5 font-display text-xs uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0A0A0A]"
                  >
                    View Project <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Controls: Segmented Progress Bar (Left) + Circular Arrows (Right) */}
      <div className="mx-auto mt-6 flex max-w-4xl items-center justify-between gap-6 px-2">
        {/* Segmented Progress Bar */}
        <div className="flex flex-1 items-center gap-2" role="tablist" aria-label="Slide indicators">
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-[2px] flex-1 transition-all duration-300 ${
                  active ? 'bg-white' : 'bg-[#2A2A2A] hover:bg-[#555555]'
                }`}
              />
            );
          })}
        </div>

        {/* Play/Pause Autoplay + Circular < and > Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            aria-label={autoPlay ? 'Pause autoplay' : 'Start autoplay'}
            title={autoPlay ? 'Pause autoplay' : 'Start autoplay'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#141414]/80 text-white backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 pl-0.5" />}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#141414]/80 text-white backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#141414]/80 text-white backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

