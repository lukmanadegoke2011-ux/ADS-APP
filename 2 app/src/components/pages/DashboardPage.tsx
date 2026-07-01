"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Download,
  Users,
  TrendingUp,
  Copy,
  Check,
  Link,
  CircleDollarSign,
  Clock,
  Gift,
  Film,
  ArrowUpRight,
  Wallet,
  BarChart3,
  MousePointerClick,
  Trophy,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

/* ============================================================
   TYPE DEFINITIONS
   ============================================================ */
interface DashboardStats {
  totalDownloads: number;
  downloadsToday: number;
  downloadsThisWeek: number;
  totalClicks: number;
  offerClicks: number;
  clicksToday: number;
  clicksThisWeek: number;
  convertedClicks: number;
  totalReferrals: number;
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  earningsTotal: number;
  earningsPending: number;
  earningsCompleted: number;
}

interface UserInfo {
  id: number;
  name: string;
  email: string;
  referralCode: string;
  memberSince: string;
}

interface ActivityItem {
  type: "download" | "referral" | "transaction" | "click";
  title: string;
  createdAt: string;
}

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   STAT CARD COMPONENT
   ============================================================ */
function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subValue?: string;
  color: "brand" | "green" | "accent" | "yellow";
  onClick?: () => void;
}) {
  const colorClasses = {
    brand: "bg-brand-600/20 text-brand-400",
    green: "bg-green-600/20 text-green-400",
    accent: "bg-accent-500/20 text-accent-400",
    yellow: "bg-yellow-500/20 text-yellow-400",
  };

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`bg-surface-card border border-surface-border rounded-2xl p-4 text-left ${onClick ? "hover:border-brand-500/30 cursor-pointer" : ""} transition-all`}
    >
      <div className={`w-10 h-10 rounded-xl ${colorClasses[color]} flex items-center justify-center mb-3`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
      {subValue && (
        <p className="text-xs text-gray-500 mt-1">{subValue}</p>
      )}
    </button>
  );
}

/* ============================================================
   DASHBOARD PAGE
   ============================================================ */
