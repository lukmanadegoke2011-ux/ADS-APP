"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Wallet,
  CircleDollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  Lock,
  Unlock,
  Send,
  History,
  CreditCard,
  Banknote,
  Bitcoin,
  X,
  ChevronRight,
  Gift,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

/* ============================================================
   TYPE DEFINITIONS
   ============================================================ */
interface WalletData {
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
}

interface ThresholdData {
  minimum: number;
  progress: number;
  canWithdraw: boolean;
  amountNeeded: number;
}

interface WithdrawalRecord {
  id: number;
  amount: number;
  status: "pending" | "approved" | "rejected";
  paymentMethod: string;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

interface TransactionRecord {
  id: number;
  type: string;
  amount: number;
  description: string;
  createdAt: string;
}

/* ============================================================
   WALLET PAGE COMPONENT
   ============================================================ */
interface WalletPageProps {
  onNavigate: (page: string) => void;
}

export default function WalletPage({ onNavigate }: WalletPageProps) {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [threshold, setThreshold] = useState<ThresholdData | null>(null);
  const [rewardPerReferral, setRewardPerReferral] = useState(1);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Withdrawal form state
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"paypal" | "bank" | "crypto">("paypal");
  const [paymentDetails, setPaymentDetails] = useState({ email: "", accountNumber: "", routingNumber: "", walletAddress: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* ── Fetch wallet data ── */
  const fetchWalletData = useCallback(async () => {
    if (!user) return;
    try {
      const [walletRes, historyRes] = await Promise.all([
        fetch(`/api/wallet?userId=${user.id}`),
        fetch(`/api/wallet/transactions?userId=${user.id}`),
      ]);

      const walletData = await walletRes.json();
      const historyData = await historyRes.json();

      setWallet(walletData.wallet);
      setThreshold(walletData.threshold);
      setRewardPerReferral(walletData.rewardPerReferral || 1);
      setWithdrawals(historyData.withdrawals || []);
      setTransactions(historyData.transactions || []);
    } catch (err) {
      console.error("Failed to fetch wallet:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWalletData();
  }, [fetchWalletData]);

  /* ── Handle withdrawal submission ── */
  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const details: Record<string, string> = {};
      if (paymentMethod === "paypal") {
        details.email = paymentDetails.email;
      } else if (paymentMethod === "bank") {
        details.accountNumber = paymentDetails.accountNumber;
        details.routingNumber = paymentDetails.routingNumber;
      } else {
        details.walletAddress = paymentDetails.walletAddress;
      }

      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          amount: parseFloat(withdrawAmount),
          paymentMethod,
          paymentDetails: details,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Withdrawal failed");
      } else {
        setSuccess("Withdrawal request submitted! Awaiting admin approval.");
        setShowWithdrawForm(false);
        setWithdrawAmount("");
        setPaymentDetails({ email: "", accountNumber: "", routingNumber: "", walletAddress: "" });
        fetchWalletData();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasPendingWithdrawal = withdrawals.some(w => w.status === "pending");

  return (
    <div className="flex-1 overflow-y-auto pb-4">
      {/* ── Header ── */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-brand-400" />
            <h1 className="text-xl font-bold text-white">My Wallet</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-card border border-surface-border text-gray-400 text-sm hover:text-white"
            >
              <History className="w-4 h-4" />
              History
            </button>
            <NotificationBell onClick={() => onNavigate("notifications")} />
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* ── Success / Error Messages ── */}
        {success && (
          <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm text-center animate-fade-in flex items-center justify-center gap-2">
            <CheckCircle className="w-4 h-4" />
            {success}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center animate-fade-in">
            {error}
          </div>
        )}

        {/* ── Balance Card ── */}
        <div className="animate-fade-in bg-gradient-to-br from-brand-600/30 via-surface-card to-accent-500/20 border border-brand-500/30 rounded-2xl p-5 relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-brand-500/10 rounded-full blur-2xl" />
          <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-accent-500/10 rounded-full blur-2xl" />

          <div className="relative z-10">
            <p className="text-sm text-gray-400 mb-1">Available Balance</p>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold text-white">
                ${wallet?.availableBalance.toFixed(2) || "0.00"}
              </span>
              {(wallet?.pendingBalance ?? 0) > 0 && (
                <span className="text-sm text-yellow-400 ml-2 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  ${wallet?.pendingBalance.toFixed(2)} pending
                </span>
              )}
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-surface/40 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                  <TrendingUp className="w-3 h-3" />
                  Total Earned
                </div>
                <p className="text-lg font-semibold text-green-400">${wallet?.totalEarned.toFixed(2)}</p>
              </div>
              <div className="bg-surface/40 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                  <Send className="w-3 h-3" />
                  Total Withdrawn
                </div>
                <p className="text-lg font-semibold text-brand-300">${wallet?.totalWithdrawn.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Progress to Threshold ── */}
        <div className="animate-slide-up stagger-1 bg-surface-card border border-surface-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {threshold?.canWithdraw ? (
                <Unlock className="w-5 h-5 text-green-400" />
              ) : (
                <Lock className="w-5 h-5 text-gray-500" />
              )}
              <span className="font-semibold text-white">Withdrawal Threshold</span>
            </div>
            <span className="text-sm text-gray-400">
              ${wallet?.availableBalance.toFixed(2)} / ${threshold?.minimum.toFixed(2)}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden mb-3">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                threshold?.canWithdraw
                  ? "bg-gradient-to-r from-green-500 to-green-400"
                  : "bg-gradient-to-r from-brand-600 to-brand-400"
              }`}
              style={{ width: `${threshold?.progress || 0}%` }}
            />
          </div>

          {/* Status Message */}
          {threshold?.canWithdraw ? (
            <p className="text-sm text-green-400 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              You&apos;ve reached the minimum! Ready to withdraw.
            </p>
          ) : (
            <p className="text-sm text-gray-400">
              Earn <span className="text-brand-300 font-semibold">${threshold?.amountNeeded.toFixed(2)}</span> more to unlock withdrawal
            </p>
          )}

          {/* Referral Earning Info */}
          <div className="mt-3 pt-3 border-t border-surface-border">
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Gift className="w-3 h-3" />
              Earn <span className="text-brand-300">${rewardPerReferral.toFixed(2)}</span> for each successful referral
            </p>
          </div>
        </div>

        {/* ── Withdraw Button ── */}
        <div className="animate-slide-up stagger-2">
          {hasPendingWithdrawal ? (
            <div className="w-full py-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 font-semibold text-center flex items-center justify-center gap-2">
              <Clock className="w-5 h-5" />
              Withdrawal Pending Review
            </div>
          ) : threshold?.canWithdraw ? (
            <button
              onClick={() => setShowWithdrawForm(true)}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-green-600 to-green-500 text-white font-semibold text-lg shadow-lg shadow-green-600/30 hover:shadow-green-600/50 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <CircleDollarSign className="w-5 h-5" />
              Withdraw Funds
            </button>
          ) : (
            <button
              disabled
              className="w-full py-4 rounded-xl bg-surface-elevated border border-surface-border text-gray-500 font-semibold text-lg cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Lock className="w-5 h-5" />
              Earn ${threshold?.amountNeeded.toFixed(2)} more to unlock
            </button>
          )}
        </div>

        {/* ── Withdrawal History ── */}
        {showHistory && (
          <div className="animate-slide-up">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1 mb-3">
              Recent Activity
            </h3>
            {withdrawals.length === 0 && transactions.length === 0 ? (
              <div className="bg-surface-card border border-surface-border rounded-2xl p-8 text-center">
                <History className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No activity yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Show withdrawals */}
                {withdrawals.map(w => (
                  <div key={`w-${w.id}`} className="bg-surface-card border border-surface-border rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          w.status === "approved" ? "bg-green-500/20" :
                          w.status === "rejected" ? "bg-red-500/20" : "bg-yellow-500/20"
                        }`}>
                          {w.status === "approved" ? <CheckCircle className="w-5 h-5 text-green-400" /> :
                           w.status === "rejected" ? <XCircle className="w-5 h-5 text-red-400" /> :
                           <Clock className="w-5 h-5 text-yellow-400" />}
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">Withdrawal</p>
                          <p className="text-xs text-gray-500">{new Date(w.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">-${w.amount.toFixed(2)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-lg ${
                          w.status === "approved" ? "bg-green-500/15 text-green-400" :
                          w.status === "rejected" ? "bg-red-500/15 text-red-400" : "bg-yellow-500/15 text-yellow-400"
                        }`}>
                          {w.status.charAt(0).toUpperCase() + w.status.slice(1)}
                        </span>
                      </div>
                    </div>
                    {w.status === "rejected" && w.rejectionReason && (
                      <p className="mt-2 text-xs text-red-400 bg-red-500/10 rounded-lg px-2 py-1">
                        Reason: {w.rejectionReason}
                      </p>
                    )}
                  </div>
                ))}
                
                {/* Show transactions */}
                {transactions.slice(0, 10).map(tx => (
                  <div key={`tx-${tx.id}`} className="bg-surface-card border border-surface-border rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          tx.amount > 0 ? "bg-green-500/20" : "bg-brand-500/20"
                        }`}>
                          {tx.type === "referral_bonus" ? <Gift className="w-5 h-5 text-green-400" /> :
                           <CircleDollarSign className="w-5 h-5 text-brand-400" />}
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm truncate max-w-[180px]">
                            {tx.description || tx.type.replace(/_/g, " ")}
                          </p>
                          <p className="text-xs text-gray-500">{new Date(tx.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <p className={`font-semibold ${tx.amount > 0 ? "text-green-400" : "text-red-400"}`}>
                        {tx.amount > 0 ? "+" : ""}{tx.amount.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Withdrawal Form Modal ── */}
      {showWithdrawForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface-card border border-surface-border rounded-2xl p-5 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Withdraw Funds</h3>
              <button
                onClick={() => setShowWithdrawForm(false)}
                className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-4">
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1.5">Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min={threshold?.minimum}
                    max={wallet?.availableBalance}
                    value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    placeholder={threshold?.minimum.toFixed(2)}
                    required
                    className="w-full pl-8 pr-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Available: ${wallet?.availableBalance.toFixed(2)} • Min: ${threshold?.minimum.toFixed(2)}
                </p>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1.5">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "paypal", label: "PayPal", icon: CreditCard },
                    { id: "bank", label: "Bank", icon: Banknote },
                    { id: "crypto", label: "Crypto", icon: Bitcoin },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id as "paypal" | "bank" | "crypto")}
                      className={`py-3 rounded-xl border flex flex-col items-center gap-1 text-sm font-medium ${
                        paymentMethod === id
                          ? "bg-brand-600/20 border-brand-500 text-brand-300"
                          : "bg-surface border-surface-border text-gray-400 hover:border-brand-500/30"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Details */}
              {paymentMethod === "paypal" && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">PayPal Email</label>
                  <input
                    type="email"
                    value={paymentDetails.email}
                    onChange={e => setPaymentDetails({ ...paymentDetails, email: e.target.value })}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
              )}

              {paymentMethod === "bank" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1.5">Account Number</label>
                    <input
                      type="text"
                      value={paymentDetails.accountNumber}
                      onChange={e => setPaymentDetails({ ...paymentDetails, accountNumber: e.target.value })}
                      placeholder="1234567890"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1.5">Routing Number</label>
                    <input
                      type="text"
                      value={paymentDetails.routingNumber}
                      onChange={e => setPaymentDetails({ ...paymentDetails, routingNumber: e.target.value })}
                      placeholder="021000021"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </>
              )}

              {paymentMethod === "crypto" && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Wallet Address (BTC/ETH/USDT)</label>
                  <input
                    type="text"
                    value={paymentDetails.walletAddress}
                    onChange={e => setPaymentDetails({ ...paymentDetails, walletAddress: e.target.value })}
                    placeholder="0x..."
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 font-mono text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-green-600 to-green-500 text-white font-semibold shadow-lg shadow-green-600/30 hover:shadow-green-600/50 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Submit Withdrawal
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
