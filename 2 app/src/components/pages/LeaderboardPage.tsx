"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Trophy, MousePointerClick, Download, BadgeDollarSign,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

/* ── Types ── */
interface LeaderboardEntry {
  rank: number;
  userId: number;
  name: string;
  email: string;
  clicks: number;
  downloads: number;
  earnings: number;
}

interface LeaderboardPageProps { onNavigate: (page: string) => void }

const RANGES = [
  { label: "Today",     value: 1 },
  { label: "This Week", value: 7 },
  { label: "This Month",value: 30 },
  { label: "All Time",  value: 0 },
] as const;

const SORTS = [
  { id: "clicks",    label: "Clicks",    icon: MousePointerClick },
  { id: "downloads", label: "Downloads", icon: Download },
  { id: "earnings",  label: "Earnings",  icon: BadgeDollarSign },
] as const;

/* ── Medal colours ── */
function medalStyle(rank: number) {
  if (rank === 1) return "bg-yellow-500/30 text-yellow-400 border-yellow-500/40 shadow-yellow-500/20 shadow-lg";
  if (rank === 2) return "bg-gray-400/20 text-gray-300 border-gray-400/30";
  if (rank === 3) return "bg-amber-600/20 text-amber-500 border-amber-600/30";
  return "bg-surface-elevated text-gray-400 border-surface-border";
}

function rankEmoji(rank: number) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

/* ============================================================ */
export default function LeaderboardPage({ onNavigate }: LeaderboardPageProps) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<LeaderboardEntry | null>(null);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(7);
  const [sort, setSort] = useState("clicks");

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/leaderboard?range=${range}&sort=${sort}&userId=${user.id}`);
      const d = await res.json();
      setEntries(d.leaderboard || []);
      setCurrentUser(d.currentUser || null);
      setTotalParticipants(d.totalParticipants || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [user, range, sort]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const sortMeta = SORTS.find(s => s.id === sort) ?? SORTS[0];

  return (
    <div className="flex-1 overflow-y-auto pb-4">
      {/* ── Header ── */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h1 className="text-xl font-bold text-white">Leaderboard</h1>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>

        {/* Range filter */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none -mx-4 px-4">
          {RANGES.map(r => (
            <button key={r.value} onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex-shrink-0 ${
                range === r.value ? "bg-brand-600 text-white" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
              }`}>
              {r.label}
            </button>
          ))}
        </div>

        {/* Sort selector */}
        <div className="flex gap-2 mt-2">
          {SORTS.map(s => {
            const Icon = s.icon;
            return (
              <button key={s.id} onClick={() => setSort(s.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium ${
                  sort === s.id ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30" : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
                }`}>
                <Icon className="w-3.5 h-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="px-4 pt-4 space-y-4">
          {/* ── Current user's rank card ── */}
          {currentUser && (
            <div className="animate-fade-in bg-gradient-to-r from-brand-600/20 to-yellow-500/10 border border-brand-500/30 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 ${medalStyle(currentUser.rank)}`}>
                  <span className="text-lg font-bold">{currentUser.rank <= 3 ? rankEmoji(currentUser.rank) : `#${currentUser.rank}`}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm">Your Rank</p>
                  <p className="text-xs text-gray-400">Out of {totalParticipants} participants</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-brand-300">
                    {sort === "earnings" ? `$${currentUser.earnings.toFixed(2)}` : currentUser[sort as "clicks" | "downloads"]}
                  </p>
                  <p className="text-[10px] text-gray-500">{sortMeta.label}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-brand-500/20">
                <div className="text-center">
                  <p className="text-sm font-semibold text-yellow-400">{currentUser.clicks}</p>
                  <p className="text-[9px] text-gray-500">Clicks</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-brand-400">{currentUser.downloads}</p>
                  <p className="text-[9px] text-gray-500">Downloads</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-green-400">${currentUser.earnings.toFixed(2)}</p>
                  <p className="text-[9px] text-gray-500">Earnings</p>
                </div>
              </div>
            </div>
          )}

          {/* ── Leaderboard list ── */}
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Trophy className="w-12 h-12 text-gray-600 mb-3" />
              <h3 className="text-lg font-semibold text-gray-300">No rankings yet</h3>
              <p className="text-sm text-gray-500 mt-1">Start clicking and downloading to climb the board!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => {
                const isMe = entry.userId === user?.id;
                const SortIcon = sortMeta.icon;
                return (
                  <div
                    key={entry.userId}
                    className={`rounded-xl p-3 flex items-center gap-3 transition-all ${
                      isMe
                        ? "bg-brand-600/15 border-2 border-brand-500/40 ring-1 ring-brand-500/20"
                        : "bg-surface-card border border-surface-border"
                    } ${entry.rank <= 3 ? "animate-slide-up" : ""}`}
                    style={entry.rank <= 6 ? { animationDelay: `${(entry.rank - 1) * 0.05}s`, opacity: entry.rank <= 3 ? 0 : undefined } : undefined}
                  >
                    {/* Rank */}
                    <div className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 text-sm font-bold ${medalStyle(entry.rank)}`}>
                      {entry.rank <= 3 ? rankEmoji(entry.rank) : entry.rank}
                    </div>

                    {/* User info */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${isMe ? "text-brand-300" : "text-white"}`}>
                        {entry.name} {isMe && <span className="text-[10px] text-brand-400">(You)</span>}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5 text-[10px] text-gray-500">
                        <span className="flex items-center gap-0.5"><MousePointerClick className="w-3 h-3" />{entry.clicks}</span>
                        <span className="flex items-center gap-0.5"><Download className="w-3 h-3" />{entry.downloads}</span>
                        <span className="flex items-center gap-0.5"><BadgeDollarSign className="w-3 h-3" />${entry.earnings.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Primary metric */}
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-bold ${isMe ? "text-brand-300" : entry.rank <= 3 ? "text-yellow-400" : "text-white"}`}>
                        {sort === "earnings" ? `$${entry.earnings.toFixed(2)}` : entry[sort as "clicks" | "downloads"]}
                      </p>
                      <p className="text-[9px] text-gray-600 flex items-center gap-0.5 justify-end">
                        <SortIcon className="w-2.5 h-2.5" />{sortMeta.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
