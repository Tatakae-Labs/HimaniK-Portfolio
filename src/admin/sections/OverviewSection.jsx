import { useEffect, useState } from 'react';
import {
  FolderKanban,
  FileText,
  Image as ImageIcon,
  HardDrive,
  Eye,
  Heart,
  Inbox,
  Cloud,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../api';
import { Badge, btnSecondaryCls } from '../components/AdminUI';
import { AdminTableSkeleton } from '../../components/Skeletons';

export default function OverviewSection({ onNavigate, notify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/admin/overview')
      .then(setData)
      .catch((err) => notify(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border border-[#262626] bg-[#141414] p-5 space-y-3">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-8 w-20" />
              <div className="skeleton h-3 w-32" />
            </div>
          ))}
        </div>
        <AdminTableSkeleton rows={5} />
      </div>
    );
  }

  const { counts, storage, cloudinary, recentLogs } = data;

  const cards = [
    { label: 'Projects', value: `${counts.publishedProjects} / ${counts.projects}`, sub: 'Published / Total', icon: FolderKanban },
    { label: 'Pages', value: counts.pages, sub: 'System & custom', icon: FileText },
    { label: 'Media Assets', value: counts.media, sub: 'Images & videos', icon: ImageIcon },
    { label: 'Local Storage', value: `${storage.totalMB} MB`, sub: `${storage.imagesMB} MB img · ${storage.videosMB} MB vid`, icon: HardDrive },
    { label: 'Total Views', value: counts.totalViews, sub: 'Live SQLite count', icon: Eye },
    { label: 'Total Likes', value: counts.totalLikes, sub: 'Live SQLite count', icon: Heart },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Dashboard</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            CMS Overview
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('content')} className={btnSecondaryCls}>
            <Plus className="h-3.5 w-3.5" /> Add Project
          </button>
          <button type="button" onClick={() => onNavigate('media')} className={btnSecondaryCls}>
            <Cloud className="h-3.5 w-3.5" /> Upload Media
          </button>
          <a href="/?preview=1" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="h-3.5 w-3.5" /> Preview Drafts
          </a>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="border border-[#262626] bg-[#141414] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#888888]">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-[#666666]" />
              </div>
              <p className="mt-3 font-display text-3xl font-medium text-white">{card.value}</p>
              <p className="mt-1 text-xs text-[#666666]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Status Strips */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between border border-[#262626] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <Inbox className="h-5 w-5 text-white" />
            <div>
              <p className="text-sm font-medium text-white">Contact Inquiries</p>
              <p className="text-xs text-[#888888]">
                {counts.unreadInquiries} unread of {counts.totalInquiries} total
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inquiries')}
            className={btnSecondaryCls}
          >
            {counts.unreadInquiries > 0 ? (
              <Badge tone="amber">{counts.unreadInquiries} New</Badge>
            ) : (
              'Open Inbox'
            )}
          </button>
        </div>

        <div className="flex items-center justify-between border border-[#262626] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <Cloud className="h-5 w-5 text-sky-400" />
            <div>
              <p className="text-sm font-medium text-white">
                Cloudinary Video ({cloudinary.cloudName})
              </p>
              <p className="text-xs text-[#888888]">
                {cloudinary.configured
                  ? `Active (${cloudinary.mode}) · Auto compress: ${cloudinary.videoQuality}`
                  : 'Add API Key/Secret or Upload Preset to enable video compression'}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate('media')} className={btnSecondaryCls}>
            <Badge tone={cloudinary.configured ? 'green' : 'amber'}>
              {cloudinary.configured ? 'Connected' : 'Setup'}
            </Badge>
          </button>
        </div>
      </div>

      {/* Recent Audit Logs */}
      <div className="border border-[#262626] bg-[#141414]">
        <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4">
          <h3 className="text-xs font-medium uppercase tracking-[0.18em] text-white">
            Recent Activity
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('inquiries')}
            className="text-[11px] uppercase tracking-[0.14em] text-[#888888] hover:text-white"
          >
            View All Logs →
          </button>
        </div>
        <div className="divide-y divide-[#1F1F1F]">
          {recentLogs.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#666666]">No activity yet.</p>
          ) : (
            recentLogs.map((log) => (
              <div key={log.id} className="flex flex-col justify-between gap-2 px-5 py-3 text-xs sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <Badge>{log.action}</Badge>
                  <span className="text-[#D4D4D4]">{log.details || log.entity_type}</span>
                </div>
                <span className="text-[11px] text-[#666666]">
                  {log.user_email} · {log.created_at}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
