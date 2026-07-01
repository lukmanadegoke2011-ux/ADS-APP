"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Sparkles,
  Tag,
  Copy,
  Check,
  ExternalLink,
  CircleDollarSign,
  ChevronDown,
  ChevronUp,
  Link,
  Download,
  Clock,
  Zap,
  Calendar,
  CheckCircle,
  AlertCircle,
  MousePointerClick,
} from "@/components/icons";
import NotificationBell from "@/components/NotificationBell";

/* ============================================================
   TYPES
   ============================================================ */
interface OfferVideo {
  id: number;
  title: string;
  videoUrl: string;
}

interface Offer {
  id: number;
  title: string;
  description: string | null;
  category: string;
  rewardAmount: number;
  destinationUrl: string | null;
  videoId: number | null;
  clickCount: number;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  video: OfferVideo | null;
}

interface OffersPageProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   HELPERS
   ============================================================ */
const CATEGORY_STYLES: Record<string, { bg: string; text: string }> = {
  general:   { bg: "bg-gray-500/15",    text: "text-gray-400" },
  finance:   { bg: "bg-green-500/15",   text: "text-green-400" },
  tech:      { bg: "bg-brand-500/15",   text: "text-brand-400" },
  lifestyle: { bg: "bg-accent-500/15",  text: "text-accent-400" },
  gaming:    { bg: "bg-yellow-500/15",  text: "text-yellow-400" },
  health:    { bg: "bg-emerald-500/15", text: "text-emerald-400" },
  education: { bg: "bg-blue-500/15",    text: "text-blue-400" },
};

function catStyle(cat: string) {
  return CATEGORY_STYLES[cat.toLowerCase()] ?? CATEGORY_STYLES.general;
}

function getOfferStatus(offer: Offer): { label: string; color: string; dotColor: string } {
  if (offer.endDate && new Date(offer.endDate) < new Date()) {
    return { label: "Expired", color: "text-red-400", dotColor: "bg-red-500" };
  }
  if (offer.endDate) {
    const daysLeft = Math.ceil((new Date(offer.endDate).getTime() - Date.now()) / 86400000);
    if (daysLeft <= 3) {
      return { label: `Expiring in ${daysLeft}d`, color: "text-yellow-400", dotColor: "bg-yellow-500" };
    }
  }
  return { label: "Active", color: "text-green-400", dotColor: "bg-green-500" };
}

/* ============================================================
   OFFER CARD
   ============================================================ */
