"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Upload,
  Loader2,
  Trash2,
  CheckCircle2,
  Eye,
  Pencil,
  Film,
  X,
  Plus,
} from "lucide-react";
import { api } from "@/lib/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type MediaType = "image" | "gif" | "video";
type TargetPage = "home" | "venues" | "marketplace" | "free-venues" | "all";
type DisplayType = "popup" | "banner";
type TriggerCondition = "on_load" | "immediate" | "on_scroll";

interface PromoRow {
  id: string;
  active: boolean;
  title: string;
  subtitle?: string;
  imageUrl: string;
  mediaType: MediaType;
  description?: string;
  targetPage: TargetPage;
  displayType: DisplayType;
  triggerCondition: TriggerCondition;
  delaySeconds: number;
  ctaText: string;
  ctaUrl: string;
  createdAt?: string;
}

const TARGET_LABELS: Record<TargetPage, string> = {
  home: "Home Page",
  venues: "Venues Page",
  marketplace: "Marketplace Page",
  "free-venues": "Free Venues Page",
  all: "All Pages",
};

export default function AdminPromoPopupPage() {
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [active, setActive] = useState(true);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [description, setDescription] = useState("");
  const [targetPage, setTargetPage] = useState<TargetPage>("home");
  const [displayType, setDisplayType] = useState<DisplayType>("popup");
  const [triggerCondition, setTriggerCondition] =
    useState<TriggerCondition>("on_load");
  const [delaySeconds, setDelaySeconds] = useState<number>(3);
  const [ctaText, setCtaText] = useState("Explore Venues");
  const [ctaUrl, setCtaUrl] = useState("/venues");

  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const fetchPromos = async () => {
    setIsLoading(true);
    try {
      const res = await api.admin.listPromos();
      setPromos(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setPromos([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setActive(true);
    setTitle("");
    setSubtitle("");
    setImageUrl("");
    setMediaType("image");
    setDescription("");
    setTargetPage("home");
    setDisplayType("popup");
    setTriggerCondition("on_load");
    setDelaySeconds(3);
    setCtaText("Explore Venues");
    setCtaUrl("/venues");
  };

  const inferMediaTypeFromUrl = (url: string, mime?: string): MediaType => {
    const lowerMime = (mime || "").toLowerCase();
    const lowerUrl = url.toLowerCase();
    if (lowerMime.startsWith("video/") || /\.(mp4|webm|mov)(\?|$)/.test(lowerUrl)) {
      return "video";
    }
    if (lowerMime === "image/gif" || /\.gif(\?|$)/.test(lowerUrl)) {
      return "gif";
    }
    return "image";
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "general");

      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (json?.success && json?.data?.url) {
        setImageUrl(json.data.url);
        setMediaType(inferMediaTypeFromUrl(json.data.url, file.type));
      } else {
        setErrorMsg(json?.message || "Media upload failed.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Media upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      setErrorMsg("Banner Title and Media File are required.");
      return;
    }
    setIsSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const payload = {
        active,
        title: title.trim(),
        subtitle: subtitle.trim(),
        imageUrl: imageUrl.trim(),
        mediaType,
        description: description.trim(),
        targetPage,
        displayType,
        triggerCondition,
        delaySeconds: Number(delaySeconds) || 0,
        ctaText: ctaText.trim() || "Explore Venues",
        ctaUrl: ctaUrl.trim() || "/venues",
      };

      if (editingId) {
        await api.admin.updatePromo(editingId, payload);
        setStatusMsg("Promo updated successfully.");
      } else {
        await api.admin.createPromo(payload);
        setStatusMsg("New promo added successfully.");
      }

      resetForm();
      setIsModalOpen(false);
      await fetchPromos();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save promo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditRow = (row: PromoRow) => {
    setEditingId(row.id);
    setActive(Boolean(row.active));
    setTitle(row.title || "");
    setSubtitle(row.subtitle || "");
    setImageUrl(row.imageUrl || "");
    setMediaType(row.mediaType || "image");
    setDescription(row.description || "");
    setTargetPage(row.targetPage || "home");
    setDisplayType(row.displayType || "popup");
    setTriggerCondition(row.triggerCondition || "on_load");
    setDelaySeconds(typeof row.delaySeconds === "number" ? row.delaySeconds : 3);
    setCtaText(row.ctaText || "Explore Venues");
    setCtaUrl(row.ctaUrl || "/venues");
    setStatusMsg("");
    setErrorMsg("");
    setIsModalOpen(true);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setStatusMsg("");
    setErrorMsg("");
    setIsModalOpen(true);
  };

  const handleToggleActive = async (row: PromoRow) => {
    await api.admin.updatePromo(row.id, { active: !row.active });
    await fetchPromos();
  };

  const handleDeleteRow = async (id: string) => {
    await api.admin.deletePromo(id);
    if (editingId === id) {
      resetForm();
    }
    await fetchPromos();
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <span>Promo Banner &amp; Welcome Popup</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage all customer popups and in-page banners. Only Active promos appear on the customer site.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 hover:from-amber-600 hover:to-gold-600 text-brand-950 font-bold text-xs shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Promo</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* 1. Datatable of Added Promos */}
      <div className="bg-[#14061d] border border-brand-900/60 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-brand-900/60 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">
            Added Popups &amp; Banners ({promos.length})
          </h2>
        </div>

        {isLoading ? (
          <div className="p-8 flex items-center justify-center gap-2 text-sm text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading promos...</span>
          </div>
        ) : promos.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No promos added yet. Use the form below to add your first popup or banner.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0d0413] border-b border-brand-900/60 text-[11px] font-bold uppercase text-gray-400">
                  <th className="py-3 px-4">Media</th>
                  <th className="py-3 px-4">Banner Title &amp; Subtitle</th>
                  <th className="py-3 px-4">Target Page</th>
                  <th className="py-3 px-4">Display &amp; Trigger</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-900/40 text-xs">
                {promos.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <div className="w-16 h-11 rounded-lg overflow-hidden bg-black border border-brand-800/60 flex items-center justify-center">
                        {row.mediaType === "video" ? (
                          <Film className="w-5 h-5 text-amber-400" />
                        ) : (
                          <img
                            src={row.imageUrl}
                            alt={row.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{row.title}</div>
                      {row.subtitle && (
                        <div className="text-[11px] text-amber-300 mt-0.5">
                          {row.subtitle}
                        </div>
                      )}
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        CTA: {row.ctaText} &rarr; {row.ctaUrl}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-200 font-medium">
                      {TARGET_LABELS[row.targetPage] || row.targetPage}
                    </td>
                    <td className="py-3 px-4 text-gray-300">
                      <div className="font-semibold capitalize">
                        {row.displayType === "banner" ? "In-Page Banner" : "Popup Modal"}
                      </div>
                      {row.displayType === "popup" && (
                        <div className="text-[11px] text-gray-500">
                          {row.triggerCondition === "on_load"
                            ? `After ${row.delaySeconds}s`
                            : row.triggerCondition === "immediate"
                            ? "Immediate"
                            : "On Scroll"}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(row)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          row.active
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : "bg-gray-700/40 text-gray-400 border border-gray-600/40"
                        }`}
                      >
                        {row.active ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEditRow(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-amber-500/20 text-amber-300 font-semibold cursor-pointer"
                        title="Edit promo"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="inline-flex items-center p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                        title="Delete promo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Add / Edit Promo Modal Popup */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#14061d] border border-brand-800/80 rounded-2xl p-6 space-y-5 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative my-auto"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-brand-900/60">
              <div>
                <h2 className="text-base font-bold text-white">
                  {editingId ? "Edit Promo" : "Add New Promo"}
                </h2>
                <p className="text-xs text-gray-400">
                  Configure banner content, media, target page, and popup trigger.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-5 h-5 accent-amber-500 rounded"
                  />
                  <span className="text-xs font-bold text-amber-300">
                    {active ? "Active" : "Disabled"}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

        <div>
          <label className="block text-xs font-semibold text-gray-200 mb-1.5">
            Banner Title <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Festive Wedding Offer, 20% Off Banquet Bookings"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white placeholder-gray-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-200 mb-1.5">
            Subtitle{" "}
            <span className="text-gray-400 font-normal">
              (Optional — shown in highlight color in popup)
            </span>
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. Your 365 Days Event Partner"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white placeholder-gray-500"
          />
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-gray-200">
            Media File (Image, GIF, or Video) <span className="text-rose-400">*</span>
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-brand-950 font-bold text-xs cursor-pointer shrink-0">
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{isUploading ? "Uploading..." : "Upload Image / GIF / Video"}</span>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={handleMediaUpload}
                className="hidden"
              />
            </label>
            <span className="text-xs font-semibold text-gray-500 text-center">OR</span>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => {
                const val = e.target.value;
                setImageUrl(val);
                if (val.trim()) {
                  setMediaType(inferMediaTypeFromUrl(val));
                }
              }}
              placeholder="Paste Media Direct URL (https://...)"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white placeholder-gray-500"
            />
          </div>

          <div className="flex items-center gap-5 pt-1 text-xs">
            <span className="text-gray-400 font-semibold">Media Type:</span>
            {(["image", "gif", "video"] as MediaType[]).map((mt) => (
              <label
                key={mt}
                className="inline-flex items-center gap-1.5 cursor-pointer text-gray-200 font-semibold"
              >
                <input
                  type="radio"
                  name="mediaType"
                  value={mt}
                  checked={mediaType === mt}
                  onChange={() => setMediaType(mt)}
                  className="accent-amber-500"
                />
                <span>{mt.toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-200 mb-1.5">
            Description / Promo Subtitle
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Book verified banquet halls & wedding venues at direct owner prices this festive season."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white placeholder-gray-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-200 mb-1.5">
            Target Page (Where it shows)
          </label>
          <select
            value={targetPage}
            onChange={(e) => setTargetPage(e.target.value as TargetPage)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white"
          >
            <option value="home">Home Page</option>
            <option value="venues">Venues Page</option>
            <option value="marketplace">Marketplace Page</option>
            <option value="free-venues">Free Venues Page</option>
            <option value="all">All Pages</option>
          </select>
        </div>

        <div className="p-4 rounded-2xl bg-[#0d0413] border border-brand-900/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-400">Display Type</span>
            <div className="flex items-center gap-5 text-xs font-semibold text-gray-200">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="displayType"
                  value="popup"
                  checked={displayType === "popup"}
                  onChange={() => setDisplayType("popup")}
                  className="accent-amber-500"
                />
                <span>Popup Modal</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="displayType"
                  value="banner"
                  checked={displayType === "banner"}
                  onChange={() => setDisplayType("banner")}
                  className="accent-amber-500"
                />
                <span>In-Page Banner</span>
              </label>
            </div>
          </div>

          {displayType === "popup" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Trigger Condition
                </label>
                <select
                  value={triggerCondition}
                  onChange={(e) =>
                    setTriggerCondition(e.target.value as TriggerCondition)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#14061d] border border-brand-800/80 text-sm text-white"
                >
                  <option value="on_load">On Page Load (After delay)</option>
                  <option value="immediate">Immediately on Load</option>
                  <option value="on_scroll">On Scroll (40% page)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Delay Time (Seconds)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  disabled={triggerCondition !== "on_load"}
                  value={delaySeconds}
                  onChange={(e) => setDelaySeconds(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#14061d] border border-brand-800/80 text-sm text-white disabled:opacity-50"
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              CTA Button Text
            </label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="Explore Venues"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white placeholder-gray-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              CTA Target Link
            </label>
            <select
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d0413] border border-brand-800/80 text-sm text-white"
            >
              <option value="/venues">Venues (/venues)</option>
              <option value="/free-venues">Free Venues (/free-venues)</option>
              <option value="/marketplace">Marketplace Services (/marketplace)</option>
              <option value="/corporate">Corporate Events (/corporate)</option>
              <option value="/refer-and-earn">Refer &amp; Earn (/refer-and-earn)</option>
              <option value="/support">Help &amp; Support (/support)</option>
              <option value="/">Home Page (/)</option>
              <option value="/signin">Sign In / Register (/signin)</option>
            </select>
          </div>
        </div>

        {imageUrl && (
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-300">
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              <span>Media Preview ({mediaType.toUpperCase()})</span>
            </div>
            <div className="max-w-md rounded-2xl overflow-hidden border border-brand-800/80 bg-black">
              {mediaType === "video" ? (
                <video
                  src={imageUrl}
                  controls
                  muted
                  loop
                  className="w-full max-h-72 object-contain"
                />
              ) : (
                <img
                  src={imageUrl}
                  alt="Promo Media Preview"
                  className="w-full h-auto max-h-72 object-contain"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-brand-900/60">
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 hover:from-amber-600 hover:to-gold-600 text-brand-950 font-bold text-xs shadow-lg cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingId ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingId ? "Update Promo" : "Add Promo"}</span>
          </button>
        </div>
          </form>
        </div>
      )}
    </div>
  );
}
