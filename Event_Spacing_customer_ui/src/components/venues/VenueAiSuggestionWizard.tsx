"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Wand2,
  Users,
  IndianRupee,
  MapPin,
  Calendar,
  ArrowRight,
  RotateCcw,
  Loader2,
  Star,
  CheckCircle2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";

export interface AiSuggestedFilters {
  eventType?: string;
  city?: string;
  locality?: string;
  capacityRange?: string;
  minGuests?: number;
  maxPrice?: number;
  isFreeVenueOnly?: boolean;
  venueType?: string;
}

interface VenueSuggestionItem {
  id: string;
  slug: string;
  name: string;
  coverImage?: string;
  locality: string;
  city: string;
  venueType: string;
  pricePerDay: number;
  hasFreeVenueOption?: boolean;
  maxGuests: number;
  rating: number;
  matchScore: number;
  reason: string;
}

interface VenueAiSuggestionWizardProps {
  onApplyFilters: (filters: AiSuggestedFilters) => void;
  onClose?: () => void;
  compact?: boolean;
}

const OCCASION_OPTIONS = [
  "Marriage / Wedding",
  "Birthday Party",
  "Corporate Events",
  "Engagement",
  "Any Occasion",
];

const GUEST_OPTIONS = [
  { label: "Up to 50", value: "upto_50" },
  { label: "51 – 100", value: "51_100" },
  { label: "101 – 300", value: "101_300" },
  { label: "301 – 500", value: "301_500" },
  { label: "500+", value: "500_plus" },
];

const BUDGET_OPTIONS = [
  { label: "Free Venue (Catering)", isFree: true, maxPrice: undefined },
  { label: "Under ₹25,000", isFree: false, maxPrice: 25000 },
  { label: "Under ₹75,000", isFree: false, maxPrice: 75000 },
  { label: "Under ₹1,50,000", isFree: false, maxPrice: 150000 },
  { label: "Any Budget", isFree: false, maxPrice: undefined },
];

const AREA_AND_STYLE_OPTIONS = {
  localities: ["Bengaluru (All)", "Indiranagar", "Whitefield", "Koramangala", "Jayanagar"],
  venueTypes: ["Any", "Banquet Hall", "Resort", "Convention Center", "Hotel"],
};

