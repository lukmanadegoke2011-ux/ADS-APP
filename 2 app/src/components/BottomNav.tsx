"use client";

import React from "react";
import { Home, LayoutDashboard, Sparkles, BarChart3, User, Shield, Trophy } from "@/components/icons";

interface BottomNavProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  isAdmin: boolean;
}

export default function BottomNav({ currentPage, onNavigate, isAdmin }: BottomNavProps) {
  const userTabs = [
    { id: "dashboard", label: "Home", icon: LayoutDashboard },
    { id: "offers", label: "Offers", icon: Sparkles },
    { id: "leaderboard", label: "Ranks", icon: Trophy },
    { id: "analytics", label: "Stats", icon: BarChart3 },
    { id: "profile", label: "Profile", icon: User },
  ];

  const adminTab = { id: "admin", label: "Admin", icon: Shield };
  const tabs = isAdmin ? [...userTabs, adminTab] : userTabs;

  const isActive = (tabId: string) => {
    if (tabId === "admin") {
      return currentPage.startsWith("admin");
    }
    return currentPage === tabId;
  };

  return (
    <nav className="flex-shrink-0 bg-surface-card/95 backdrop-blur-md border-t border-surface-border px-1 pb-2 pt-1">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className={`flex flex-col items-center gap-0.5 py-2 px-2 rounded-xl min-w-[48px] ${
              isActive(id) ? "text-brand-400" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5" />
              {isActive(id) && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-400" />
              )}
            </div>
            <span className="text-[9px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
