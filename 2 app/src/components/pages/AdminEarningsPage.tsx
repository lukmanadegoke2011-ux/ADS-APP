"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  BadgeDollarSign,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Users,
  MousePointerClick,
  Film,
  Gift,
  X,
} from "@/components/icons";

/* ============================================================
   TYPES
   ============================================================ */
interface AdminEarning {
  id: number;
  userId: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  referenceId: number | null;
  createdAt: string;
  completedAt: string | null;
  userName: string;
  userEmail: string;
}

interface AdminEarningsProps {
  onNavigate: (page: string) => void;
}

const TYPE_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  referral_signup:  { label: "Referral",  icon: Users,             color: "text-green-400 bg-green-500/20" },
  offer_click:      { label: "Click",     icon: MousePointerClick, color: "text-yellow-400 bg-yellow-500/20" },
  video_download:   { label: "Download",  icon: Film,              color: "text-brand-400 bg-brand-500/20" },
  bonus:            { label: "Bonus",     icon: Gift,              color: "text-accent-400 bg-accent-500/20" },
};

/* ============================================================
   ADMIN EARNINGS PAGE
   ============================================================ */
export default function AdminEarningsPage({ onNavigate }: AdminEarningsProps) {
  const [allEarnings, setAllEarnings] = useState<AdminEarning[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "cancelled">("pending");
  const [search, setSearch] = useState("");

  const fetchEarnings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/earnings");
      const data = await res.json();
      setAllEarnings(data.earnings || []);
      setPendingCount(data.pendingCount || 0);
      setPendingAmount(data.pendingAmount || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEarnings(); }, [fetchEarnings]);

  const handleAction = async (earningId: number, action: "approve" | "reject") => {
    setProcessing(earningId);
    try {
      const res = await fetch("/api/admin/earnings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ earningId, action }),
      });
      if (res.ok) fetchEarnings();
      else {
        const data = await res.json();
        alert(data.error || "Action failed");
      }
    } catch { alert("Network error"); }
    finally { setProcessing(null); }
  };

  const filtered = allEarnings
    .filter(e => filter === "all" || e.status === filter)
    .filter(e => {
      if (!search) return true;
      const q = search.toLowerCase();
      return e.userName.toLowerCase().includes(q) ||
        e.userEmail.toLowerCase().includes(q) ||
        (e.description || "").toLowerCase().includes(q);
    });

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
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4 space-y-3">
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate("admin")}
            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated">
            <ArrowLeft className="w-4 h-4 text-gray-300" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white">User Earnings</h1>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-semibold">
                  {pendingCount} pending
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400">
              ${pendingAmount.toFixed(2)} awaiting review
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search user..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
          </div>
          <select value={filter} onChange={e => setFilter(e.target.value as typeof filter)}
            className="px-3 py-2 rounded-xl bg-surface-card border border-surface-border text-white text-sm focus:outline-none focus:border-brand-500">
            <option value="pending">Pending</option>
            <option value="completed">Approved</option>
            <option value="cancelled">Rejected</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      <div className="px-4 pt-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <BadgeDollarSign className="w-12 h-12 text-gray-600 mb-3" />
            <h3 className="text-lg font-semibold text-gray-300">
              {filter === "pending" ? "No Pending Earnings" : "No Results"}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {filter === "pending" ? "All earnings have been processed" : "Try a different filter"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(e => {
              const typeCfg = TYPE_LABELS[e.type] || TYPE_LABELS.bonus;
              const TypeIcon = typeCfg.icon;
              const isProcessing = processing === e.id;
              return (
                <div key={e.id} className={`bg-surface-card border rounded-2xl overflow-hidden ${
                  e.status === "pending" ? "border-yellow-500/30" :
                  e.status === "completed" ? "border-green-500/20" : "border-red-500/20"
                }`}>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl ${typeCfg.color} flex items-center justify-center flex-shrink-0`}>
                          <TypeIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-white text-sm">{e.userName}</p>
                          <p className="text-xs text-gray-500">{e.userEmail}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-lg font-bold text-white">${e.amount.toFixed(2)}</p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                          e.status === "pending" ? "bg-yellow-500/15 text-yellow-400" :
                          e.status === "completed" ? "bg-green-500/15 text-green-400" :
                          "bg-red-500/15 text-red-400"
                        }`}>
                          {e.status === "completed" ? "Approved" : e.status === "cancelled" ? "Rejected" : "Pending"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 p-2 bg-surface/50 rounded-lg">
                      <p className="text-xs text-gray-400 truncate">{e.description || typeCfg.label}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{new Date(e.createdAt).toLocaleString()}</p>
                    </div>
                  </div>

                  {e.status === "pending" && (
                    <div className="flex gap-2 px-4 py-3 border-t border-surface-border">
                      <button
                        onClick={() => handleAction(e.id, "approve")}
                        disabled={isProcessing}
                        className="flex-1 py-2.5 rounded-xl bg-green-600/20 border border-green-500/30 text-green-400 font-semibold text-sm hover:bg-green-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleAction(e.id, "reject")}
                        disabled={isProcessing}
                        className="flex-1 py-2.5 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 font-semibold text-sm hover:bg-red-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
