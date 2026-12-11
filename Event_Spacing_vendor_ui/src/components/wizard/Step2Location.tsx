"use client";

/**
 * @file Step2Location.tsx
 * @description Step 2 form in the venue wizard managing address, city, map pin coordinates, and direct contacts.
 */

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Loader2, ShieldAlert, Plus, Trash2 } from "lucide-react";
import { useVenueWizard } from "@/context/VenueWizardContext";
import type { MapLocationResult } from "./OpenStreetMapPicker";
import type { VenueSafetyContact } from "@/types/wizard";

const OpenStreetMapPicker = dynamic(() => import("./OpenStreetMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-64 sm:h-72 rounded-2xl border border-gray-200 bg-gray-50 flex items-center justify-center gap-2 text-xs text-gray-500">
      <Loader2 className="w-4 h-4 animate-spin text-brand-700" />
      <span>Loading OpenStreetMap...</span>
    </div>
  ),
});

/**
 * Step 2: Location & Contact Information component matching Screen 4.
 *
 * @returns React JSX element
 */
export const Step2Location: React.FC = () => {
  const { state, updateStep2, nextStep, prevStep } = useVenueWizard();
  const { step2 } = state;

  const [safetyCat, setSafetyCat] = useState<VenueSafetyContact["category"]>("security");
  const [safetyName, setSafetyName] = useState("");
  const [safetyPhone, setSafetyPhone] = useState("");
  const [safetyNotes, setSafetyNotes] = useState("");

  const handleAddSafetyContact = () => {
    if (!safetyName.trim() || !safetyPhone.trim()) return;
    const current = Array.isArray(step2.safetyContacts) ? step2.safetyContacts : [];
    updateStep2({
      safetyContacts: [
        ...current,
        {
          category: safetyCat,
          name: safetyName.trim(),
          phone: safetyPhone.trim(),
          notes: safetyNotes.trim(),
        },
      ],
    });
    setSafetyName("");
    setSafetyPhone("");
    setSafetyNotes("");
  };

  const handleRemoveSafetyContact = (idx: number) => {
    const current = Array.isArray(step2.safetyContacts) ? step2.safetyContacts : [];
    updateStep2({
      safetyContacts: current.filter((_, i) => i !== idx),
    });
  };

  /**
   * Submits Step 2 after validating mandatory address and phone contact.
   *
   * @param e - Form submit event
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!step2.addressLine1.trim()) {
      alert("Please enter Address Line 1");
      return;
    }
    if (!step2.city.trim() || !step2.state.trim() || !step2.pincode.trim()) {
      alert("Please select a location on the map or enter City, State, and Pincode.");
      return;
    }
    if (!step2.primaryContactName.trim()) {
      alert("Please enter primary contact person name");
      return;
    }
    if (!step2.phoneNumber.trim()) {
      alert("Please enter a valid phone number");
      return;
    }
    nextStep();
  };

  /**
   * Updates City, State, Pincode, and GPS coordinates when a location is selected on OpenStreetMap.
   */
  const handleMapLocationSelect = (loc: MapLocationResult) => {
    updateStep2({
      mapCoordinates: { lat: loc.lat, lng: loc.lng },
      ...(loc.city ? { city: loc.city } : {}),
      ...(loc.state ? { state: loc.state } : {}),
      ...(loc.pincode ? { pincode: loc.pincode } : {}),
      ...(!step2.addressLine2 && loc.locality ? { addressLine2: loc.locality } : {}),
    });
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-soft">
      {/* Step Header */}
      <div className="mb-6 pb-4 border-b border-gray-100">
        <span className="text-xs font-bold uppercase tracking-wider text-gold-600 block mb-1">
          Step 2 of 6
        </span>
        <h2 className="font-serif text-2xl font-bold text-brand-950">
          Location & Contact Information
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Help customers find and contact your venue easily.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Venue Address */}
        <div className="space-y-4">
          <h3 className="font-serif text-base font-bold text-brand-950">
            Venue Address
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Address Line 1 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Building name, street, area"
                value={step2.addressLine1}
                onChange={(e) => updateStep2({ addressLine1: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Address Line 2
              </label>
              <input
                type="text"
                placeholder="(Optional) Landmark, nearby area"
                value={step2.addressLine2}
                onChange={(e) => updateStep2({ addressLine2: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                City <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Fetched from map or enter city"
                value={step2.city}
                onChange={(e) => updateStep2({ city: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                State <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Fetched from map or enter state"
                value={step2.state}
                onChange={(e) => updateStep2({ state: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Pincode <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="Fetched from map or enter pincode"
                value={step2.pincode}
                onChange={(e) => updateStep2({ pincode: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {/* Interactive OpenStreetMap Picker */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-800">
              Pin Venue Location on Map{" "}
              <span className="text-[11px] font-normal text-gray-500">
                (Click or drag pin to auto-fill City, State &amp; Pincode)
              </span>
            </label>
            <OpenStreetMapPicker
              lat={step2.mapCoordinates?.lat || 12.9716}
              lng={step2.mapCoordinates?.lng || 77.5946}
              onLocationSelect={handleMapLocationSelect}
            />
          </div>
        </div>

        {/* Section 2: Contact Information */}
        <div className="pt-4 border-t border-gray-100 space-y-4">
          <h3 className="font-serif text-base font-bold text-brand-950">
            Contact Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Primary Contact Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Enter contact person name"
                value={step2.primaryContactName}
                onChange={(e) =>
                  updateStep2({ primaryContactName: e.target.value })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="Enter email address"
                value={step2.emailAddress}
                onChange={(e) =>
                  updateStep2({ emailAddress: e.target.value })
                }
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <div className="flex rounded-xl border border-gray-200 overflow-hidden focus-within:border-brand-700">
                <span className="bg-gray-100 px-3 py-2.5 text-xs font-semibold text-gray-600 border-r border-gray-200 shrink-0">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  placeholder="Enter mobile number"
                  value={step2.phoneNumber}
                  onChange={(e) =>
                    updateStep2({ phoneNumber: e.target.value })
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Alternate Contact Number
              </label>
              <div className="flex rounded-xl border border-gray-200 overflow-hidden focus-within:border-brand-700">
                <span className="bg-gray-100 px-3 py-2.5 text-xs font-semibold text-gray-600 border-r border-gray-200 shrink-0">
                  +91
                </span>
                <input
                  type="tel"
                  placeholder="Enter alternate number"
                  value={step2.alternateContactNumber || ""}
                  onChange={(e) =>
                    updateStep2({ alternateContactNumber: e.target.value })
                  }
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Website (Optional)
              </label>
              <input
                type="url"
                placeholder="https://www.yourwebsite.com"
                value={step2.website || ""}
                onChange={(e) => updateStep2({ website: e.target.value })}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {/* Privacy Toggle */}
          <label className="flex items-start gap-2.5 pt-2 text-xs text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={step2.showContactOnListing}
              onChange={(e) =>
                updateStep2({ showContactOnListing: e.target.checked })
              }
              className="w-4 h-4 rounded text-brand-800 accent-brand-800 mt-0.5"
            />
            <span>
              <strong>Show contact details on listing page</strong> (Customers will be able to contact you directly).
            </span>
          </label>
        </div>

        {/* Section 3: Venue Safety & Security Contacts */}
        <div className="space-y-4 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h3 className="text-base font-bold text-gray-900">
              Venue Safety &amp; Security Contacts (Optional)
            </h3>
          </div>
          <p className="text-xs text-gray-500">
            Add your venue security desk, night manager, or nearest police/hospital numbers so event hosts and guests have instant emergency access.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
            <div className="sm:col-span-3">
              <select
                value={safetyCat}
                onChange={(e) =>
                  setSafetyCat(e.target.value as VenueSafetyContact["category"])
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-medium"
              >
                <option value="security">Venue Security</option>
                <option value="police">Nearest Police</option>
                <option value="hospital">Nearest Hospital</option>
                <option value="ambulance">Ambulance</option>
                <option value="fire">Fire Station</option>
                <option value="other">Night Manager / Other</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={safetyName}
                onChange={(e) => setSafetyName(e.target.value)}
                placeholder="Name (e.g. Main Gate Security)"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                type="text"
                value={safetyPhone}
                onChange={(e) => setSafetyPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                type="text"
                value={safetyNotes}
                onChange={(e) => setSafetyNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={handleAddSafetyContact}
                className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {Array.isArray(step2.safetyContacts) && step2.safetyContacts.length > 0 && (
            <div className="space-y-2">
              {step2.safetyContacts.map((sc, idx) => (
                <div
                  key={`${sc.name}-${sc.phone}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase text-[10px]">
                      {sc.category}
                    </span>
                    <span className="font-bold text-gray-900">{sc.name}</span>
                    <span className="font-semibold text-brand-800">{sc.phone}</span>
                    {sc.notes && (
                      <span className="text-gray-500">• {sc.notes}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSafetyContact(idx)}
                    className="text-rose-500 hover:text-rose-700 p-1 rounded"
                    title="Remove safety contact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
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
