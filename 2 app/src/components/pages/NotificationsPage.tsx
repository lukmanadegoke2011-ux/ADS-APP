"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowLeft,
  Bell,
  Gift,
  CircleDollarSign,
  CheckCircle,
  XCircle,
  Clock,
  UserPlus,
  Megaphone,
  Film,
  Unlock,
  AlertCircle,
  CheckCheck,
  Trash2,
} from "@/components/icons";

/* ============================================================
   TYPE DEFINITIONS
   ============================================================ */
interface Notification {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  metadata: Record<string, unknown> | null;
  actionUrl: string | null;
  createdAt: string;
}

interface GroupedNotifications {
  today: Notification[];
  yesterday: Notification[];
  earlier: Notification[];
}

interface NotificationsPageProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   NOTIFICATION CARD COMPONENT
   With swipe-to-dismiss mechanics
   ============================================================ */
function NotificationCard({
  notification,
  onMarkRead,
  onDelete,
  onAction,
}: {
  notification: Notification;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
  onAction: (url: string) => void;
}) {
  const [swipeX, setSwipeX] = useState(0);
  const [isDismissing, setIsDismissing] = useState(false);
  const startXRef = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);

  // Swipe detection threshold
  const SWIPE_THRESHOLD = 80;

  const handleTouchStart = (e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentX = e.touches[0].clientX;
    const diff = currentX - startXRef.current;
    // Only allow right swipe (positive)
    if (diff > 0) {
      setSwipeX(Math.min(diff, 120));
    }
  };

  const handleTouchEnd = () => {
    if (swipeX > SWIPE_THRESHOLD) {
      // Dismiss the notification
      setIsDismissing(true);
      setTimeout(() => onDelete(notification.id), 300);
    } else {
      setSwipeX(0);
    }
  };

  // Get icon and colors based on notification type
  const getTypeConfig = (type: string) => {
    switch (type) {
      case "referral_joined":
        return { icon: UserPlus, bg: "bg-green-500/20", iconColor: "text-green-400", emoji: "🎉" };
      case "referral_bonus":
        return { icon: Gift, bg: "bg-brand-500/20", iconColor: "text-brand-400", emoji: "💰" };
      case "withdrawal_submitted":
        return { icon: Clock, bg: "bg-yellow-500/20", iconColor: "text-yellow-400", emoji: "⏳" };
      case "withdrawal_approved":
        return { icon: CheckCircle, bg: "bg-green-500/20", iconColor: "text-green-400", emoji: "💸" };
      case "withdrawal_rejected":
        return { icon: XCircle, bg: "bg-red-500/20", iconColor: "text-red-400", emoji: "❌" };
      case "wallet_threshold":
        return { icon: Unlock, bg: "bg-brand-500/20", iconColor: "text-brand-400", emoji: "🔓" };
      case "new_videos":
        return { icon: Film, bg: "bg-accent-500/20", iconColor: "text-accent-400", emoji: "🎬" };
      case "admin_withdrawal_alert":
        return { icon: AlertCircle, bg: "bg-yellow-500/20", iconColor: "text-yellow-400", emoji: "🔔" };
      default:
        return { icon: Megaphone, bg: "bg-gray-500/20", iconColor: "text-gray-400", emoji: "📢" };
    }
  };

  const config = getTypeConfig(notification.type);
  const Icon = config.icon;

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative overflow-hidden">
      {/* Delete background revealed on swipe */}
      <div className="absolute inset-y-0 left-0 w-24 bg-red-500/20 flex items-center justify-center rounded-l-xl">
        <Trash2 className="w-5 h-5 text-red-400" />
      </div>

      {/* Card */}
      <div
        ref={cardRef}
        className={`relative transition-transform ${isDismissing ? "animate-swipe-out-right" : ""}`}
        style={{ transform: `translateX(${swipeX}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          onClick={() => {
            if (!notification.isRead) onMarkRead(notification.id);
            if (notification.actionUrl) onAction(notification.actionUrl);
          }}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            notification.isRead
              ? "bg-surface-card border-surface-border notification-read"
              : "notification-unread border-brand-500/20 hover:border-brand-500/40"
          }`}
        >
          <div className="flex items-start gap-3">
            {/* Icon */}
            <div className={`w-11 h-11 rounded-xl ${config.bg} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-5 h-5 ${config.iconColor}`} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className={`font-semibold text-sm leading-snug ${notification.isRead ? "text-gray-300" : "text-white"}`}>
                  {notification.title} {config.emoji}
                </h4>
                {!notification.isRead && (
                  <div className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-1.5" />
                )}
              </div>
              <p className={`text-sm mt-0.5 leading-relaxed ${notification.isRead ? "text-gray-500" : "text-gray-400"}`}>
                {notification.message}
              </p>
              <p className="text-xs text-gray-600 mt-1.5">{timeAgo(notification.createdAt)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   NOTIFICATION CENTER PAGE
   ============================================================ */
export default function NotificationsPage({ onNavigate }: NotificationsPageProps) {
  const { user } = useAuth();
  const [grouped, setGrouped] = useState<GroupedNotifications>({ today: [], yesterday: [], earlier: [] });
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}`);
      const data = await res.json();
      setGrouped(data.grouped || { today: [], yesterday: [], earlier: [] });
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (notificationId: number) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id, notificationId }),
      });
      fetchNotifications();
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id, markAllRead: true }),
      });
      fetchNotifications();
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const handleDelete = async (notificationId: number) => {
    try {
      await fetch(`/api/notifications?id=${notificationId}&userId=${user?.id}`, {
        method: "DELETE",
      });
      fetchNotifications();
    } catch (err) {
      console.error("Failed to delete notification:", err);
    }
  };

  const handleAction = (url: string) => {
    // Navigate to the action URL (page name without leading slash)
    const page = url.replace(/^\//, "");
    onNavigate(page);
  };

  const totalCount = grouped.today.length + grouped.yesterday.length + grouped.earlier.length;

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
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate("feed")}
              className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
            >
              <ArrowLeft className="w-4 h-4 text-gray-300" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-brand-400" />
                Notifications
              </h1>
              <p className="text-xs text-gray-400">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"} • {totalCount} total
              </p>
            </div>
          </div>

          {/* Mark All Read Button */}
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600/15 text-brand-400 text-xs font-medium hover:bg-brand-600/25"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="px-4 pt-4">
        {totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-surface-card border border-surface-border flex items-center justify-center mb-4">
              <Bell className="w-10 h-10 text-gray-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-300">No Notifications</h3>
            <p className="text-sm text-gray-500 mt-1 max-w-xs">
              When you receive referral updates, wallet alerts, or new video announcements, they&apos;ll appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Today Section */}
            {grouped.today.length > 0 && (
              <div className="animate-fade-in">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1 mb-3">
                  Today
                </h3>
                <div className="space-y-2">
                  {grouped.today.map((n, i) => (
                    <div key={n.id} className="animate-slide-up" style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
                      <NotificationCard
                        notification={n}
                        onMarkRead={handleMarkRead}
                        onDelete={handleDelete}
                        onAction={handleAction}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Yesterday Section */}
            {grouped.yesterday.length > 0 && (
              <div className="animate-fade-in">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1 mb-3">
                  Yesterday
                </h3>
                <div className="space-y-2">
                  {grouped.yesterday.map((n) => (
                    <NotificationCard
                      key={n.id}
                      notification={n}
                      onMarkRead={handleMarkRead}
                      onDelete={handleDelete}
                      onAction={handleAction}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Earlier Section */}
            {grouped.earlier.length > 0 && (
              <div className="animate-fade-in">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1 mb-3">
                  Earlier
                </h3>
                <div className="space-y-2">
                  {grouped.earlier.map((n) => (
                    <NotificationCard
                      key={n.id}
                      notification={n}
                      onMarkRead={handleMarkRead}
                      onDelete={handleDelete}
                      onAction={handleAction}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Swipe hint */}
        {totalCount > 0 && (
          <p className="text-center text-xs text-gray-600 mt-8 mb-4">
            Swipe right on any notification to dismiss it
          </p>
        )}
      </div>
    </div>
  );
}