export function VenueAiSuggestionWizard({
  onApplyFilters,
  onClose,
  compact = false,
}: VenueAiSuggestionWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [quickPrompt, setQuickPrompt] = useState("");

  const [eventType, setEventType] = useState<string>("");
  const [capacityRange, setCapacityRange] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
  const [isFreeVenueOnly, setIsFreeVenueOnly] = useState<boolean>(false);
  const [budgetSelected, setBudgetSelected] = useState<boolean>(false);
  const [locality, setLocality] = useState<string>("Bengaluru (All)");
  const [venueType, setVenueType] = useState<string>("Any");

  const [isLoading, setIsLoading] = useState(false);
  const [usedAi, setUsedAi] = useState(false);
  const [headline, setHeadline] = useState("");
  const [suggestions, setSuggestions] = useState<VenueSuggestionItem[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<AiSuggestedFilters>({});

  const runAiSuggest = async (overrideAnswers?: AiSuggestedFilters, promptText?: string) => {
    setIsLoading(true);
    setStep(5);
    try {
      const res = await api.venues.aiSuggest({
        prompt: promptText,
        answers: overrideAnswers || {
          eventType: eventType || undefined,
          capacityRange: capacityRange || undefined,
          maxPrice,
          isFreeVenueOnly,
          locality: locality !== "Bengaluru (All)" ? locality : undefined,
          venueType: venueType !== "Any" ? venueType : undefined,
        },
      });

      if (res?.success) {
        setUsedAi(Boolean(res.usedAi));
        setHeadline(res.headline || "Here are your top venue suggestions:");
        setSuggestions(res.suggestions || []);
        setAppliedFilters(res.appliedFilters || {});
      }
    } catch {
      setHeadline("Could not fetch AI suggestions right now. Try applying filters directly.");
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    runAiSuggest({}, quickPrompt.trim());
  };

  const handleReset = () => {
    setStep(1);
    setQuickPrompt("");
    setEventType("");
    setCapacityRange("");
    setMaxPrice(undefined);
    setIsFreeVenueOnly(false);
    setBudgetSelected(false);
    setLocality("Bengaluru (All)");
    setVenueType("Any");
    setSuggestions([]);
    setHeadline("");
  };

  const canVisitStep = (targetStep: number) => {
    if (targetStep === 1) return true;
    if (targetStep === 2) return Boolean(eventType);
    if (targetStep === 3) return Boolean(eventType) && Boolean(capacityRange);
    if (targetStep === 4) return Boolean(eventType) && Boolean(capacityRange) && budgetSelected;
    return false;
  };

  return (
    <div
      className={`bg-white rounded-3xl border border-purple-200 relative ${
        compact ? "p-4 sm:p-5 space-y-4 shadow-2xl" : "p-5 sm:p-7 space-y-5 shadow-lg"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-[#380c48] text-[10px] font-bold uppercase tracking-wider border border-purple-200">
            <Sparkles className="w-3 h-3 text-gold-600" />
            <span>Smart Venue Finder</span>
          </div>
          <h2 className="font-serif text-xl font-bold text-gray-900">
            Answer 4 Quick Questions for Smart Venue Suggestions
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Start Over</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              aria-label="Close AI Venue Finder"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Optional 1-Line AI Smart Prompt */}
      <form onSubmit={handlePromptSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Wand2 className="w-4 h-4 text-[#380c48] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Or describe in 1 line: e.g. 'wedding banquet hall in Indiranagar for 250 guests under 60k'"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-purple-200 bg-[#fbf9fc] text-xs focus:outline-none focus:border-[#380c48]"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !quickPrompt.trim()}
          className="px-4 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0 inline-flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-gold-300" />
          <span>Find Venues</span>
        </button>
      </form>

      {/* Progress Stepper */}
      {step < 5 && (
        <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400">
          {[1, 2, 3, 4]
            .filter((s) => canVisitStep(s))
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s as 1 | 2 | 3 | 4)}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  step === s
                    ? "bg-[#380c48] text-white"
                    : step > s
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Step {s}/4
              </button>
            ))}
        </div>
      )}

      {/* Question Steps */}
      {step === 1 && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#380c48]" />
            <span>1. What occasion are you planning?</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {OCCASION_OPTIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => {
                  setEventType(occ);
                  setStep(2);
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                  eventType === occ
                    ? "bg-[#380c48] text-white border-[#380c48]"
                    : "bg-[#fbf9fc] text-gray-800 border-gray-200 hover:border-[#380c48]"
                }`}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#380c48]" />
            <span>2. How many guests are you expecting?</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {GUEST_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setCapacityRange(opt.value);
                  setStep(3);
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                  capacityRange === opt.value
                    ? "bg-[#380c48] text-white border-[#380c48]"
                    : "bg-[#fbf9fc] text-gray-800 border-gray-200 hover:border-[#380c48]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#380c48]" />
            <span>3. What is your per-day venue budget?</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => {
                  setIsFreeVenueOnly(b.isFree);
                  setMaxPrice(b.maxPrice);
                  setBudgetSelected(true);
                  setStep(4);
                }}
                className="px-4 py-2 rounded-xl border bg-[#fbf9fc] text-gray-800 border-gray-200 hover:border-[#380c48] text-xs font-bold cursor-pointer transition-all"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#380c48]" />
              <span>4. Preferred area &amp; venue style</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {AREA_AND_STYLE_OPTIONS.localities.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocality(loc)}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    locality === loc
                      ? "bg-[#380c48] text-white border-[#380c48]"
                      : "bg-[#fbf9fc] text-gray-700 border-gray-200 hover:border-[#380c48]"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {AREA_AND_STYLE_OPTIONS.venueTypes.map((vt) => (
              <button
                key={vt}
                type="button"
                onClick={() => setVenueType(vt)}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  venueType === vt
                    ? "bg-amber-500 text-brand-950 border-amber-500"
                    : "bg-white text-gray-700 border-gray-200 hover:border-amber-400"
                }`}
              >
                {vt === "Any" ? "Any Style" : vt}
              </button>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => runAiSuggest()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-gold-300" />
              <span>Get Venue Suggestions</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Ranked AI Suggestions */}
      {step === 5 && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-10 text-center space-y-2 text-xs text-gray-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#380c48] mx-auto" />
              <p className="font-semibold text-gray-700">
                Finding and ranking the best venues for your event...
              </p>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-gray-900 block">{headline}</span>
                    <span className="text-[11px] text-gray-500">
                      {usedAi ? "Smart Personalized Match" : "Smart Filter Match"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onApplyFilters(appliedFilters)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e5a83b] hover:bg-[#d4992b] text-[#240b2e] font-bold text-xs cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <span>Apply Filters to Page</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {suggestions.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">
                  No matching venues found. Try resetting or broadening your budget.
                </p>
              ) : (
                <div className={`grid grid-cols-1 gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
                  {suggestions.map((v) => (
                    <Link
                      key={v.id}
                      href={`/venues/${v.slug || v.id}`}
                      className="p-3.5 rounded-2xl border border-gray-200 hover:border-[#380c48] bg-[#fbf9fc] hover:bg-white transition-all flex gap-3 group"
                    >
                      {v.coverImage && (
                        <img
                          src={v.coverImage}
                          alt={v.name}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 border border-gray-200"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold border border-emerald-200">
                            {v.matchScore}% Match
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {v.rating}
                          </span>
                        </div>
                        <h3 className="font-serif font-bold text-gray-900 text-sm truncate group-hover:text-[#380c48]">
                          {v.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 truncate">
                          {v.locality}, {v.city} &bull;{" "}
                          {v.hasFreeVenueOption
                            ? "₹0 Hall Rental"
                            : `₹${v.pricePerDay.toLocaleString("en-IN")}/day`}
                        </p>
                        <p className="text-[11px] text-[#380c48] font-medium line-clamp-2">
                          {v.reason}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
