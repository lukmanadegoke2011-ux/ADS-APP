"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  Download,
  Users,
  Film,
  Sparkles,
  Calendar,
  TrendingUp,
  Search,
} from "@/components/icons";

/* ============================================================
   TYPES
   ============================================================ */
interface PerUser { userId: number; userName: string; userEmail: string; count: number }
interface PerVideo { videoId: number; videoTitle: string; count: number }
interface PerOffer { offerId: number; offerTitle: string; count: number }
interface RecentDl { id: number; userName: string; userEmail: string; videoTitle: string; offerTitle: string | null; createdAt: string }

interface AdminDownloadsProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   ADMIN DOWNLOADS PAGE
   ============================================================ */
export default function AdminDownloadsPage({ onNavigate }: AdminDownloadsProps) {
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [downloadsToday, setDownloadsToday] = useState(0);
  const [downloadsThisWeek, setDownloadsThisWeek] = useState(0);
  const [perUser, setPerUser] = useState<PerUser[]>([]);
  const [perVideo, setPerVideo] = useState<PerVideo[]>([]);
  const [perOffer, setPerOffer] = useState<PerOffer[]>([]);
  const [recentDownloads, setRecentDownloads] = useState<RecentDl[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"recent" | "users" | "videos" | "offers">("recent");
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/downloads");
      const d = await res.json();
      setTotalDownloads(d.totalDownloads ?? 0);
      setDownloadsToday(d.downloadsToday ?? 0);
      setDownloadsThisWeek(d.downloadsThisWeek ?? 0);
      setPerUser(d.perUser ?? []);
      setPerVideo(d.perVideo ?? []);
      setPerOffer(d.perOffer ?? []);
      setRecentDownloads(d.recentDownloads ?? []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const timeAgo = (d: string) => {
    const ms = Date.now() - new Date(d).getTime();
    const m = Math.floor(ms / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(ms / 3600000);
    if (h < 24) return `${h}h ago`;
    return new Date(d).toLocaleDateString();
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
      {/* ── Header ── */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate("admin")}
            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated">
            <ArrowLeft className="w-4 h-4 text-gray-300" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-white">Download Analytics</h1>
            <p className="text-xs text-gray-400">{totalDownloads} total downloads</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* ── Summary Cards ── */}
        <div className="grid grid-cols-3 gap-3 animate-fade-in">
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-brand-400">{downloadsToday}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Today</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-accent-400">{downloadsThisWeek}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">This Week</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-white">{totalDownloads}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">All Time</p>
          </div>
        </div>

        {/* ── Tab Selector ── */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {([
            { id: "recent", label: "Recent", icon: Calendar },
            { id: "users", label: "By User", icon: Users },
            { id: "videos", label: "By Video", icon: Film },
            { id: "offers", label: "By Offer", icon: Sparkles },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setTab(id); setSearch(""); }}
              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 flex-shrink-0 ${
                tab === id ? "bg-brand-600 text-white" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* ── Search (for recent + users) ── */}
        {(tab === "recent" || tab === "users") && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
          </div>
        )}

        {/* ── Tab Content ── */}
        {tab === "recent" && (
          <div className="space-y-2">
            {recentDownloads
              .filter(d => !search || d.userName.toLowerCase().includes(search.toLowerCase()) || d.videoTitle.toLowerCase().includes(search.toLowerCase()))
              .map(d => (
              <div key={d.id} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <Download className="w-4 h-4 text-brand-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{d.userName}</p>
                  <p className="text-xs text-gray-500 truncate">{d.videoTitle}{d.offerTitle ? ` · ${d.offerTitle}` : ""}</p>
                </div>
                <span className="text-xs text-gray-600 flex-shrink-0">{timeAgo(d.createdAt)}</span>
              </div>
            ))}
            {recentDownloads.length === 0 && (
              <p className="text-center text-gray-500 py-10">No downloads recorded yet.</p>
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-2">
            {perUser
              .filter(u => !search || u.userName.toLowerCase().includes(search.toLowerCase()) || u.userEmail.toLowerCase().includes(search.toLowerCase()))
              .map((u, i) => (
              <div key={u.userId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-white">{i + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{u.userName}</p>
                  <p className="text-xs text-gray-500 truncate">{u.userEmail}</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-brand-500/15 text-brand-300 text-sm font-semibold">{u.count}</span>
              </div>
            ))}
            {perUser.length === 0 && <p className="text-center text-gray-500 py-10">No data yet.</p>}
          </div>
        )}

        {tab === "videos" && (
          <div className="space-y-2">
            {perVideo.map((v, i) => (
              <div key={v.videoId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-white">{i + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{v.videoTitle}</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-accent-500/15 text-accent-300 text-sm font-semibold">{v.count}</span>
              </div>
            ))}
            {perVideo.length === 0 && <p className="text-center text-gray-500 py-10">No data yet.</p>}
          </div>
        )}

        {tab === "offers" && (
          <div className="space-y-2">
            {perOffer.map((o, i) => (
              <div key={o.offerId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-brand-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-white">{i + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{o.offerTitle}</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-green-500/15 text-green-300 text-sm font-semibold">{o.count}</span>
              </div>
            ))}
            {perOffer.length === 0 && <p className="text-center text-gray-500 py-10">No offer-linked downloads yet.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
