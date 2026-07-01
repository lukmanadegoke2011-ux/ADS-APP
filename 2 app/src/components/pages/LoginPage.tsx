"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Eye, EyeOff, Play } from "@/components/icons";

interface LoginPageProps {
  onNavigate: (page: string) => void;
}

export default function LoginPage({ onNavigate }: LoginPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const err = await login(email, password);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-6 pb-2 relative z-10">
        <button
          onClick={() => onNavigate("welcome")}
          className="w-10 h-10 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
        >
          <ArrowLeft className="w-5 h-5 text-gray-300" />
        </button>
        <h2 className="text-lg font-semibold text-white">Welcome Back</h2>
      </header>

      {/* Body */}
      <main className="flex-1 flex flex-col justify-center px-6 relative z-10">
        <div className="w-full max-w-sm mx-auto">
          <div className="text-center mb-8 animate-fade-in">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center shadow-lg shadow-brand-500/30 mb-4">
              <Play className="w-8 h-8 text-white fill-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Sign In</h1>
            <p className="text-gray-400 mt-1 text-sm">Enter your credentials to continue</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 animate-slide-up">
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
                  placeholder="••••••••"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold text-lg shadow-lg shadow-brand-600/30 hover:shadow-brand-600/50 active:scale-[0.98] transform disabled:opacity-60 mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Signing in...
                </span>
              ) : "Sign In"}
            </button>
          </form>

          <p className="text-center mt-6 text-gray-400 text-sm">
            Don&apos;t have an account?{" "}
            <button onClick={() => onNavigate("signup")} className="text-brand-400 font-medium hover:text-brand-300">
              Sign Up
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
