"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Building2,
  Store,
  Sparkles,
  MessageSquarePlus,
  ShieldCheck,
  Search,
  ArrowLeft,
  Loader2,
  MapPin,
} from "lucide-react";
import { api } from "@/lib/api";
import { WriteReviewModal } from "@/components/reviews/WriteReviewModal";
import { TargetReviewsModal } from "@/components/reviews/TargetReviewsModal";

type ReviewTab = "platform" | "venues" | "marketplace";

export default function ReviewsHubPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ReviewTab>("platform");
  const [platformReviews, setPlatformReviews] = useState<any[]>([]);
  const [platformStats, setPlatformStats] = useState({ overallScore: 4.9, totalReviews: 0 });
  const [venues, setVenues] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [isPlatformModalOpen, setIsPlatformModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<{
    type: "venue" | "service";
    id: string;
    name: string;
    rating?: number;
    reviewCount?: number;
  } | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [platRes, venueRes, vendorRes] = await Promise.all([
        api.reviews.getPlatform({ limit: 20 }),
        api.venues.getAll({ limit: 30 }),
        api.vendors.getAll(),
      ]);

      if (platRes?.success && platRes.data) {
        setPlatformReviews(platRes.data.reviews || []);
        setPlatformStats({
          overallScore: platRes.data.overallScore || 4.9,
          totalReviews: platRes.data.totalReviews || 0,
        });
      }
      if (venueRes?.success && Array.isArray(venueRes.data)) {
        setVenues(venueRes.data);
      }
      if (vendorRes?.success && Array.isArray(vendorRes.data)) {
        setVendors(vendorRes.data);
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("es_auth_token") : null;
      if (token) {
        try {
          const myRes = await api.reviews.getMyReviews();
          if (myRes?.success && Array.isArray(myRes.data)) {
            setMyReviews(myRes.data);
          }
        } catch {}
      }
    } catch (err) {
      console.error("Failed to load reviews hub:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredVenues = venues.filter((v) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (v.name || "").toLowerCase().includes(q) ||
      (v.location?.city || "").toLowerCase().includes(q) ||
      (v.location?.locality || "").toLowerCase().includes(q)
    );
  });

  const filteredVendors = vendors.filter((v) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (v.businessName || "").toLowerCase().includes(q) ||
      (v.category || "").toLowerCase().includes(q) ||
      (v.city || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#fbf9fc] pb-20">
      {/* 1. Hero Header */}
      <section className="bg-brand-950 text-white py-12 px-4 sm:px-8 border-b border-brand-900">
        <div className="max-w-6xl mx-auto mb-4">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>

        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-300 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-gold-300" />
              <span>Verified Ratings &amp; Reviews</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
              Rate Event Spacing, Venues &amp; Marketplace
            </h1>
            <p className="text-xs sm:text-sm text-gray-300">
              Share your experience with Event Spacing, review banquet halls you visited, or rate marketplace caterers, decorators, and photographers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsPlatformModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#e5a83b] hover:bg-[#d4992b] text-[#240b2e] font-bold text-xs shadow-md cursor-pointer self-start md:self-auto"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Rate Event Spacing</span>
          </button>
        </div>
      </section>

      {/* 2. Tabs & Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 -mt-6 space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("platform")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                  activeTab === "platform"
                    ? "bg-[#380c48] text-white shadow-sm"
                    : "bg-[#fbf9fc] text-gray-700 border border-gray-200"
                }`}
              >
                <Sparkles className="w-4 h-4 text-gold-400" />
                <span>Event Spacing ({platformStats.totalReviews})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("venues")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                  activeTab === "venues"
                    ? "bg-[#380c48] text-white shadow-sm"
                    : "bg-[#fbf9fc] text-gray-700 border border-gray-200"
                }`}
              >
                <Building2 className="w-4 h-4 text-gold-400" />
                <span>Venues ({venues.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("marketplace")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                  activeTab === "marketplace"
                    ? "bg-[#380c48] text-white shadow-sm"
                    : "bg-[#fbf9fc] text-gray-700 border border-gray-200"
                }`}
              >
                <Store className="w-4 h-4 text-gold-400" />
                <span>Marketplace ({vendors.length})</span>
              </button>
            </div>

            {activeTab !== "platform" && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${activeTab === "venues" ? "venues" : "services"}...`}
                  className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
                />
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="py-12 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#380c48] mx-auto" />
            </div>
          ) : activeTab === "platform" ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-[#380c48] text-white font-serif text-xl font-extrabold flex items-center gap-1">
                    <Star className="w-4 h-4 fill-gold-400 text-gold-400" />
                    <span>{platformStats.overallScore}</span>
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-gray-900 block">
                      Event Spacing Platform Rating
                    </span>
                    <span className="text-gray-500">
                      Based on {platformStats.totalReviews} verified customer review(s)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPlatformModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer self-start sm:self-auto"
                >
                  Write Platform Review
                </button>
              </div>

              {platformReviews.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">
                  No platform reviews yet. Be the first to rate Event Spacing!
                </p>
              ) : (
                <div className="divide-y divide-gray-100 text-xs">
                  {platformReviews.map((r) => (
                    <div key={r.id} className="py-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">{r.customerName}</span>
                          {r.isVerifiedBooking && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              <ShieldCheck className="w-3 h-3" /> Verified Host
                            </span>
                          )}
                          <span className="text-[11px] text-gray-400">{r.createdAt}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {r.rating}
                        </span>
                      </div>
                      <p className="text-gray-700">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "venues" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVenues.map((v) => {
                const vId = String(v._id || v.id);
                return (
                  <div
                    key={vId}
                    className="p-4 rounded-2xl border border-gray-200 bg-[#fbf9fc] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-amber-700 inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {v.rating || 4.8} ({v.reviewCount || 0})
                        </span>
                        <Link
                          href={`/venues/${v.slug || vId}`}
                          className="text-[11px] font-semibold text-[#380c48] hover:underline"
                        >
                          View Venue
                        </Link>
                      </div>
                      <h3 className="font-serif font-bold text-gray-900 text-sm">{v.name}</h3>
                      <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {v.location?.locality}, {v.location?.city}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTarget({
                          type: "venue",
                          id: vId,
                          name: v.name,
                          rating: v.rating,
                          reviewCount: v.reviewCount,
                        })
                      }
                      className="w-full py-2 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer"
                    >
                      View &amp; Rate Venue
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVendors.map((v) => {
                const vId = String(v._id || v.id);
                return (
                  <div
                    key={vId}
                    className="p-4 rounded-2xl border border-gray-200 bg-[#fbf9fc] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-amber-700 inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {v.rating || 4.8} ({v.reviewCount || 0})
                        </span>
                        <span className="text-[10px] font-bold uppercase text-purple-700">
                          {v.category}
                        </span>
                      </div>
                      <h3 className="font-serif font-bold text-gray-900 text-sm">
                        {v.businessName}
                      </h3>
                      <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {v.locality}, {v.city}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTarget({
                          type: "service",
                          id: vId,
                          name: v.businessName,
                          rating: v.rating,
                          reviewCount: v.reviewCount,
                        })
                      }
                      className="w-full py-2 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer"
                    >
                      View &amp; Rate Service
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* My Submitted Reviews */}
        {myReviews.length > 0 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-4">
            <h3 className="font-serif text-lg font-bold text-gray-900">
              Your Published Reviews ({myReviews.length})
            </h3>
            <div className="divide-y divide-gray-100 text-xs">
              {myReviews.map((r: any) => (
                <div key={r._id || r.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">{r.targetName}</span>
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-[#380c48] text-[10px] font-bold uppercase">
                        {r.targetType}
                      </span>
                    </div>
                    <p className="text-gray-600 mt-1">{r.comment}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {r.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <WriteReviewModal
        isOpen={isPlatformModalOpen}
        onClose={() => setIsPlatformModalOpen(false)}
        targetType="platform"
        targetName="Event Spacing"
        onReviewSubmitted={loadData}
      />

      {selectedTarget && (
        <TargetReviewsModal
          isOpen={Boolean(selectedTarget)}
          onClose={() => setSelectedTarget(null)}
          targetType={selectedTarget.type}
          targetId={selectedTarget.id}
          targetName={selectedTarget.name}
          initialRating={selectedTarget.rating}
          initialReviewCount={selectedTarget.reviewCount}
          onReviewAdded={loadData}
        />
      )}
    </div>
  );
}
