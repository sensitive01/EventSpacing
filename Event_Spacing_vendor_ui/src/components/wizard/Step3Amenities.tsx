"use client";

/**
 * @file Step3Amenities.tsx
 * @description Step 3 form in the venue wizard configuring facility checkboxes, guest capacities, and space counters.
 */

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Snowflake,
  Car,
  Wifi,
  Zap,
  DoorOpen,
  Layers,
  Volume2,
  Monitor,
  Gem,
  UtensilsCrossed,
  Sun,
  ArrowUpDown,
  Accessibility,
  ShieldCheck,
  KeyRound,
  Check,
  X,
  Trash2,
} from "lucide-react";
import { useVenueWizard } from "@/context/VenueWizardContext";

/**
 * Step 3: Amenities & Facilities component matching Screen 5.
 *
 * @returns React JSX element
 */
export const Step3Amenities: React.FC = () => {
  const { state, updateStep3, updateStep4, nextStep, prevStep } = useVenueWizard();
  const { step3 } = state;
  const [isHallModalOpen, setIsHallModalOpen] = useState(false);
  const [hallModalError, setHallModalError] = useState<string>("");

  const amenityCards = [
    { name: "AC Hall", icon: <Snowflake className="w-4 h-4 text-blue-500" /> },
    { name: "Parking", icon: <Car className="w-4 h-4 text-amber-500" /> },
    { name: "WiFi", icon: <Wifi className="w-4 h-4 text-emerald-500" /> },
    { name: "Power Backup", icon: <Zap className="w-4 h-4 text-yellow-500" /> },
    { name: "Changing Rooms", icon: <DoorOpen className="w-4 h-4 text-purple-500" /> },
    { name: "Stage", icon: <Layers className="w-4 h-4 text-pink-500" /> },
    { name: "Sound System", icon: <Volume2 className="w-4 h-4 text-indigo-500" /> },
    { name: "Projector / AV Setup", icon: <Monitor className="w-4 h-4 text-cyan-500" /> },
    { name: "Bridal Room", icon: <Gem className="w-4 h-4 text-rose-500" /> },
    { name: "Dining Area", icon: <UtensilsCrossed className="w-4 h-4 text-orange-500" /> },
    { name: "Outdoor Space", icon: <Sun className="w-4 h-4 text-emerald-500" /> },
    { name: "Elevator", icon: <ArrowUpDown className="w-4 h-4 text-blue-500" /> },
    { name: "Wheelchair Access", icon: <Accessibility className="w-4 h-4 text-teal-500" /> },
    { name: "CCTV Security", icon: <ShieldCheck className="w-4 h-4 text-slate-600" /> },
    { name: "Valet Parking", icon: <KeyRound className="w-4 h-4 text-gold-600" /> },
  ];

  /**
   * Toggles an amenity in state.
   *
   * @param amenityName - Title of amenity
   */
  const handleToggleAmenity = (amenityName: string) => {
    const exists = step3.selectedAmenities.includes(amenityName);
    const updated = exists
      ? step3.selectedAmenities.filter((a) => a !== amenityName)
      : [...step3.selectedAmenities, amenityName];
    updateStep3({ selectedAmenities: updated });
  };

  const computeHallTotals = (halls: typeof step3.halls, count: number) => {
    const active = (Array.isArray(halls) ? halls : []).slice(0, count);
    const seating = active.reduce(
      (sum, h) => sum + (Number(h?.seatingCapacity) || 0),
      0
    );
    const floating = active.reduce(
      (sum, h) =>
        sum + (Number(h?.floatingCapacity) || Number(h?.seatingCapacity) || 0),
      0
    );
    return {
      seatingCapacity: seating,
      floatingCapacity: floating,
      totalCapacity: Math.max(seating, floating),
    };
  };

  const syncStartingPriceFromHalls = (halls: typeof step3.halls, count: number) => {
    if (count <= 1) return;
    const prices = (Array.isArray(halls) ? halls : [])
      .slice(0, count)
      .map((h) => Number(h?.pricePerDay || 0))
      .filter((p) => p > 0);
    if (prices.length > 0) {
      updateStep4({ startingPrice: Math.min(...prices) });
    }
  };

  const handleHallsCountChange = (rawCount: number) => {
    const count = Math.max(1, Math.min(20, Number.isFinite(rawCount) ? rawCount : 1));
    const currentHalls = Array.isArray(step3.halls) ? step3.halls : [];
    const nextHalls = Array.from({ length: count }, (_, idx) => {
      if (currentHalls[idx]) return currentHalls[idx];
      return {
        id: `space-${Date.now()}-${idx + 1}`,
        name: "",
        spaceType: state.step1.venueType || "Banquet Hall",
        seatingCapacity: 0,
        floatingCapacity: 0,
        pricePerDay: 0,
        carpetAreaSqFt: undefined,
        isAirConditioned: true,
      };
    });
    setHallModalError("");
    if (count > 1) {
      updateStep3({
        numberOfHalls: count,
        halls: nextHalls,
        ...computeHallTotals(nextHalls, count),
      });
    } else {
      updateStep3({ numberOfHalls: count, halls: nextHalls });
    }
  };

  const handleHallFieldChange = (
    index: number,
    field: string,
    value: string | number | boolean | undefined
  ) => {
    const currentHalls = Array.isArray(step3.halls) ? [...step3.halls] : [];
    if (!currentHalls[index]) return;
    currentHalls[index] = { ...currentHalls[index], [field]: value };
    setHallModalError("");
    const count = step3.numberOfHalls || 1;
    if (count > 1) {
      updateStep3({
        halls: currentHalls,
        ...computeHallTotals(currentHalls, count),
      });
      syncStartingPriceFromHalls(currentHalls, count);
    } else {
      updateStep3({ halls: currentHalls });
    }
  };

  const handleDeleteHall = (index: number) => {
    const currentHalls = Array.isArray(step3.halls) ? [...step3.halls] : [];
    const nextHalls = currentHalls.filter((_, idx) => idx !== index);
    const nextCount = Math.max(1, (step3.numberOfHalls || 1) - 1);
    setHallModalError("");
    if (nextCount > 1) {
      updateStep3({
        numberOfHalls: nextCount,
        halls: nextHalls,
        ...computeHallTotals(nextHalls, nextCount),
      });
      syncStartingPriceFromHalls(nextHalls, nextCount);
    } else {
      updateStep3({ numberOfHalls: nextCount, halls: nextHalls });
      setIsHallModalOpen(false);
    }
  };

  const getIncompleteHallIndex = () => {
    if ((step3.numberOfHalls || 1) <= 1) return -1;
    const halls = Array.isArray(step3.halls) ? step3.halls : [];
    for (let i = 0; i < step3.numberOfHalls; i++) {
      const h = halls[i];
      if (
        !h ||
        !h.name?.trim() ||
        !h.seatingCapacity ||
        h.seatingCapacity <= 0 ||
        !h.pricePerDay ||
        h.pricePerDay <= 0
      ) {
        return i;
      }
    }
    return -1;
  };

  const handleModalDone = () => {
    const badIdx = getIncompleteHallIndex();
    if (badIdx !== -1) {
      setHallModalError(
        `Please fill Hall Name, Seating Capacity, and Price Per Day for Hall ${badIdx + 1} (or delete unused halls).`
      );
      return;
    }
    setHallModalError("");
    setIsHallModalOpen(false);
  };

  /**
   * Validates capacity inputs before continuing.
   *
   * @param e - Form submit event
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((step3.numberOfHalls || 1) <= 1) {
      if (!step3.totalCapacity || step3.totalCapacity <= 0) {
        alert("Please specify a valid total guest capacity");
        return;
      }
    } else {
      const badIdx = getIncompleteHallIndex();
      if (badIdx !== -1) {
        setHallModalError(
          `Please fill Hall Name, Seating Capacity, and Price Per Day for Hall ${badIdx + 1} before moving to the next step.`
        );
        setIsHallModalOpen(true);
        return;
      }
      updateStep3(computeHallTotals(step3.halls, step3.numberOfHalls));
      syncStartingPriceFromHalls(step3.halls, step3.numberOfHalls);
    }
    nextStep();
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-soft">
      {/* Step Header */}
      <div className="mb-6 pb-4 border-b border-gray-100">
        <span className="text-xs font-bold uppercase tracking-wider text-gold-600 block mb-1">
          Step 3 of 6
        </span>
        <h2 className="font-serif text-2xl font-bold text-brand-950">
          Amenities & Facilities
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Select the amenities and facilities available at your venue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Interactive Venue Amenities Pills */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-base font-bold text-brand-950">
              Venue Amenities
            </h3>
            <div className="flex items-center gap-2 text-[11px]">
              {step3.selectedAmenities.length > 0 && (
                <>
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-800 font-semibold border border-brand-200">
                    {step3.selectedAmenities.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => updateStep3({ selectedAmenities: [] })}
                    className="text-gray-500 hover:text-rose-600 font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {amenityCards.map((item) => {
              const isChecked = step3.selectedAmenities.includes(item.name);
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleToggleAmenity(item.name)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium cursor-pointer select-none transition-all ${
                    isChecked
                      ? "bg-brand-800 border-brand-800 text-white font-semibold shadow-xs"
                      : "bg-white border-gray-200 text-gray-700 hover:bg-purple-50/60 hover:border-brand-300"
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white/95 flex items-center justify-center shrink-0">
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                  {isChecked && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Capacity & Space Details */}
        <div className="pt-4 border-t border-gray-100 space-y-4">
          <h3 className="font-serif text-base font-bold text-brand-950">
            Capacity & Space Details
          </h3>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              step3.numberOfHalls > 1 ? "lg:grid-cols-2 max-w-md" : "lg:grid-cols-5"
            } gap-4`}
          >
            {step3.numberOfHalls <= 1 && (
              <>
                <div className="flex flex-col justify-between">
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Total Capacity (People) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="e.g. 500"
                    value={step3.totalCapacity || ""}
                    onChange={(e) =>
                      updateStep3({ totalCapacity: Number(e.target.value) })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>

                <div className="flex flex-col justify-between">
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Seating Capacity (People) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="e.g. 350"
                    value={step3.seatingCapacity || ""}
                    onChange={(e) =>
                      updateStep3({ seatingCapacity: Number(e.target.value) })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>

                <div className="flex flex-col justify-between">
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Floating Capacity (People)
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 500"
                    value={step3.floatingCapacity || ""}
                    onChange={(e) =>
                      updateStep3({ floatingCapacity: Number(e.target.value) })
                    }
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>
              </>
            )}

            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Number of Halls <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                max={20}
                placeholder="e.g. 2"
                value={step3.numberOfHalls || 1}
                onChange={(e) => handleHallsCountChange(Number(e.target.value))}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="flex flex-col justify-between">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Number of Rooms
              </label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 4"
                value={step3.numberOfRooms ?? ""}
                onChange={(e) =>
                  updateStep3({
                    numberOfRooms: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {/* Compact Summary Bar for Individual Hall Details (opens Modal) */}
          {step3.numberOfHalls > 1 && (
            <div className="mt-4 rounded-2xl border border-purple-200 bg-purple-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-bold text-brand-950">
                    Individual Hall Details ({step3.numberOfHalls} Halls)
                  </p>
                  {step3.totalCapacity > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-white text-brand-800 text-[10px] font-semibold border border-purple-200">
                      Combined: {step3.seatingCapacity} Seating • {step3.floatingCapacity} Floating
                    </span>
                  )}
                  {getIncompleteHallIndex() !== -1 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200">
                      Details required before Next
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: step3.numberOfHalls }, (_, idx) => {
                    const h = step3.halls?.[idx];
                    const name = h?.name?.trim() || `Hall ${idx + 1} (Not filled)`;
                    const price = Number(h?.pricePerDay || 0).toLocaleString("en-IN");
                    return (
                      <span
                        key={h?.id || idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-purple-200/80 text-[11px] font-medium text-gray-700"
                      >
                        <span className="font-bold text-brand-800">{idx + 1}.</span>
                        <span>{name}</span>
                        {h?.pricePerDay ? (
                          <>
                            <span className="text-gray-400">•</span>
                            <span>₹{price}/day</span>
                          </>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setHallModalError("");
                  setIsHallModalOpen(true);
                }}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <span>Configure Hall Details</span>
              </button>
            </div>
          )}
        </div>

        {/* Pop-up Modal for Individual Hall Details */}
        {isHallModalOpen && step3.numberOfHalls > 1 && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Individual Hall Details"
            onClick={() => setIsHallModalOpen(false)}
          >
            <div
              className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-purple-50/40">
                <div>
                  <h4 className="font-serif text-lg font-bold text-brand-950">
                    Individual Hall Details ({step3.numberOfHalls} Halls)
                  </h4>
                  <p className="text-xs text-gray-500">
                    Configure name, space type, capacity, and daily price for each hall.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHallModalOpen(false)}
                  aria-label="Close hall details modal"
                  className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 max-h-[68vh] overflow-y-auto space-y-4">
                {hallModalError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {hallModalError}
                  </div>
                )}

                {Array.from({ length: step3.numberOfHalls }, (_, idx) => {
                  const hall = step3.halls?.[idx] || {
                    id: `space-${idx + 1}`,
                    name: "",
                    spaceType: state.step1.venueType || "Banquet Hall",
                    seatingCapacity: 0,
                    floatingCapacity: 0,
                    pricePerDay: 0,
                    carpetAreaSqFt: undefined,
                    isAirConditioned: true,
                  };

                  return (
                    <div
                      key={hall.id || idx}
                      className="rounded-2xl border border-purple-200/80 bg-purple-50/30 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-800 text-white text-[11px] font-bold">
                          Hall {idx + 1}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={hall.isAirConditioned}
                              onChange={(e) =>
                                handleHallFieldChange(
                                  idx,
                                  "isAirConditioned",
                                  e.target.checked
                                )
                              }
                              className="w-4 h-4 rounded accent-brand-800"
                            />
                            <span>Air Conditioned (AC)</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleDeleteHall(idx)}
                            title={`Delete Hall ${idx + 1}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Hall Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder={`e.g. Grand Hall ${idx + 1}`}
                            value={hall.name}
                            onChange={(e) =>
                              handleHallFieldChange(idx, "name", e.target.value)
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Space Type
                          </label>
                          <select
                            value={hall.spaceType}
                            onChange={(e) =>
                              handleHallFieldChange(
                                idx,
                                "spaceType",
                                e.target.value
                              )
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          >
                            <option value="Banquet Hall">Banquet Hall</option>
                            <option value="Dining Hall">Dining Hall</option>
                            <option value="Lawn / Garden">Lawn / Garden</option>
                            <option value="Conference Hall">Conference Hall</option>
                            <option value="Rooftop">Rooftop</option>
                            <option value="Board Room">Board Room</option>
                            <option value="Auditorium">Auditorium</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Price Per Day (₹) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            placeholder="e.g. 75000"
                            value={hall.pricePerDay || ""}
                            onChange={(e) =>
                              handleHallFieldChange(
                                idx,
                                "pricePerDay",
                                Number(e.target.value)
                              )
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Seating Capacity <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            placeholder="e.g. 250"
                            value={hall.seatingCapacity || ""}
                            onChange={(e) =>
                              handleHallFieldChange(
                                idx,
                                "seatingCapacity",
                                Number(e.target.value)
                              )
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Floating Capacity
                          </label>
                          <input
                            type="number"
                            min={1}
                            placeholder="e.g. 400"
                            value={hall.floatingCapacity || ""}
                            onChange={(e) =>
                              handleHallFieldChange(
                                idx,
                                "floatingCapacity",
                                Number(e.target.value)
                              )
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Carpet Area (sq. ft.)
                          </label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 4500"
                            value={hall.carpetAreaSqFt || ""}
                            onChange={(e) =>
                              handleHallFieldChange(
                                idx,
                                "carpetAreaSqFt",
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                            className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex justify-end">
                <button
                  type="button"
                  onClick={handleModalDone}
                  className="px-5 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Section 3: Other Facilities (Optional) */}
        <div className="pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-gray-800">
              Other Facilities (Optional)
            </label>
            <span className="text-[11px] text-gray-400">
              {step3.otherFacilities.length} / 500
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={500}
            placeholder="Mention any other facilities or special features (e.g., lawn area, swimming pool, in-house catering, generator backup, etc.)"
            value={step3.otherFacilities}
            onChange={(e) =>
              updateStep3({ otherFacilities: e.target.value })
            }
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
          />
        </div>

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
