"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LifeBuoy,
  Bug,
  Lightbulb,
  MessageSquareHeart,
  Send,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  ArrowLeft,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { uploadImageFile } from "@/lib/upload";

type TicketTab = "support" | "bug_report" | "feature_request" | "feedback";

interface SubmittedTicket {
  id: string;
  ticketRef: string;
  type: TicketTab;
  subject: string;
  description: string;
  category: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  rating?: number;
  adminReply?: string;
  createdAt: string;
}

const TAB_META: Record<
  TicketTab,
  {
    id: TicketTab;
    label: string;
    title: string;
    subtitle: string;
    subjectPlaceholder: string;
    descPlaceholder: string;
  }
> = {
  support: {
    id: "support",
    label: "Support",
    title: "Get Customer Support",
    subtitle: "Need help with a venue booking, payment, refund, or schedule? Our team is here to help.",
    subjectPlaceholder: "e.g. Need help updating my booking date",
    descPlaceholder: "Describe your issue or question in detail...",
  },
  bug_report: {
    id: "bug_report",
    label: "Report Bug",
    title: "Report a Technical Bug",
    subtitle: "Spot something broken or not loading properly? Let us know so we can fix it fast.",
    subjectPlaceholder: "e.g. Map picker not loading on mobile",
    descPlaceholder: "What happened, what did you expect, and which steps triggered it?",
  },
  feature_request: {
    id: "feature_request",
    label: "Suggest Feature",
    title: "Request / Suggest a Feature",
    subtitle: "Have an idea that would make planning your event on Event Spacing even better?",
    subjectPlaceholder: "e.g. Add side-by-side venue comparison",
    descPlaceholder: "Tell us about the feature and how it would help your event planning...",
  },
  feedback: {
    id: "feedback",
    label: "Feedback",
    title: "Share Your Feedback",
    subtitle: "Tell us what you love about Event Spacing and where we can improve.",
    subjectPlaceholder: "e.g. Smooth venue booking experience",
    descPlaceholder: "Share your thoughts on our platform, venues, or customer service...",
  },
};