function OfferCard({
  offer,
  referralCode,
  onCopyLink,
  copiedOfferId,
}: {
  offer: Offer;
  referralCode: string;
  onCopyLink: (offer: Offer) => void;
  copiedOfferId: number | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const isCopied = copiedOfferId === offer.id;
  const cat = catStyle(offer.category);
  const status = getOfferStatus(offer);
  const isExpired = status.label === "Expired";

  const referralLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/offer/${offer.id}?ref=${referralCode}`
      : `/offer/${offer.id}?ref=${referralCode}`;

  return (
    <div className={`bg-surface-card border rounded-2xl overflow-hidden transition-colors ${
      isExpired ? "border-red-500/20 opacity-60" : "border-surface-border hover:border-brand-500/20"
    }`}>
      {/* ── Header ── */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isExpired ? "bg-gray-600/20" : "bg-brand-600/20"
            }`}>
              <Zap className={`w-5 h-5 ${isExpired ? "text-gray-500" : "text-brand-400"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white text-[15px] leading-snug line-clamp-1">
                {offer.title}
              </h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className={`px-2 py-0.5 rounded-md text-xs font-medium capitalize ${cat.bg} ${cat.text}`}>
                  {offer.category}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <CircleDollarSign className="w-3 h-3" />
                  ${offer.rewardAmount.toFixed(2)} / click
                </span>
              </div>
            </div>
          </div>

          {/* Reward badge */}
          <div className={`px-3 py-1.5 rounded-xl flex-shrink-0 ${
            isExpired
              ? "bg-gray-500/15 border border-gray-500/20"
              : "bg-green-500/15 border border-green-500/20"
          }`}>
            <p className={`text-lg font-bold leading-none ${isExpired ? "text-gray-500" : "text-green-400"}`}>
              ${offer.rewardAmount.toFixed(2)}
            </p>
            <p className={`text-[9px] text-center mt-0.5 ${isExpired ? "text-gray-600" : "text-green-400/70"}`}>
              per click
            </p>
          </div>
        </div>

        {/* Status row */}
        <div className="flex items-center gap-1.5 mt-2.5">
          <div className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
          <span className={`text-xs ${status.color}`}>{status.label}</span>
          {offer.endDate && !isExpired && (
            <span className="text-xs text-gray-600 flex items-center gap-1 ml-1">
              <Calendar className="w-3 h-3" />
              Ends {new Date(offer.endDate).toLocaleDateString()}
            </span>
          )}
          {offer.clickCount > 0 && (
            <span className="text-xs text-gray-600 ml-auto flex items-center gap-1">
              <MousePointerClick className="w-3 h-3" />{offer.clickCount}
            </span>
          )}
        </div>
      </div>

      {/* ── View Details toggle ── */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-2 bg-surface/40 border-t border-surface-border text-xs text-gray-400 hover:text-gray-300"
      >
        <span>View Details</span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {expanded && (
        <div className="px-4 py-3 bg-surface/30 border-t border-surface-border animate-fade-in space-y-2">
          {offer.description ? (
            <p className="text-sm text-gray-400 leading-relaxed">{offer.description}</p>
          ) : (
            <p className="text-sm text-gray-600 italic">No description provided.</p>
          )}
          {offer.video && (
            <div className="flex items-center gap-2 text-xs text-brand-400">
              <Download className="w-3 h-3" />
              <span>Video: {offer.video.title}</span>
            </div>
          )}
          {offer.endDate && (
            <div className={`flex items-center gap-1.5 text-xs ${isExpired ? "text-red-400" : "text-gray-500"}`}>
              <Clock className="w-3 h-3" />
              <span>{isExpired ? "Expired" : "Expires"} {new Date(offer.endDate).toLocaleDateString()}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <CheckCircle className="w-3 h-3" />
            <span>Created {new Date(offer.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      )}

      {/* ── Referral link display ── */}
      {!isExpired && (
        <div className="px-4 py-2.5 bg-surface/20 border-t border-surface-border">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-surface-border text-xs text-gray-500 overflow-hidden min-w-0">
              <Link className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{referralLink}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Buttons ── */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-surface-border">
        {isExpired ? (
          <div className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-500/10 text-gray-500 text-sm font-medium">
            <AlertCircle className="w-4 h-4" />
            Offer Expired
          </div>
        ) : (
          <>
            <button
              onClick={() => onCopyLink(offer)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium active:scale-[0.97] transition-all ${
                isCopied
                  ? "bg-green-500/15 border border-green-500/30 text-green-400"
                  : "bg-brand-600/15 text-brand-400 hover:bg-brand-600/25"
              }`}
            >
              {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {isCopied ? "Link Copied!" : "Copy Referral Link"}
            </button>

            {offer.destinationUrl && (
              <a
                href={offer.destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-elevated border border-surface-border text-gray-300 text-sm font-medium hover:border-brand-500/30 hover:text-white active:scale-[0.97]"
              >
                <ExternalLink className="w-4 h-4" />
                Visit
              </a>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   OFFERS PAGE
   ============================================================ */
export default function OffersPage({ onNavigate }: OffersPageProps) {
  const { user } = useAuth();
  const [offersList, setOffersList] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedOfferId, setCopiedOfferId] = useState<number | null>(null);
  const [filterCategory, setFilterCategory] = useState("all");

  useEffect(() => {
    fetch("/api/offers")
      .then(r => r.json())
      .then(d => setOffersList(d.offers || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleCopyLink = useCallback(async (offer: Offer) => {
    if (!user) return;
    const link = `${window.location.origin}/offer/${offer.id}?ref=${user.referralCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedOfferId(offer.id);
      setTimeout(() => setCopiedOfferId(null), 2500);

      // Record click in the database
      await fetch("/api/offers/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, offerId: offer.id }),
      });
    } catch { /* silent */ }
  }, [user]);

  const categories = ["all", ...Array.from(new Set(offersList.map(o => o.category)))];
  const filtered = filterCategory === "all"
    ? offersList
    : offersList.filter(o => o.category === filterCategory);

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
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-400" />
            <div>
              <h1 className="text-xl font-bold text-white">Offers</h1>
              <p className="text-xs text-gray-400">
                {offersList.length} active offer{offersList.length !== 1 && "s"}
              </p>
            </div>
          </div>
          <NotificationBell onClick={() => onNavigate("notifications")} />
        </div>

        {categories.length > 2 && (
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize flex-shrink-0 transition-all ${
                  filterCategory === cat
                    ? "bg-brand-600 text-white"
                    : "bg-surface-card border border-surface-border text-gray-400 hover:text-white"
                }`}
              >
                {cat === "all" ? "All Offers" : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Content ── */}
      <div className="px-4 pt-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-surface-card border border-surface-border flex items-center justify-center mb-4">
              <Tag className="w-10 h-10 text-gray-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-300">No active offers available</h3>
            <p className="text-sm text-gray-500 mt-1 max-w-xs">
              New promotional offers will appear here. Check back soon!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((offer, i) => (
              <div
                key={offer.id}
                className="animate-slide-up"
                style={{ animationDelay: `${i * 0.06}s`, opacity: 0 }}
              >
                <OfferCard
                  offer={offer}
                  referralCode={user?.referralCode || ""}
                  onCopyLink={handleCopyLink}
                  copiedOfferId={copiedOfferId}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
