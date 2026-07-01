"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Play, Download, Share2, Film, Check } from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";
import VideoPlayer from "@/components/VideoPlayer";
import { useAuth } from "@/context/AuthContext";

/* ============================================================
   TYPE DEFINITIONS
   ============================================================ */
interface VideoItem {
  id: number;
  title: string;
  description: string | null;
  tags: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  downloadCount: number;
  createdAt: string;
}

/* ============================================================
   SKELETON CARD
   ============================================================ */
function SkeletonCard() {
  return (
    <div
      className="animate-slide-up rounded-2xl bg-surface-card border border-surface-border overflow-hidden"
      style={{ opacity: 0 }}
    >
      <div className="relative aspect-video skeleton-shimmer">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full border-2 border-white/10 flex items-center justify-center">
            <Play className="w-6 h-6 text-white/10 fill-white/10 ml-0.5" />
          </div>
        </div>
        <div className="absolute bottom-3 right-3">
          <div className="h-5 w-12 rounded-md skeleton-shimmer-light" />
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div className="h-5 w-3/4 rounded-lg skeleton-shimmer-light" />
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded-md skeleton-shimmer-light" />
          <div className="h-3.5 w-5/6 rounded-md skeleton-shimmer-light" />
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          <div className="h-5 w-14 rounded-md skeleton-shimmer-light" />
          <div className="h-5 w-16 rounded-md skeleton-shimmer-light" />
          <div className="h-5 w-12 rounded-md skeleton-shimmer-light" />
        </div>
        <div className="border-t border-surface-border pt-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-10 rounded-xl border border-surface-border flex items-center justify-center gap-2">
              <Download className="w-4 h-4 text-white/8" />
              <div className="h-3 w-16 rounded skeleton-shimmer-light" />
            </div>
            <div className="h-10 px-5 rounded-xl border border-surface-border flex items-center justify-center gap-2">
              <Share2 className="w-4 h-4 text-white/8" />
              <div className="h-3 w-10 rounded skeleton-shimmer-light" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="flex-1 overflow-y-auto pb-4">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Video Ads</h1>
            <p className="text-sm text-gray-400">Loading campaigns...</p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
            <span className="text-xs text-gray-500">Syncing</span>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto video-grid">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   VIDEO CARD — embeds the VideoPlayer in compact mode
   ============================================================ */
function VideoCard({
  video,
  activeId,
  copiedId,
  downloadingId,
  onPlay,
  onShare,
  onDownload,
}: {
  video: VideoItem;
  activeId: number | null;
  copiedId: number | null;
  downloadingId: number | null;
  onPlay: (id: number | null) => void;
  onShare: (video: VideoItem) => void;
  onDownload: (video: VideoItem) => void;
}) {
  const isCopied = copiedId === video.id;
  const isDownloading = downloadingId === video.id;

  return (
    <div
      className="animate-slide-up rounded-2xl bg-surface-card border border-surface-border overflow-hidden hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/5 group/card"
      style={{ opacity: 0 }}
    >
      {/* ── Video Player ── */}
      <VideoPlayer
        src={video.videoUrl}
        poster={video.thumbnailUrl}
        mode="compact"
        externalPause={activeId !== null && activeId !== video.id}
        onPlayChange={(playing) => onPlay(playing ? video.id : null)}
      />

      {/* ── Card Body ── */}
      <div className="p-4">
        <h3 className="font-semibold text-white text-base leading-snug line-clamp-1 group-hover/card:text-brand-200">
          {video.title}
        </h3>

        {video.description && (
          <p className="text-sm text-gray-400 mt-1.5 line-clamp-2 leading-relaxed">
            {video.description}
          </p>
        )}

        {video.tags && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {video.tags.split(",").map((tag) => (
              <span
                key={tag.trim()}
                className="px-2.5 py-0.5 rounded-md bg-brand-600/15 text-brand-300 text-xs font-medium"
              >
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}

        {/* Download count badge */}
        {video.downloadCount > 0 && (
          <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
            <Download className="w-3 h-3" />
            <span>{video.downloadCount.toLocaleString()} downloads</span>
          </div>
        )}

        {/* ── Action Bar ── */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-surface-border">
          <button
            onClick={() => onDownload(video)}
            disabled={isDownloading}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm active:scale-[0.97] ${
              isDownloading
                ? "bg-green-500/15 text-green-400 border border-green-500/30"
                : "bg-brand-600/15 text-brand-400 hover:bg-brand-600/25"
            }`}
          >
            {isDownloading ? (
              <>
                <Check className="w-4 h-4" />
                Downloaded!
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download
              </>
            )}
          </button>

          <button
            onClick={() => onShare(video)}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium active:scale-[0.97] ${
              isCopied
                ? "bg-green-500/15 border border-green-500/30 text-green-400"
                : "bg-surface-elevated border border-surface-border text-gray-300 hover:bg-surface-card hover:border-brand-500/30 hover:text-white"
            }`}
          >
            <Share2 className="w-4 h-4" />
            {isCopied ? "Copied!" : "Share"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MAIN PAGE
   ============================================================ */
interface VideoFeedPageProps {
  onNavigate: (page: string) => void;
}

export default function VideoFeedPage({ onNavigate }: VideoFeedPageProps) {
  const { user } = useAuth();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/videos")
      .then((r) => r.json())
      .then((d) => setVideos(d.videos || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handlePlay = useCallback((id: number | null) => {
    setActiveId(id);
  }, []);

  const handleShare = useCallback(async (video: VideoItem) => {
    if (!user) return;
    
    // Generate referral link with video ID
    const shareUrl = `${window.location.origin}/?ref=${user.referralCode}&video=${video.id}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(video.id);
      setTimeout(() => setCopiedId(null), 2500);
      
      // Record the copy/share event as a click
      await fetch("/api/clicks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referralCode: user.referralCode,
          videoId: video.id,
          referer: "video-share",
        }),
      });
    } catch { /* silent */ }
  }, [user]);

  const handleDownload = useCallback(async (video: VideoItem) => {
    if (!user) return;

    try {
      // Show downloading state immediately
      setDownloadingId(video.id);

      // Track the download in the database
      fetch("/api/downloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, videoId: video.id }),
      }).catch(() => {});

      // Fetch the video as a Blob so we can force a true
      // "save to device" download on every browser and OS.
      const proxyUrl = `/api/downloads/file?videoId=${video.id}`;
      const res = await fetch(proxyUrl);

      if (!res.ok) {
        // Fallback: open the raw URL in a new tab
        window.open(video.videoUrl, "_blank");
        setTimeout(() => setDownloadingId(null), 2000);
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const filename = video.title.replace(/[^a-z0-9]/gi, "_") + ".mp4";

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();

      // Clean up
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
        setDownloadingId(null);
      }, 3000);

      // Update local download count
      setVideos(prev =>
        prev.map(v =>
          v.id === video.id
            ? { ...v, downloadCount: v.downloadCount + 1 }
            : v
        )
      );
    } catch (err) {
      console.error("Download error:", err);
      // Last resort fallback
      window.open(video.videoUrl, "_blank");
      setTimeout(() => setDownloadingId(null), 2000);
    }
  }, [user]);

  if (loading) return <SkeletonGrid />;

  if (videos.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto pb-4">
        <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-xl font-bold text-white">Video Ads</h1>
            <p className="text-sm text-gray-400">Discover latest campaigns</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
          <div className="w-20 h-20 rounded-2xl bg-surface-card border border-surface-border flex items-center justify-center mb-4">
            <Film className="w-10 h-10 text-gray-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-300">No Videos Yet</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-xs">
            Check back soon for new ad campaigns.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pb-4">
      {/* ── Header ── */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Video Ads</h1>
            <p className="text-sm text-gray-400">
              Discover latest campaigns · {videos.length} video{videos.length !== 1 && "s"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-xs text-gray-500 hidden sm:inline">Live</span>
            </div>
            <NotificationBell onClick={() => onNavigate("notifications")} />
          </div>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="max-w-7xl mx-auto video-grid">
        {videos.map((video) => (
          <VideoCard
            key={video.id}
            video={video}
            activeId={activeId}
            copiedId={copiedId}
            downloadingId={downloadingId}
            onPlay={handlePlay}
            onShare={handleShare}
            onDownload={handleDownload}
          />
        ))}
      </div>
    </div>
  );
}
