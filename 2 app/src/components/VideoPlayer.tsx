"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from "lucide-react";

/* ============================================================
   PROPS
   ============================================================ */
interface VideoPlayerProps {
  src: string;
  poster?: string | null;
  /** Compact = card-embedded (no custom controls bar, tap-to-play).
   *  Full   = standalone with full control bar. */
  mode?: "compact" | "full";
  /** Called when play state changes */
  onPlayChange?: (playing: boolean) => void;
  /** Auto-pause when another instance starts */
  externalPause?: boolean;
}

/* ============================================================
   FORMAT HELPERS
   ============================================================ */
function fmtTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/* ============================================================
   COMPONENT
   ============================================================ */
export default function VideoPlayer({
  src,
  poster,
  mode = "compact",
  onPlayChange,
  externalPause,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true); // start muted for autoplay policy
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [thumbnailReady, setThumbnailReady] = useState(false);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferProgress = duration > 0 ? (buffered / duration) * 100 : 0;

  /* ── External pause (another player started) ── */
  useEffect(() => {
    if (externalPause && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [externalPause]);

  /* ── Auto-hide controls ── */
  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setShowControls(true);
    if (playing) {
      hideTimer.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [playing]);

  useEffect(() => {
    if (!playing) setShowControls(true);
    else scheduleHide();
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current); };
  }, [playing, scheduleHide]);

  /* ── Toggle play / pause ── */
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => { /* blocked by browser policy */ });
      setPlaying(true);
      setHasStarted(true);
      onPlayChange?.(true);
    } else {
      v.pause();
      setPlaying(false);
      onPlayChange?.(false);
    }
    scheduleHide();
  }, [onPlayChange, scheduleHide]);

  /* ── Seek ── */
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    const bar = progressRef.current;
    if (!v || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    v.currentTime = pct * v.duration;
    scheduleHide();
  };

  /* ── Fullscreen ── */
  const toggleFullscreen = () => {
    const container = videoRef.current?.closest(".video-player-root") as HTMLElement | null;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  /* ── Thumbnail: seek to 1s on metadata load ── */
  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    setDuration(v.duration);
    // If no poster, grab a frame as thumbnail
    if (!poster && !hasStarted) {
      v.currentTime = 1; // jump to 1s for a nice frame
    }
    setThumbnailReady(true);
  };

  /* ── Time / buffer update ── */
  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (v.buffered.length > 0) {
      setBuffered(v.buffered.end(v.buffered.length - 1));
    }
  };

  const handleEnded = () => {
    setPlaying(false);
    onPlayChange?.(false);
    setShowControls(true);
  };

  /* ============================================================
     COMPACT MODE — card-embedded, center big-play button
     ============================================================ */
  if (mode === "compact") {
    return (
      <div
        className="video-player-root relative aspect-video bg-black overflow-hidden group cursor-pointer"
        onClick={togglePlay}
        onMouseMove={scheduleHide}
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster || undefined}
          muted={muted}
          playsInline
          preload="metadata"
          className="w-full h-full object-contain bg-black"
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onPlay={() => { setPlaying(true); setHasStarted(true); onPlayChange?.(true); }}
          onPause={() => { setPlaying(false); onPlayChange?.(false); }}
        />

        {/* ── Gradient overlays ── */}
        <div className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
          showControls || !hasStarted ? "opacity-100" : "opacity-0"
        }`}>
          {/* Top gradient for duration badge */}
          <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-black/50 to-transparent" />
          {/* Bottom gradient for progress bar */}
          <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
        </div>

        {/* ── Center play button (before first play or always on hover) ── */}
        <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-200 ${
          !hasStarted ? "opacity-100" : showControls ? "opacity-100" : "opacity-0"
        }`}>
          <div className={`w-16 h-16 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/25 shadow-xl transition-transform duration-200 ${
            playing ? "bg-black/40 scale-90 group-hover:scale-100" : "bg-black/50 scale-100"
          }`}>
            {playing ? (
              <Pause className="w-7 h-7 text-white" />
            ) : (
              <Play className="w-7 h-7 text-white fill-white ml-1" />
            )}
          </div>
        </div>

        {/* ── Duration badge (top-right) ── */}
        {duration > 0 && (
          <div className={`absolute top-2.5 right-2.5 pointer-events-none transition-opacity duration-300 ${
            showControls || !hasStarted ? "opacity-100" : "opacity-0"
          }`}>
            <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-white text-xs font-medium tabular-nums">
              {playing ? `${fmtTime(currentTime)} / ${fmtTime(duration)}` : fmtTime(duration)}
            </span>
          </div>
        )}

        {/* ── Bottom bar: mini progress + mute ── */}
        <div className={`absolute bottom-0 inset-x-0 px-3 pb-2.5 transition-opacity duration-300 ${
          showControls && hasStarted ? "opacity-100" : "opacity-0"
        }`}>
          {/* Progress bar */}
          <div
            ref={progressRef}
            className="w-full h-1.5 rounded-full bg-white/20 mb-2 cursor-pointer relative group/bar"
            onClick={(e) => { e.stopPropagation(); handleSeek(e); }}
          >
            {/* Buffer */}
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/20"
              style={{ width: `${bufferProgress}%` }}
            />
            {/* Progress */}
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-brand-400 group-hover/bar:bg-brand-300 transition-colors"
              style={{ width: `${progress}%` }}
            >
              {/* Scrubber dot */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-lg opacity-0 group-hover/bar:opacity-100 transition-opacity" />
            </div>
          </div>

          {/* Controls row */}
          <div className="flex items-center justify-between">
            <button
              onClick={(e) => { e.stopPropagation(); setMuted(!muted); }}
              className="p-1 rounded hover:bg-white/10"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-white/80" />
              ) : (
                <Volume2 className="w-4 h-4 text-white/80" />
              )}
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
              className="p-1 rounded hover:bg-white/10"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4 text-white/80" />
              ) : (
                <Maximize className="w-4 h-4 text-white/80" />
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     FULL MODE — standalone player with full controls bar
     ============================================================ */
  return (
    <div
      className="video-player-root relative aspect-video bg-black overflow-hidden rounded-xl"
      onMouseMove={scheduleHide}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        muted={muted}
        playsInline
        preload="metadata"
        className="w-full h-full object-contain bg-black"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onPlay={() => { setPlaying(true); setHasStarted(true); onPlayChange?.(true); }}
        onPause={() => { setPlaying(false); onPlayChange?.(false); }}
        onClick={togglePlay}
      />

      {/* Center play overlay */}
      <div
        className={`absolute inset-0 flex items-center justify-center cursor-pointer transition-opacity duration-200 ${
          !hasStarted ? "opacity-100" : showControls ? "opacity-100" : "opacity-0"
        }`}
        onClick={togglePlay}
      >
        {(!playing || !hasStarted) && (
          <div className="w-20 h-20 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 flex items-center justify-center shadow-2xl">
            <Play className="w-9 h-9 text-white fill-white ml-1" />
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-10 pb-3 px-4 transition-opacity duration-300 ${
        showControls ? "opacity-100" : "opacity-0"
      }`}>
        {/* Progress bar */}
        <div
          ref={progressRef}
          className="w-full h-1.5 rounded-full bg-white/20 mb-3 cursor-pointer relative group/bar hover:h-2.5 transition-all"
          onClick={handleSeek}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/15" style={{ width: `${bufferProgress}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-brand-400" style={{ width: `${progress}%` }}>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-lg scale-0 group-hover/bar:scale-100 transition-transform" />
          </div>
        </div>

        {/* Controls row */}
        <div className="flex items-center gap-3">
          <button onClick={togglePlay} className="p-1.5 rounded-lg hover:bg-white/10">
            {playing ? <Pause className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white fill-white ml-0.5" />}
          </button>

          <button onClick={() => setMuted(!muted)} className="p-1.5 rounded-lg hover:bg-white/10">
            {muted ? <VolumeX className="w-5 h-5 text-white/80" /> : <Volume2 className="w-5 h-5 text-white/80" />}
          </button>

          <span className="text-xs text-white/70 tabular-nums flex-1">
            {fmtTime(currentTime)} / {fmtTime(duration)}
          </span>

          <button onClick={toggleFullscreen} className="p-1.5 rounded-lg hover:bg-white/10">
            {isFullscreen ? <Minimize className="w-5 h-5 text-white/80" /> : <Maximize className="w-5 h-5 text-white/80" />}
          </button>
        </div>
      </div>
    </div>
  );
}
