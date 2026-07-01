"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  BadgeDollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Users,
  MousePointerClick,
  Film,
  Gift,
  TrendingUp,
  Calendar,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

/* ============================================================
   TYPES
   ============================================================ */
interface EarningsTotals {
  all: number;
  pending: number;
  completed: number;
  cancelled: number;
}

interface EarningBreakdown {
  type: string;
  count: number;
  total: number;
}

interface EarningRecord {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  referenceId: number | null;
  createdAt: string;
  completedAt: string | null;
  offerTitle: string | null;
}

interface EarningsPageProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   HELPERS
   ============================================================ */
const TYPE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  referral_signup:  { label: "Referral Signup", icon: Users,             color: "text-green-400 bg-green-500/20" },
  offer_click:      { label: "Offer Click",     icon: MousePointerClick, color: "text-yellow-400 bg-yellow-500/20" },
  video_download:   { label: "Video Download",  icon: Film,              color: "text-brand-400 bg-brand-500/20" },
  bonus:            { label: "Bonus",            icon: Gift,              color: "text-accent-400 bg-accent-500/20" },
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; icon: React.ElementType }> = {
  pending:   { label: "Pending",   bg: "bg-yellow-500/15", text: "text-yellow-400", icon: Clock },
  completed: { label: "Approved",  bg: "bg-green-500/15",  text: "text-green-400",  icon: CheckCircle },
  cancelled: { label: "Rejected",  bg: "bg-red-500/15",    text: "text-red-400",    icon: XCircle },
};

function timeAgo(dateStr: string) {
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
}

/* ============================================================
   EARNINGS PAGE
   ============================================================ */
export default function EarningsPage({ onNavigate }: EarningsPageProps) {
  const { user } = useAuth();
  const [totals, setTotals] = useState<EarningsTotals>({ all: 0, pending: 0, completed: 0, cancelled: 0 });
  const [breakdown, setBreakdown] = useState<EarningBreakdown[]>([]);
  const [history, setHistory] = useState<EarningRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "cancelled">("all");

  const fetchEarnings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/earnings?userId=${user.id}`);
      const data = await res.json();
      setTotals(data.totals);
      setBreakdown(data.breakdown || []);
      setHistory(data.history || []);
    } catch (err) {
      console.error("Failed to fetch earnings:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchEarnings(); }, [fetchEarnings]);

  const filtered = filter === "all" ? history : history.filter(h => h.status === filter);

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
          <div className="flex items-center gap-2">
            <BadgeDollarSign className="w-5 h-5 text-green-400" />
            <div>
              <h1 className="text-xl font-bold text-white">Earnings</h1>
              <p className="text-xs text-gray-400">{history.length} transactions</p>
            </div>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* ── Summary Cards ── */}
        <div className="grid grid-cols-3 gap-3 animate-fade-in">
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-white">${totals.all.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Total Earnings</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">${totals.pending.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Pending</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">${totals.completed.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Approved</p>
          </div>
        </div>

        {/* ── Breakdown by type ── */}
        {breakdown.length > 0 && (
          <div className="animate-slide-up stagger-1 bg-surface-card border border-surface-border rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-brand-400" />
              <h3 className="font-semibold text-white text-sm">Breakdown</h3>
            </div>
            <div className="space-y-2">
              {breakdown.map(b => {
                const cfg = TYPE_CONFIG[b.type] || TYPE_CONFIG.bonus;
                const Icon = cfg.icon;
                return (
                  <div key={b.type} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg ${cfg.color} flex items-center justify-center`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-sm text-gray-300">{cfg.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-white">${b.total.toFixed(2)}</span>
                      <span className="text-xs text-gray-500 ml-1.5">({b.count})</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Filter Pills ── */}
        <div className="flex gap-2 animate-slide-up stagger-2">
          {(["all", "pending", "completed", "cancelled"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                filter === f
                  ? "bg-brand-600 text-white"
                  : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
              }`}
            >
              {f === "all" ? "All" : f === "completed" ? "Approved" : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* ── History Table ── */}
        <div className="animate-slide-up stagger-3">
          {filtered.length === 0 ? (
            <div className="bg-surface-card border border-surface-border rounded-2xl p-10 text-center">
              <BadgeDollarSign className="w-10 h-10 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No earnings {filter !== "all" ? `with status "${filter}"` : "yet"}</p>
              <p className="text-gray-500 text-xs mt-1">Share offers and referral links to start earning!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(record => {
                const typeCfg = TYPE_CONFIG[record.type] || TYPE_CONFIG.bonus;
                const statusCfg = STATUS_CONFIG[record.status] || STATUS_CONFIG.pending;
                const TypeIcon = typeCfg.icon;
                const StatusIcon = statusCfg.icon;
                return (
                  <div key={record.id} className="bg-surface-card border border-surface-border rounded-xl p-3">
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl ${typeCfg.color} flex items-center justify-center flex-shrink-0`}>
                        <TypeIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium text-white text-sm truncate">
                              {record.description || typeCfg.label}
                            </p>
                            {record.offerTitle && (
                              <p className="text-xs text-gray-500 truncate">Offer: {record.offerTitle}</p>
                            )}
                          </div>
                          <p className={`text-sm font-bold flex-shrink-0 ${
                            record.status === "cancelled" ? "text-gray-500 line-through" : "text-green-400"
                          }`}>
                            +${record.amount.toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium ${statusCfg.bg} ${statusCfg.text}`}>
                            <StatusIcon className="w-3 h-3" />
                            {statusCfg.label}
                          </span>
                          <span className="text-xs text-gray-600 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {timeAgo(record.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
