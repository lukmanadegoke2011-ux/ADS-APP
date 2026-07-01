"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { ArrowLeft, Upload, Trash2, Plus, Video, X, ToggleLeft, ToggleRight, Link, Film, CheckCircle, AlertCircle, Play } from "@/components/icons";
import VideoPlayer from "@/components/VideoPlayer";

interface VideoItem {
  id: number;
  title: string;
  description: string | null;
  tags: string | null;
  videoUrl: string;
  isActive: boolean;
  createdAt: string;
}

interface AdminVideosProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   ADMIN VIDEO CARD — shows inline playable preview
   ============================================================ */
function AdminVideoCard({
  video: v,
  onToggle,
  onDelete,
}: {
  video: VideoItem;
  onToggle: (id: number, active: boolean) => void;
  onDelete: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`bg-surface-card border rounded-2xl overflow-hidden ${
        v.isActive ? "border-surface-border" : "border-red-500/20 opacity-70"
      }`}
    >
      {/* Collapsed row: clickable thumbnail + info */}
      <div className="flex items-start gap-3 p-4">
        {/* Thumbnail with play overlay */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="relative w-28 aspect-video rounded-lg bg-surface-elevated flex-shrink-0 overflow-hidden group"
        >
          <video
            src={v.videoUrl}
            className="w-full h-full object-cover"
            muted
            preload="metadata"
            playsInline
          />
          {/* Play icon overlay */}
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
            <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
            </div>
          </div>
        </button>

        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-white text-sm truncate">{v.title}</h4>
          {v.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{v.description}</p>
          )}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <p className="text-xs text-gray-600">
              {new Date(v.createdAt).toLocaleDateString()}
            </p>
            {v.videoUrl.startsWith("/uploads/") && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-brand-500/15 text-brand-400 font-medium">
                Local
              </span>
            )}
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-1.5 text-xs text-brand-400 hover:text-brand-300 font-medium"
          >
            {expanded ? "Hide preview" : "Preview video"}
          </button>
        </div>
      </div>

      {/* Expanded: full inline player */}
      {expanded && (
        <div className="px-4 pb-3 animate-fade-in">
          <VideoPlayer src={v.videoUrl} mode="full" />
        </div>
      )}

      {/* Action row */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-surface/50 border-t border-surface-border">
        <span
          className={`text-xs font-medium px-2 py-1 rounded-lg ${
            v.isActive ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"
          }`}
        >
          {v.isActive ? "Active" : "Inactive"}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggle(v.id, v.isActive)}
            className="p-2 rounded-lg hover:bg-surface-elevated text-gray-400 hover:text-white"
            title={v.isActive ? "Deactivate" : "Activate"}
          >
            {v.isActive ? (
              <ToggleRight className="w-5 h-5 text-green-400" />
            ) : (
              <ToggleLeft className="w-5 h-5 text-gray-500" />
            )}
          </button>
          <button
            onClick={() => onDelete(v.id)}
            className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN VIDEO MANAGEMENT PAGE
   Supports both URL input and local file upload
   ============================================================ */
