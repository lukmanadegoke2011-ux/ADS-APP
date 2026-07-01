"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Copy, Check, Users, TrendingUp, Gift, Link, Calendar } from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

interface ReferredUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  isActive: boolean;
}

interface ReferralPageProps {
  onNavigate: (page: string) => void;
}

export default function ReferralPage({ onNavigate }: ReferralPageProps) {
  const { user } = useAuth();
  const [totalReferred, setTotalReferred] = useState(0);
  const [activeReferrals, setActiveReferrals] = useState(0);
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/referrals?userId=${user.id}`)
      .then(r => r.json())
      .then(d => {
        setTotalReferred(d.totalReferred || 0);
        setActiveReferrals(d.activeReferrals || 0);
        setReferredUsers(d.referredUsers || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const referralLink = user ? `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${user.referralCode}` : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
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
      {/* Header */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Referral Hub</h1>
            <p className="text-sm text-gray-400">Share & earn rewards</p>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Analytics Cards */}
        <div className="grid grid-cols-2 gap-3 animate-fade-in">
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4">
            <div className="w-10 h-10 rounded-xl bg-brand-600/20 flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-brand-400" />
            </div>
            <p className="text-2xl font-bold text-white">{totalReferred}</p>
            <p className="text-xs text-gray-400 mt-0.5">Total Referred</p>
          </div>
          <div className="bg-surface-card border border-surface-border rounded-2xl p-4">
            <div className="w-10 h-10 rounded-xl bg-green-600/20 flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-2xl font-bold text-white">{activeReferrals}</p>
            <p className="text-xs text-gray-400 mt-0.5">Active Referrals</p>
          </div>
        </div>

        {/* Referral Link Box */}
        <div className="animate-slide-up stagger-1 bg-gradient-to-br from-brand-600/20 to-accent-500/10 border border-brand-500/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Gift className="w-5 h-5 text-accent-400" />
            <h3 className="font-semibold text-white">Your Referral Link</h3>
          </div>
          <p className="text-xs text-gray-400 mb-3">Share this link to invite friends and earn rewards for each sign-up.</p>

          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-3 rounded-xl bg-surface/60 border border-surface-border text-sm text-gray-300 overflow-hidden">
              <Link className="w-4 h-4 text-gray-500 flex-shrink-0" />
              <span className="truncate">{referralLink}</span>
            </div>
            <button
              onClick={handleCopy}
              className={`px-4 py-3 rounded-xl font-medium text-sm flex items-center gap-1.5 flex-shrink-0 ${
                copied
                  ? "bg-green-600/20 text-green-400 border border-green-500/30"
                  : "bg-brand-600 text-white hover:bg-brand-500 shadow-lg shadow-brand-600/30"
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          <div className="mt-3 px-3 py-2 rounded-lg bg-surface/40 text-center">
            <p className="text-xs text-gray-400">
              Your code: <span className="text-brand-300 font-mono font-semibold">{user?.referralCode}</span>
            </p>
          </div>
        </div>

        {/* Referred Users List */}
        <div className="animate-slide-up stagger-2">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-1 mb-3">
            Referred Users ({referredUsers.length})
          </h3>
          {referredUsers.length === 0 ? (
            <div className="bg-surface-card border border-surface-border rounded-2xl p-8 text-center">
              <Users className="w-10 h-10 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No referrals yet</p>
              <p className="text-gray-500 text-xs mt-1">Share your link to get started!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {referredUsers.map(ru => (
                <div
                  key={ru.id}
                  className="bg-surface-card border border-surface-border rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-brand-600/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-brand-400">
                      {ru.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white text-sm truncate">{ru.name}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      {new Date(ru.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-xs font-medium ${ru.isActive ? "bg-green-500/15 text-green-400" : "bg-gray-500/15 text-gray-400"}`}>
                    {ru.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
