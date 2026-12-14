"use client";

/**
 * @file Step4Pricing.tsx
 * @description Step 4 form managing base pricing, deposits, dynamic event-wise package rates table, and policies.
 */

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Sparkles,
  Pencil,
  X,
} from "lucide-react";
import { useVenueWizard } from "@/context/VenueWizardContext";
import { EventPricingRow } from "@/types/wizard";

/**
 * Step 4: Pricing & Availability component matching Step 4 screenshot.
 *
 * @returns React JSX element
 */
export const Step4Pricing: React.FC = () => {
  const { state, updateStep4, nextStep, prevStep } = useVenueWizard();
  const { step3, step4 } = state;

  const isMultiHall = (step3.numberOfHalls || 1) > 1;
  const hallPrices = isMultiHall
    ? (Array.isArray(step3.halls) ? step3.halls : [])
        .slice(0, step3.numberOfHalls)
        .map((h) => Number(h?.pricePerDay || 0))
        .filter((p) => p > 0)
    : [];
  const lowestHallPrice = hallPrices.length > 0 ? Math.min(...hallPrices) : 0;

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [eventModalError, setEventModalError] = useState<string>("");
  const [eventDraft, setEventDraft] = useState<{
    eventType: string;
    hallName: string;
    fullDayPrice: number;
    halfDayPrice: number;
    perHourPrice: number;
  }>({
    eventType: "",
    hallName: "",
    fullDayPrice: 0,
    halfDayPrice: 0,
    perHourPrice: 0,
  });

  useEffect(() => {
    if (isMultiHall && lowestHallPrice > 0 && step4.startingPrice !== lowestHallPrice) {
      updateStep4({ startingPrice: lowestHallPrice });
    }
  }, [isMultiHall, lowestHallPrice, step4.startingPrice, updateStep4]);

  const openAddEventModal = () => {
    setEditingRowId(null);
    setEventModalError("");
    setEventDraft({
      eventType: "",
      hallName: "",
      fullDayPrice: lowestHallPrice || step4.startingPrice || 0,
      halfDayPrice: 0,
      perHourPrice: 0,
    });
    setIsEventModalOpen(true);
  };

  const openEditEventModal = (row: EventPricingRow) => {
    setEditingRowId(row.id);
    setEventModalError("");
    setEventDraft({
      eventType: row.eventType || "",
      hallName: row.hallName || "",
      fullDayPrice: row.fullDayPrice || 0,
      halfDayPrice: row.halfDayPrice || 0,
      perHourPrice: row.perHourPrice || 0,
    });
    setIsEventModalOpen(true);
  };

  const handleSaveEventDraft = () => {
    if (!eventDraft.eventType.trim()) {
      setEventModalError("Please enter an Event Type.");
      return;
    }
    if (!eventDraft.fullDayPrice || eventDraft.fullDayPrice <= 0) {
      setEventModalError("Please enter a valid Full Day Price.");
      return;
    }

    if (editingRowId) {
      const updated = step4.eventWisePricing.map((row) =>
        row.id === editingRowId
          ? {
              ...row,
              eventType: eventDraft.eventType.trim(),
              hallName: eventDraft.hallName,
              fullDayPrice: Number(eventDraft.fullDayPrice) || 0,
              halfDayPrice: Number(eventDraft.halfDayPrice) || 0,
              perHourPrice: Number(eventDraft.perHourPrice) || 0,
            }
          : row
      );
      updateStep4({ eventWisePricing: updated });
    } else {
      const newRow: EventPricingRow = {
        id: `p-${Date.now()}`,
        eventType: eventDraft.eventType.trim(),
        hallName: eventDraft.hallName,
        fullDayPrice: Number(eventDraft.fullDayPrice) || 0,
        halfDayPrice: Number(eventDraft.halfDayPrice) || 0,
        perHourPrice: Number(eventDraft.perHourPrice) || 0,
      };
      updateStep4({ eventWisePricing: [...step4.eventWisePricing, newRow] });
    }

    setEventModalError("");
    setIsEventModalOpen(false);
  };

  /**
   * Updates an individual cell within the event-wise pricing table.
   *
   * @param id - Row ID
   * @param field - Key to update
   * @param value - New value
   */
  const handleEventPricingChange = (
    id: string,
    field: keyof EventPricingRow,
    value: string | number
  ) => {
    const updated = step4.eventWisePricing.map((row) => {
      if (row.id === id) {
        const isTextField = field === "eventType" || field === "hallName";
        return {
          ...row,
          [field]: isTextField ? String(value) : Number(value) || 0,
        };
      }
      return row;
    });
    updateStep4({ eventWisePricing: updated });
  };

  /**
   * Appends a new blank event pricing row.
   */
  const handleAddRow = () => {
    const newRow: EventPricingRow = {
      id: `p-${Date.now()}`,
      eventType: "Anniversary / Social",
      hallName: "",
      fullDayPrice: 40000,
      halfDayPrice: 25000,
      perHourPrice: 7000,
    };
    updateStep4({ eventWisePricing: [...step4.eventWisePricing, newRow] });
  };

  /**
   * Removes an event pricing row by ID.
   *
   * @param id - Row ID to remove
   */
  const handleDeleteRow = (id: string) => {
    const updated = step4.eventWisePricing.filter((row) => row.id !== id);
    updateStep4({ eventWisePricing: updated });
  };

  /**
   * Submits Step 4 after checking minimum starting price.
   *
   * @param e - Form submit event
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!step4.startingPrice || step4.startingPrice <= 0) {
      alert("Please enter a valid starting price");
      return;
    }
    nextStep();
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-soft">
      {/* Step Header */}
      <div className="mb-6 pb-4 border-b border-gray-100">
        <span className="text-xs font-bold uppercase tracking-wider text-gold-600 block mb-1">
          Step 4 of 6
        </span>
        <h2 className="font-serif text-2xl font-bold text-brand-950">
          Pricing & Availability
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Set your venue base pricing, deposits, and event-specific rates.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Base Pricing */}
        <div className="space-y-4">
          <h3 className="font-serif text-base font-bold text-brand-950">
            Base Pricing
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Pricing Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={step4.pricingType}
                onChange={(e) =>
                  updateStep4({
                    pricingType: e.target.value as typeof step4.pricingType,
                  })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700 bg-white"
              >
                <option value="Per Day">Per Day</option>
                <option value="Per Hour">Per Hour</option>
                <option value="Per Event">Per Event</option>
              </select>
            </div>

            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Starting Price (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                placeholder="25000"
                readOnly={isMultiHall && lowestHallPrice > 0}
                value={
                  isMultiHall && lowestHallPrice > 0
                    ? lowestHallPrice
                    : step4.startingPrice || ""
                }
                onChange={(e) =>
                  updateStep4({ startingPrice: Number(e.target.value) })
                }
                className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border focus:outline-none ${
                  isMultiHall && lowestHallPrice > 0
                    ? "border-purple-200 bg-purple-50/60 text-brand-950 font-semibold cursor-not-allowed"
                    : "border-gray-200 focus:border-brand-700"
                }`}
              />
            </div>

            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Security Deposit (₹)
              </label>
              <input
                type="number"
                placeholder="10000"
                value={step4.securityDeposit || ""}
                onChange={(e) =>
                  updateStep4({ securityDeposit: Number(e.target.value) })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Advance Payment (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="30"
                value={step4.advancePaymentPercentage || ""}
                onChange={(e) =>
                  updateStep4({
                    advancePaymentPercentage: Number(e.target.value),
                  })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {isMultiHall && lowestHallPrice > 0 && (
            <p className="text-[11px] font-medium text-brand-800">
              Starting Price is automatically set to the lowest price among your {step3.numberOfHalls} configured halls (₹{lowestHallPrice.toLocaleString("en-IN")}).
            </p>
          )}
        </div>

        {/* Client PRD Feature: FREE VENUES with Catering Package Engine */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/80 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
                <Sparkles className="w-3 h-3 text-gold-300" />
                <span>HIGH CONVERSION PACKAGE ENGINE</span>
              </div>
              <h3 className="font-serif text-base font-bold text-emerald-950">
                Offer &ldquo;FREE VENUE RENTAL&rdquo; on Catering Plans
              </h3>
              <p className="text-xs text-emerald-800 leading-relaxed max-w-xl">
                Waive the venue rental fee when customers book your in-house banquet catering. Featured under the popular &quot;FREE VENUES&quot; filter tab on the marketplace.
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
              <input
                type="checkbox"
                checked={step4.hasFreeVenueCateringOption || false}
                onChange={(e) =>
                  updateStep4({ hasFreeVenueCateringOption: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {step4.hasFreeVenueCateringOption && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-emerald-200/60 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                  Minimum Guests for Free Hall Rental *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 200"
                  value={step4.freeVenueMinGuests || 200}
                  onChange={(e) =>
                    updateStep4({ freeVenueMinGuests: Number(e.target.value) })
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-emerald-300 focus:outline-none focus:border-emerald-700 bg-white"
                />
                <span className="text-[10px] text-emerald-700 mt-1 block">
                  Hall charge is ₹0 for bookings meeting this guest count.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                  Starting Catering Rate per Plate (₹) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 950"
                  value={step4.freeVenuePlateStartingPrice || 950}
                  onChange={(e) =>
                    updateStep4({
                      freeVenuePlateStartingPrice: Number(e.target.value),
                    })
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-emerald-300 focus:outline-none focus:border-emerald-700 bg-white"
                />
                <span className="text-[10px] text-emerald-700 mt-1 block">
                  Includes 3-4 course menu + welcome drinks.
                </span>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                  Food / Catering Preference
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Both Veg & Non-Veg", value: "both" as const },
                    { label: "Veg Only", value: "veg" as const },
                    { label: "Non-Veg Only", value: "non_veg" as const },
                  ].map((opt) => {
                    const active = (step4.cateringPreference || "both") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateStep4({ cateringPreference: opt.value })}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          active
                            ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                            : "bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Event-wise Pricing (Optional) */}
        <div className="pt-4 border-t border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-serif text-base font-bold text-brand-950">
              Event-wise Pricing (Optional)
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              <Sparkles className="w-3.5 h-3.5 text-gold-500" />
              Set different prices for different event types. Leave blank if same for all.
            </span>
          </div>

          {/* Summary List (Zero Horizontal Scroll) */}
          {step4.eventWisePricing.length > 0 ? (
            <div className="space-y-2.5">
              {step4.eventWisePricing.map((row) => (
                <div
                  key={row.id}
                  className="rounded-2xl border border-gray-200 bg-gray-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-gray-900">
                        {row.eventType}
                      </span>
                      {isMultiHall && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-brand-900 text-[10px] font-bold">
                          {row.hallName || "All Halls"}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-600">
                      <span>
                        Full Day:{" "}
                        <strong className="text-gray-900">
                          ₹{Number(row.fullDayPrice || 0).toLocaleString("en-IN")}
                        </strong>
                      </span>
                      <span>
                        Half Day:{" "}
                        <strong className="text-gray-900">
                          ₹{Number(row.halfDayPrice || 0).toLocaleString("en-IN")}
                        </strong>
                      </span>
                      <span>
                        Per Hour:{" "}
                        <strong className="text-gray-900">
                          ₹{Number(row.perHourPrice || 0).toLocaleString("en-IN")}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditEventModal(row)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-purple-50 text-xs font-semibold text-gray-700 hover:text-brand-800 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(row.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                      title="Delete pricing row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 px-4 py-5 text-center text-xs text-gray-500">
              No event-specific pricing added yet. Base pricing will apply to all events.
            </div>
          )}

          <button
            type="button"
            onClick={openAddEventModal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-950 px-4 py-2 rounded-xl border border-dashed border-brand-300 hover:border-brand-700 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Event-wise Pricing</span>
          </button>
        </div>

        {/* Pop-up Modal for Event-wise Pricing */}
        {isEventModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Event-wise Pricing"
            onClick={() => setIsEventModalOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-purple-50/40">
                <div>
                  <h4 className="font-serif text-lg font-bold text-brand-950">
                    {editingRowId ? "Edit Event-wise Pricing" : "Add Event-wise Pricing"}
                  </h4>
                  <p className="text-xs text-gray-500">
                    Configure rates for a specific event type{isMultiHall ? " and hall" : ""}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  aria-label="Close event pricing modal"
                  className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {eventModalError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {eventModalError}
                  </div>
                )}

                <div className={`grid grid-cols-1 ${isMultiHall ? "sm:grid-cols-2" : ""} gap-4`}>
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Event Type <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Marriage / Reception"
                      value={eventDraft.eventType}
                      onChange={(e) =>
                        setEventDraft((prev) => ({
                          ...prev,
                          eventType: e.target.value,
                        }))
                      }
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                    />
                  </div>

                  {isMultiHall && (
                    <div>
                      <label className="block text-xs font-bold text-gray-800 mb-1.5">
                        Hall
                      </label>
                      <select
                        value={eventDraft.hallName}
                        onChange={(e) =>
                          setEventDraft((prev) => ({
                            ...prev,
                            hallName: e.target.value,
                          }))
                        }
                        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                      >
                        <option value="">All Halls</option>
                        {(Array.isArray(step3.halls) ? step3.halls : [])
                          .slice(0, step3.numberOfHalls)
                          .map((h, idx) => {
                            const label = h?.name?.trim() || `Hall ${idx + 1}`;
                            return (
                              <option key={h?.id || idx} value={label}>
                                {label}
                              </option>
                            );
                          })}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Full Day Price (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      placeholder="40000"
                      value={eventDraft.fullDayPrice || ""}
                      onChange={(e) =>
                        setEventDraft((prev) => ({
                          ...prev,
                          fullDayPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Half Day Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="25000"
                      value={eventDraft.halfDayPrice || ""}
                      onChange={(e) =>
                        setEventDraft((prev) => ({
                          ...prev,
                          halfDayPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Per Hour Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="8000"
                      value={eventDraft.perHourPrice || ""}
                      onChange={(e) =>
                        setEventDraft((prev) => ({
                          ...prev,
                          perHourPrice: Number(e.target.value),
                        }))
                      }
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEventDraft}
                  className="px-5 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  {editingRowId ? "Update Price" : "Save Price"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Action Buttons */}
        <div className="pt-6 flex items-center justify-between border-t border-gray-100">
          <button
            type="button"
            onClick={prevStep}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-semibold text-xs sm:text-sm shadow-md transition-all"
          >
            <span>Save & Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
