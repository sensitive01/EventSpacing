"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  Suspense,
  useCallback,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Briefcase,
  MapPin,
  Calendar,
  Search,
  Sparkles,
  RotateCcw,
  Plus,
  Mic,
  Square,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Phone,
  Mail,
  Lock,
  Users,
  Loader2,
  Send,
} from "lucide-react";
import { api } from "@/lib/api";
import { CustomerBooking } from "@/types/venue";

const FREELANCE_CATEGORIES = [
  "Event Coordinator",
  "Photographer & Videographer",
  "Anchor / Emcee",
  "DJ & Sound Engineer",
  "Makeup & Styling",
  "Stage & Lighting Tech",
  "Hospitality & Ushers",
  "Decorator / Floral",
  "Other",
];

const LANGUAGES = [
  "English",
  "Kannada",
  "Hindi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Marathi",
];

interface FreelanceApplicantItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  note?: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

interface FreelanceJobItem {
  id: string;
  bookingId?: string | null;
  postedByName: string;
  venueName?: string;
  postDetails: string;
  requiresExperience: boolean;
  category?: string;
  preferredLanguage?: string;
  contactSharing: "on_accept" | "public";
  contactPhone?: string;
  contactEmail?: string;
  voiceNoteDataUrl?: string;
  location?: string;
  eventDate?: string;
  status: "open" | "filled" | "closed";
  applicantsCount: number;
  isOwner?: boolean;
  hasApplied?: boolean;
  isAccepted?: boolean;
  applicants?: FreelanceApplicantItem[];
  createdAt: string;
}

function buildAiJobDescription(params: {
  draft: string;
  requiresExperience: boolean;
  category: string;
  customCategory: string;
  language: string;
  venueName: string;
  location: string;
  eventDate: string;
}): string {
  const roleLabel = params.requiresExperience
    ? params.category === "Other"
      ? params.customCategory.trim() || "Event Specialist"
      : params.category || "Event Specialist"
    : "Event Support Freelancer";

  const where = [params.venueName, params.location].filter(Boolean).join(", ");
  const when = params.eventDate ? ` on ${params.eventDate}` : "";
  const langLine = params.language
    ? `\n• Preferred Language: ${params.language}`
    : "";
  const contextLine = params.draft.trim()
    ? `\n• Event Notes: ${params.draft.trim()}`
    : "";

  return (
    `Looking for a reliable ${roleLabel}${where ? ` at ${where}` : ""}${when}.\n\n` +
    `Key Responsibilities:\n` +
    `• Coordinate on-site setup and timely execution during the event\n` +
    `• Collaborate smoothly with the host and venue team\n` +
    `• Maintain professional quality and punctuality throughout the shift\n\n` +
    `Requirements:\n` +
    `• ${
      params.requiresExperience
        ? `Prior hands-on experience in ${roleLabel}`
        : "Enthusiastic and punctual — no prior specialized experience required"
    }${langLine}${contextLine}\n\n` +
    `Interested freelancers can apply directly with their availability and experience.`
  );
}

