"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Star, X, ShieldCheck, MessageSquarePlus, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { WriteReviewModal } from "./WriteReviewModal";

interface TargetReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "venue" | "service";
  targetId: string;
  targetName: string;
  initialRating?: number;
  initialReviewCount?: number;
  onReviewAdded?: () => void;
}

export function TargetReviewsModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetName,
  initialRating = 4.8,
  initialReviewCount = 0,
  onReviewAdded,
}: TargetReviewsModalProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [overallScore, setOverallScore] = useState(initialRating);
  const [totalReviews, setTotalReviews] = useState(initialReviewCount);
  const [isLoading, setIsLoading] = useState(false);
  const [isWriteOpen, setIsWriteOpen] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!targetId) return;
    setIsLoading(true);
    try {
      const res = await api.reviews.getByTarget(targetType, targetId, { limit: 20 });
      if (res?.success && res.data) {
        setReviews(res.data.reviews || []);
        if (typeof res.data.overallScore === "number") setOverallScore(res.data.overallScore);
        if (typeof res.data.totalReviews === "number") setTotalReviews(res.data.totalReviews);
      }
    } catch {
      // Keep fallback state if target ID is mock
    } finally {
      setIsLoading(false);
    }
  }, [targetType, targetId]);

  useEffect(() => {
    if (isOpen) {
      loadReviews();
    }
  }, [isOpen, loadReviews]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 max-h-[88vh] overflow-y-auto relative space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-8">
          <div>
            <span className="text-[10px] uppercase font-bold text-gold-600 tracking-wider">
              {targetType === "service" ? "Marketplace Vendor Reviews" : "Venue Reviews"}
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-gray-900">
              {targetName}
            </h2>
            <div className="flex items-center gap-2 mt-1 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {overallScore}
              </span>
              <span className="text-gray-500">({totalReviews} verified reviews)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsWriteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white font-bold text-xs shadow-sm cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <MessageSquarePlus className="w-4 h-4 text-gold-300" />
            <span>Rate &amp; Review</span>
          </button>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#380c48]" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#fbf9fc] border border-gray-200 text-center space-y-2">
            <p className="text-xs font-semibold text-gray-700">No reviews yet for {targetName}.</p>
            <p className="text-[11px] text-gray-500">
              Be the first host to share your experience!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((r) => (
              <div key={r.id} className="py-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900">{r.customerName}</span>
                    {r.isVerifiedBooking && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                    <span className="text-[11px] text-gray-400">{r.eventType}</span>
                  </div>
                  <div className="flex items-center gap-1 font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{r.rating}</span>
                  </div>
                </div>
                <p className="text-gray-700 leading-relaxed">{r.comment}</p>
                {r.managerReply && (
                  <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-100 text-[11px] text-purple-950">
                    <strong>Partner Reply:</strong> {r.managerReply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <WriteReviewModal
        isOpen={isWriteOpen}
        onClose={() => setIsWriteOpen(false)}
        targetType={targetType}
        targetId={targetId}
        targetName={targetName}
        onReviewSubmitted={() => {
          loadReviews();
          if (onReviewAdded) onReviewAdded();
        }}
      />
    </div>
  );
}
