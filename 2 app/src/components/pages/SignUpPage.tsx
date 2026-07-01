"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Eye, EyeOff, ChevronDown, ChevronUp, Gift } from "@/components/icons";

interface SignUpPageProps {
  onNavigate: (page: string) => void;
}

export default function SignUpPage({ onNavigate }: SignUpPageProps) {
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showRefField, setShowRefField] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPw) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    const err = await signup(name, email, password, referralCode || undefined);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-accent-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-6 pb-2 relative z-10">
        <button
          onClick={() => onNavigate("welcome")}
          className="w-10 h-10 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
        >
          <ArrowLeft className="w-5 h-5 text-gray-300" />
        </button>
        <h2 className="text-lg font-semibold text-white">Create Account</h2>
      </header>

      {/* Body */}
      <main className="flex-1 px-6 py-6 overflow-y-auto relative z-10">
        <div className="w-full max-w-sm mx-auto">
          <div className="text-center mb-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">Join AdViral</h1>
            <p className="text-gray-400 mt-1 text-sm">Start watching, sharing, and earning</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 animate-slide-up">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                placeholder="John Doe"
                className="w-full px-4 py-3.5 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full px-4 py-3.5 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="Min. 6 characters"
                  className="w-full px-4 py-3.5 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Confirm Password</label>
              <input
                type="password"
                value={confirmPw}
                onChange={e => setConfirmPw(e.target.value)}
                required
                placeholder="Re-enter password"
                className="w-full px-4 py-3.5 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50"
              />
            </div>

            {/* Expandable Referral Code Field */}
            <div className="rounded-xl border border-surface-border overflow-hidden">
              <button
                type="button"
                onClick={() => setShowRefField(!showRefField)}
                className="w-full flex items-center justify-between px-4 py-3 bg-surface-card hover:bg-surface-elevated text-gray-400"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Gift className="w-4 h-4 text-accent-400" />
                  Have a Referral Code? (Optional)
                </span>
                {showRefField ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {showRefField && (
                <div className="px-4 py-3 bg-surface-card/50 border-t border-surface-border animate-fade-in">
                  <input
                    type="text"
                    value={referralCode}
                    onChange={e => setReferralCode(e.target.value)}
                    placeholder="Enter referral code"
                    className="w-full px-4 py-3 rounded-lg bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500/50"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-semibold text-lg shadow-lg shadow-brand-600/30 hover:shadow-brand-600/50 active:scale-[0.98] transform disabled:opacity-60 mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Creating Account...
                </span>
              ) : "Create Account"}
            </button>
          </form>

          <p className="text-center mt-6 text-gray-400 text-sm">
            Already have an account?{" "}
            <button onClick={() => onNavigate("login")} className="text-brand-400 font-medium hover:text-brand-300">
              Sign In
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