export default function AdminVideosPage({ onNavigate }: AdminVideosProps) {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  
  // Upload state
  const [uploadMode, setUploadMode] = useState<"url" | "file">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchVideos = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/videos");
      const d = await res.json();
      setVideos(d.videos || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  /* ── Handle file selection ── */
  const handleFileSelect = (file: File) => {
    // Validate file type
    const allowedTypes = ["video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/x-msvideo"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Invalid file type. Allowed: MP4, WebM, OGG, MOV, AVI");
      return;
    }

    // Validate file size (100MB max)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError("File too large. Maximum size is 100MB");
      return;
    }

    setSelectedFile(file);
    setUploadError("");
    setUploadStatus("idle");
    
    // Auto-fill title from filename if empty
    if (!title) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
      setTitle(nameWithoutExt.replace(/[_-]/g, " "));
    }
  };

  /* ── Drag and drop handlers ── */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  /* ── Upload file to server ── */
  const uploadFile = async (): Promise<{ url: string; videoData?: string; videoMimeType?: string } | null> => {
    if (!selectedFile) return null;

    setUploadStatus("uploading");
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const data = await res.json();
      setUploadProgress(100);
      setUploadStatus("success");
      
      return {
        url: data.url,
        videoData: data._videoData,
        videoMimeType: data._videoMimeType,
      };
    } catch (error) {
      setUploadStatus("error");
      setUploadError(error instanceof Error ? error.message : "Upload failed");
      return null;
    }
  };

  /* ── Handle form submission ── */
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setUploadError("");

    try {
      let finalVideoUrl = videoUrl;
      let videoData: string | undefined;
      let videoMimeType: string | undefined;

      // If using file upload mode, upload the file first
      if (uploadMode === "file" && selectedFile) {
        const result = await uploadFile();
        if (!result) {
          setSubmitting(false);
          return;
        }
        finalVideoUrl = result.url;
        videoData = result.videoData;
        videoMimeType = result.videoMimeType;
      }

      if (!finalVideoUrl) {
        setUploadError("Please provide a video URL or upload a file");
        setSubmitting(false);
        return;
      }

      // Create video record (with videoData if file was uploaded)
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          title, 
          description, 
          tags, 
          videoUrl: finalVideoUrl,
          videoData,
          videoMimeType,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to create video");
      }

      // Reset form
      setTitle("");
      setDescription("");
      setTags("");
      setVideoUrl("");
      setSelectedFile(null);
      setUploadStatus("idle");
      setUploadProgress(0);
      setShowForm(false);
      fetchVideos();
    } catch (err) {
      console.error(err);
      setUploadError("Failed to save video");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id: number, currentActive: boolean) => {
    try {
      await fetch(`/api/videos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this video permanently?")) return;
    try {
      await fetch(`/api/videos/${id}`, { method: "DELETE" });
      fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pb-4">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate("admin")}
              className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
            >
              <ArrowLeft className="w-4 h-4 text-gray-300" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-white">Video Management</h1>
              <p className="text-xs text-gray-400">{videos.length} videos</p>
            </div>
          </div>
          <button
            onClick={() => {
              setShowForm(!showForm);
              if (!showForm) {
                // Reset form state when opening
                setSelectedFile(null);
                setUploadStatus("idle");
                setUploadError("");
                setUploadProgress(0);
              }
            }}
            className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center hover:bg-brand-500 shadow-lg shadow-brand-600/30"
          >
            {showForm ? <X className="w-5 h-5 text-white" /> : <Plus className="w-5 h-5 text-white" />}
          </button>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Upload Form */}
        {showForm && (
          <form
            onSubmit={handleUpload}
            className="animate-slide-up bg-surface-card border border-brand-500/30 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <Upload className="w-5 h-5 text-brand-400" />
              <h3 className="font-semibold text-white">Upload New Video</h3>
            </div>

            {/* Upload Mode Toggle */}
            <div className="flex rounded-xl bg-surface p-1 border border-surface-border">
              <button
                type="button"
                onClick={() => setUploadMode("file")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  uploadMode === "file"
                    ? "bg-brand-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <Upload className="w-4 h-4" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("url")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  uploadMode === "url"
                    ? "bg-brand-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <Link className="w-4 h-4" />
                Paste URL
              </button>
            </div>

            {/* File Upload Area */}
            {uploadMode === "file" && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-brand-500 bg-brand-500/10"
                    : selectedFile
                      ? "border-green-500/50 bg-green-500/5"
                      : "border-surface-border hover:border-brand-500/50 hover:bg-surface-elevated"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleFileSelect(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="space-y-2">
                    <div className="w-14 h-14 rounded-xl bg-green-500/20 flex items-center justify-center mx-auto">
                      {uploadStatus === "success" ? (
                        <CheckCircle className="w-7 h-7 text-green-400" />
                      ) : (
                        <Film className="w-7 h-7 text-green-400" />
                      )}
                    </div>
                    <p className="font-medium text-white text-sm truncate max-w-[250px] mx-auto">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(selectedFile.size)}
                    </p>
                    
                    {/* Upload Progress */}
                    {uploadStatus === "uploading" && (
                      <div className="mt-3">
                        <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-green-500 transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Uploading... {uploadProgress}%</p>
                      </div>
                    )}

                    {uploadStatus === "success" && (
                      <p className="text-xs text-green-400 flex items-center justify-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Upload complete
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setUploadStatus("idle");
                        setUploadProgress(0);
                      }}
                      className="text-xs text-gray-500 hover:text-red-400 mt-1"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-14 h-14 rounded-xl bg-surface-elevated flex items-center justify-center mx-auto">
                      <Upload className="w-7 h-7 text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-400">
                      <span className="text-brand-400 font-medium">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-600">
                      MP4, WebM, OGG, MOV, AVI (max 100MB)
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* URL Input */}
            {uploadMode === "url" && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Video URL</label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                  placeholder="https://example.com/video.mp4"
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500"
                />
              </div>
            )}

            {/* Error Message */}
            {uploadError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {uploadError}
              </div>
            )}

            {/* Video Title */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Video Title *</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                placeholder="Campaign title"
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief description..."
                rows={2}
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={tags}
                onChange={e => setTags(e.target.value)}
                placeholder="tech, finance, lifestyle"
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || (uploadMode === "file" && !selectedFile) || (uploadMode === "url" && !videoUrl)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold hover:shadow-brand-600/40 shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {uploadStatus === "uploading" ? "Uploading..." : "Saving..."}
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  {uploadMode === "file" ? "Upload & Save Video" : "Save Video"}
                </>
              )}
            </button>
          </form>
        )}

        {/* Video Grid */}
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Video className="w-12 h-12 text-gray-600 mb-3" />
            <h3 className="text-lg font-semibold text-gray-300">No Videos</h3>
            <p className="text-sm text-gray-500 mt-1">Upload your first video ad</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {videos.map((v) => (
              <AdminVideoCard
                key={v.id}
                video={v}
                onToggle={handleToggle}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
