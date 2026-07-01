"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import WelcomePage from "@/components/pages/WelcomePage";
import LoginPage from "@/components/pages/LoginPage";
import SignUpPage from "@/components/pages/SignUpPage";
import VideoFeedPage from "@/components/pages/VideoFeedPage";
import DashboardPage from "@/components/pages/DashboardPage";
import OffersPage from "@/components/pages/OffersPage";
import EarningsPage from "@/components/pages/EarningsPage";
import AnalyticsPage from "@/components/pages/AnalyticsPage";
import LeaderboardPage from "@/components/pages/LeaderboardPage";
import ReferralPage from "@/components/pages/ReferralPage";
import WalletPage from "@/components/pages/WalletPage";
import ProfilePage from "@/components/pages/ProfilePage";
import NotificationsPage from "@/components/pages/NotificationsPage";
import AdminDashboardPage from "@/components/pages/AdminDashboardPage";
import AdminVideosPage from "@/components/pages/AdminVideosPage";
import AdminUsersPage from "@/components/pages/AdminUsersPage";
import AdminWithdrawalsPage from "@/components/pages/AdminWithdrawalsPage";
import AdminOffersPage from "@/components/pages/AdminOffersPage";
import AdminEarningsPage from "@/components/pages/AdminEarningsPage";
import AdminDownloadsPage from "@/components/pages/AdminDownloadsPage";
import AdminAnalyticsPage from "@/components/pages/AdminAnalyticsPage";
import BottomNav from "@/components/BottomNav";

export default function AppShell() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState("welcome");

  useEffect(() => {
    if (loading) return;
    if (user) {
      if (["welcome", "login", "signup"].includes(currentPage)) setCurrentPage("dashboard");
    } else {
      if (!["welcome", "login", "signup"].includes(currentPage)) setCurrentPage("welcome");
    }
  }, [user, loading, currentPage]);

  const navigate = (page: string) => setCurrentPage(page);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    switch (currentPage) {
      case "login":  return <LoginPage onNavigate={navigate} />;
      case "signup": return <SignUpPage onNavigate={navigate} />;
      default:       return <WelcomePage onNavigate={navigate} />;
    }
  }

  const showNav = !["welcome", "login", "signup"].includes(currentPage);
  const isWide = currentPage === "feed";

  return (
    <div className={`min-h-screen flex flex-col bg-surface relative ${isWide ? "max-w-7xl mx-auto" : "max-w-lg mx-auto"}`}>
      {currentPage === "feed" && <VideoFeedPage onNavigate={navigate} />}
      {currentPage === "dashboard" && <DashboardPage onNavigate={navigate} />}
      {currentPage === "offers" && <OffersPage onNavigate={navigate} />}
      {currentPage === "earnings" && <EarningsPage onNavigate={navigate} />}
      {currentPage === "analytics" && <AnalyticsPage onNavigate={navigate} />}
      {currentPage === "leaderboard" && <LeaderboardPage onNavigate={navigate} />}
      {currentPage === "referrals" && <ReferralPage onNavigate={navigate} />}
      {currentPage === "wallet" && <WalletPage onNavigate={navigate} />}
      {currentPage === "profile" && <ProfilePage onNavigate={navigate} />}
      {currentPage === "notifications" && <NotificationsPage onNavigate={navigate} />}
      {currentPage === "admin" && <AdminDashboardPage onNavigate={navigate} />}
      {currentPage === "admin-videos" && <AdminVideosPage onNavigate={navigate} />}
      {currentPage === "admin-users" && <AdminUsersPage onNavigate={navigate} />}
      {currentPage === "admin-withdrawals" && <AdminWithdrawalsPage onNavigate={navigate} />}
      {currentPage === "admin-offers" && <AdminOffersPage onNavigate={navigate} />}
      {currentPage === "admin-earnings" && <AdminEarningsPage onNavigate={navigate} />}
      {currentPage === "admin-downloads" && <AdminDownloadsPage onNavigate={navigate} />}
      {currentPage === "admin-analytics" && <AdminAnalyticsPage onNavigate={navigate} />}

      {showNav && <BottomNav currentPage={currentPage} onNavigate={navigate} isAdmin={user.isAdmin} />}
    </div>
  );
}