const STATUS_STYLES: Record<string, string> = {
  open: "bg-amber-50 text-amber-800 border-amber-200",
  in_progress: "bg-sky-50 text-sky-800 border-sky-200",
  resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function SupportHubPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TicketTab>("support");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Booking & Payments");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [rating, setRating] = useState<number>(5);
  const [bookingRef, setBookingRef] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [myTickets, setMyTickets] = useState<SubmittedTicket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [myBookings, setMyBookings] = useState<
    Array<{ id: string; bookingRef: string; venueName: string; eventDate: string; status: string }>
  >([]);
  const [isManualBookingRef, setIsManualBookingRef] = useState(false);
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotFileName, setScreenshotFileName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadMyTickets = async () => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("es_auth_token") : null;
    if (!token) return;
    setIsLoadingTickets(true);
    try {
      const res = await api.support.getMyTickets();
      if (res?.success && Array.isArray(res.data)) {
        setMyTickets(res.data);
      }
    } catch {
      // Ignore if unauthorized
    } finally {
      setIsLoadingTickets(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "support" ||
        tabParam === "bug_report" ||
        tabParam === "feature_request" ||
        tabParam === "feedback"
      ) {
        setActiveTab(tabParam);
      }
      setPageUrl(window.location.origin);

      const token = localStorage.getItem("es_auth_token");
      setIsSignedIn(Boolean(token));
      if (token) {
        api.bookings
          .getMyBookings()
          .then((res) => {
            if (res?.success && Array.isArray(res.data)) {
              setMyBookings(
                res.data.map((b: any) => ({
                  id: b._id || b.id || b.bookingRef,
                  bookingRef: b.bookingRef,
                  venueName: b.venueName || "Venue",
                  eventDate: b.eventDate || "",
                  status: b.status || "",
                }))
              );
            }
          })
          .catch(() => {});
      }
      try {
        const rawUser = localStorage.getItem("es_user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          if (u.name) setContactName(u.name);
          if (u.email) setContactEmail(u.email);
          if (u.phone) setContactPhone(u.phone);
        }
      } catch {}
    }
    loadMyTickets();
  }, []);

  const meta = TAB_META[activeTab];

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFeedbackBanner(null);
    setScreenshotFileName(file.name);
    setScreenshotPreview(URL.createObjectURL(file));
    setIsUploadingScreenshot(true);

    try {
      const uploaded = await uploadImageFile(file, "general");
      setScreenshotUrl(uploaded.url);
      setScreenshotPreview(uploaded.url);
    } catch (err: any) {
      setScreenshotUrl("");
      setScreenshotPreview(null);
      setScreenshotFileName("");
      setFeedbackBanner({
        type: "error",
        text: err?.message || "Failed to upload screenshot. Please try a PNG/JPG/WebP under 10 MB.",
      });
    } finally {
      setIsUploadingScreenshot(false);
      e.target.value = "";
    }
  };

  const handleRemoveScreenshot = () => {
    setScreenshotUrl("");
    setScreenshotPreview(null);
    setScreenshotFileName("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackBanner(null);
    setIsSubmitting(true);
    try {
      const res = await api.support.create({
        type: activeTab,
        subject: subject.trim(),
        description: description.trim(),
        category,
        priority: activeTab === "support" || activeTab === "bug_report" ? priority : "medium",
        rating: activeTab === "feedback" ? rating : undefined,
        bookingRef: activeTab === "support" && bookingRef.trim() ? bookingRef.trim() : undefined,
        pageUrl: activeTab === "bug_report" && pageUrl.trim() ? pageUrl.trim() : undefined,
        screenshotUrl:
          activeTab === "bug_report" && screenshotUrl.trim() ? screenshotUrl.trim() : undefined,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
      });

      setFeedbackBanner({
        type: "success",
        text: res?.message || "Submitted successfully! Our team will follow up shortly.",
      });
      setSubject("");
      setDescription("");
      setBookingRef("");
      setScreenshotUrl("");
      setScreenshotPreview(null);
      setScreenshotFileName("");
      await loadMyTickets();
    } catch (err: any) {
      setFeedbackBanner({
        type: "error",
        text: err?.message || "Failed to submit. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderTabIcon = (id: TicketTab) => {
    if (id === "bug_report") return <Bug className="w-4 h-4" />;
    if (id === "feature_request") return <Lightbulb className="w-4 h-4" />;
    if (id === "feedback") return <MessageSquareHeart className="w-4 h-4" />;
    return <LifeBuoy className="w-4 h-4" />;
  };

  return (
    <div className="min-h-screen bg-[#fbf9fc] pb-20">
      {/* 1. Hero Header */}
      <section className="bg-brand-950 text-white py-12 px-4 sm:px-8 border-b border-brand-900">
        <div className="max-w-5xl mx-auto mb-4">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>

        <div className="max-w-5xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-300 text-xs font-bold">
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Help &amp; Feedback Center</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
            Support, Bug Reports &amp; Ideas
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 max-w-2xl">
            Reach our concierge support team, report a technical issue, suggest a new feature, or share your Event Spacing feedback.
          </p>
        </div>
      </section>

      {/* 2. Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-8 -mt-6 space-y-6">
        {feedbackBanner && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              feedbackBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {feedbackBanner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
        )}

        {/* 4-Tab Switcher + Form Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["support", "bug_report", "feature_request", "feedback"] as const).map((tabId) => {
              const cfg = TAB_META[tabId];
              const isActive = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isActive
                      ? "bg-[#380c48] text-white border-[#380c48] shadow-md"
                      : "bg-[#fbf9fc] text-gray-800 border-gray-200 hover:border-purple-300"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive ? "bg-white/15 text-gold-300" : "bg-purple-100 text-[#380c48]"
                    }`}
                  >
                    {renderTabIcon(tabId)}
                  </div>
                  <span className="text-xs font-bold">{cfg.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100">
            <h2 className="font-serif text-lg font-bold text-gray-900">{meta.title}</h2>
            <p className="text-xs text-gray-600 mt-0.5">{meta.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={meta.subjectPlaceholder}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div className={activeTab === "feature_request" ? "sm:col-span-2" : ""}>
              <label className="block font-bold text-gray-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#380c48]"
              >
                <option value="Booking & Payments">Booking &amp; Payments</option>
                <option value="Venue Search & Filters">Venue Search &amp; Filters</option>
                <option value="Account & Wallet">Account &amp; Wallet</option>
                <option value="Marketplace Vendors">Marketplace Vendors</option>
                <option value="UI / Mobile Experience">UI / Mobile Experience</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {activeTab === "feedback" ? (
              <div>
                <label className="block font-bold text-gray-700 mb-1">Overall Rating</label>
                <div className="flex items-center gap-1.5 py-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-gray-700">{rating}/5</span>
                </div>
              </div>
            ) : activeTab === "support" || activeTab === "bug_report" ? (
              <div>
                <label className="block font-bold text-gray-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#380c48]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High (Urgent)</option>
                </select>
              </div>
            ) : null}

            {activeTab === "support" && (
              <div className="sm:col-span-2 space-y-2">
                <label className="block font-bold text-gray-700">
                  Booking Reference (Optional)
                </label>
                {myBookings.length > 0 ? (
                  <>
                    <select
                      value={isManualBookingRef ? "__manual__" : bookingRef}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__manual__") {
                          setIsManualBookingRef(true);
                          setBookingRef("");
                        } else {
                          setIsManualBookingRef(false);
                          setBookingRef(val);
                        }
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#380c48]"
                    >
                      <option value="">-- Select a booking (Optional) --</option>
                      {myBookings.map((b) => (
                        <option key={b.id} value={b.bookingRef}>
                          {b.bookingRef} — {b.venueName}
                          {b.eventDate ? ` (${b.eventDate})` : ""}
                          {b.status ? ` [${b.status.replace("_", " ")}]` : ""}
                        </option>
                      ))}
                      <option value="__manual__">Other / Enter manually</option>
                    </select>
                    {isManualBookingRef && (
                      <input
                        type="text"
                        value={bookingRef}
                        onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                        placeholder="e.g. ES-BLR-2026-3830"
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 font-mono uppercase focus:outline-none focus:border-[#380c48]"
                      />
                    )}
                  </>
                ) : (
                  <input
                    type="text"
                    value={bookingRef}
                    onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                    placeholder="e.g. ES-BLR-2026-3830"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 font-mono uppercase focus:outline-none focus:border-[#380c48]"
                  />
                )}
              </div>
            )}

            {activeTab === "bug_report" && (
              <>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Page URL</label>
                  <input
                    type="text"
                    value={pageUrl}
                    onChange={(e) => setPageUrl(e.target.value)}
                    placeholder="e.g. https://eventspacing.com/venues"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Upload Screenshot (Optional)
                  </label>
                  {screenshotPreview ? (
                    <div className="flex items-center justify-between gap-3 p-2 rounded-xl border border-gray-200 bg-[#fbf9fc]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={screenshotPreview}
                          alt="Bug screenshot preview"
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-gray-800 block truncate">
                            {screenshotFileName || "Screenshot"}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                            {isUploadingScreenshot ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" /> Uploading...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Uploaded &amp; attached
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isUploadingScreenshot}
                        onClick={handleRemoveScreenshot}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                        title="Remove screenshot"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="w-full px-4 py-2.5 rounded-xl border border-dashed border-purple-300 bg-[#fbf9fc] hover:border-[#380c48] text-gray-600 hover:text-[#380c48] flex items-center justify-center gap-2 cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" />
                      <span className="font-semibold">
                        Click to upload screenshot (PNG, JPG, WebP)
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleScreenshotUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">Details *</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={meta.descPlaceholder}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Your Name *</label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Phone Number (Optional)</label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={isSubmitting || isUploadingScreenshot}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white font-bold cursor-pointer transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 text-gold-300" />
                )}
                <span>{isSubmitting ? "Submitting..." : `Submit ${meta.label}`}</span>
              </button>
            </div>
          </form>
        </div>

        {/* My Submitted Tickets (for signed-in users) */}
        {isSignedIn && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-gray-900">
                My Submitted Tickets ({myTickets.length})
              </h3>
              <Link href="/my-bookings" className="text-xs font-bold text-[#380c48] hover:underline">
                View My Bookings
              </Link>
            </div>

            {isLoadingTickets ? (
              <div className="py-8 text-center text-gray-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#380c48]" />
              </div>
            ) : myTickets.length === 0 ? (
              <p className="text-xs text-gray-500 py-3">
                You haven&apos;t submitted any support tickets, bug reports, or feature requests yet.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 text-xs">
                {myTickets.map((t) => (
                  <div key={t.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#380c48]">{t.ticketRef}</span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-[#380c48] text-[10px] font-bold uppercase">
                          {t.type.replace("_", " ")}
                        </span>
                        <span className="font-bold text-gray-900">{t.subject}</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold capitalize ${
                          STATUS_STYLES[t.status] || STATUS_STYLES.open
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-gray-600">{t.description}</p>
                    {t.adminReply && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                        <strong className="block text-[11px] uppercase tracking-wider text-emerald-700 mb-0.5">
                          Event Spacing Team Reply
                        </strong>
                        <span>{t.adminReply}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
