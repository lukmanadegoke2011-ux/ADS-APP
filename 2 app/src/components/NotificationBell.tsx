"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Bell, BellRing } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";

interface NotificationBellProps {
  onClick: () => void;
}

/* ============================================================
   NOTIFICATION BELL COMPONENT
   
   Modern bell icon with animated unread badge indicator.
   Positioned in the top header/app bar of the main feed.
   
   Visual States:
   1. No notifications: Static bell icon
   2. Has unread: Bell with vibrant badge + subtle animation
   3. On hover: Icon highlights
   ============================================================ */
export default function NotificationBell({ onClick }: NotificationBellProps) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}`);
      const data = await res.json();
      const newCount = data.unreadCount || 0;
      
      // Trigger animation when count increases
      if (newCount > unreadCount && unreadCount !== 0) {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 600);
      }
      
      setUnreadCount(newCount);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, [user, unreadCount]);

  useEffect(() => {
    fetchUnreadCount();
    // Poll every 30 seconds for new notifications
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const hasUnread = unreadCount > 0;

  return (
    <button
      onClick={onClick}
      className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
        hasUnread 
          ? "bg-brand-600/20 hover:bg-brand-600/30" 
          : "bg-surface-card hover:bg-surface-elevated"
      } border border-surface-border hover:border-brand-500/30 group`}
      aria-label={`Notifications${hasUnread ? ` (${unreadCount} unread)` : ""}`}
    >
      {/* Bell Icon */}
      <div className={`transition-transform ${isAnimating ? "animate-wiggle" : ""}`}>
        {hasUnread ? (
          <BellRing className="w-5 h-5 text-brand-400 group-hover:text-brand-300" />
        ) : (
          <Bell className="w-5 h-5 text-gray-400 group-hover:text-gray-300" />
        )}
      </div>

      {/* Unread Badge */}
      {hasUnread && (
        <div className={`absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-accent-500 to-accent-600 border-2 border-surface shadow-lg shadow-accent-500/30 ${isAnimating ? "animate-bounce-subtle" : ""}`}>
          <span className="text-[10px] font-bold text-white leading-none">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        </div>
      )}

      {/* Pulse ring for new notifications */}
      {hasUnread && (
        <div className="absolute -top-1 -right-1 w-[18px] h-[18px] rounded-full bg-accent-500/50 animate-ping" />
      )}
    </button>
  );
}
