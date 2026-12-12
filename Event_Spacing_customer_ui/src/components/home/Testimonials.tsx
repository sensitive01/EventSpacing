"use client";

/**
 * @file Testimonials.tsx
 * @description Customer review testimonials section with star ratings and client roles.
 */

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, ChevronLeft, ChevronRight, Quote, MessageSquarePlus } from "lucide-react";
import { TESTIMONIALS } from "@/data/mockCategories";
import { api } from "@/lib/api";
import { WriteReviewModal } from "@/components/reviews/WriteReviewModal";

export const Testimonials: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [liveReviews, setLiveReviews] = useState<any[]>([]);
  const [overallScore, setOverallScore] = useState<number>(4.9);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [isWriteOpen, setIsWriteOpen] = useState(false);

  const loadPlatformReviews = useCallback(async () => {
    try {
      const res = await api.reviews.getPlatform({ limit: 9 });
      if (res?.success && res.data) {
        if (Array.isArray(res.data.reviews) && res.data.reviews.length > 0) {
          setLiveReviews(res.data.reviews);
          setOverallScore(res.data.overallScore || 4.9);
          setTotalReviews(res.data.totalReviews || res.data.reviews.length);
        }
      }
    } catch {
      // Retain default testimonials if offline
    }
  }, []);

  useEffect(() => {
    loadPlatformReviews();
  }, [loadPlatformReviews]);

  const cards =
    liveReviews.length > 0
      ? liveReviews.map((r) => ({
          id: r.id,
          quote: r.comment,
          name: r.customerName,
          role: `${r.eventType || "Event Host"}${r.isVerifiedBooking ? " • Verified Booking" : ""}`,
          avatarUrl:
            r.avatar ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
          rating: r.rating || 5,
        }))
      : TESTIMONIALS.map((t) => ({ ...t, rating: 5 }));

  const visibleCount = Math.min(3, cards.length);
  const visibleCards = Array.from(
    { length: visibleCount },
    (_, offset) => cards[(currentIndex + offset) % cards.length]
  );

  useEffect(() => {
    if (cards.length > 0 && currentIndex >= cards.length) {
      setCurrentIndex(0);
    }
  }, [cards.length, currentIndex]);

  useEffect(() => {
    if (isPaused || cards.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % cards.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused, cards.length]);

  const handlePrev = () => {
    if (cards.length === 0) return;
    setCurrentIndex((prev) => (prev === 0 ? cards.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (cards.length === 0) return;
    setCurrentIndex((prev) => (prev === cards.length - 1 ? 0 : prev + 1));
  };

  return (
    <section className="py-14 sm:py-20 bg-gray-50/70 border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header with Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-gold-600">
                TESTIMONIALS
              </span>
              {totalReviews > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {overallScore} ({totalReviews})
                </span>
              )}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-brand-950 tracking-tight">
              What Our Customers Say
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsWriteOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-gold-300" />
              <span>Rate Event Spacing</span>
            </button>
            <Link
              href="/reviews"
              className="px-3.5 py-2 rounded-full border border-gray-300 bg-white hover:border-brand-800 text-xs font-bold text-brand-950 transition-colors"
            >
              All Reviews
            </Link>
            <button
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="w-9 h-9 rounded-full border border-gray-300 hover:border-brand-800 bg-white hover:bg-brand-900 hover:text-white flex items-center justify-center transition-all shadow-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next testimonial"
              className="w-9 h-9 rounded-full border border-gray-300 hover:border-brand-800 bg-white hover:bg-brand-900 hover:text-white flex items-center justify-center transition-all shadow-sm cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Testimonials Cards Slider Grid */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {visibleCards.map((item, offset) => (
            <div
              key={`${item.id}-${offset}-${currentIndex}`}
              className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between relative"
            >
              <Quote className="w-8 h-8 text-brand-100 absolute top-5 right-5" />

              <div>
                {/* Filled Stars */}
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(item.rating || 5)
                          ? "fill-amber-400 text-amber-500"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-gray-700 leading-relaxed italic mb-6">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              {/* Author Info */}
              <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                <div className="relative w-11 h-11 rounded-full overflow-hidden bg-brand-100 flex-shrink-0 border-2 border-gold-300">
                  <Image
                    src={item.avatarUrl}
                    alt={item.name}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h4 className="font-serif text-sm font-bold text-brand-950">
                    {item.name}
                  </h4>
                  <span className="text-xs text-gray-500 font-medium">
                    {item.role}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Dots */}
        {cards.length > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            {cards.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                aria-label={`Show testimonial ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === currentIndex
                    ? "w-6 bg-[#380c48]"
                    : "w-2 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <WriteReviewModal
        isOpen={isWriteOpen}
        onClose={() => setIsWriteOpen(false)}
        targetType="platform"
        targetName="Event Spacing"
        onReviewSubmitted={loadPlatformReviews}
      />
    </section>
  );
};
