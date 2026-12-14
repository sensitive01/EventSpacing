"use client";

/**
 * @file Step1BasicInfo.tsx
 * @description Step 1 form in the venue registration wizard collecting name, business identity, category classification, and descriptions.
 */

import React from "react";
import { Sparkles, ArrowRight, Check } from "lucide-react";
import { useVenueWizard } from "@/context/VenueWizardContext";

/**
 * Step 1: Basic Information component matching Screen 3.
 *
 * @returns React JSX element
 */
export const Step1BasicInfo: React.FC = () => {
  const { state, updateStep1, nextStep } = useVenueWizard();
  const { step1 } = state;

  const venueTypes = [
    "Banquet Hall",
    "Convention Center",
    "Hotel",
    "Restaurant",
    "Resort",
    "Marriage Hall",
    "Community Hall",
    "Auditorium",
    "Theatre",
    "Conference Room",
    "Co-working / Event Space",
    "Outdoor Lawn",
    "Rooftop Space",
    "Farmhouse / Club",
    "Party Hall",
    "Studio",
  ];

  const categories = [
    "Marriage / Wedding",
    "Reception",
    "Engagement",
    "Birthday",
    "Anniversary",
    "Baby Shower",
    "Naming Ceremony",
    "Family Functions",
    "Corporate Meetings",
    "Conferences",
    "Seminars",
    "Training Programs",
    "Product Launches",
    "Exhibitions",
    "Award Functions",
    "Team Outings",
    "Workshops",
    "Private Parties",
    "Religious / Community Events",
    "Other Custom Events",
  ];

  /**
   * Toggles category selection in Step 1.
   *
   * @param category - Name of the event category
   */
  const handleCategoryToggle = (category: string) => {
    const exists = step1.eventCategories.includes(category);
    const updated = exists
      ? step1.eventCategories.filter((c) => c !== category)
      : [...step1.eventCategories, category];
    updateStep1({ eventCategories: updated });
  };

  /**
   * Validates required inputs before proceeding to Step 2.
   *
   * @param e - Form submit event
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!step1.venueName.trim()) {
      alert("Please enter a venue name");
      return;
    }
    if (step1.eventCategories.length === 0) {
      alert("Please select at least one event category");
      return;
    }
    nextStep();
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-soft">
      {/* Step Header */}
      <div className="mb-6 pb-4 border-b border-gray-100">
        <span className="text-xs font-bold uppercase tracking-wider text-gold-600 block mb-1">
          Step 1 of 6
        </span>
        <h2 className="font-serif text-2xl font-bold text-brand-950">
          Basic Information
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Tell us about your venue. This information will be displayed to customers.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Row 1: Venue Name & Business Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Venue Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Enter your venue name"
              value={step1.venueName}
              onChange={(e) => updateStep1({ venueName: e.target.value })}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Business Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Enter business name (if different)"
              value={step1.businessName}
              onChange={(e) => updateStep1({ businessName: e.target.value })}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
            />
          </div>
        </div>

        {/* Row 2: Venue Type */}
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Venue Type <span className="text-rose-500">*</span>
          </label>
          <select
            value={step1.venueType}
            onChange={(e) => updateStep1({ venueType: e.target.value })}
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700 bg-white cursor-pointer"
          >
            <option value="">Select venue type</option>
            {venueTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Row 3: Event Categories (Flexible Pill Toggle Buttons) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-gray-800">
              Event Categories <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2 text-[11px]">
              {step1.eventCategories.length > 0 && (
                <>
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-800 font-semibold border border-brand-200">
                    {step1.eventCategories.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => updateStep1({ eventCategories: [] })}
                    className="text-gray-500 hover:text-rose-600 font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isChecked = step1.eventCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleCategoryToggle(cat)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-medium cursor-pointer select-none transition-all ${
                    isChecked
                      ? "bg-brand-800 border-brand-800 text-white font-semibold shadow-xs"
                      : "bg-gray-50/80 border-gray-200 text-gray-700 hover:bg-purple-50/60 hover:border-brand-300"
                  }`}
                >
                  {isChecked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 4: Short Description (with 300 char counter) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-gray-800">
              Short Description <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-gray-400">
              {step1.shortDescription.length} / 300
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={300}
            required
            placeholder="Write a short description about your venue (e.g. capacity, unique features, location highlights)"
            value={step1.shortDescription}
            onChange={(e) => updateStep1({ shortDescription: e.target.value })}
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
          />
        </div>

        {/* Row 5: Detailed Description (with 1000 char counter) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-gray-800">
              Detailed Description
            </label>
            <span className="text-[11px] text-gray-400">
              {step1.detailedDescription.length} / 1000
            </span>
          </div>
          <textarea
            rows={4}
            maxLength={1000}
            placeholder="Write detailed information about your venue, perfect for customers to know more..."
            value={step1.detailedDescription}
            onChange={(e) =>
              updateStep1({ detailedDescription: e.target.value })
            }
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
          />
        </div>

        {/* Tip Banner */}
        <div className="flex items-center gap-2 p-3 rounded-xl bg-brand-50 border border-brand-200/80 text-xs text-brand-900">
          <Sparkles className="w-4 h-4 text-gold-500 flex-shrink-0" />
          <span>
            <strong>Tip:</strong> Provide clear and accurate information to attract more inquiries and bookings.
          </span>
        </div>

        {/* Next Button */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            className="bg-brand-800 hover:bg-brand-900 text-white font-semibold text-xs sm:text-sm px-6 py-3 rounded-xl flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
          >
            <span>Save & Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