export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const fetchDashboard = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/dashboard?userId=${user.id}`);
      const data = await res.json();
      if (res.ok) {
        setStats(data.stats);
        setUserInfo(data.user);
        setRecentActivity(data.recentActivity || []);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const referralLink = userInfo
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${userInfo.referralCode}`
    : "";

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* silent */ }
  };

  const handleCopyCode = async () => {
    if (!userInfo) return;
    try {
      await navigator.clipboard.writeText(userInfo.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* silent */ }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "download": return Film;
      case "click": return MousePointerClick;
      case "referral": return Users;
      case "transaction": return CircleDollarSign;
      default: return Clock;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "download": return "text-brand-400 bg-brand-500/20";
      case "click": return "text-yellow-400 bg-yellow-500/20";
      case "referral": return "text-green-400 bg-green-500/20";
      case "transaction": return "text-accent-400 bg-accent-500/20";
      default: return "text-gray-400 bg-gray-500/20";
    }
  };

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-brand-400" />
              Dashboard
            </h1>
            <p className="text-sm text-gray-400">Welcome back, {userInfo?.name?.split(" ")[0] || "User"}</p>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-2 gap-3 animate-fade-in">
          <StatCard
            icon={Download}
            label="Total Downloads"
            value={stats?.totalDownloads ?? 0}
            subValue={`${stats?.downloadsToday ?? 0} today`}
            color="brand"
            onClick={() => onNavigate("feed")}
          />
          <StatCard
            icon={MousePointerClick}
            label="Total Clicks"
            value={stats?.totalClicks ?? 0}
            subValue={`${stats?.clicksToday ?? 0} today`}
            color="accent"
          />
          <StatCard
            icon={Users}
            label="Referrals"
            value={stats?.totalReferrals ?? 0}
            color="green"
            onClick={() => onNavigate("referrals")}
          />
          <StatCard
            icon={CircleDollarSign}
            label="Total Earned"
            value={`$${(stats?.totalEarned ?? 0).toFixed(2)}`}
            color="yellow"
            onClick={() => onNavigate("wallet")}
          />
        </div>

        {/* ── Click Analytics ── */}
        <div className="animate-slide-up stagger-1 bg-surface-card border border-surface-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <MousePointerClick className="w-5 h-5 text-yellow-400" />
            <h3 className="font-semibold text-white">Click Analytics</h3>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div className="bg-surface rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-yellow-400">{stats?.clicksToday ?? 0}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">Today</p>
            </div>
            <div className="bg-surface rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-brand-300">{stats?.clicksThisWeek ?? 0}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">This Week</p>
            </div>
            <div className="bg-surface rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-white">{stats?.totalClicks ?? 0}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">All Time</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500 border-t border-surface-border pt-3">
            <span>Offer clicks: <span className="text-accent-400 font-medium">{stats?.offerClicks ?? 0}</span></span>
            <span>Converted: <span className="text-green-400 font-medium">{stats?.convertedClicks ?? 0}</span></span>
          </div>
        </div>

        {/* ── Earnings Summary ── */}
        <div className="animate-slide-up stagger-2 bg-gradient-to-br from-brand-600/20 via-surface-card to-accent-500/10 border border-brand-500/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="w-5 h-5 text-brand-400" />
            <h3 className="font-semibold text-white">Earnings Summary</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-xl font-bold text-white">${(stats?.earningsTotal ?? 0).toFixed(2)}</p>
              <p className="text-xs text-gray-500">Total</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-yellow-400">${(stats?.earningsPending ?? 0).toFixed(2)}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-green-400">${(stats?.earningsCompleted ?? 0).toFixed(2)}</p>
              <p className="text-xs text-gray-500">Approved</p>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => onNavigate("earnings")}
              className="flex-1 py-2.5 rounded-xl bg-brand-600/20 border border-brand-500/30 text-brand-400 font-medium text-sm hover:bg-brand-600/30"
            >
              View Earnings →
            </button>
            <button
              onClick={() => onNavigate("wallet")}
              className="flex-1 py-2.5 rounded-xl bg-surface-elevated border border-surface-border text-gray-400 font-medium text-sm hover:text-white"
            >
              Wallet →
            </button>
          </div>
        </div>

        {/* ── Referral Code Box ── */}
        <div className="animate-slide-up stagger-3 bg-surface-card border border-surface-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Gift className="w-5 h-5 text-accent-400" />
            <h3 className="font-semibold text-white">Your Referral Code</h3>
          </div>

          {/* Code Display */}
          <div className="flex items-center justify-between bg-surface rounded-xl px-4 py-3 border border-surface-border mb-3">
            <span className="font-mono text-lg font-bold text-brand-300 tracking-wider">
              {userInfo?.referralCode}
            </span>
            <button
              onClick={handleCopyCode}
              className={`p-2 rounded-lg ${copied ? "bg-green-500/20 text-green-400" : "bg-surface-elevated text-gray-400 hover:text-white"}`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* Full Link */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-surface/60 border border-surface-border text-sm text-gray-400 overflow-hidden">
              <Link className="w-4 h-4 text-gray-500 flex-shrink-0" />
              <span className="truncate text-xs">{referralLink}</span>
            </div>
            <button
              onClick={handleCopyLink}
              className={`px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-1.5 flex-shrink-0 ${
                copied
                  ? "bg-green-600/20 text-green-400 border border-green-500/30"
                  : "bg-brand-600 text-white hover:bg-brand-500"
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        {/* ── Recent Activity ── */}
        <div className="animate-slide-up stagger-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1 mb-3">
            Recent Activity
          </h3>
          
          {recentActivity.length === 0 ? (
            <div className="bg-surface-card border border-surface-border rounded-2xl p-8 text-center">
              <Clock className="w-10 h-10 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No recent activity</p>
              <p className="text-gray-500 text-xs mt-1">Download videos and share your referral link to get started!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentActivity.map((activity, i) => {
                const Icon = getActivityIcon(activity.type);
                const colorClass = getActivityColor(activity.type);
                return (
                  <div
                    key={i}
                    className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3"
                  >
                    <div className={`w-9 h-9 rounded-lg ${colorClass} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{activity.title}</p>
                      <p className="text-xs text-gray-500">{timeAgo(activity.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Quick Actions ── */}
        <div className="animate-slide-up stagger-4 grid grid-cols-3 gap-3 pt-2">
          <button
            onClick={() => onNavigate("feed")}
            className="bg-surface-card border border-surface-border rounded-2xl p-4 text-left hover:border-brand-500/30 group"
          >
            <Film className="w-6 h-6 text-brand-400 mb-2" />
            <p className="font-medium text-white text-sm">Videos</p>
            <p className="text-xs text-gray-500 mt-0.5">Download & share</p>
          </button>
          <button
            onClick={() => onNavigate("leaderboard")}
            className="bg-surface-card border border-surface-border rounded-2xl p-4 text-left hover:border-yellow-500/30 group"
          >
            <Trophy className="w-6 h-6 text-yellow-400 mb-2" />
            <p className="font-medium text-white text-sm">Rankings</p>
            <p className="text-xs text-gray-500 mt-0.5">Leaderboard</p>
          </button>
          <button
            onClick={() => onNavigate("referrals")}
            className="bg-surface-card border border-surface-border rounded-2xl p-4 text-left hover:border-green-500/30 group"
          >
            <Users className="w-6 h-6 text-green-400 mb-2" />
            <p className="font-medium text-white text-sm">Referrals</p>
            <p className="text-xs text-gray-500 mt-0.5">Track signups</p>
          </button>
        </div>
      </div>
    </div>
  );
}
