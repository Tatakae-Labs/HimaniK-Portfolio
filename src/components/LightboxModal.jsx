import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, ArrowRight, ArrowUpRight, Film, Eye, Heart } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { parseVideoEmbed } from '../utils/videoEmbed';

export default function LightboxModal({
  projects,
  activeIndex,
  onClose,
  onSelectIndex,
}) {
  const { trackView, trackLike } = useSite();
  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < projects.length;
  const project = isOpen ? projects[activeIndex] : null;
  const [videoFailed, setVideoFailed] = useState(false);
  const [likedIds, setLikedIds] = useState({});
  const [stats, setStats] = useState({ views: 0, likes: 0 });
  const viewedRef = useRef(new Set());

  useEffect(() => {
    setVideoFailed(false);
    if (!project) return;
    setStats({ views: project.views || 0, likes: project.likes || 0 });
    if (!viewedRef.current.has(project.id)) {
      viewedRef.current.add(project.id);
      trackView(project.id).then((res) => {
        if (res) setStats({ views: res.views, likes: res.likes });
      });
    }
  }, [project?.id, activeIndex]);

  const handleLike = async () => {
    if (!project || likedIds[project.id]) return;
    setLikedIds((prev) => ({ ...prev, [project.id]: true }));
    const res = await trackLike(project.id);
    if (res) setStats({ views: res.views, likes: res.likes });
  };

  const handlePrevProject = useCallback(() => {
    if (!isOpen) return;
    const prev = (activeIndex - 1 + projects.length) % projects.length;
    onSelectIndex(prev);
  }, [activeIndex, isOpen, onSelectIndex, projects.length]);

  const handleNextProject = useCallback(() => {
    if (!isOpen) return;
    const next = (activeIndex + 1) % projects.length;
    onSelectIndex(next);
  }, [activeIndex, isOpen, onSelectIndex, projects.length]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrevProject();
      if (e.key === 'ArrowRight') handleNextProject();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, handlePrevProject, handleNextProject]);

  if (!project) return null;

  const roleLabel =
    (project.role || project.roleCategory) === 'production-designer'
      ? 'Production Designer (PD)'
      : (project.role || project.roleCategory) === 'set-decorator'
        ? 'Set Decorator'
        : project.role || 'Project';

  const videoSrc = project.directVideoUrl || project.videoSrc || project.videoUrl || '';
  const thumbSrc = project.thumbUrl || project.videoThumbnailSrc || project.imageUrl || '';
  const embedInfo = parseVideoEmbed(project.safeEmbedUrl || project.embedUrl || project.videoUrl || '');
  const isPhotoOnly = project.mediaKind === 'photo' && Boolean(project.photoUrl || thumbSrc);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/95 p-4 backdrop-blur-xl sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={project.title}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-y-auto border border-white/20 bg-[#141414] shadow-[0_30px_100px_rgba(0,0,0,0.9)]"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between border-b border-[#2A2A2A] px-6 py-4">
              <div className="flex items-center gap-3 text-xs tracking-[0.16em] text-[#9E9E9E]">
                <span className="uppercase text-white">{roleLabel}</span>
                {project.year && (
                  <>
                    <span>/</span>
                    <span>{project.year}</span>
                  </>
                )}
                <span className="hidden items-center gap-1 border-l border-[#2A2A2A] pl-3 sm:inline-flex">
                  <Eye className="h-3.5 w-3.5" /> {stats.views}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleLike}
                  disabled={Boolean(likedIds[project.id])}
                  className={`inline-flex items-center gap-1.5 border px-3 py-1 text-xs transition-colors ${
                    likedIds[project.id]
                      ? 'border-white bg-white text-[#0A0A0A]'
                      : 'border-white/20 text-white hover:border-white'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${likedIds[project.id] ? 'fill-current' : ''}`}
                  />
                  <span>{stats.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E9E9E] transition-colors hover:text-white"
                  aria-label="Close modal"
                >
                  <span className="hidden sm:inline">CLOSE</span>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Video / Embed / Photo Stage */}
            <div className="relative flex aspect-[16/9] max-h-[72vh] w-full shrink-0 items-center justify-center overflow-hidden bg-black">
              {isPhotoOnly ? (
                <img
                  src={project.photoUrl || thumbSrc}
                  alt={project.title}
                  className="max-h-full max-w-full object-contain"
                />
              ) : embedInfo?.valid ? (
                <iframe
                  key={embedInfo.embedUrl}
                  src={embedInfo.embedUrl}
                  title={project.title}
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                  className="h-full w-full border-0"
                />
              ) : videoSrc && !videoFailed ? (
                <video
                  key={videoSrc}
                  src={videoSrc}
                  poster={thumbSrc}
                  autoPlay
                  controls
                  playsInline
                  onError={() => setVideoFailed(true)}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1C1C1C] via-[#121212] to-[#0A0A0A] p-8 text-center">
                  <Film className="h-8 w-8 text-[#9E9E9E]" />
                  <p className="mt-4 font-display text-xs uppercase tracking-[0.2em] text-white">
                    Video Asset Pending
                  </p>
                  <p className="mt-2 max-w-md text-xs text-[#9E9E9E]">
                    Upload a compressed video via <span className="text-white">/admin</span> (Cloudinary or local storage).
                  </p>
                  {project.behanceUrl && (
                    <a
                      href={project.behanceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-6 inline-flex items-center gap-2 border border-white/25 bg-white/10 px-5 py-2.5 font-display text-xs uppercase tracking-[0.18em] text-white transition-colors hover:bg-white hover:text-[#0A0A0A]"
                    >
                      Open on Behance <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Project Details */}
            <div className="grid grid-cols-1 gap-8 p-6 md:grid-cols-12 md:p-8">
              <div className="md:col-span-7">
                <p className="font-display text-[11px] uppercase tracking-[0.2em] text-[#9E9E9E]">
                  {roleLabel}
                </p>
                <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-white sm:text-3xl">
                  {project.title}
                </h2>
                {project.description && (
                  <p className="mt-4 text-sm font-light leading-relaxed text-[#D4D4D4] sm:text-base">
                    {project.description}
                  </p>
                )}
                {project.behanceUrl && (
                  <a
                    href={project.behanceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-display text-[11px] uppercase tracking-[0.18em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
                  >
                    View on Behance <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="space-y-3 border-t border-[#2A2A2A] pt-5 text-xs md:col-span-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
                <div className="flex justify-between border-b border-[#222222] pb-2.5">
                  <span className="uppercase tracking-[0.16em] text-[#9E9E9E]">Role</span>
                  <span className="text-white">{roleLabel}</span>
                </div>
                {(project.client || project.subtitle) && project.section === 'commercial' && (
                  <div className="flex justify-between border-b border-[#222222] pb-2.5">
                    <span className="uppercase tracking-[0.16em] text-[#9E9E9E]">
                      Client / Brand
                    </span>
                    <span className="text-right text-white">{project.client || project.subtitle}</span>
                  </div>
                )}
                {project.format && (
                  <div className="flex justify-between border-b border-[#222222] pb-2.5">
                    <span className="uppercase tracking-[0.16em] text-[#9E9E9E]">
                      Format
                    </span>
                    <span className="text-white">{project.format}</span>
                  </div>
                )}
                {(project.director || (project.subtitle && project.section !== 'commercial')) && (
                  <div className="flex justify-between border-b border-[#222222] pb-2.5">
                    <span className="uppercase tracking-[0.16em] text-[#9E9E9E]">
                      Director
                    </span>
                    <span className="text-white">{project.director || project.subtitle}</span>
                  </div>
                )}
                {project.year && (
                  <div className="flex justify-between pb-1">
                    <span className="uppercase tracking-[0.16em] text-[#9E9E9E]">
                      Year
                    </span>
                    <span className="text-white">{project.year}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Nav */}
            <div className="flex items-center justify-between border-t border-[#2A2A2A] bg-[#0E0E0E] px-6 py-4">
              <button
                type="button"
                onClick={handlePrevProject}
                className="inline-flex items-center gap-2 font-display text-xs tracking-[0.16em] text-[#9E9E9E] transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> PREVIOUS
              </button>
              <span className="text-[11px] tracking-[0.18em] text-[#666666]">
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(projects.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={handleNextProject}
                className="inline-flex items-center gap-2 font-display text-xs tracking-[0.16em] text-[#9E9E9E] transition-colors hover:text-white"
              >
                NEXT <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
