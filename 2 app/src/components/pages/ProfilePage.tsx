"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { LogOut, User, Eye, EyeOff, Check, Shield } from "@/components/icons";

interface ProfilePageProps {
  onNavigate: (page: string) => void;
}

export default function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, logout, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!user) return;
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          name: name !== user.name ? name : undefined,
          currentPassword: newPw ? currentPw : undefined,
          newPassword: newPw || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed");
      } else {
        updateUser(data.user);
        setSuccess(true);
        setCurrentPw("");
        setNewPw("");
        setTimeout(() => setSuccess(false), 2500);
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    onNavigate("welcome");
  };

  return (
    <div className="flex-1 overflow-y-auto pb-4">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <h1 className="text-xl font-bold text-white">Profile & Settings</h1>
        <p className="text-sm text-gray-400">Manage your account</p>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Profile Card */}
        <div className="animate-fade-in bg-surface-card border border-surface-border rounded-2xl p-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-white">
              {user?.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-white truncate">{user?.name}</h2>
            <p className="text-sm text-gray-400 truncate">{user?.email}</p>
            {user?.isAdmin && (
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-accent-500/15 text-accent-400 text-xs font-medium">
                <Shield className="w-3 h-3" />
                Admin
              </span>
            )}
          </div>
        </div>

        {/* Edit Section */}
        <div className="animate-slide-up stagger-1 bg-surface-card border border-surface-border rounded-2xl p-5 space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-brand-400" />
            Account Details
          </h3>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm text-center flex items-center justify-center gap-2">
              <Check className="w-4 h-4" />
              Profile updated successfully
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Email</label>
            <input
              type="email"
              value={user?.email || ""}
              disabled
              className="w-full px-4 py-3 rounded-xl bg-surface/50 border border-surface-border text-gray-500 cursor-not-allowed"
            />
          </div>

          <hr className="border-surface-border" />

          <h4 className="text-sm font-medium text-gray-400">Change Password</h4>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPw}
              onChange={e => setCurrentPw(e.target.value)}
              placeholder="Enter current password"
              className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">New Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={newPw}
                onChange={e => setNewPw(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-4 py-3 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/50 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-500 active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {/* App Preferences */}
        <div className="animate-slide-up stagger-2 bg-surface-card border border-surface-border rounded-2xl p-5 space-y-3">
          <h3 className="font-semibold text-white">Preferences</h3>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-gray-400">Push Notifications</span>
            <div className="w-11 h-6 rounded-full bg-brand-600 relative cursor-pointer">
              <div className="absolute right-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow" />
            </div>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-gray-400">Auto-play Videos</span>
            <div className="w-11 h-6 rounded-full bg-surface-border relative cursor-pointer">
              <div className="absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-gray-400 shadow" />
            </div>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="animate-slide-up stagger-3 w-full py-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-semibold flex items-center justify-center gap-2 hover:bg-red-500/20 active:scale-[0.98]"
        >
          <LogOut className="w-5 h-5" />
          Log Out
        </button>
      </div>
    </div>
  );
}
