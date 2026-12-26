import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronUp, Play, Film } from 'lucide-react';
import type { BehanceProject } from '../data/behancePortfolio';

interface SetDecoratorRevealProps {
  projects: BehanceProject[];
  onSelectProject: (project: BehanceProject, index: number) => void;
  defaultExpanded?: boolean;
}

export default function SetDecoratorReveal({
  projects,
  onSelectProject,
  defaultExpanded = true,
}: SetDecoratorRevealProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [readyVideos, setReadyVideos] = useState<Record<string, boolean>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (projects.length === 0) return null;

  return (
    <div className="mt-12">
      {/* Centered SEE MORE / SHOW LESS Frosted Glass Toggle */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-3 border border-white/20 bg-[#141414]/75 px-8 py-3.5 font-display text-xs font-medium uppercase tracking-[0.22em] text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.18)] backdrop-blur-xl transition-all hover:border-white hover:bg-white hover:text-[#0A0A0A]"
        >
          {expanded ? (
            <>
              SHOW LESS <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              SEE MORE <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* Expandable Set Decorator Glass Collection */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-14 border-t border-[#2A2A2A] pt-12">
              <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
                    Tier 02 / Set Decoration
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-white sm:text-3xl">
                    Set Decorator Credits
                  </h2>
                </div>
                <span className="font-display text-xs tracking-[0.16em] text-[#9E9E9E]">
                  {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {projects.map((project, idx) => {
                  const imgFailed = failedImages[project.id];
                  const thumbUrl = (project as any).imageUrl || project.videoThumbnailSrc || '';
                  const videoUrl = (project as any).videoUrl || project.videoSrc || '';
                  const showPreview =
                    Boolean(videoUrl) &&
                    !failedVideos[project.id] &&
                    hoveredId === project.id;

                  return (
                    <motion.article
                      key={project.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.05 }}
                      onMouseEnter={() => setHoveredId(project.id)}
                      onMouseLeave={() =>
                        setHoveredId((prev) => (prev === project.id ? null : prev))
                      }
                      onClick={() => onSelectProject(project, idx)}
                      className="group cursor-pointer overflow-hidden border border-white/15 bg-[#141414]/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)] backdrop-blur-xl transition-colors hover:border-white/35"
                    >
                      <div className="relative aspect-[16/9] overflow-hidden bg-[#0A0A0A]">
                        {!imgFailed && thumbUrl ? (
                          <>
                            {!loadedImages[project.id] && (
                              <div className="skeleton absolute inset-0" aria-hidden="true" />
                            )}
                            <img
                              src={thumbUrl}
                              alt={project.title}
                              loading="lazy"
                              onLoad={() =>
                                setLoadedImages((prev) => ({
                                  ...prev,
                                  [project.id]: true,
                                }))
                              }
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [project.id]: true,
                                }))
                              }
                              className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-105 ${
                                loadedImages[project.id] ? 'opacity-100' : 'opacity-0'
                              }`}
                            />
                          </>
                        ) : (
                          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#202020] via-[#121212] to-[#080808] p-4 text-center transition-transform duration-700 ease-out group-hover:scale-105">
                            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:2.5rem_2.5rem]" />
                            <div className="relative z-10 flex flex-col items-center">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-all duration-300 group-hover:scale-110 group-hover:border-white group-hover:bg-white group-hover:text-[#0A0A0A]">
                                {hoveredId === project.id ? (
                                  <Play className="h-4 w-4 fill-current pl-0.5" />
                                ) : (
                                  <Film className="h-4 w-4" />
                                )}
                              </div>
                              <span className="mt-3 font-display text-[10px] uppercase tracking-[0.2em] text-[#A3A3A3]">
                                {hoveredId === project.id
                                  ? 'Preview · Click to Play'
                                  : 'Placeholder Reel'}
                              </span>
                            </div>
                          </div>
                        )}

                        {showPreview && (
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

                        <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#0A0A0A]/85 via-[#0A0A0A]/20 to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1.5 font-display text-[11px] uppercase tracking-[0.18em] text-white">
                            <Play className="h-3 w-3 fill-current" /> Click to Play
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-white" />
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-4 border-t border-white/10 p-5">
                        <div>
                          <h3 className="font-display text-lg font-medium tracking-tight text-white">
                            {project.title}
                          </h3>
                          {(project.client || project.director) && (
                            <p className="mt-1 text-xs tracking-[0.06em] text-[#9E9E9E]">
                              {project.client || project.director}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="block font-display text-[11px] uppercase tracking-[0.16em] text-white">
                            Set Decorator
                          </span>
                          {project.year && (
                            <span className="mt-1 block text-xs text-[#9E9E9E]">
                              {project.year}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

