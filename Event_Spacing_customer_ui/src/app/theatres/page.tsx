"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { MapPin, Users, Calendar, Search, Film, Sparkles, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";
import { Venue } from "@/types/venue";
import { VenueCard } from "@/components/venues/VenueCard";

const CAPACITY_RANGES = [
  { value: "", label: "Any Capacity" },
  { value: "0-200", label: "Up to 200 Seats" },
  { value: "200-500", label: "200 – 500 Seats" },
  { value: "500-1000", label: "500 – 1,000 Seats" },
  { value: "1000+", label: "1,000+ Seats" },
];

function getTheatreCapacity(venue: Venue): number {
  return (
    venue.capacity?.seatingCapacity ||
    venue.capacity?.maxGuests ||
    venue.capacity?.floatingCapacity ||
    0
  );
}

function matchesCapacityRange(capacity: number, range: string): boolean {
  if (!range) return true;
  if (range === "0-200") return capacity > 0 && capacity <= 200;
  if (range === "200-500") return capacity >= 200 && capacity <= 500;
  if (range === "500-1000") return capacity >= 500 && capacity <= 1000;
  if (range === "1000+") return capacity >= 1000;
  return true;
}

export default function TheatresPage() {
  const [theatres, setTheatres] = useState<Venue[]>([]);
  const [localities, setLocalities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [location, setLocation] = useState("");
  const [seatingCapacity, setSeatingCapacity] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  // Applied filters (updated immediately on change or form submit)
  const [appliedLocation, setAppliedLocation] = useState("");
  const [appliedCapacity, setAppliedCapacity] = useState("");
  const [appliedDate, setAppliedDate] = useState("");

  const dateInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      try {
        const [venuesRes, locRes] = await Promise.allSettled([
          api.venues.getAll({ venueType: "Theatre,Theater", limit: 50 }),
          api.categories.getLocalities(),
        ]);

        if (!active) return;

        if (venuesRes.status === "fulfilled") {
          const rawList =
            venuesRes.value?.data || venuesRes.value?.venues || [];
          const onlyTheatres = (Array.isArray(rawList) ? rawList : [])
            .filter((v: Venue & { _id?: string }) =>
              /theatre|theater/i.test(v.venueType || "")
            )
            .map((v: Venue & { _id?: string }) => ({
              ...v,
              id: v.id || v._id || "",
            }));
          setTheatres(onlyTheatres);
        }

        if (locRes.status === "fulfilled") {
          const raw = locRes.value as unknown as {
            localities?: unknown[];
            data?: unknown[];
          };
          const items = Array.isArray(raw)
            ? raw
            : raw?.data || raw?.localities || [];
          const list = items
            .map((item) => {
              if (typeof item === "string") return item;
              if (item && typeof item === "object") {
                const obj = item as { locality?: unknown; name?: unknown };
                if (typeof obj.locality === "string") return obj.locality;
                if (typeof obj.name === "string") return obj.name;
              }
              return "";
            })
            .filter(Boolean);
          setLocalities(list);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const locationOptions = useMemo(() => {
    const set = new Set<string>(localities.filter(Boolean));
    theatres.forEach((v) => {
      if (v.location?.locality) set.add(v.location.locality);
      else if (v.location?.city) set.add(v.location.city);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [localities, theatres]);

  const filteredTheatres = useMemo(() => {
    return theatres.filter((v) => {
      if (appliedLocation) {
        const needle = appliedLocation.toLowerCase();
        const hay = `${v.location?.locality || ""} ${v.location?.city || ""} ${v.location?.fullAddress || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }

      if (appliedCapacity) {
        const cap = getTheatreCapacity(v);
        if (!matchesCapacityRange(cap, appliedCapacity)) return false;
      }

      return true;
    });
  }, [theatres, appliedLocation, appliedCapacity]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedLocation(location);
    setAppliedCapacity(seatingCapacity);
    setAppliedDate(selectedDate);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleReset = () => {
    setLocation("");
    setSeatingCapacity("");
    setSelectedDate("");
    setAppliedLocation("");
    setAppliedCapacity("");
    setAppliedDate("");
  };

  const hasActiveFilters = Boolean(appliedLocation || appliedCapacity || appliedDate);

  return (
    <div className="min-h-screen bg-[#faf8fb]">
      {/* Royal Purple Hero + 3-Field Theatre Search Form */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2a0838] via-[#4a1060] to-[#30093f] text-white pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.18),transparent_55%)]"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-gold-400/40 text-gold-300 text-xs font-semibold tracking-wider uppercase mb-5">
            <Film className="w-3.5 h-3.5" />
            <span>Theatres &amp; Screening Venues</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
            Book Private <span className="text-gold-400">Theatres</span> for Your Event
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-white/80 mb-10">
            Host movie premieres, corporate screenings, live performances, and private celebrations in curated theatre venues.
          </p>

          {/* 3-Field Search Bar: Location, Seating Capacity, Date */}
          <form
            onSubmit={handleSearch}
            className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl p-2 sm:p-2.5 text-left"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              {/* Location */}
              <div className="md:col-span-4 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200">
                <MapPin className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="theatre-location"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500"
                  >
                    Location
                  </label>
                  <select
                    id="theatre-location"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      setAppliedLocation(e.target.value);
                    }}
                    className="w-full bg-transparent text-sm font-semibold text-gray-900 focus:outline-none cursor-pointer"
                  >
                    <option value="">All Locations</option>
                    {locationOptions.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Seating Capacity */}
              <div className="md:col-span-3 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200 md:border-l md:border-l-gray-100">
                <Users className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="theatre-capacity"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500"
                  >
                    Seating Capacity
                  </label>
                  <select
                    id="theatre-capacity"
                    value={seatingCapacity}
                    onChange={(e) => {
                      setSeatingCapacity(e.target.value);
                      setAppliedCapacity(e.target.value);
                    }}
                    className="w-full bg-transparent text-sm font-semibold text-gray-900 focus:outline-none cursor-pointer"
                  >
                    {CAPACITY_RANGES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date */}
              <div
                onClick={() => {
                  const el = dateInputRef.current;
                  if (!el) return;
                  el.focus();
                  try {
                    el.showPicker?.();
                  } catch {}
                }}
                className="md:col-span-3 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200 md:border-l md:border-l-gray-100 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="theatre-date"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 cursor-pointer"
                  >
                    Date
                  </label>
                  <div className="relative flex items-center min-h-[20px]">
                    {!selectedDate && (
                      <span className="pointer-events-none text-sm font-semibold text-gray-900 text-left">
                        Select Date
                      </span>
                    )}
                    <input
                      ref={dateInputRef}
                      id="theatre-date"
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setAppliedDate(e.target.value);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {}
                      }}
                      className={`w-full bg-transparent text-sm font-semibold text-gray-900 text-left [&::-webkit-date-and-time-value]:text-left focus:outline-none cursor-pointer ${
                        !selectedDate ? "absolute inset-0 h-full opacity-0" : ""
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#4b0f5e] hover:bg-[#3a0a49] text-white font-semibold text-sm px-4 py-3.5 rounded-xl transition-colors shadow-md cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Results Section */}
      <section ref={resultsRef} className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2b0938]">
              Available Theatres
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {loading
                ? "Loading theatre venues..."
                : `Showing ${filteredTheatres.length} ${
                    filteredTheatres.length === 1 ? "theatre" : "theatres"
                  }${appliedDate ? ` for ${appliedDate}` : ""}`}
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a136b] hover:text-[#3a0a49] bg-purple-50 hover:bg-purple-100 px-3.5 py-2 rounded-full transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl bg-white border border-purple-100 animate-pulse"
              />
            ))}
          </div>
        ) : filteredTheatres.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTheatres.map((venue) => (
              <VenueCard key={venue.id} venue={venue} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-purple-100 p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#5a136b] flex items-center justify-center mx-auto mb-5">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-[#2b0938] mb-2">
              {hasActiveFilters
                ? "No theatres match your filters"
                : "Theatres coming soon"}
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              {hasActiveFilters
                ? "Try clearing your location or seating capacity filters, or browse all available event spaces."
                : "We are onboarding exclusive theatres and screening venues in your city. Meanwhile, explore our full collection of auditoriums and event spaces."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49] transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <Link
                href="/venues"
                className="px-5 py-2.5 rounded-xl border border-purple-200 text-[#4b0f5e] text-sm font-semibold hover:bg-purple-50 transition-colors"
              >
                Explore All Venues
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
