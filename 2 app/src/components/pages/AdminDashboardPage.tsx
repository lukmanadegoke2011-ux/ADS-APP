"use client";

import React, { useEffect, useState } from "react";
import { Users, Video, Download, Upload, BarChart3, CircleDollarSign, Clock, Sparkles, MousePointerClick, BadgeDollarSign, Trophy } from "@/components/icons";

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

interface Stats {
  totalUsers: number;
  totalVideos: number;
  totalDownloads: number;
  totalClicks: number;
  totalOffers: number;
}

interface WithdrawalSummary {
  pendingCount: number;
  pendingAmount: number;
}

export default function AdminDashboardPage({ onNavigate }: AdminDashboardProps) {
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalVideos: 0, totalDownloads: 0, totalClicks: 0, totalOffers: 0 });
  const [withdrawalSummary, setWithdrawalSummary] = useState<WithdrawalSummary>({ pendingCount: 0, pendingAmount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/stats").then(r => r.json()),
      fetch("/api/admin/withdrawals").then(r => r.json()),
    ])
      .then(([statsData, withdrawalsData]) => {
        setStats(statsData);
        const pending = (withdrawalsData.withdrawals || []).filter((w: { status: string }) => w.status === "pending");
        setWithdrawalSummary({
          pendingCount: pending.length,
          pendingAmount: pending.reduce((sum: number, w: { amount: number }) => sum + w.amount, 0),
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-accent-400" />
          <h1 className="text-xl font-bold text-white">Admin Dashboard</h1>
        </div>
        <p className="text-sm text-gray-400">Analytics overview</p>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Pending Withdrawals Alert */}
        {withdrawalSummary.pendingCount > 0 && (
          <button
            onClick={() => onNavigate("admin-withdrawals")}
            className="w-full animate-fade-in bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-4 flex items-center gap-4 hover:bg-yellow-500/15 group"
          >
            <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
              <Clock className="w-6 h-6 text-yellow-400" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-yellow-400">
                {withdrawalSummary.pendingCount} Pending Withdrawal{withdrawalSummary.pendingCount !== 1 && "s"}
              </p>
              <p className="text-sm text-yellow-400/70">
                ${withdrawalSummary.pendingAmount.toFixed(2)} awaiting approval
              </p>
            </div>
            <div className="text-yellow-400 group-hover:translate-x-1 transition-transform">→</div>
          </button>
        )}

        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-3 animate-fade-in">
          {[
            {
              icon: Users,
              label: "Total Registered Users",
              value: stats.totalUsers,
              bgColor: "bg-brand-600/20",
              textColor: "text-brand-400",
            },
            {
              icon: Video,
              label: "Total App Videos",
              value: stats.totalVideos,
              bgColor: "bg-accent-500/20",
              textColor: "text-accent-400",
            },
            {
              icon: Download,
              label: "Global Downloads",
              value: stats.totalDownloads,
              bgColor: "bg-green-600/20",
              textColor: "text-green-400",
            },
            {
              icon: MousePointerClick,
              label: "Total Referral Clicks",
              value: stats.totalClicks,
              bgColor: "bg-yellow-500/20",
              textColor: "text-yellow-400",
            },
          ].map(({ icon: Icon, label, value, bgColor, textColor }) => (
            <div
              key={label}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 flex items-center gap-4"
            >
              <div className={`w-14 h-14 rounded-xl ${bgColor} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-7 h-7 ${textColor}`} />
              </div>
              <div>
                <p className="text-3xl font-bold text-white">{value.toLocaleString()}</p>
                <p className="text-sm text-gray-400">{label}</p>
              </div>
            </div>
          ))}
        </div>

         {/* Quick Navigation */}
        <div className="animate-slide-up stagger-1">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1 mb-3">
            Quick Actions
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => onNavigate("admin-videos")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-brand-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-600/20 flex items-center justify-center mb-3 group-hover:bg-brand-600/30">
                <Upload className="w-6 h-6 text-brand-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">Upload Videos</h4>
              <p className="text-xs text-gray-500 mt-0.5">Manage video content</p>
            </button>

            <button
              onClick={() => onNavigate("admin-users")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-accent-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-accent-500/20 flex items-center justify-center mb-3 group-hover:bg-accent-500/30">
                <Users className="w-6 h-6 text-accent-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">User Directory</h4>
              <p className="text-xs text-gray-500 mt-0.5">Track referrals</p>
            </button>

            <button
              onClick={() => onNavigate("admin-offers")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-yellow-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center mb-3 group-hover:bg-yellow-500/30">
                <Sparkles className="w-6 h-6 text-yellow-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">Manage Offers</h4>
              <p className="text-xs text-gray-500 mt-0.5">Create & edit offers</p>
            </button>

            <button
              onClick={() => onNavigate("admin-withdrawals")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-green-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-green-600/20 flex items-center justify-center mb-3 group-hover:bg-green-600/30">
                <CircleDollarSign className="w-6 h-6 text-green-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">Cashouts</h4>
              <p className="text-xs text-gray-500 mt-0.5">Review withdrawals</p>
              {withdrawalSummary.pendingCount > 0 && (
                <span className="mt-2 inline-block px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-semibold">
                  {withdrawalSummary.pendingCount} pending
                </span>
              )}
            </button>

            <button
              onClick={() => onNavigate("admin-earnings")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-brand-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-600/20 flex items-center justify-center mb-3 group-hover:bg-brand-600/30">
                <BadgeDollarSign className="w-6 h-6 text-brand-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">Earnings</h4>
              <p className="text-xs text-gray-500 mt-0.5">Approve / reject</p>
            </button>

            <button
              onClick={() => onNavigate("admin-downloads")}
              className="bg-surface-card border border-surface-border rounded-2xl p-5 text-left hover:bg-surface-elevated hover:border-accent-500/30 group"
            >
              <div className="w-12 h-12 rounded-xl bg-accent-500/20 flex items-center justify-center mb-3 group-hover:bg-accent-500/30">
                <Download className="w-6 h-6 text-accent-400" />
              </div>
              <h4 className="font-semibold text-white text-sm">Downloads</h4>
              <p className="text-xs text-gray-500 mt-0.5">Analytics & reports</p>
            </button>
          </div>

          {/* Full Analytics CTA */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate("admin-analytics")}
              className="bg-gradient-to-br from-brand-600/20 to-accent-500/10 border border-brand-500/30 rounded-2xl p-4 flex flex-col items-start hover:from-brand-600/30 hover:to-accent-500/20 group"
            >
              <BarChart3 className="w-6 h-6 text-brand-400 mb-2" />
              <h4 className="font-semibold text-white text-sm">Analytics</h4>
              <p className="text-xs text-gray-500 mt-0.5">Charts & data</p>
            </button>
            <button
              onClick={() => onNavigate("leaderboard")}
              className="bg-gradient-to-br from-yellow-500/10 to-brand-600/10 border border-yellow-500/20 rounded-2xl p-4 flex flex-col items-start hover:from-yellow-500/20 hover:to-brand-600/20 group"
            >
              <Trophy className="w-6 h-6 text-yellow-400 mb-2" />
              <h4 className="font-semibold text-white text-sm">Leaderboard</h4>
              <p className="text-xs text-gray-500 mt-0.5">User rankings</p>
            </button>
          </div>
        </div>

        {/* Activity summary */}
        <div className="animate-slide-up stagger-2 bg-gradient-to-br from-brand-600/10 to-accent-500/10 border border-brand-500/20 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-2">Platform Health</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Engagement Rate</span>
              <span className="text-brand-300 font-medium">
                {stats.totalUsers > 0
                  ? `${Math.min(((stats.totalDownloads / Math.max(stats.totalUsers, 1)) * 100), 100).toFixed(1)}%`
                  : "0%"}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500"
                style={{
                  width: `${Math.min(stats.totalUsers > 0 ? (stats.totalDownloads / Math.max(stats.totalUsers, 1)) * 100 : 0, 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
