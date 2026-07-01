"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Search, Users, Calendar, Gift } from "@/components/icons";

interface UserRecord {
  id: number;
  name: string;
  email: string;
  referralCode: string;
  isAdmin: boolean;
  createdAt: string;
  referralCount: number;
}

interface AdminUsersProps {
  onNavigate: (page: string) => void;
}

export default function AdminUsersPage({ onNavigate }: AdminUsersProps) {
  const [allUsers, setAllUsers] = useState<UserRecord[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/users")
      .then(r => r.json())
      .then(d => {
        setAllUsers(d.users || []);
        setFilteredUsers(d.users || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search.trim()) {
      setFilteredUsers(allUsers);
    } else {
      const q = search.toLowerCase();
      setFilteredUsers(
        allUsers.filter(
          u =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.referralCode.toLowerCase().includes(q)
        )
      );
    }
  }, [search, allUsers]);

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
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4 space-y-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate("admin")}
            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated"
          >
            <ArrowLeft className="w-4 h-4 text-gray-300" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-white">User Directory</h1>
            <p className="text-xs text-gray-400">{allUsers.length} registered users</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, or code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <div className="px-4 pt-4">
        {/* Desktop Table Header (hidden on very small screens) */}
        <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          <div className="col-span-4">User</div>
          <div className="col-span-3">Email</div>
          <div className="col-span-3">Joined</div>
          <div className="col-span-2 text-right">Referrals</div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="w-12 h-12 text-gray-600 mb-3" />
            <h3 className="text-lg font-semibold text-gray-300">
              {search ? "No Results" : "No Users"}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {search ? "Try a different search term" : "Users will appear here after registration"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="bg-surface-card border border-surface-border rounded-xl p-3 sm:p-4"
              >
                {/* Mobile Layout */}
                <div className="sm:hidden">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-white">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white text-sm truncate">{u.name}</p>
                        {u.isAdmin && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-accent-500/15 text-accent-400 font-medium">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-surface-border">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                      <Gift className="w-3 h-3 text-brand-400" />
                      <span className="text-brand-300 font-semibold">{u.referralCount}</span>
                      <span className="text-gray-500">referrals</span>
                    </div>
                  </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden sm:grid sm:grid-cols-12 gap-2 items-center">
                  <div className="col-span-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-white">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-white text-sm truncate">{u.name}</span>
                      {u.isAdmin && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-accent-500/15 text-accent-400 font-medium flex-shrink-0">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="col-span-3 text-sm text-gray-400 truncate">{u.email}</div>
                  <div className="col-span-3 text-sm text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </div>
                  <div className="col-span-2 text-right">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brand-600/15 text-brand-300 text-sm font-semibold">
                      {u.referralCount}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
