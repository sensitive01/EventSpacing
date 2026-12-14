"use client";

/**
 * @file HeroSearch.tsx
 * @description Hero banner section featuring grand event backdrop and multi-parameter search filter widget.
 */

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar as CalendarIcon,
  MapPin,
  Users,
  IndianRupee,
  Search,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/api";
import { EVENT_CATEGORIES, ALL_VENUE_TYPES } from "@/data/mockCategories";

/**
 * Hero search banner with dynamic inputs and quick popular search tags.
 *
 * @returns React JSX element
 */
const TYPING_PHRASES = [
  "Every Occasion",
  "Grand Weddings",
  "Corporate Events",
  "Birthday Parties",
  "Private Celebrations",
];

const HERO_SLIDES = [
  {
    url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=2000&q=85",
    label: "Grand Banquet Hall",
  },
  {
    url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=2000&q=85",
    label: "Luxury Wedding Venue",
  },
  {
    url: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=2000&q=85",
    label: "Outdoor Garden Celebration",
  },
  {
    url: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=2000&q=85",
    label: "Corporate Event Space",
  },
];

export const HeroSearch: React.FC = () => {
  const router = useRouter();
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [typedText, setTypedText] = useState(TYPING_PHRASES[0]);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const current = TYPING_PHRASES[phraseIdx];
    let delay = isDeleting ? 45 : 85;

    if (!isDeleting && typedText === current) {
      delay = 1800;
    } else if (isDeleting && typedText === "") {
      delay = 250;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && typedText === current) {
        setIsDeleting(true);
      } else if (isDeleting && typedText === "") {
        setIsDeleting(false);
        setPhraseIdx((prev) => (prev + 1) % TYPING_PHRASES.length);
      } else if (isDeleting) {
        setTypedText(current.slice(0, typedText.length - 1));
      } else {
        setTypedText(current.slice(0, typedText.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [typedText, isDeleting, phraseIdx]);

  const todayStr = new Date().toISOString().split("T")[0];

  // Dynamic taxonomy options (populated from backend with clean defaults)
  const [eventTypeOptions, setEventTypeOptions] = useState<string[]>(
    EVENT_CATEGORIES.map((c) => c.name)
  );
  const [locationOptions, setLocationOptions] = useState<string[]>([
    "Bengaluru",
    "Indiranagar",
    "Koramangala",
    "Whitefield",
    "Palace Grounds",
    "Electronic City",
  ]);
  const [popularSearches, setPopularSearches] = useState<string[]>(
    ALL_VENUE_TYPES.slice(0, 6).map((v) => v.name)
  );

  // Search filter local states
  const [eventType, setEventType] = useState("All Events");
  const [location, setLocation] = useState("Bengaluru");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("any");
  const [budget, setBudget] = useState("any");

  useEffect(() => {
    let isCancelled = false;

    const loadTaxonomies = async () => {
      try {
        const [catRes, locRes] = await Promise.allSettled([
          api.categories.getAll(),
          api.categories.getLocalities(),
        ]);

        if (!isCancelled && catRes.status === "fulfilled" && catRes.value?.data) {
          const { eventCategories, venueTypes } = catRes.value.data;
          if (Array.isArray(eventCategories) && eventCategories.length > 0) {
            setEventTypeOptions(eventCategories.map((c: any) => c.name).filter(Boolean));
          }
          if (Array.isArray(venueTypes) && venueTypes.length > 0) {
            setPopularSearches(venueTypes.slice(0, 6).map((v: any) => v.name).filter(Boolean));
          }
        }

        if (!isCancelled && locRes.status === "fulfilled" && Array.isArray(locRes.value?.data)) {
          const locs = locRes.value.data.map((l: any) => l.locality).filter(Boolean);
          if (locs.length > 0) {
            setLocationOptions(Array.from(new Set(["Bengaluru", ...locs])));
          }
        }
      } catch {
        // Fallback to initial defaults
      }
    };

    loadTaxonomies();
    return () => {
      isCancelled = true;
    };
  }, []);

  /**
   * Handles search form submission and navigates to the /venues page with query parameters.
   *
   * @param e - Form submit event
   */
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (eventType && eventType !== "All Events") params.set("type", eventType);
    if (location) params.set("city", location);
    if (date) params.set("date", date);
    if (guests && guests !== "any") params.set("guests", guests);
    if (budget && budget !== "any") params.set("budget", budget);
    router.push(`/venues?${params.toString()}`);
  };

  /**
   * Handles clicking on popular search tag chip.
   *
   * @param chipText - Name of the tag clicked
   */
  const handleChipClick = (chipText: string) => {
    router.push(`/venues?query=${encodeURIComponent(chipText)}`);
  };

  return (
    <section className="relative w-full min-h-[580px] lg:min-h-[640px] flex items-center justify-center text-white overflow-hidden">
      {/* Background Hero Image Slider with Dark Gradient Overlay */}
      <div className="absolute inset-0 overflow-hidden es-parallax-img" aria-hidden="true">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.url}
            className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000 ease-in-out ${
              idx === activeSlide
                ? "opacity-100 scale-105"
                : "opacity-0 scale-100"
            }`}
            style={{ backgroundImage: `url('${slide.url}')` }}
          />
        ))}
        {/* Multilayer gradient for optimal contrast and royal glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/85 via-brand-900/75 to-brand-950/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gold-500/10 via-transparent to-black/60" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center w-full">
        {/* Catchphrase Header */}
        <div
          className="es-hero-enter inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-gold-400/30 text-gold-300 text-xs sm:text-sm font-semibold tracking-widest uppercase mb-4 shadow-sm"
          style={{ animationDelay: "60ms" }}
        >
          <Sparkles className="w-3.5 h-3.5 text-gold-400 animate-pulse" />
          <span>FIND • PLAN • BOOK • CELEBRATE</span>
        </div>

        {/* Main H1 Title with Typing Animation */}
        <h1
          className="es-hero-enter font-serif text-3xl sm:text-5xl md:text-6xl font-bold text-white mb-4 leading-tight tracking-normal"
          style={{ animationDelay: "160ms" }}
        >
          Perfect Spaces for <br className="hidden sm:inline" />
          <span className="text-gold-400 font-serif inline-block min-h-[1.2em]">
            {typedText || "\u00A0"}
          </span>
        </h1>

        {/* Subtitle */}
        <p
          className="es-hero-enter max-w-2xl mx-auto text-sm sm:text-base md:text-lg text-white/90 font-normal mb-10 leading-relaxed"
          style={{ animationDelay: "260ms" }}
        >
          From dream weddings to board meetings, find and book the best event spaces
          and services — all in one place.
        </p>

        {/* Multi-Parameter Search Widget Box */}
        <div
          className="es-hero-enter bg-white/95 backdrop-blur-md rounded-2xl p-3 sm:p-4 shadow-2xl border border-white/20 text-gray-800 text-left"
          style={{ animationDelay: "360ms" }}
        >
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center"
          >
            {/* 1. Event Type */}
            <div className="flex flex-col px-3 py-2 rounded-xl bg-gray-50/80 hover:bg-gray-100 transition-colors border border-gray-200/60">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 flex items-center gap-1">
                Event Type
              </span>
              <select
                aria-label="Event Type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="bg-transparent text-sm font-semibold text-brand-950 focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="All Events">All Events</option>
                {eventTypeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Location */}
            <div className="flex flex-col px-3 py-2 rounded-xl bg-gray-50/80 hover:bg-gray-100 transition-colors border border-gray-200/60">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-gold-500" /> Location
              </span>
              <select
                aria-label="Location City"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="bg-transparent text-sm font-semibold text-brand-950 focus:outline-none cursor-pointer mt-0.5"
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === "Bengaluru" ? "Bengaluru (All)" : `${loc}, Blr`}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Date Picker */}
            <div
              onClick={() => {
                const el = dateInputRef.current;
                if (!el) return;
                el.focus();
                try {
                  el.showPicker?.();
                } catch {}
              }}
              className="flex flex-col px-3 py-2 rounded-xl bg-gray-50/80 hover:bg-gray-100 transition-colors border border-gray-200/60 cursor-pointer"
            >
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 flex items-center gap-1">
                <CalendarIcon className="w-3 h-3 text-gold-500" /> Date
              </span>
              <div className="relative mt-0.5 flex items-center justify-between min-h-[20px]">
                {!date && (
                  <span className="pointer-events-none text-sm font-semibold text-brand-950 text-left">
                    Select Date
                  </span>
                )}
                <input
                  ref={dateInputRef}
                  aria-label="Event Date"
                  type="date"
                  min={todayStr}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  onClick={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {}
                  }}
                  className={`bg-transparent font-semibold text-brand-950 focus:outline-none cursor-pointer w-full block text-left [&::-webkit-date-and-time-value]:text-left ${
                    !date
                      ? "absolute inset-0 h-full opacity-0"
                      : "text-xs sm:text-sm"
                  }`}
                />
                {!date && (
                  <CalendarIcon className="w-3.5 h-3.5 text-gray-400 pointer-events-none shrink-0" />
                )}
              </div>
            </div>

            {/* 4. Guests Selector */}
            <div className="flex flex-col px-3 py-2 rounded-xl bg-gray-50/80 hover:bg-gray-100 transition-colors border border-gray-200/60">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 flex items-center gap-1">
                <Users className="w-3 h-3 text-gold-500" /> Guests
              </span>
              <select
                aria-label="Number of Guests"
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="bg-transparent text-sm font-semibold text-brand-950 focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="any">Any Guests</option>
                <option value="50">Up to 50</option>
                <option value="100">100 Guests</option>
                <option value="250">100 - 250</option>
                <option value="500">250 - 500</option>
                <option value="1000">500 - 1000+</option>
              </select>
            </div>

            {/* 5. Budget Range */}
            <div className="flex flex-col px-3 py-2 rounded-xl bg-gray-50/80 hover:bg-gray-100 transition-colors border border-gray-200/60">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 flex items-center gap-1">
                <IndianRupee className="w-3 h-3 text-gold-500" /> Budget
              </span>
              <select
                aria-label="Budget Range"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="bg-transparent text-xs font-semibold text-brand-950 focus:outline-none cursor-pointer mt-0.5"
              >
                <option value="any">Any Budget</option>
                <option value="0-50000">₹0 - ₹50,000</option>
                <option value="50000-200000">₹50,000 - ₹2,00,000</option>
                <option value="200000-500000">₹2,00,000 - ₹5,00,000</option>
                <option value="500000-plus">₹5,00,000+</option>
              </select>
            </div>

            {/* 6. Search Venues Submit Button */}
            <div className="sm:col-span-2 lg:col-span-1 h-full flex items-center">
              <button
                type="submit"
                className="w-full h-full min-h-[50px] bg-brand-800 hover:bg-brand-900 text-white font-semibold text-sm px-4 py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all duration-200 group"
              >
                <Search className="w-4 h-4 text-gold-400 group-hover:scale-110 transition-transform" />
                <span className="whitespace-nowrap">Search Venues</span>
              </button>
            </div>
          </form>
        </div>

        {/* Popular Searches Quick Chips */}
        <div className="mt-5 flex items-center justify-center flex-wrap gap-2 text-xs text-white/90">
          <span className="font-semibold text-gold-300">Popular Searches:</span>
          {popularSearches.map((chip) => (
            <button
              key={chip}
              onClick={() => handleChipClick(chip)}
              className="px-3 py-1 rounded-full bg-gold-500/20 hover:bg-gold-500/35 border border-gold-400/50 text-gold-200 hover:text-white font-medium text-xs transition-all duration-150 backdrop-blur-sm cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-ai-venue-finder"))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-purple-50 border border-white text-[#380c48] text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5a136b]" />
            <span>Need help choosing? Try Smart Venue Finder</span>
          </button>
        </div>
      </div>

      {/* Subtle Slide Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
        {HERO_SLIDES.map((slide, idx) => (
          <button
            key={slide.label}
            type="button"
            aria-label={`Show ${slide.label}`}
            onClick={() => setActiveSlide(idx)}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              idx === activeSlide
                ? "w-6 bg-gold-400"
                : "w-1.5 bg-white/40 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  );
};
