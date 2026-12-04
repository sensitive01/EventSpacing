"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Trash2,
  Lock,
} from "lucide-react";
import { api } from "@/lib/api";

export interface PriceAlertRecord {
  id: string;
  venueId: string;
  baselinePrice: number;
  alertMode: "any_drop" | "target_price";
  targetPrice?: number;
  notifyEmail?: string;
  notifyPhone?: string;
  durationDays: number;
  expiresAt?: string | null;
  note?: string;
  isActive: boolean;
}

interface PriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  venueId: string;
  venueName: string;
  currentPrice: number;
  existingAlert?: PriceAlertRecord | null;
  redirectPath?: string;
  onAlertChanged?: () => void;
}

const DURATION_OPTIONS = [
  { days: 7, label: "7 Days" },
  { days: 15, label: "15 Days" },
  { days: 30, label: "30 Days" },
  { days: 60, label: "60 Days" },
  { days: 90, label: "90 Days" },
  { days: 0, label: "Until I turn it off" },
];

export function PriceAlertModal({
  isOpen,
  onClose,
  venueId,
  venueName,
  currentPrice,
  existingAlert,
  redirectPath = "/wishlist",
  onAlertChanged,
}: PriceAlertModalProps) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [targetPrice, setTargetPrice] = useState("");
  const [durationDays, setDurationDays] = useState<number>(30);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyPhone, setNotifyPhone] = useState("");
  const [note, setNote] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("es_auth_token");
      setIsSignedIn(Boolean(token));
      try {
        const rawUser = localStorage.getItem("es_user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          if (!existingAlert?.notifyEmail && u.email) setNotifyEmail(u.email);
          if (!existingAlert?.notifyPhone && u.phone) setNotifyPhone(u.phone);
        }
      } catch {}
    }

    if (existingAlert) {
      setTargetPrice(
        existingAlert.alertMode === "target_price" && existingAlert.targetPrice
          ? String(existingAlert.targetPrice)
          : ""
      );
      setDurationDays(
        typeof existingAlert.durationDays === "number" ? existingAlert.durationDays : 30
      );
      if (existingAlert.notifyEmail) setNotifyEmail(existingAlert.notifyEmail);
      if (existingAlert.notifyPhone) setNotifyPhone(existingAlert.notifyPhone);
      setNote(existingAlert.note || "");
    } else {
      setTargetPrice("");
      setDurationDays(30);
      setNote("");
    }
  }, [isOpen, existingAlert, currentPrice]);

  if (!isOpen) return null;

  const applyPercentDiscount = (percent: number) => {
    setTargetPrice(String(Math.max(500, Math.round(currentPrice * (1 - percent / 100)))));
  };

  const parsedTarget = targetPrice.trim() ? Number(targetPrice) : undefined;
  const derivedMode: "any_drop" | "target_price" =
    parsedTarget && parsedTarget > 0 ? "target_price" : "any_drop";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await api.priceAlerts.save(venueId, {
        alertMode: derivedMode,
        targetPrice: derivedMode === "target_price" ? parsedTarget : undefined,
        durationDays,
        notifyEmail: notifyEmail.trim() || undefined,
        notifyPhone: notifyPhone.trim() || undefined,
        note: note.trim() || undefined,
      });
      setFeedback({
        type: "success",
        text: res?.message || `Price drop alert activated for ${venueName}!`,
      });
      if (onAlertChanged) onAlertChanged();
      setTimeout(() => {
        onClose();
      }, 1100);
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to save price drop alert.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisable = async () => {
    setFeedback(null);
    setIsRemoving(true);
    try {
      await api.priceAlerts.remove(venueId);
      if (onAlertChanged) onAlertChanged();
      onClose();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Could not remove price alert.",
      });
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto relative space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pr-8 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-[#380c48] border border-purple-200 text-[10px] font-bold uppercase tracking-wider">
            <BellRing className="w-3 h-3 text-gold-600" />
            <span>Price Drop Alert</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-gray-900">
            Alert Me on Price Drop
          </h2>
          <p className="text-xs text-gray-600">
            <strong>{venueName}</strong> &bull; Current tariff:{" "}
            <strong className="text-[#380c48]">
              ₹{currentPrice.toLocaleString("en-IN")}/day
            </strong>
          </p>
        </div>

        {!isSignedIn ? (
          <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 text-center space-y-3">
            <Lock className="w-7 h-7 text-[#380c48] mx-auto" />
            <p className="text-xs font-semibold text-gray-800">
              Sign in to save favourite venues and receive instant price-drop alerts.
            </p>
            <Link
              href={`/signin?redirect=${encodeURIComponent(redirectPath)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white font-bold text-xs shadow-sm"
            >
              Sign In to Set Alert
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {feedback && (
              <div
                className={`p-3 rounded-xl border font-semibold flex items-center gap-2 ${
                  feedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Single Unified Target Budget Input (Optional) */}
            <div className="p-3.5 rounded-2xl bg-[#fbf9fc] border border-purple-100 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-gray-800">
                  Target Price (₹ / day){" "}
                  <span className="font-normal text-gray-500">(Optional)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTargetPrice("")}
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold cursor-pointer transition-colors ${
                      !targetPrice.trim()
                        ? "bg-[#380c48] text-white border-[#380c48]"
                        : "bg-white border-purple-200 text-[#380c48] hover:border-[#380c48]"
                    }`}
                  >
                    Any Drop
                  </button>
                  {[10, 15, 25].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => applyPercentDiscount(pct)}
                      className="px-2 py-0.5 rounded-full bg-white border border-purple-200 hover:border-[#380c48] text-[10px] font-bold text-[#380c48] cursor-pointer"
                    >
                      -{pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={500}
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={`Leave blank for any drop below ₹${currentPrice.toLocaleString("en-IN")}`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-bold text-gray-900 focus:outline-none focus:border-[#380c48]"
              />
              <p className="text-[11px] text-gray-500">
                {derivedMode === "target_price" && parsedTarget ? (
                  <>
                    Notify me when tariff drops to{" "}
                    <strong className="text-[#380c48]">
                      ₹{parsedTarget.toLocaleString("en-IN")}/day or lower
                    </strong>
                    .
                  </>
                ) : (
                  <>
                    Notify me on <strong className="text-[#380c48]">any price drop</strong> below{" "}
                    ₹{currentPrice.toLocaleString("en-IN")}/day.
                  </>
                )}
              </p>
            </div>

            {/* Alert Duration */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 font-bold text-gray-800">
                <Clock className="w-3.5 h-3.5 text-[#380c48]" />
                <span>Alert Duration (Auto-expiry window)</span>
              </label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold text-gray-800 focus:outline-none focus:border-[#380c48]"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.days} value={opt.days}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500">
                Alerts automatically stop after this duration so you won&apos;t get notified past your booking window.
              </p>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Alert Email</label>
                <input
                  type="email"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  WhatsApp / Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={notifyPhone}
                  onChange={(e) => setNotifyPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Event Note (Optional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Wedding reception in January"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {existingAlert ? (
                <button
                  type="button"
                  disabled={isRemoving || isSubmitting}
                  onClick={handleDisable}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isRemoving ? "Removing..." : "Turn Off Alert"}</span>
                </button>
              ) : (
                <span className="text-[11px] text-gray-500 flex items-center gap-1">
                  <Bell className="w-3.5 h-3.5 text-gold-600" /> Instant in-app bell alerts enabled
                </span>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isRemoving}
                className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white font-bold shadow-md cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <BellRing className="w-4 h-4 text-gold-300" />
                )}
                <span>
                  {isSubmitting
                    ? "Saving..."
                    : existingAlert
                    ? "Update Price Alert"
                    : "Activate Price Alert"}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
