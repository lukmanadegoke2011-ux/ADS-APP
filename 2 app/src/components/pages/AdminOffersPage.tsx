"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  Plus,
  X,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  CircleDollarSign,
  Tag,
  ExternalLink,
  Search,
  Clock,
  Calendar,
  MousePointerClick,
} from "@/components/icons";

/* ============================================================
   TYPES
   ============================================================ */
interface AdminOffer {
  id: number;
  title: string;
  description: string | null;
  category: string;
  rewardAmount: number;
  destinationUrl: string | null;
  videoId: number | null;
  videoTitle: string | null;
  isActive: boolean;
  clickCount: number;
  endDate: string | null;
  createdAt: string;
}

interface VideoOption {
  id: number;
  title: string;
}

interface AdminOffersProps {
  onNavigate: (page: string) => void;
}

/* ============================================================
   OFFER FORM — shared for create and edit
   Now includes Expiry Date field.
   ============================================================ */
function OfferForm({
  initial,
  videoOptions,
  onSubmit,
  onCancel,
  submitting,
}: {
  initial?: AdminOffer | null;
  videoOptions: VideoOption[];
  onSubmit: (data: Record<string, string>) => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [category, setCategory] = useState(initial?.category || "general");
  const [rewardAmount, setRewardAmount] = useState(initial?.rewardAmount?.toString() || "0.00");
  const [destinationUrl, setDestinationUrl] = useState(initial?.destinationUrl || "");
  const [videoId, setVideoId] = useState(initial?.videoId?.toString() || "");
  const [endDate, setEndDate] = useState(
    initial?.endDate ? new Date(initial.endDate).toISOString().split("T")[0] : ""
  );

  const categories = ["general", "finance", "tech", "lifestyle", "gaming", "health", "education"];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, description, category, rewardAmount, destinationUrl, videoId, endDate });
  };

  return (
    <form onSubmit={handleSubmit} className="animate-slide-up bg-surface-card border border-brand-500/30 rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-5 h-5 text-brand-400" />
        <h3 className="font-semibold text-white">{initial ? "Edit Offer" : "Create New Offer"}</h3>
      </div>

      {/* Title */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Title *</label>
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} required placeholder="Offer title"
          className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What is this offer about?" rows={3}
          className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500 resize-none" />
      </div>

      {/* Offer URL */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Offer URL</label>
        <input type="url" value={destinationUrl} onChange={e => setDestinationUrl(e.target.value)} placeholder="https://example.com/landing"
          className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
      </div>

      {/* Category + Reward */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Category</label>
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white text-sm focus:outline-none focus:border-brand-500">
            {categories.map(c => (
              <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Reward ($)</label>
          <input type="number" step="0.01" min="0" value={rewardAmount} onChange={e => setRewardAmount(e.target.value)} placeholder="0.00"
            className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
        </div>
      </div>

      {/* Expiry Date + Video */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Expiry Date</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white text-sm focus:outline-none focus:border-brand-500" />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Assign Video</label>
          <select value={videoId} onChange={e => setVideoId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-surface border border-surface-border text-white text-sm focus:outline-none focus:border-brand-500">
            <option value="">None</option>
            {videoOptions.map(v => (
              <option key={v.id} value={v.id}>{v.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel}
          className="flex-1 py-3 rounded-xl bg-surface border border-surface-border text-gray-400 font-semibold hover:bg-surface-elevated">
          Cancel
        </button>
        <button type="submit" disabled={submitting}
          className="flex-1 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold shadow-lg active:scale-[0.98] disabled:opacity-60">
          {submitting ? "Saving..." : initial ? "Save Changes" : "Create Offer"}
        </button>
      </div>
    </form>
  );
}

/* ============================================================
   ADMIN OFFERS PAGE
   ============================================================ */
export default function AdminOffersPage({ onNavigate }: AdminOffersProps) {
  const [offersList, setOffersList] = useState<AdminOffer[]>([]);
  const [videoOptions, setVideoOptions] = useState<VideoOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingOffer, setEditingOffer] = useState<AdminOffer | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const fetchOffers = useCallback(async () => {
    try {
      const [offersRes, videosRes] = await Promise.all([
        fetch("/api/admin/offers").then(r => r.json()),
        fetch("/api/admin/videos").then(r => r.json()),
      ]);
      setOffersList(offersRes.offers || []);
      setVideoOptions(
        (videosRes.videos || []).map((v: { id: number; title: string }) => ({ id: v.id, title: v.title }))
      );
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOffers(); }, [fetchOffers]);

  const handleCreate = async (data: Record<string, string>) => {
    setSubmitting(true);
    try {
      await fetch("/api/admin/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setShowForm(false);
      fetchOffers();
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  };

  const handleEdit = async (data: Record<string, string>) => {
    if (!editingOffer) return;
    setSubmitting(true);
    try {
      await fetch(`/api/admin/offers/${editingOffer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setEditingOffer(null);
      fetchOffers();
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  };

  const handleToggle = async (id: number, current: boolean) => {
    await fetch(`/api/admin/offers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    fetchOffers();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this offer permanently?")) return;
    await fetch(`/api/admin/offers/${id}`, { method: "DELETE" });
    fetchOffers();
  };

  const filtered = search
    ? offersList.filter(o => o.title.toLowerCase().includes(search.toLowerCase()) || o.category.toLowerCase().includes(search.toLowerCase()))
    : offersList;

  const isExpired = (d: string | null) => d ? new Date(d) < new Date() : false;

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
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-surface-border px-4 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => onNavigate("admin")}
              className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center hover:bg-surface-elevated">
              <ArrowLeft className="w-4 h-4 text-gray-300" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-white">Offer Management</h1>
              <p className="text-xs text-gray-400">{offersList.length} offers</p>
            </div>
          </div>
          <button onClick={() => { setShowForm(!showForm); setEditingOffer(null); }}
            className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center hover:bg-brand-500 shadow-lg shadow-brand-600/30">
            {showForm ? <X className="w-5 h-5 text-white" /> : <Plus className="w-5 h-5 text-white" />}
          </button>
        </div>

        {!showForm && !editingOffer && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search offers..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-card border border-surface-border text-white placeholder-gray-500 text-sm focus:outline-none focus:border-brand-500" />
          </div>
        )}
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* ── Create / Edit Form ── */}
        {showForm && (
          <OfferForm videoOptions={videoOptions} onSubmit={handleCreate} onCancel={() => setShowForm(false)} submitting={submitting} />
        )}
        {editingOffer && (
          <OfferForm initial={editingOffer} videoOptions={videoOptions} onSubmit={handleEdit} onCancel={() => setEditingOffer(null)} submitting={submitting} />
        )}

        {/* ── Offer List ── */}
        {filtered.length === 0 && !showForm && !editingOffer ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Tag className="w-12 h-12 text-gray-600 mb-3" />
            <h3 className="text-lg font-semibold text-gray-300">{search ? "No Matching Offers" : "No Offers Yet"}</h3>
            <p className="text-sm text-gray-500 mt-1">{search ? "Try a different search term" : "Create your first promotional offer"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(offer => {
              const expired = isExpired(offer.endDate);
              return (
                <div
                  key={offer.id}
                  className={`bg-surface-card border rounded-2xl overflow-hidden ${
                    !offer.isActive || expired ? "border-red-500/20 opacity-75" : "border-surface-border"
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white text-sm truncate">{offer.title}</h4>
                        {offer.description && (
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{offer.description}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-brand-500/15 text-brand-400 capitalize">
                            {offer.category}
                          </span>
                          <span className="text-xs text-green-400 flex items-center gap-1">
                            <CircleDollarSign className="w-3 h-3" />${offer.rewardAmount.toFixed(2)}
                          </span>
                          <span className="text-xs text-gray-600 flex items-center gap-1">
                            <MousePointerClick className="w-3 h-3" />{offer.clickCount}
                          </span>
                          {offer.videoTitle && (
                            <span className="text-xs text-gray-500">🎬 {offer.videoTitle}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-600">
                          <span>{new Date(offer.createdAt).toLocaleDateString()}</span>
                          {offer.endDate && (
                            <span className={`flex items-center gap-1 ${expired ? "text-red-400" : "text-gray-500"}`}>
                              <Calendar className="w-3 h-3" />
                              {expired ? "Expired " : "Expires "}
                              {new Date(offer.endDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                      {offer.destinationUrl && (
                        <a href={offer.destinationUrl} target="_blank" rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-surface-elevated text-gray-400 hover:text-white flex-shrink-0">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between px-4 py-2.5 bg-surface/50 border-t border-surface-border">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium px-2 py-1 rounded-lg ${
                        expired ? "bg-red-500/15 text-red-400" :
                        offer.isActive ? "bg-green-500/15 text-green-400" : "bg-gray-500/15 text-gray-400"
                      }`}>
                        {expired ? "Expired" : offer.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => { setEditingOffer(offer); setShowForm(false); }}
                        className="p-2 rounded-lg hover:bg-surface-elevated text-gray-400 hover:text-brand-400" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleToggle(offer.id, offer.isActive)}
                        className="p-2 rounded-lg hover:bg-surface-elevated text-gray-400 hover:text-white" title={offer.isActive ? "Deactivate" : "Activate"}>
                        {offer.isActive ? <ToggleRight className="w-5 h-5 text-green-400" /> : <ToggleLeft className="w-5 h-5 text-gray-500" />}
                      </button>
                      <button onClick={() => handleDelete(offer.id)}
                        className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
