"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Utensils,
  Users,
  MapPin,
  Calendar,
  Sparkles,
  BellRing,
  Search,
  RotateCcw,
} from "lucide-react";
import { Venue } from "@/types/venue";
import { api } from "@/lib/api";
import { VenueCard } from "@/components/venues/VenueCard";
import { FutureDateAlertModal } from "@/components/venues/FutureDateAlertModal";

export default function FreeVenuesPage() {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [foodPreference, setFoodPreference] = useState<"any" | "veg" | "non_veg">("any");
  const [guestCount, setGuestCount] = useState<string>("200");
  const [locality, setLocality] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [maxPlatePrice, setMaxPlatePrice] = useState<string>("");

  const [localities, setLocalities] = useState<string[]>([
    "Indiranagar",
    "Koramangala",
    "Whitefield",
    "HSR Layout",
    "Electronic City",
    "Yelahanka",
  ]);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState<boolean>(false);

  useEffect(() => {
    api.categories
      .getLocalities()
      .then((res) => {
        if (Array.isArray(res?.data)) {
          const locs = res.data.map((l: any) => l.locality).filter(Boolean);
          if (locs.length > 0) {
            setLocalities(Array.from(new Set(locs)));
          }
        }
      })
      .catch(() => {});
  }, []);

  const fetchFreeVenues = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, any> = {
        isFreeVenueOnly: true,
        limit: 24,
      };
      if (foodPreference !== "any") params.foodPreference = foodPreference;
      if (guestCount && Number(guestCount) > 0) params.guestCount = Number(guestCount);
      if (locality.trim()) params.locality = locality.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (maxPlatePrice && Number(maxPlatePrice) > 0) {
        params.maxPricePerPlate = Number(maxPlatePrice);
      }

      const res = await api.venues.getAll(params);
      const mapped: Venue[] = (res?.data || []).map((v: any) => ({
        ...v,
        id: v.id || v._id,
      }));
      setVenues(mapped);
    } catch {
      setVenues([]);
    } finally {
      setIsLoading(false);
    }
  }, [foodPreference, guestCount, locality, startDate, endDate, maxPlatePrice]);

  useEffect(() => {
    fetchFreeVenues();
  }, [fetchFreeVenues]);

  const handleReset = () => {
    setFoodPreference("any");
    setGuestCount("200");
    setLocality("");
    setStartDate("");
    setEndDate("");
    setMaxPlatePrice("");
  };

  return (
    <div className="min-h-screen bg-[#fbf9fc] pb-20">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-[#23062e] via-[#380c48] to-[#1a0522] text-white pt-12 pb-16 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ZERO HALL RENTAL WITH CATERING</span>
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3">
            Free Venues Finder
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl">
            Pay only for per-plate catering and get the banquet hall rental completely free. Filter by veg/non-veg preference, guest count, location, and date range.
          </p>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-8">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Food Preference */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-brand-700" />
                <span>Food Preference</span>
              </label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: "Veg", value: "veg" as const },
                  { label: "Non-Veg", value: "non_veg" as const },
                  { label: "Any", value: "any" as const },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFoodPreference(opt.value)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                      foodPreference === opt.value
                        ? "bg-brand-800 text-white border-brand-800 shadow-sm"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. No. of Guests */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-brand-700" />
                <span>No. of Guests</span>
              </label>
              <input
                type="number"
                min={20}
                placeholder="e.g. 200"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            {/* 3. Location */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-700" />
                <span>Location (Bengaluru)</span>
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-brand-700"
              >
                <option value="">All Localities</option>
                {localities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Date Range */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-brand-700" />
                <span>Date Range</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  min={tomorrow}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full text-[11px] px-2 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-brand-700"
                />
                <input
                  type="date"
                  min={startDate || tomorrow}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full text-[11px] px-2 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-brand-700"
                />
              </div>
            </div>

            {/* 5. Max Price Per Plate */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Max Per Plate (₹)
              </label>
              <input
                type="number"
                min={200}
                step={50}
                placeholder="e.g. 800"
                value={maxPlatePrice}
                onChange={(e) => setMaxPlatePrice(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <div className="text-xs text-gray-600">
              Showing <strong className="text-brand-950">{venues.length}</strong> qualifying free venues
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAlertModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300"
              >
                <BellRing className="w-3.5 h-3.5 text-amber-700" />
                <span>Alert for Future Dates</span>
              </button>
              <button
                type="button"
                onClick={fetchFreeVenues}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-brand-800 hover:bg-brand-900 text-white shadow-sm"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Find Free Venues</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4 animate-pulse"
              >
                <div className="h-48 bg-gray-200 rounded-xl w-full" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : venues.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200 space-y-3">
            <Sparkles className="w-10 h-10 text-gray-400 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-gray-800">
              No Free Venues matched those exact criteria
            </h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Try adjusting guest count, date range, or set a future-date alert so we can notify you when a matching free venue opens up.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-brand-800 text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setIsAlertModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Set Future Date Alert</span>
              </button>
              <Link
                href="/venues"
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-semibold"
              >
                Browse All Venues
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {venues.map((venue) => (
              <VenueCard key={venue.id} venue={venue} />
            ))}
          </div>
        )}
      </div>

      <FutureDateAlertModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        defaultCity="Bengaluru"
        defaultLocality={locality}
        defaultEventDate={startDate}
      />
    </div>
  );
}
