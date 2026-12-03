"use client";

import React, { useEffect, useState } from "react";
import { Gift, Check, Lock } from "lucide-react";
import { api } from "@/lib/api";

export interface FreebieOption {
  id: string;
  title: string;
  description: string;
  category: string;
  estimatedValue: number;
  minBookingAmount: number;
}

interface VenueFreebiesSelectorProps {
  totalAmount: number;
  eventCategory?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function VenueFreebiesSelector({
  totalAmount,
  eventCategory,
  selectedIds,
  onChange,
}: VenueFreebiesSelectorProps) {
  const [freebies, setFreebies] = useState<FreebieOption[]>([]);
  const [maxLimit, setMaxLimit] = useState<number>(2);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    api.freebies
      .getActive(eventCategory)
      .then((res) => {
        if (!active) return;
        if (res?.success) {
          setFreebies(res.data || []);
          if (typeof res.maxFreebiesPerBooking === "number") {
            setMaxLimit(res.maxFreebiesPerBooking);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [eventCategory]);

  // Clear selections that are no longer eligible if totalAmount drops
  useEffect(() => {
    if (!loaded || freebies.length === 0) return;
    const eligibleSet = new Set(
      freebies.filter((f) => totalAmount >= (f.minBookingAmount || 0)).map((f) => f.id)
    );
    const filtered = selectedIds.filter((id) => eligibleSet.has(id)).slice(0, maxLimit);
    if (filtered.length !== selectedIds.length) {
      onChange(filtered);
    }
  }, [totalAmount, freebies, maxLimit, loaded, selectedIds, onChange]);

  if (!loaded || freebies.length === 0 || maxLimit <= 0) {
    return null;
  }

  const toggleFreebie = (id: string, isEligible: boolean) => {
    if (!isEligible) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else if (selectedIds.length < maxLimit) {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-emerald-900">
          <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Pick Your Freebies (Up to {maxLimit})</span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
          {selectedIds.length}/{maxLimit} Selected
        </span>
      </div>

      <p className="text-[11px] text-emerald-800/80">
        Complimentary items included for free by Event Spacing with your venue booking.
      </p>

      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
        {freebies.map((item) => {
          const isEligible = totalAmount >= (item.minBookingAmount || 0);
          const isSelected = selectedIds.includes(item.id);
          const limitReached = !isSelected && selectedIds.length >= maxLimit;

          return (
            <button
              key={item.id}
              type="button"
              disabled={!isEligible || limitReached}
              onClick={() => toggleFreebie(item.id, isEligible)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-start justify-between gap-2 ${
                isSelected
                  ? "bg-white border-emerald-500 shadow-2xs ring-1 ring-emerald-500/30 cursor-pointer"
                  : !isEligible || limitReached
                  ? "bg-gray-50/70 border-gray-200 opacity-60 cursor-not-allowed"
                  : "bg-white/80 border-emerald-200 hover:border-emerald-400 cursor-pointer"
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <div
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-white border-gray-300"
                  }`}
                >
                  {isSelected ? (
                    <Check className="w-3 h-3" />
                  ) : !isEligible ? (
                    <Lock className="w-2.5 h-2.5 text-gray-400" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-gray-900 block text-[11px] leading-tight">
                    {item.title}
                  </span>
                  {item.description && (
                    <span className="text-[10px] text-gray-500 block mt-0.5">
                      {item.description}
                    </span>
                  )}
                  {!isEligible && (
                    <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">
                      Unlocks at ₹{item.minBookingAmount.toLocaleString("en-IN")}+
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                {item.estimatedValue > 0 && (
                  <span className="text-[10px] text-gray-400 line-through block">
                    ₹{item.estimatedValue.toLocaleString("en-IN")}
                  </span>
                )}
                <span className="text-[10px] font-extrabold text-emerald-700">FREE</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
