"use client";

import React from "react";
import NotificationBell from "@/components/NotificationBell";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onNotificationClick: () => void;
  showNotifications?: boolean;
  rightContent?: React.ReactNode;
}

/* ============================================================
   GLOBAL HEADER COMPONENT
   
   Used across authenticated pages to provide consistent
   header with notification bell access point.
   
   Layout:
   ┌────────────────────────────────────┐
   │  Title                       🔔    │
   │  Subtitle                         │
   └────────────────────────────────────┘
   ============================================================ */
export default function Header({
  title,
  subtitle,
  onNotificationClick,
  showNotifications = true,
  rightContent,
}: HeaderProps) {
  return (
    <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">{title}</h1>
          {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {rightContent}
          {showNotifications && (
            <NotificationBell onClick={onNotificationClick} />
          )}
        </div>
      </div>
    </div>
  );
}
