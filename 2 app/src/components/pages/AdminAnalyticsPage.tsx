"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft, BarChart3, Users, MousePointerClick, Download,
  BadgeDollarSign, Sparkles, Film, TrendingUp, Trophy,
} from "@/components/icons";
import MiniChart from "@/components/MiniChart";

/* ── Types ── */
interface Totals { users: number; clicks: number; downloads: number; earnings: number; offers: number }
interface ChartPoint { date: string; value: number }
interface ActiveUser { userId: number; userName: string; userEmail: string; clicks: number }
interface TopVideo { videoId: number; videoTitle: string; count: number }
interface TopOffer { offerId: number; offerTitle: string; clicks: number; reward: number }

interface AdminAnalyticsProps { onNavigate: (page: string) => void }

const RANGES = [
  { label: "Today", value: 1 },
  { label: "7 Days", value: 7 },
  { label: "30 Days", value: 30 },
  { label: "All Time", value: 0 },
] as const;

export default function AdminAnalyticsPage({ onNavigate }: AdminAnalyticsProps) {
  const [range, setRange] = useState(7);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [charts, setCharts] = useState<{ clicks: ChartPoint[]; downloads: ChartPoint[]; earnings: ChartPoint[]; signups: ChartPoint[] } | null>(null);
  const [mostActiveUsers, setMostActiveUsers] = useState<ActiveUser[]>([]);
  const [mostDownloadedVideos, setMostDownloadedVideos] = useState<TopVideo[]>([]);
  const [mostClickedOffers, setMostClickedOffers] = useState<TopOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"users" | "videos" | "offers">("users");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/admin?range=${range}`);
      const d = await res.json();
      setTotals(d.totals);
      setCharts(d.charts);
      setMostActiveUsers(d.leaderboards?.mostActiveUsers ?? []);
      setMostDownloadedVideos(d.leaderboards?.mostDownloadedVideos ?? []);
      setMostClickedOffers(d.leaderboards?.mostClickedOffers ?? []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [range]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading || !totals || !charts) {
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
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate("admin")}
            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated">
            <ArrowLeft className="w-4 h-4 text-gray-300" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-brand-400" /> Platform Analytics
            </h1>
          </div>
        </div>
        {/* Range filter */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none">
          {RANGES.map(r => (
            <button key={r.value} onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex-shrink-0 ${range === r.value ? "bg-brand-600 text-white" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-3 gap-3 animate-fade-in">
          {[
            { icon: Users, label: "Users", value: totals.users, color: "text-brand-400 bg-brand-500/20" },
            { icon: MousePointerClick, label: "Clicks", value: totals.clicks, color: "text-yellow-400 bg-yellow-500/20" },
            { icon: Download, label: "Downloads", value: totals.downloads, color: "text-accent-400 bg-accent-500/20" },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-surface-card border border-surface-border rounded-2xl p-3 text-center">
              <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xl font-bold text-white">{value.toLocaleString()}</p>
              <p className="text-[10px] text-gray-500">{label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 animate-fade-in">
          <div className="bg-surface-card border border-surface-border rounded-2xl p-3 text-center">
            <p className="text-xl font-bold text-green-400">${totals.earnings.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500">Total Earnings</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-3 text-center">
            <p className="text-xl font-bold text-yellow-400">{totals.offers}</p>
            <p className="text-[10px] text-gray-500">Total Offers</p>
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-3 animate-slide-up stagger-1">
          <MiniChart data={charts.clicks} color="from-yellow-500 to-yellow-400" label="Daily Clicks" />
          <MiniChart data={charts.downloads} color="from-brand-500 to-accent-400" label="Daily Downloads" />
          <MiniChart data={charts.earnings} color="from-green-500 to-green-400" label="Daily Earnings" formatValue={v => `$${v.toFixed(2)}`} />
          <MiniChart data={charts.signups} color="from-accent-500 to-brand-400" label="Daily Signups" />
        </div>

        {/* Leaderboard Tabs */}
        <div className="animate-slide-up stagger-2">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-yellow-400" />
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Leaderboards</h3>
          </div>

          <div className="flex gap-2 mb-3">
            {([
              { id: "users", label: "Most Active Users", icon: Users },
              { id: "videos", label: "Top Videos", icon: Film },
              { id: "offers", label: "Top Offers", icon: Sparkles },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 ${
                  activeTab === id ? "bg-brand-600 text-white" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
                }`}>
                <Icon className="w-3.5 h-3.5" /> {label.split(" ").slice(-1)[0]}
              </button>
            ))}
          </div>

          {/* Users Leaderboard */}
          {activeTab === "users" && (
            <div className="space-y-2">
              {mostActiveUsers.length === 0 ? (
                <p className="text-center text-gray-500 py-8 text-sm">No data for this period</p>
              ) : mostActiveUsers.map((u, i) => (
                <div key={u.userId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    i === 0 ? "bg-yellow-500/30 text-yellow-400" : i === 1 ? "bg-gray-400/20 text-gray-300" : i === 2 ? "bg-amber-600/20 text-amber-500" : "bg-surface-elevated text-gray-400"
                  }`}>
                    <span className="text-xs font-bold">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{u.userName}</p>
                    <p className="text-xs text-gray-500 truncate">{u.userEmail}</p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-yellow-500/15 text-yellow-300 text-sm font-semibold">{u.clicks}</span>
                </div>
              ))}
            </div>
          )}

          {/* Videos Leaderboard */}
          {activeTab === "videos" && (
            <div className="space-y-2">
              {mostDownloadedVideos.length === 0 ? (
                <p className="text-center text-gray-500 py-8 text-sm">No data for this period</p>
              ) : mostDownloadedVideos.map((v, i) => (
                <div key={v.videoId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    i === 0 ? "bg-yellow-500/30 text-yellow-400" : i === 1 ? "bg-gray-400/20 text-gray-300" : i === 2 ? "bg-amber-600/20 text-amber-500" : "bg-surface-elevated text-gray-400"
                  }`}>
                    <span className="text-xs font-bold">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{v.videoTitle}</p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-brand-500/15 text-brand-300 text-sm font-semibold">{v.count}</span>
                </div>
              ))}
            </div>
          )}

          {/* Offers Leaderboard */}
          {activeTab === "offers" && (
            <div className="space-y-2">
              {mostClickedOffers.length === 0 ? (
                <p className="text-center text-gray-500 py-8 text-sm">No data for this period</p>
              ) : mostClickedOffers.map((o, i) => (
                <div key={o.offerId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    i === 0 ? "bg-yellow-500/30 text-yellow-400" : i === 1 ? "bg-gray-400/20 text-gray-300" : i === 2 ? "bg-amber-600/20 text-amber-500" : "bg-surface-elevated text-gray-400"
                  }`}>
                    <span className="text-xs font-bold">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{o.offerTitle}</p>
                    <p className="text-xs text-gray-500">${o.reward.toFixed(2)} / click</p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-green-500/15 text-green-300 text-sm font-semibold">{o.clicks}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
