"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowLeft,
  CircleDollarSign,
  Clock,
  CheckCircle,
  XCircle,
  CreditCard,
  Banknote,
  Bitcoin,
  AlertCircle,
  Search,
  X,
} from "@/components/icons";

/* ============================================================
   TYPE DEFINITIONS
   ============================================================ */
interface WithdrawalRequest {
  id: number;
  userId: number;
  amount: number;
  status: "pending" | "approved" | "rejected";
  paymentMethod: string;
  paymentDetails: Record<string, string>;
  rejectionReason: string | null;
  adminNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  userName: string;
  userEmail: string;
}

interface AdminWithdrawalsProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   ADMIN WITHDRAWALS PAGE
   ============================================================ */
export default function AdminWithdrawalsPage({ onNavigate }: AdminWithdrawalsProps) {
  const { user } = useAuth();
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [search, setSearch] = useState("");
  
  // Action modal state
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<WithdrawalRequest | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  /* ── Fetch withdrawals ── */
  const fetchWithdrawals = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/withdrawals");
      const data = await res.json();
      setWithdrawals(data.withdrawals || []);
    } catch (err) {
      console.error("Failed to fetch withdrawals:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  /* ── Filter and search ── */
  const filteredWithdrawals = withdrawals.filter(w => {
    if (filter !== "all" && w.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        w.userEmail.toLowerCase().includes(q) ||
        w.userName.toLowerCase().includes(q) ||
        w.id.toString().includes(q)
      );
    }
    return true;
  });

  const pendingCount = withdrawals.filter(w => w.status === "pending").length;

  /* ── Handle approve/reject ── */
  const handleAction = async () => {
    if (!selectedWithdrawal || !actionType || !user) return;

    if (actionType === "reject" && !rejectionReason.trim()) {
      alert("Please provide a rejection reason");
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch("/api/admin/withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          withdrawalId: selectedWithdrawal.id,
          action: actionType,
          adminUserId: user.id,
          rejectionReason: rejectionReason || undefined,
          adminNotes: adminNotes || undefined,
        }),
      });

      if (res.ok) {
        setSelectedWithdrawal(null);
        setActionType(null);
        setRejectionReason("");
        setAdminNotes("");
        fetchWithdrawals();
      } else {
        const data = await res.json();
        alert(data.error || "Action failed");
      }
    } catch {
      alert("Network error");
    } finally {
      setProcessing(false);
    }
  };

  const getPaymentIcon = (method: string) => {
    switch (method) {
      case "paypal": return CreditCard;
      case "bank": return Banknote;
      case "crypto": return Bitcoin;
      default: return CircleDollarSign;
    }
  };

  const formatPaymentDetails = (method: string, details: Record<string, string>) => {
    switch (method) {
      case "paypal": return details.email || "N/A";
      case "bank": return `Acct: ${details.accountNumber || "N/A"}`;
      case "crypto": return details.walletAddress ? `${details.walletAddress.slice(0, 12)}...` : "N/A";
      default: return JSON.stringify(details);
    }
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
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4 space-y-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate("admin")}
            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
          >
            <ArrowLeft className="w-4 h-4 text-gray-300" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white">Pending Cashouts</h1>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-semibold">
                  {pendingCount}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400">Review withdrawal requests</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value as typeof filter)}
            className="px-3 py-2 rounded-xl bg-surface-card border border-surface-border text-white text-sm focus:outline-none focus:border-brand-500"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      <div className="px-4 pt-4">
        {filteredWithdrawals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CircleDollarSign className="w-12 h-12 text-gray-600 mb-3" />
            <h3 className="text-lg font-semibold text-gray-300">
              {filter === "pending" ? "No Pending Requests" : "No Results"}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {filter === "pending" 
                ? "All withdrawal requests have been processed" 
                : "Try a different filter or search term"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredWithdrawals.map(w => {
              const Icon = getPaymentIcon(w.paymentMethod);
              return (
                <div
                  key={w.id}
                  className={`bg-surface-card border rounded-2xl p-4 ${
                    w.status === "pending" 
                      ? "border-yellow-500/30" 
                      : w.status === "approved" 
                        ? "border-green-500/20" 
                        : "border-red-500/20"
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        w.status === "pending" ? "bg-yellow-500/20" :
                        w.status === "approved" ? "bg-green-500/20" : "bg-red-500/20"
                      }`}>
                        {w.status === "pending" ? <Clock className="w-6 h-6 text-yellow-400" /> :
                         w.status === "approved" ? <CheckCircle className="w-6 h-6 text-green-400" /> :
                         <XCircle className="w-6 h-6 text-red-400" />}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{w.userName}</p>
                        <p className="text-xs text-gray-500">{w.userEmail}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-white">${w.amount.toFixed(2)}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-lg ${
                        w.status === "pending" ? "bg-yellow-500/15 text-yellow-400" :
                        w.status === "approved" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"
                      }`}>
                        {w.status.charAt(0).toUpperCase() + w.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Details */}
                  <div className="flex items-center gap-2 p-3 bg-surface/50 rounded-xl mb-3">
                    <Icon className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-400 capitalize">{w.paymentMethod}:</span>
                    <span className="text-sm text-white font-mono">{formatPaymentDetails(w.paymentMethod, w.paymentDetails)}</span>
                  </div>

                  {/* Meta */}
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                    <span>Requested: {new Date(w.createdAt).toLocaleString()}</span>
                    <span>ID: #{w.id}</span>
                  </div>

                  {/* Rejection reason if rejected */}
                  {w.status === "rejected" && w.rejectionReason && (
                    <div className="p-2 bg-red-500/10 rounded-lg mb-3">
                      <p className="text-xs text-red-400">
                        <strong>Rejection Reason:</strong> {w.rejectionReason}
                      </p>
                    </div>
                  )}

                  {/* Action Buttons for Pending */}
                  {w.status === "pending" && (
                    <div className="flex gap-2 pt-2 border-t border-surface-border">
                      <button
                        onClick={() => { setSelectedWithdrawal(w); setActionType("approve"); }}
                        className="flex-1 py-2.5 rounded-xl bg-green-600/20 border border-green-500/30 text-green-400 font-semibold text-sm hover:bg-green-600/30 flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => { setSelectedWithdrawal(w); setActionType("reject"); }}
                        className="flex-1 py-2.5 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 font-semibold text-sm hover:bg-red-600/30 flex items-center justify-center gap-1.5"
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

      {/* ── Action Confirmation Modal ── */}
      {selectedWithdrawal && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface-card border border-surface-border rounded-2xl p-5 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                {actionType === "approve" ? (
                  <><CheckCircle className="w-5 h-5 text-green-400" /> Approve Withdrawal</>
                ) : (
                  <><AlertCircle className="w-5 h-5 text-red-400" /> Reject Withdrawal</>
                )}
              </h3>
              <button
                onClick={() => { setSelectedWithdrawal(null); setActionType(null); }}
                className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-surface/50 rounded-xl p-3 mb-4">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-400">User</span>
                <span className="text-sm text-white">{selectedWithdrawal.userEmail}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-400">Amount</span>
                <span className="text-sm font-semibold text-white">${selectedWithdrawal.amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-400">Payment</span>
                <span className="text-sm text-white capitalize">{selectedWithdrawal.paymentMethod}</span>
              </div>
            </div>

            {actionType === "reject" && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-400 mb-1.5">
                  Rejection Reason <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Explain why this withdrawal is being rejected..."
                  rows={3}
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-red-500 resize-none"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-400 mb-1.5">
                Admin Notes (optional)
              </label>
              <textarea
                value={adminNotes}
                onChange={e => setAdminNotes(e.target.value)}
                placeholder="Internal notes..."
                rows={2}
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => { setSelectedWithdrawal(null); setActionType(null); }}
                className="flex-1 py-3 rounded-xl bg-surface border border-surface-border text-gray-400 font-semibold hover:bg-surface-elevated"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={processing}
                className={`flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${
                  actionType === "approve"
                    ? "bg-green-600 text-white hover:bg-green-500"
                    : "bg-red-600 text-white hover:bg-red-500"
                } disabled:opacity-60`}
              >
                {processing ? (
                  <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                ) : actionType === "approve" ? (
                  <>Confirm Approval</>
                ) : (
                  <>Confirm Rejection</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
