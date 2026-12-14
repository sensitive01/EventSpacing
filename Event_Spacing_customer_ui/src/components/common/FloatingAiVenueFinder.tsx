"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sparkles, X, Phone } from "lucide-react";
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

      {/* Mobile Fixed Right-Side Connected Dock */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-50 flex sm:hidden flex-col items-stretch overflow-hidden rounded-l-2xl shadow-2xl border border-r-0 border-white/20">
        <a
          href="https://wa.me/919876543210"
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp"
          title="Chat on WhatsApp"
          className="px-2.5 py-3 bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center transition-colors"
        >
          <svg
            viewBox="0 0 32 32"
            className="w-4 h-4 fill-current shrink-0"
            aria-hidden="true"
          >
            <path d="M16.002 3C8.832 3 3 8.832 3 16c0 2.297.603 4.539 1.748 6.512L3 29l6.656-1.744A12.94 12.94 0 0 0 16.002 29C23.168 29 29 23.168 29 16S23.168 3 16.002 3zm0 23.625a10.57 10.57 0 0 1-5.388-1.473l-.387-.23-3.95 1.036 1.055-3.852-.252-.398A10.556 10.556 0 0 1 5.375 16c0-5.86 4.766-10.625 10.627-10.625 5.86 0 10.623 4.765 10.623 10.625 0 5.86-4.763 10.625-10.623 10.625zm5.826-7.959c-.319-.16-1.889-.932-2.182-1.038-.292-.106-.505-.16-.718.16-.213.319-.825 1.038-1.011 1.251-.186.213-.372.24-.691.08-.319-.16-1.348-.497-2.567-1.584-.949-.846-1.59-1.891-1.776-2.21-.186-.319-.02-.491.14-.65.143-.143.319-.372.479-.558.16-.186.213-.319.319-.532.106-.213.053-.399-.027-.558-.08-.16-.718-1.73-.984-2.368-.259-.622-.522-.538-.718-.548-.186-.009-.399-.011-.612-.011s-.558.08-.851.399c-.292.319-1.117 1.091-1.117 2.661s1.144 3.087 1.304 3.3c.16.213 2.251 3.437 5.454 4.819.762.329 1.357.526 1.821.673.765.243 1.461.209 2.011.127.614-.092 1.889-.772 2.155-1.518.266-.746.266-1.385.186-1.518-.08-.133-.292-.213-.612-.372z" />
          </svg>
        </a>

        <a
          href="tel:+919876543210"
          aria-label="Call Support"
          title="Call +91 98765 43210"
          className="px-2.5 py-3 bg-[#380c48] hover:bg-[#2a0737] text-white border-t border-white/15 flex items-center justify-center transition-colors"
        >
          <Phone className="w-4 h-4 shrink-0" />
        </a>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Toggle AI Venue Finder"
          className="px-2 py-3.5 bg-[#4a1060] hover:bg-[#5a136b] text-white border-t border-white/15 flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
        >
          {isOpen ? (
            <X className="w-3.5 h-3.5 text-gold-300 shrink-0" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-gold-300 shrink-0" />
          )}
          <span
            className="text-[10px] font-bold tracking-wide whitespace-nowrap"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {isOpen ? "Close" : "Venue Finder"}
          </span>
        </button>
      </div>

      {/* Desktop Bottom-Right Venue Finder Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="hidden sm:inline-flex fixed bottom-5 right-5 z-50 items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#380c48] to-[#521369] hover:from-[#4a1060] hover:to-[#63187e] text-white font-bold text-xs shadow-2xl border border-gold-400/40 cursor-pointer transition-all hover:scale-105"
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
