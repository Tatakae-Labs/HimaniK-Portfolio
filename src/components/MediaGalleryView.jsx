import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Film, Image as ImageIcon, Play } from 'lucide-react';
import { parseVideoEmbed } from '../utils/videoEmbed';

function roleLabel(role) {
  if (role === 'production-designer') return 'Production Designer (PD)';
  if (role === 'set-decorator') return 'Set Decorator';
  return role || 'Project';
}

function sortItems(list, sortBy) {
  const arr = [...list];
  if (sortBy === 'oldest') {
    arr.sort((a, b) => String(a.year || '0').localeCompare(String(b.year || '0')));
  } else if (sortBy === 'title') {
    arr.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  } else if (sortBy === 'views') {
    arr.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
  } else {
    // newest
    arr.sort((a, b) => String(b.year || '0').localeCompare(String(a.year || '0')));
  }
  return arr;
}

export default function MediaGalleryView({
  projects = [],
  onSelectItem,
  heading = 'Videos & Photos',
}) {
  const [filterKind, setFilterKind] = useState('all'); // all | video | photo
  const [sortBy, setSortBy] = useState('newest'); // newest | oldest | title | views
  const [hoveredId, setHoveredId] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  const [failedVideos, setFailedVideos] = useState({});
  const [loadedImages, setLoadedImages] = useState({});
  const [readyVideos, setReadyVideos] = useState({});

  const { videoItems, photoItems } = useMemo(() => {
    const videos = [];
    const photos = [];

    for (const p of projects) {
      const embedInfo = parseVideoEmbed(p.embedUrl || p.videoUrl || '');
      const hasDirectVideo = Boolean(p.videoUrl && !embedInfo?.valid);
      const hasVideo = Boolean(embedInfo?.valid || hasDirectVideo);
      const mediaSlides = Array.isArray(p.media) ? p.media : [];
      const photoSlides = mediaSlides.filter((m) => m.kind === 'image' && m.url);

      if (hasVideo || (!p.imageUrl && photoSlides.length === 0)) {
        videos.push({
          ...p,
          mediaKind: 'video',
          itemKey: `vid-${p.id}`,
          embedPlatform: embedInfo?.valid ? embedInfo.platform : null,
          safeEmbedUrl: embedInfo?.valid ? embedInfo.embedUrl : '',
          thumbUrl: p.imageUrl || p.videoThumbnailSrc || '',
          directVideoUrl: hasDirectVideo ? p.videoUrl : '',
        });
      }

      if (photoSlides.length > 0) {
        photoSlides.forEach((slide, sIdx) => {
          photos.push({
            ...p,
            mediaKind: 'photo',
            itemKey: `photo-${p.id}-${slide.id || sIdx}`,
            photoUrl: slide.url,
            thumbUrl: slide.url,
            caption: slide.caption || p.title,
            title: slide.caption || p.title,
          });
        });
      } else if (p.imageUrl && !hasVideo) {
        photos.push({
          ...p,
          mediaKind: 'photo',
          itemKey: `photo-${p.id}`,
          photoUrl: p.imageUrl,
          thumbUrl: p.imageUrl,
          caption: p.title,
        });
      }
    }

    return {
      videoItems: sortItems(videos, sortBy),
      photoItems: sortItems(photos, sortBy),
    };
  }, [projects, sortBy]);

  const showVideos = filterKind === 'all' || filterKind === 'video';
  const showPhotos = filterKind === 'all' || filterKind === 'photo';
  const combinedForModal = useMemo(
    () => [
      ...(showVideos ? videoItems : []),
      ...(showPhotos ? photoItems : []),
    ],
    [showVideos, showPhotos, videoItems, photoItems]
  );

  const openFromList = (item) => {
    const idx = combinedForModal.findIndex((x) => x.itemKey === item.itemKey);
    onSelectItem(combinedForModal, Math.max(0, idx));
  };

  if (videoItems.length === 0 && photoItems.length === 0) {
    return null;
  }

  return (
    <div className="mt-16 border-t border-[#2A2A2A] pt-12">
      {/* Header + Top-Right Filter & Sort Controls */}
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
            Gallery / Videos First · Photos After
          </p>
          <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-white sm:text-3xl">
            {heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Kind Filter Tabs */}
          <div className="inline-flex border border-[#2A2A2A] bg-[#111111] p-0.5 text-[11px] uppercase tracking-[0.14em]">
            {[
              { id: 'all', label: `All (${videoItems.length + photoItems.length})` },
              { id: 'video', label: `Videos (${videoItems.length})` },
              { id: 'photo', label: `Photos (${photoItems.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterKind(tab.id)}
                className={`px-3 py-1.5 transition-colors ${
                  filterKind === tab.id
                    ? 'bg-white font-medium text-[#0A0A0A]'
                    : 'text-[#888888] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort Select */}
          <select
            aria-label="Sort gallery"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-[#2A2A2A] bg-[#111111] px-3 py-2 font-display text-[11px] uppercase tracking-[0.14em] text-white outline-none transition-colors focus:border-white"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="title">Sort: Title A–Z</option>
            <option value="views">Sort: Most Viewed</option>
          </select>
        </div>
      </div>

      {/* 1. VIDEOS SECTION (ALWAYS FIRST) */}
      {showVideos && videoItems.length > 0 && (
        <div className="mb-14">
          <div className="mb-5 flex items-center gap-2 border-b border-[#1E1E1E] pb-3">
            <Film className="h-4 w-4 text-white" />
            <h3 className="font-display text-xs uppercase tracking-[0.2em] text-white">
              Videos ({videoItems.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {videoItems.map((item, idx) => {
              const imgFailed = failedImages[item.itemKey];
              const isHovered = hoveredId === item.itemKey;
              const canHoverVideo =
                Boolean(item.directVideoUrl) &&
                !failedVideos[item.itemKey] &&
                isHovered;

              return (
                <motion.article
                  key={item.itemKey}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
                  onMouseEnter={() => setHoveredId(item.itemKey)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === item.itemKey ? null : prev))}
                  onClick={() => openFromList(item)}
                  className="group cursor-pointer overflow-hidden border border-white/15 bg-[#141414]/80 transition-colors hover:border-white/40"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-[#0A0A0A]">
                    {!imgFailed && item.thumbUrl ? (
                      <>
                        {!loadedImages[item.itemKey] && (
                          <div className="skeleton absolute inset-0" aria-hidden="true" />
                        )}
                        <img
                          src={item.thumbUrl}
                          alt={item.title}
                          loading="lazy"
                          onLoad={() =>
                            setLoadedImages((prev) => ({ ...prev, [item.itemKey]: true }))
                          }
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.itemKey]: true }))
                          }
                          className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-105 ${
                            loadedImages[item.itemKey] ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      </>
                    ) : (
                      <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#202020] via-[#121212] to-[#080808] p-4 text-center transition-transform duration-700 group-hover:scale-105">
                        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:2.5rem_2.5rem]" />
                        <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-all duration-300 group-hover:scale-110 group-hover:border-white group-hover:bg-white group-hover:text-[#0A0A0A]">
                          {isHovered ? <Play className="h-4 w-4 fill-current pl-0.5" /> : <Film className="h-4 w-4" />}
                        </div>
                        <span className="relative z-10 mt-2.5 font-display text-[10px] uppercase tracking-[0.2em] text-[#A3A3A3]">
                          {item.embedPlatform
                            ? `${item.embedPlatform} Embed · Click to Play`
                            : isHovered
                              ? 'Preview · Click to Play'
                              : 'Video Reel'}
                        </span>
                      </div>
                    )}

                    {canHoverVideo && (
                      <video
                        src={item.directVideoUrl}
                        poster={item.thumbUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        onCanPlay={() =>
                          setReadyVideos((prev) => ({ ...prev, [item.itemKey]: true }))
                        }
                        onError={() =>
                          setFailedVideos((prev) => ({ ...prev, [item.itemKey]: true }))
                        }
                        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                          readyVideos[item.itemKey] ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    )}

                    {item.embedPlatform && (
                      <span className="absolute left-3 top-3 border border-white/20 bg-black/70 px-2 py-0.5 font-display text-[9px] uppercase tracking-[0.18em] text-white backdrop-blur-sm">
                        {item.embedPlatform}
                      </span>
                    )}

                    <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#0A0A0A]/85 via-[#0A0A0A]/20 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.18em] text-white">
                        <Play className="h-3 w-3 fill-current" /> Click to Play
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-white" />
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-4 border-t border-white/10 p-5">
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-base font-medium tracking-tight text-white">
                        {item.title}
                      </h4>
                      <p className="mt-1 truncate text-xs text-[#9E9E9E]">
                        {item.director || item.subtitle || item.format || item.category}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block font-display text-[10px] uppercase tracking-[0.14em] text-white">
                        {roleLabel(item.role || item.roleCategory)}
                      </span>
                      {item.year && (
                        <span className="mt-1 block text-xs text-[#888888]">{item.year}</span>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. PHOTOS SECTION (AFTER VIDEOS) */}
      {showPhotos && photoItems.length > 0 && (
        <div>
          <div className="mb-5 flex items-center gap-2 border-b border-[#1E1E1E] pb-3">
            <ImageIcon className="h-4 w-4 text-white" />
            <h3 className="font-display text-xs uppercase tracking-[0.2em] text-white">
              Photos ({photoItems.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {photoItems.map((item, idx) => (
              <motion.article
                key={item.itemKey}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
                onClick={() => openFromList(item)}
                className="group cursor-pointer overflow-hidden border border-white/15 bg-[#141414]/80 transition-colors hover:border-white/40"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0A0A0A]">
                  {!loadedImages[item.itemKey] && (
                    <div className="skeleton absolute inset-0" aria-hidden="true" />
                  )}
                  <img
                    src={item.photoUrl}
                    alt={item.caption || item.title}
                    loading="lazy"
                    onLoad={() =>
                      setLoadedImages((prev) => ({ ...prev, [item.itemKey]: true }))
                    }
                    className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-105 ${
                      loadedImages[item.itemKey] ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#0A0A0A]/80 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.18em] text-white">
                      <ImageIcon className="h-3 w-3" /> View Photo
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 p-4">
                  <p className="truncate font-display text-sm text-white">
                    {item.caption || item.title}
                  </p>
                  {item.year && (
                    <span className="shrink-0 text-xs text-[#888888]">{item.year}</span>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