function FreelancersContent() {
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const bookingIdParam = searchParams.get("bookingId");

  const [jobs, setJobs] = useState<FreelanceJobItem[]>([]);
  const [localities, setLocalities] = useState<string[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  // Filter states
  const [filterCategory, setFilterCategory] = useState("All Roles");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [appliedCategory, setAppliedCategory] = useState("All Roles");
  const [appliedLocation, setAppliedLocation] = useState("");
  const [appliedDate, setAppliedDate] = useState("");

  const filterDateRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  // Auth & booking eligibility for posting jobs
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [bookingsChecked, setBookingsChecked] = useState(false);
  const [eligibleBookings, setEligibleBookings] = useState<CustomerBooking[]>([]);

  // Post Job Modal state
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [postDetails, setPostDetails] = useState("");
  const [requiresExperience, setRequiresExperience] = useState<boolean>(true);
  const [category, setCategory] = useState("Event Coordinator");
  const [customCategory, setCustomCategory] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("");
  const [contactSharing, setContactSharing] = useState<"on_accept" | "public">(
    "on_accept"
  );
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobEventDate, setJobEventDate] = useState("");

  // Voice Note recording state
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNoteDataUrl, setVoiceNoteDataUrl] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postError, setPostError] = useState("");
  const [postSuccess, setPostSuccess] = useState("");

  // Apply / Get Job Modal state
  const [applyTargetJob, setApplyTargetJob] = useState<FreelanceJobItem | null>(
    null
  );
  const [applyName, setApplyName] = useState("");
  const [applyPhone, setApplyPhone] = useState("");
  const [applyEmail, setApplyEmail] = useState("");
  const [applyNote, setApplyNote] = useState("");
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");

  const loadJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await api.freelanceJobs.getAll();
      if (Array.isArray(res?.data)) {
        setJobs(res.data);
      }
    } catch {
      setJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    let active = true;
    async function loadLocalities() {
      try {
        const res = await api.categories.getLocalities();
        if (!active) return;
        const raw = res as unknown as {
          localities?: unknown[];
          data?: unknown[];
        };
        const items = Array.isArray(raw)
          ? raw
          : raw?.data || raw?.localities || [];
        const list = items
          .map((item) => {
            if (typeof item === "string") return item;
            if (item && typeof item === "object") {
              const obj = item as { locality?: unknown; name?: unknown };
              if (typeof obj.locality === "string") return obj.locality;
              if (typeof obj.name === "string") return obj.name;
            }
            return "";
          })
          .filter(Boolean);
        setLocalities(list);
      } catch {
        // Fallback silently
      }
    }
    loadLocalities();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function checkEligibility() {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("es_auth_token")
          : null;
      if (!token) {
        if (active) {
          setIsSignedIn(false);
          setEligibleBookings([]);
          setBookingsChecked(true);
        }
        return;
      }

      if (active) setIsSignedIn(true);
      try {
        const res = await api.bookings.getMyBookings();
        if (!active) return;
        const all: CustomerBooking[] = Array.isArray(res?.data)
          ? res.data.map((b: CustomerBooking & { _id?: string }) => ({
              ...b,
              id: b.id || b._id || "",
            }))
          : [];
        const valid = all.filter((b) => b.status !== "cancelled");
        setEligibleBookings(valid);
        if (valid.length > 0) {
          const matched =
            (bookingIdParam &&
              valid.find(
                (b) => b.id === bookingIdParam || b.bookingRef === bookingIdParam
              )) ||
            valid[0];
          setSelectedBookingId(matched.id);
          setJobLocation(matched.locality || matched.city || "");
          setJobEventDate(matched.eventDate || "");
        }
      } catch {
        if (active) setEligibleBookings([]);
      } finally {
        if (active) setBookingsChecked(true);
      }
    }
    checkEligibility();
    return () => {
      active = false;
    };
  }, [bookingIdParam]);

  useEffect(() => {
    if (modeParam === "post-job") {
      setIsPostModalOpen(true);
    }
  }, [modeParam]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>(localities.filter(Boolean));
    jobs.forEach((j) => {
      if (j.location) set.add(j.location);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [localities, jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (appliedCategory && appliedCategory !== "All Roles") {
        const cat = (job.category || "").toLowerCase();
        if (!cat.includes(appliedCategory.toLowerCase())) return false;
      }
      if (appliedLocation) {
        const loc = (job.location || "").toLowerCase();
        if (!loc.includes(appliedLocation.toLowerCase())) return false;
      }
      if (appliedDate) {
        if (job.eventDate !== appliedDate) return false;
      }
      return true;
    });
  }, [jobs, appliedCategory, appliedLocation, appliedDate]);

  const handleBookingChange = (id: string) => {
    setSelectedBookingId(id);
    const booking = eligibleBookings.find((b) => b.id === id);
    if (booking) {
      setJobLocation(booking.locality || booking.city || "");
      setJobEventDate(booking.eventDate || "");
    }
  };

  const handleGenerateAiText = () => {
    const selectedBooking = eligibleBookings.find(
      (b) => b.id === selectedBookingId
    );
    const generated = buildAiJobDescription({
      draft: postDetails,
      requiresExperience,
      category,
      customCategory,
      language: preferredLanguage,
      venueName: selectedBooking?.venueName || "",
      location: jobLocation,
      eventDate: jobEventDate,
    });
    setPostDetails(generated);
  };

  const startVoiceRecording = async () => {
    setVoiceError("");
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setVoiceNoteDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setVoiceError("Microphone permission denied or unavailable.");
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handlePostJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError("");
    setPostSuccess("");

    if (!postDetails.trim()) {
      setPostError("Please enter Post Details (or use Generate Text Via AI).");
      return;
    }

    const finalCategory =
      requiresExperience && category === "Other"
        ? customCategory.trim()
        : requiresExperience
        ? category
        : "";

    if (requiresExperience && !finalCategory) {
      setPostError("Please specify the experience category.");
      return;
    }

    setPostSubmitting(true);
    try {
      const res = await api.freelanceJobs.create({
        bookingId: selectedBookingId || undefined,
        postDetails: postDetails.trim(),
        requiresExperience,
        category: finalCategory,
        preferredLanguage: preferredLanguage.trim(),
        contactSharing,
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        voiceNoteDataUrl,
        location: jobLocation.trim(),
        eventDate: jobEventDate.trim(),
      });

      if (res?.data) {
        setJobs((prev) => [res.data, ...prev]);
      } else {
        await loadJobs();
      }

      setPostSuccess("Your freelance job has been posted!");
      setPostDetails("");
      setVoiceNoteDataUrl("");
      setTimeout(() => {
        setIsPostModalOpen(false);
        setPostSuccess("");
      }, 1200);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not post freelance job.";
      setPostError(msg);
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTargetJob) return;
    setApplyError("");
    setApplySuccess("");

    if (!applyName.trim() || !applyPhone.trim()) {
      setApplyError("Please enter your name and phone number.");
      return;
    }

    setApplySubmitting(true);
    try {
      const res = await api.freelanceJobs.apply(applyTargetJob.id, {
        name: applyName.trim(),
        phone: applyPhone.trim(),
        email: applyEmail.trim(),
        note: applyNote.trim(),
      });

      if (res?.data) {
        setJobs((prev) =>
          prev.map((j) => (j.id === applyTargetJob.id ? res.data : j))
        );
      }

      setApplySuccess("Application sent! You will be contacted if selected.");
      setApplyNote("");
      setTimeout(() => {
        setApplyTargetJob(null);
        setApplySuccess("");
      }, 1300);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not submit application.";
      setApplyError(msg);
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedCategory(filterCategory);
    setAppliedLocation(filterLocation);
    setAppliedDate(filterDate);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilters = () => {
    setFilterCategory("All Roles");
    setFilterLocation("");
    setFilterDate("");
    setAppliedCategory("All Roles");
    setAppliedLocation("");
    setAppliedDate("");
  };

  const hasActiveFilters = Boolean(
    (appliedCategory && appliedCategory !== "All Roles") ||
      appliedLocation ||
      appliedDate
  );

  return (
    <div className="min-h-screen bg-[#faf8fb]">
      {/* Royal Purple Hero + 3-Field Filter Bar */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2a0838] via-[#4a1060] to-[#30093f] text-white pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.18),transparent_55%)]"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-gold-400/40 text-gold-300 text-xs font-semibold tracking-wider uppercase mb-5">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Freelance Corner • Talent &amp; Crew</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
            Find &amp; Post Event <span className="text-gold-400">Freelance Jobs</span>
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-white/80 mb-8">
            Customers with event bookings can post freelance requirements, and event professionals can browse open gigs and apply directly.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <button
              type="button"
              onClick={() => setIsPostModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#d4af37] to-[#b99324] text-[#2a0838] font-bold text-sm shadow-lg hover:brightness-105 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Post a Freelance Job</span>
            </button>
            <a
              href="#open-jobs"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/25 text-white font-semibold text-sm transition-all"
            >
              <span>Browse Open Jobs</span>
            </a>
          </div>

          {/* 3-Field Filter Bar */}
          <form
            onSubmit={handleFilterSubmit}
            className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl p-2 sm:p-2.5 text-left"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              {/* Role / Category */}
              <div className="md:col-span-4 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200">
                <Briefcase className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="freelance-role"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500"
                  >
                    Category / Role
                  </label>
                  <select
                    id="freelance-role"
                    value={filterCategory}
                    onChange={(e) => {
                      setFilterCategory(e.target.value);
                      setAppliedCategory(e.target.value);
                    }}
                    className="w-full bg-transparent text-sm font-semibold text-gray-900 focus:outline-none cursor-pointer"
                  >
                    <option value="All Roles">All Roles</option>
                    {FREELANCE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Location */}
              <div className="md:col-span-3 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200 md:border-l md:border-l-gray-100">
                <MapPin className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="freelance-location"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500"
                  >
                    Location
                  </label>
                  <select
                    id="freelance-location"
                    value={filterLocation}
                    onChange={(e) => {
                      setFilterLocation(e.target.value);
                      setAppliedLocation(e.target.value);
                    }}
                    className="w-full bg-transparent text-sm font-semibold text-gray-900 focus:outline-none cursor-pointer"
                  >
                    <option value="">All Locations</option>
                    {locationOptions.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Event Date */}
              <div
                onClick={() => {
                  const el = filterDateRef.current;
                  if (!el) return;
                  el.focus();
                  try {
                    el.showPicker?.();
                  } catch {}
                }}
                className="md:col-span-3 flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-purple-50/60 transition-colors border border-transparent focus-within:border-purple-200 md:border-l md:border-l-gray-100 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#5a136b] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="freelance-date"
                    className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 cursor-pointer"
                  >
                    Date
                  </label>
                  <div className="relative flex items-center min-h-[20px]">
                    {!filterDate && (
                      <span className="pointer-events-none text-sm font-semibold text-gray-900 text-left">
                        Select Date
                      </span>
                    )}
                    <input
                      ref={filterDateRef}
                      id="freelance-date"
                      type="date"
                      value={filterDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => {
                        setFilterDate(e.target.value);
                        setAppliedDate(e.target.value);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {}
                      }}
                      className={`w-full bg-transparent text-sm font-semibold text-gray-900 text-left [&::-webkit-date-and-time-value]:text-left focus:outline-none cursor-pointer ${
                        !filterDate ? "absolute inset-0 h-full opacity-0" : ""
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Search Button */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#4b0f5e] hover:bg-[#3a0a49] text-white font-semibold text-sm px-4 py-3.5 rounded-xl transition-colors shadow-md cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Open Freelance Jobs Feed */}
      <section
        id="open-jobs"
        ref={resultsRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2b0938]">
              Open Freelance Jobs
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {loadingJobs
                ? "Loading posted freelance jobs..."
                : `Showing ${filteredJobs.length} ${
                    filteredJobs.length === 1 ? "job" : "jobs"
                  } posted by event hosts`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a136b] hover:text-[#3a0a49] bg-purple-50 hover:bg-purple-100 px-3.5 py-2 rounded-full transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Filters</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsPostModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#4b0f5e] hover:bg-[#3a0a49] px-4 py-2 rounded-full transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post Job</span>
            </button>
          </div>
        </div>

        {loadingJobs ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white border border-purple-100 animate-pulse"
              />
            ))}
          </div>
        ) : filteredJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-purple-100 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-[#5a136b] text-xs font-bold">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>
                        {job.requiresExperience && job.category
                          ? job.category
                          : "Open to All Experience"}
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {job.applicantsCount}{" "}
                      {job.applicantsCount === 1 ? "Applicant" : "Applicants"}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Posted by {job.postedByName}
                      {job.venueName ? ` • ${job.venueName}` : ""}
                    </p>
                  </div>

                  <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed line-clamp-5">
                    {job.postDetails}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 text-xs text-gray-600">
                    {job.location && (
                      <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg">
                        <MapPin className="w-3.5 h-3.5 text-[#5a136b]" />
                        {job.location}
                      </span>
                    )}
                    {job.eventDate && (
                      <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg">
                        <Calendar className="w-3.5 h-3.5 text-[#5a136b]" />
                        {job.eventDate}
                      </span>
                    )}
                    {job.preferredLanguage && (
                      <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg">
                        <Globe className="w-3.5 h-3.5 text-[#5a136b]" />
                        {job.preferredLanguage}
                      </span>
                    )}
                  </div>

                  {job.voiceNoteDataUrl && (
                    <div className="pt-1">
                      <span className="block text-[11px] font-semibold text-gray-500 mb-1">
                        Voice Note
                      </span>
                      <audio
                        controls
                        src={job.voiceNoteDataUrl}
                        className="w-full h-9"
                      />
                    </div>
                  )}

                  {/* Contact Visibility */}
                  <div className="rounded-xl bg-purple-50/60 border border-purple-100 p-3 text-xs">
                    {job.contactPhone || job.contactEmail ? (
                      <div className="space-y-1 text-gray-700">
                        <span className="font-bold text-[#4b0f5e] block">
                          Host Contact Details
                        </span>
                        {job.contactPhone && (
                          <p className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#5a136b]" />
                            <span>{job.contactPhone}</span>
                          </p>
                        )}
                        {job.contactEmail && (
                          <p className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[#5a136b]" />
                            <span>{job.contactEmail}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="flex items-center gap-1.5 text-gray-600">
                        <Lock className="w-3.5 h-3.5 text-[#5a136b]" />
                        <span>
                          Contact details shared{" "}
                          <strong>upon acceptance</strong>
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  {job.isOwner ? (
                    <Link
                      href={`/freelancers/${job.id}/applicants`}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#4b0f5e] hover:bg-[#3a0a49] text-white text-xs font-bold transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      <span>View Applicants ({job.applicantsCount})</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setApplyTargetJob(job);
                        setApplyError("");
                        setApplySuccess("");
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#4b0f5e] hover:bg-[#3a0a49] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {job.hasApplied ? "Applied • Send Update" : "Apply / Get Job"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-purple-100 p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#5a136b] flex items-center justify-center mx-auto mb-5">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-[#2b0938] mb-2">
              {hasActiveFilters
                ? "No freelance jobs match your filters"
                : "No freelance jobs posted yet"}
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              {hasActiveFilters
                ? "Try clearing your filters or checking another date/location."
                : "Customers who have booked a venue or service can post freelance crew requirements here for talent to apply."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl border border-purple-200 text-[#4b0f5e] text-sm font-semibold hover:bg-purple-50 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsPostModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49] transition-colors cursor-pointer"
              >
                Post a Freelance Job
              </button>
            </div>
          </div>
        )}

        {/* Terms & Conditions Notice */}
        <div className="mt-12 rounded-2xl bg-amber-50/80 border border-amber-200/80 p-5 text-xs sm:text-sm text-amber-950 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5 text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Freelance Corner — Terms &amp; Conditions</span>
          </p>
          <p className="leading-relaxed text-amber-900/90">
            Hiring freelancers, payments, and on-site coordination are the responsibility of the job owner. EventSpacing Freelance Corner connects verified booking hosts with event freelancers; kindly review candidate details and terms carefully before confirming work.
          </p>
        </div>
      </section>

      {/* Post Freelance Job Modal (Booking-Gated) */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-purple-100 p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsPostModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="font-serif text-2xl font-bold text-[#2b0938] mb-1">
              Post a Freelance Job
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 mb-6">
              Available exclusively to customers with an active or completed booking.
            </p>

            {!bookingsChecked ? (
              <div className="py-12 flex flex-col items-center justify-center text-gray-500 gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-[#5a136b]" />
                <span className="text-sm">Verifying your bookings...</span>
              </div>
            ) : !isSignedIn ? (
              <div className="rounded-2xl bg-purple-50 border border-purple-100 p-6 text-center space-y-4">
                <Lock className="w-8 h-8 text-[#5a136b] mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-bold text-base text-[#2b0938]">
                    Sign in to post a freelance job
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600">
                    Only users who have made a booking on EventSpacing can post jobs for freelancers.
                  </p>
                </div>
                <Link
                  href="/signin?redirect=/freelancers?mode=post-job"
                  className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49] transition-colors"
                >
                  Sign In to Continue
                </Link>
              </div>
            ) : eligibleBookings.length === 0 ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 text-center space-y-4">
                <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-bold text-base text-amber-950">
                    Booking Required to Post Jobs
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-900/90">
                    Only customers who have done a venue or service booking can post freelance jobs. Book a venue first and come right back!
                  </p>
                </div>
                <Link
                  href="/venues"
                  className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49] transition-colors"
                >
                  Explore Venues
                </Link>
              </div>
            ) : (
              <form onSubmit={handlePostJobSubmit} className="space-y-5">
                {/* Select Booking */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
                    Select Your Booking
                  </label>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => handleBookingChange(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#5a136b]"
                  >
                    {eligibleBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.venueName} — {b.eventDate} ({b.locality || b.city})
                      </option>
                    ))}
                  </select>
                </div>

                {/* A) Post Details + Generate Text Via AI */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="post-details"
                      className="block text-xs font-bold uppercase tracking-wider text-gray-600"
                    >
                      A) Post Details *
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateAiText}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 text-[#5a136b] text-xs font-bold border border-purple-200 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                      <span>Generate Text Via AI</span>
                    </button>
                  </div>
                  <textarea
                    id="post-details"
                    rows={5}
                    value={postDetails}
                    onChange={(e) => setPostDetails(e.target.value)}
                    placeholder="Describe the work, shift timings, deliverables, or click 'Generate Text Via AI'..."
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                    required
                  />
                </div>

                {/* B) Specific experience needed? Yes / No */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                    B) Do you need any specific experience for this work?
                  </span>
                  <div className="inline-flex rounded-xl bg-gray-100 p-1">
                    <button
                      type="button"
                      onClick={() => setRequiresExperience(true)}
                      className={`px-5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        requiresExperience
                          ? "bg-[#4b0f5e] text-white shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequiresExperience(false)}
                      className={`px-5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        !requiresExperience
                          ? "bg-[#4b0f5e] text-white shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                {/* C) If Yes -> Specify Category */}
                {requiresExperience && (
                  <div className="space-y-3 rounded-2xl bg-purple-50/50 border border-purple-100 p-4">
                    <div>
                      <label
                        htmlFor="job-category"
                        className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5"
                      >
                        C) Specify Category *
                      </label>
                      <select
                        id="job-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#5a136b]"
                      >
                        {FREELANCE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    {category === "Other" && (
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Enter custom category / skill..."
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                        required
                      />
                    )}
                  </div>
                )}

                {/* Language Preferred (Optional) */}
                <div>
                  <label
                    htmlFor="preferred-language"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5"
                  >
                    Language Preferred (Optional)
                  </label>
                  <select
                    id="preferred-language"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#5a136b]"
                  >
                    <option value="">Any Language</option>
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Share Contact Details (Optional) */}
                <div className="space-y-3 rounded-2xl bg-gray-50 border border-gray-200 p-4">
                  <span className="block text-xs font-bold uppercase tracking-wider text-gray-600">
                    Share Contact Details (Optional)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setContactSharing("on_accept")}
                      className={`px-4 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                        contactSharing === "on_accept"
                          ? "border-[#5a136b] bg-purple-50 text-[#4b0f5e]"
                          : "border-gray-200 bg-white text-gray-600"
                      }`}
                    >
                      <span className="block font-bold">On Accept</span>
                      <span className="text-[11px] opacity-80">
                        Only revealed when you accept a freelancer
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setContactSharing("public")}
                      className={`px-4 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                        contactSharing === "public"
                          ? "border-[#5a136b] bg-purple-50 text-[#4b0f5e]"
                          : "border-gray-200 bg-white text-gray-600"
                      }`}
                    >
                      <span className="block font-bold">Display Public</span>
                      <span className="text-[11px] opacity-80">
                        Visible on the job card for direct contact
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Contact Phone (optional)"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                    />
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Contact Email (optional)"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                    />
                  </div>
                </div>

                {/* Add Voice Note */}
                <div className="rounded-2xl bg-gray-50 border border-gray-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Add Voice Note (Optional)
                    </span>
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startVoiceRecording}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4b0f5e] text-white text-xs font-semibold hover:bg-[#3a0a49] transition-colors cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>
                          {voiceNoteDataUrl ? "Re-record Voice Note" : "Record Voice Note"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopVoiceRecording}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 animate-pulse cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop Recording</span>
                      </button>
                    )}
                  </div>

                  {voiceError && (
                    <p className="text-xs text-rose-600">{voiceError}</p>
                  )}

                  {voiceNoteDataUrl && (
                    <div className="flex items-center gap-2">
                      <audio
                        controls
                        src={voiceNoteDataUrl}
                        className="flex-1 h-9"
                      />
                      <button
                        type="button"
                        onClick={() => setVoiceNoteDataUrl("")}
                        title="Remove voice note"
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {postError && (
                  <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {postError}
                  </p>
                )}

                {postSuccess && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{postSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={postSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#4b0f5e] hover:bg-[#3a0a49] disabled:opacity-60 text-white font-bold text-sm transition-colors shadow-md cursor-pointer"
                >
                  {postSubmitting ? "Submitting..." : "Submit Freelance Job"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Apply / Get Job Modal */}
      {applyTargetJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-purple-100 p-6 sm:p-7">
            <button
              type="button"
              onClick={() => setApplyTargetJob(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-xl font-bold text-[#2b0938] mb-1">
              Apply for Freelance Job
            </h3>
            <p className="text-xs text-gray-600 mb-5">
              {applyTargetJob.requiresExperience && applyTargetJob.category
                ? applyTargetJob.category
                : "Event Freelance Requirement"}{" "}
              {applyTargetJob.location ? `• ${applyTargetJob.location}` : ""}
            </p>

            <form onSubmit={handleApplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  value={applyName}
                  onChange={(e) => setApplyName(e.target.value)}
                  required
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={applyPhone}
                  onChange={(e) => setApplyPhone(e.target.value)}
                  required
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={applyEmail}
                  onChange={(e) => setApplyEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Experience / Pitch Note
                </label>
                <textarea
                  rows={3}
                  value={applyNote}
                  onChange={(e) => setApplyNote(e.target.value)}
                  placeholder="Briefly share your relevant experience and availability..."
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#5a136b]"
                />
              </div>

              {applyError && (
                <p className="text-xs font-semibold text-rose-600">{applyError}</p>
              )}
              {applySuccess && (
                <p className="text-xs font-semibold text-emerald-700">
                  {applySuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={applySubmitting}
                className="w-full py-3 rounded-xl bg-[#4b0f5e] hover:bg-[#3a0a49] disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {applySubmitting ? "Submitting..." : "Submit Application"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FreelancersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf8fb] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#5a136b]" />
        </div>
      }
    >
      <FreelancersContent />
    </Suspense>
  );
}
