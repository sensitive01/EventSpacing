"use client";

import React, { useState, useEffect } from "react";
import { X, BellRing, Calendar, CheckCircle2, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

interface FutureDateAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
  defaultCity?: string;
  defaultLocality?: string;
  defaultEventType?: string;
  defaultMaxBudget?: number;
  defaultEventDate?: string;
}

export const FutureDateAlertModal: React.FC<FutureDateAlertModalProps> = ({
  isOpen,
  onClose,
  venueId,
  venueName,
  defaultCity = "Bengaluru",
  defaultLocality = "",
  defaultEventType = "",
  defaultMaxBudget,
  defaultEventDate = "",
}) => {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [eventDate, setEventDate] = useState(defaultEventDate || tomorrow);
  const [flexibleDays, setFlexibleDays] = useState<number>(3);
  const [city, setCity] = useState(defaultCity);
  const [locality, setLocality] = useState(defaultLocality);
  const [eventType, setEventType] = useState(defaultEventType);
  const [guestCount, setGuestCount] = useState<string>("");
  const [maxBudget, setMaxBudget] = useState<string>(
    defaultMaxBudget ? String(defaultMaxBudget) : "50000"
  );
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyPhone, setNotifyPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsSubmitted(false);
    setErrorMsg("");
    if (defaultEventDate) setEventDate(defaultEventDate);
    if (defaultMaxBudget) setMaxBudget(String(defaultMaxBudget));
    if (defaultCity) setCity(defaultCity);
    if (defaultLocality) setLocality(defaultLocality);
    if (defaultEventType) setEventType(defaultEventType);

    if (typeof window !== "undefined") {
      try {
        const storedUser = localStorage.getItem("es_user");
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          if (parsed?.email && !notifyEmail) setNotifyEmail(parsed.email);
          if (parsed?.phone && !notifyPhone) setNotifyPhone(parsed.phone);
        }
      } catch {
        // Ignore malformed local storage
      }
    }
  }, [isOpen, defaultEventDate, defaultMaxBudget, defaultCity, defaultLocality, defaultEventType]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!eventDate || eventDate <= new Date().toISOString().slice(0, 10)) {
      setErrorMsg("Please select a future event date.");
      return;
    }

    if (!notifyEmail.trim() && !notifyPhone.trim()) {
      setErrorMsg("Please enter an email address or phone number.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.futureDateAlerts.create({
        venueId: venueId || undefined,
        eventDate,
        flexibleDays,
        city: city.trim() || "Bengaluru",
        locality: locality.trim(),
        eventType: eventType.trim(),
        guestCount: guestCount ? Number(guestCount) : undefined,
        maxBudget: maxBudget ? Number(maxBudget) : undefined,
        notifyEmail: notifyEmail.trim(),
        notifyPhone: notifyPhone.trim(),
        notes: notes.trim(),
      });
      setIsSubmitted(true);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Could not save your future date alert. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-xl font-bold text-brand-950">
              Future Date Alert Activated!
            </h3>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              We&apos;ve saved your alert for{" "}
              <span className="font-semibold text-gray-900">{eventDate}</span>
              {venueName ? ` at ${venueName}` : ""}. You&apos;ll be notified as soon as a matching slot or budget-friendly option opens up.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 bg-brand-800 hover:bg-brand-900 text-white text-sm font-semibold rounded-xl transition-all"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-start gap-3 pr-8">
              <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-800 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-brand-950">
                  {venueName ? `Alert for ${venueName}` : "Alert Me for Future Dates"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Get notified when slots open up or budget-friendly venues match your future event date.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Future Event Date *
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    required
                    min={tomorrow}
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Date Flexibility
                </label>
                <select
                  value={flexibleDays}
                  onChange={(e) => setFlexibleDays(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-brand-700"
                >
                  <option value={0}>Exact Date Only</option>
                  <option value={3}>± 3 Days Flexible</option>
                  <option value={7}>± 7 Days Flexible</option>
                  <option value={15}>± 15 Days Flexible</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Max Budget (₹ / Day)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  placeholder="e.g. 50000"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Expected Guests
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 150"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                />
              </div>
            </div>

            {!venueId && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Preferred Locality / Area
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Whitefield, Indiranagar"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Occasion / Event Type
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Marriage / Birthday"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Email for Alert *
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={notifyPhone}
                  onChange={(e) => setNotifyPhone(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Notes (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Any specific requirements (e.g. AC hall, veg catering, parking)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-brand-700 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-gray-600 hover:text-gray-900 rounded-xl hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-800 hover:bg-brand-900 disabled:opacity-60 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Alert...</span>
                  </>
                ) : (
                  <>
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Set Future Date Alert</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
