"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  BarChart3, MousePointerClick, Download, BadgeDollarSign,
  Sparkles, Users, Wallet, TrendingUp, Zap,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";
import MiniChart from "@/components/MiniChart";

/* ── Types ── */
interface Totals {
  clicks: number;
  downloads: number;
  earnings: number;
  activeOffers: number;
  referrals: number;
  walletBalance: number;
}
interface ChartPoint { date: string; value: number }
interface TopOffer { offerId: number; offerTitle: string; clicks: number; reward: number }

interface AnalyticsPageProps { onNavigate: (page: string) => void }

const RANGES = [
  { label: "7D", value: 7 },
  { label: "30D", value: 30 },
  { label: "90D", value: 90 },
] as const;

export default function AnalyticsPage({ onNavigate }: AnalyticsPageProps) {
  const { user } = useAuth();
  const [range, setRange] = useState(7);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [charts, setCharts] = useState<{ clicks: ChartPoint[]; downloads: ChartPoint[]; earnings: ChartPoint[] } | null>(null);
  const [topOffers, setTopOffers] = useState<TopOffer[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/user?userId=${user.id}&range=${range}`);
      const d = await res.json();
      setTotals(d.totals);
      setCharts(d.charts);
      setTopOffers(d.topOffers || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [user, range]);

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-400" />
            <h1 className="text-xl font-bold text-white">Analytics</h1>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>
        {/* Range selector */}
        <div className="flex gap-2 mt-3">
          {RANGES.map(r => (
            <button key={r.value} onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${range === r.value ? "bg-brand-600 text-white" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-3 gap-3 animate-fade-in">
          {[
            { icon: MousePointerClick, label: "Clicks", value: totals.clicks, color: "text-yellow-400 bg-yellow-500/20" },
            { icon: Download, label: "Downloads", value: totals.downloads, color: "text-brand-400 bg-brand-500/20" },
            { icon: BadgeDollarSign, label: "Earnings", value: `$${totals.earnings.toFixed(2)}`, color: "text-green-400 bg-green-500/20" },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-surface-card border border-surface-border rounded-2xl p-3 text-center">
              <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xl font-bold text-white">{value}</p>
              <p className="text-[10px] text-gray-500">{label}</p>
            </div>
          ))}
        </div>

        {/* Secondary stats row */}
        <div className="grid grid-cols-3 gap-3 animate-fade-in">
          <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-accent-400">{totals.activeOffers}</p>
            <p className="text-[10px] text-gray-500">Active Offers</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-green-400">{totals.referrals}</p>
            <p className="text-[10px] text-gray-500">Referrals</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-brand-300">${totals.walletBalance.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500">Balance</p>
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-3 animate-slide-up stagger-1">
          <MiniChart data={charts.clicks} color="from-yellow-500 to-yellow-400" label="Daily Clicks" />
          <MiniChart data={charts.downloads} color="from-brand-500 to-brand-400" label="Daily Downloads" />
          <MiniChart data={charts.earnings} color="from-green-500 to-green-400" label="Daily Earnings" formatValue={v => `$${v.toFixed(2)}`} />
        </div>

        {/* Top Offers */}
        {topOffers.length > 0 && (
          <div className="animate-slide-up stagger-2">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1 mb-3">
              Top Performing Offers
            </h3>
            <div className="space-y-2">
              {topOffers.map((o, i) => (
                <div key={o.offerId} className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-white">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{o.offerTitle}</p>
                    <p className="text-xs text-gray-500">${o.reward.toFixed(2)} per click</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-yellow-400">{o.clicks}</p>
                    <p className="text-[10px] text-gray-500">clicks</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
