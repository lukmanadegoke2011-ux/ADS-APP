"use client";

import React from "react";
import { Play, TrendingUp, Gift } from "@/components/icons";

interface WelcomePageProps {
  onNavigate: (page: string) => void;
}

export default function WelcomePage({ onNavigate }: WelcomePageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-surface relative overflow-hidden">
      {/* Animated background gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -left-20 w-60 h-60 bg-accent-500/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 right-1/4 w-72 h-72 bg-brand-500/10 rounded-full blur-3xl" />
      </div>

      {/* Header / Brand Area */}
      <header className="flex-shrink-0 pt-16 pb-4 text-center relative z-10">
        <div className="animate-fade-in">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center shadow-lg shadow-brand-500/30 animate-pulse-glow">
            <Play className="w-10 h-10 text-white fill-white" />
          </div>
          <h1 className="mt-5 text-4xl font-bold bg-gradient-to-r from-white via-brand-200 to-accent-400 bg-clip-text text-transparent">
            AdViral
          </h1>
          <p className="mt-1 text-sm text-gray-400 tracking-widest uppercase">
            Watch · Share · Earn
          </p>
        </div>
      </header>

      {/* Body / Feature Highlights */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 relative z-10">
        <div className="w-full max-w-sm space-y-4">
          {[
            { icon: Play, title: "Discover Ads", desc: "Stream curated video advertisements", delay: "stagger-1" },
            { icon: TrendingUp, title: "Track Performance", desc: "Monitor your referral analytics", delay: "stagger-2" },
            { icon: Gift, title: "Earn Rewards", desc: "Get rewarded for every referral", delay: "stagger-3" },
          ].map(({ icon: Icon, title, desc, delay }) => (
            <div
              key={title}
              className={`animate-slide-up ${delay} flex items-center gap-4 bg-surface-card/80 backdrop-blur-sm border border-surface-border rounded-2xl p-4`}
            >
              <div className="w-12 h-12 rounded-xl bg-brand-600/20 flex items-center justify-center flex-shrink-0">
                <Icon className="w-6 h-6 text-brand-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{title}</h3>
                <p className="text-sm text-gray-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Footer / CTA Buttons */}
      <footer className="flex-shrink-0 px-6 pb-10 pt-6 relative z-10">
        <div className="w-full max-w-sm mx-auto space-y-3 animate-slide-up stagger-4">
          <button
            onClick={() => onNavigate("signup")}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold text-lg shadow-lg shadow-brand-600/30 hover:shadow-brand-600/50 active:scale-[0.98] transform"
          >
            Get Started
          </button>
          <button
            onClick={() => onNavigate("login")}
            className="w-full py-4 rounded-2xl bg-surface-card border border-surface-border text-gray-300 font-semibold text-lg hover:bg-surface-elevated hover:border-brand-500/30 active:scale-[0.98] transform"
          >
            I already have an account
          </button>
        </div>
      </footer>
    </div>
  );
}
