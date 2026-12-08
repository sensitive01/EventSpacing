"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sparkles, X } from "lucide-react";
import {
  VenueAiSuggestionWizard,
  AiSuggestedFilters,
} from "@/components/venues/VenueAiSuggestionWizard";

export function FloatingAiVenueFinder() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isVenueDiscoveryPage =
    pathname === "/" ||
    pathname?.startsWith("/venues") ||
    pathname?.startsWith("/free-venues") ||
    pathname?.startsWith("/corporate") ||
    pathname?.startsWith("/wishlist");

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("open-ai-venue-finder", handleOpen);
    return () => window.removeEventListener("open-ai-venue-finder", handleOpen);
  }, []);

  if (!isVenueDiscoveryPage) {
    return null;
  }

  const handleApplyFilters = (filters: AiSuggestedFilters) => {
    const params = new URLSearchParams();
    if (filters.locality) params.set("city", filters.locality);
    else if (filters.city) params.set("city", filters.city);

    if (filters.eventType && filters.eventType !== "Any Occasion") {
      params.set("type", filters.eventType);
    }
    if (filters.venueType && filters.venueType !== "Any") {
      params.set("venueType", filters.venueType);
    }
    if (filters.capacityRange) {
      params.set("capacityRange", filters.capacityRange);
    }
    if (filters.maxPrice && filters.maxPrice > 0) {
      params.set("maxPrice", String(filters.maxPrice));
    }
    if (filters.isFreeVenueOnly) {
      params.set("freeVenue", "true");
    }

    setIsOpen(false);
    const qs = params.toString();
    router.push(qs ? `/venues?${qs}` : "/venues");
  };

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[430px] max-h-[80vh] overflow-y-auto rounded-3xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <VenueAiSuggestionWizard
            compact
            onApplyFilters={handleApplyFilters}
            onClose={() => setIsOpen(false)}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#380c48] to-[#521369] hover:from-[#4a1060] hover:to-[#63187e] text-white font-bold text-xs shadow-2xl border border-gold-400/40 cursor-pointer transition-all hover:scale-105"
        aria-label="Toggle AI Venue Finder"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4 text-gold-300" />
            <span>Close Finder</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-gold-300" />
            <span>Venue Finder</span>
          </>
        )}
      </button>
    </>
  );
}
