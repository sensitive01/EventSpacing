"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Calendar,
  Globe,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  Users,
  Lock,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { api } from "@/lib/api";

interface FreelanceApplicantItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  note?: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

interface FreelanceJobDetail {
  id: string;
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
  applicants?: FreelanceApplicantItem[];
  createdAt: string;
}

export default function FreelanceJobApplicantsPage() {
  const params = useParams();
  const jobId = typeof params?.id === "string" ? params.id : "";

  const [job, setJob] = useState<FreelanceJobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSignedIn, setIsSignedIn] = useState(false);

  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "accepted">(
    "all"
  );
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const loadJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError("");
    const token =
      typeof window !== "undefined" ? localStorage.getItem("es_auth_token") : null;
    setIsSignedIn(Boolean(token));

    try {
      const res = await api.freelanceJobs.getById(jobId);
      if (res?.data) {
        setJob(res.data);
      } else {
        setError("Freelance job not found.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not load job applicants."
      );
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleAcceptApplicant = async (applicantId: string) => {
    if (!job) return;
    setAcceptingId(applicantId);
    try {
      const res = await api.freelanceJobs.acceptApplicant(job.id, applicantId);
      if (res?.data) {
        setJob(res.data);
      }
    } finally {
      setAcceptingId(null);
    }
  };

  const applicants = useMemo(() => job?.applicants || [], [job]);

  const filteredApplicants = useMemo(() => {
    if (statusFilter === "all") return applicants;
    return applicants.filter((a) => a.status === statusFilter);
  }, [applicants, statusFilter]);

  const acceptedCount = useMemo(
    () => applicants.filter((a) => a.status === "accepted").length,
    [applicants]
  );
  const pendingCount = useMemo(
    () => applicants.filter((a) => a.status === "pending").length,
    [applicants]
  );

  return (
    <div className="min-h-screen bg-[#faf8fb]">
      {/* Royal Purple Header */}
      <section className="bg-gradient-to-br from-[#2a0838] via-[#4a1060] to-[#30093f] text-white py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Link
            href="/freelancers"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gold-300 hover:text-gold-200 mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Freelance Jobs</span>
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-gold-400/40 text-gold-300 text-[11px] font-bold uppercase tracking-wider mb-3">
                <Users className="w-3.5 h-3.5" />
                <span>Applications Manager</span>
              </span>
              <h1 className="font-serif text-2xl sm:text-4xl font-bold text-white">
                {job
                  ? job.requiresExperience && job.category
                    ? `${job.category} — Applicants`
                    : "Freelance Job Applicants"
                  : "Job Applicants"}
              </h1>
              {job && (
                <div className="flex flex-wrap items-center gap-3 mt-3 text-xs sm:text-sm text-white/80">
                  {job.venueName && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-gold-400" />
                      {job.venueName}
                    </span>
                  )}
                  {job.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-gold-400" />
                      {job.location}
                    </span>
                  )}
                  {job.eventDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-gold-400" />
                      {job.eventDate}
                    </span>
                  )}
                </div>
              )}
            </div>

            {job?.isOwner && (
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-2.5 text-center">
                  <span className="block text-lg font-bold text-white">
                    {applicants.length}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-white/75">
                    Total
                  </span>
                </div>
                <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/30 px-4 py-2.5 text-center">
                  <span className="block text-lg font-bold text-emerald-200">
                    {acceptedCount}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-emerald-200/80">
                    Accepted
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-500 gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#5a136b]" />
            <span className="text-sm">Loading job applications...</span>
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center max-w-lg mx-auto space-y-4">
            <AlertTriangle className="w-9 h-9 text-rose-500 mx-auto" />
            <h2 className="font-serif text-xl font-bold text-gray-900">
              Unable to Load Applications
            </h2>
            <p className="text-sm text-gray-600">{error}</p>
            <Link
              href="/freelancers"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49]"
            >
              Back to Freelancers
            </Link>
          </div>
        ) : !isSignedIn ? (
          <div className="bg-white rounded-3xl border border-purple-100 p-8 text-center max-w-lg mx-auto space-y-4 shadow-sm">
            <Lock className="w-9 h-9 text-[#5a136b] mx-auto" />
            <h2 className="font-serif text-xl font-bold text-[#2b0938]">
              Sign in to View Applicants
            </h2>
            <p className="text-sm text-gray-600">
              Only the host who posted this freelance job can review and accept applicants.
            </p>
            <Link
              href={`/signin?redirect=/freelancers/${jobId}/applicants`}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49]"
            >
              Sign In to Continue
            </Link>
          </div>
        ) : job && !job.isOwner ? (
          <div className="bg-white rounded-3xl border border-amber-200 p-8 text-center max-w-lg mx-auto space-y-4 shadow-sm">
            <Lock className="w-9 h-9 text-amber-600 mx-auto" />
            <h2 className="font-serif text-xl font-bold text-gray-900">
              Host Access Only
            </h2>
            <p className="text-sm text-gray-600">
              You can only view applications for freelance jobs that you posted.
            </p>
            <Link
              href="/freelancers"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#4b0f5e] text-white text-sm font-semibold hover:bg-[#3a0a49]"
            >
              Browse Open Jobs
            </Link>
          </div>
        ) : job ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Job Summary Card */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-purple-100 p-5 shadow-sm space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Job Summary
                </span>
                <h2 className="font-serif text-lg font-bold text-[#2b0938] mt-1">
                  {job.requiresExperience && job.category
                    ? job.category
                    : "Open to All Experience"}
                </h2>
              </div>

              <p className="text-xs sm:text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                {job.postDetails}
              </p>

              <div className="space-y-2 pt-2 border-t border-gray-100 text-xs text-gray-600">
                {job.preferredLanguage && (
                  <p className="flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-[#5a136b]" />
                    <span>Language: {job.preferredLanguage}</span>
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#5a136b]" />
                  <span>
                    Contact Sharing:{" "}
                    <strong>
                      {job.contactSharing === "public"
                        ? "Display Public"
                        : "On Accept"}
                    </strong>
                  </span>
                </p>
              </div>

              {job.voiceNoteDataUrl && (
                <div className="pt-2 border-t border-gray-100">
                  <span className="block text-[11px] font-semibold text-gray-500 mb-1.5">
                    Attached Voice Note
                  </span>
                  <audio controls src={job.voiceNoteDataUrl} className="w-full h-9" />
                </div>
              )}
            </aside>

            {/* Right: Applicants List */}
            <div className="lg:col-span-8 space-y-5">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-purple-100 p-3 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      statusFilter === "all"
                        ? "bg-[#4b0f5e] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    All ({applicants.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("pending")}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      statusFilter === "pending"
                        ? "bg-[#4b0f5e] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    Pending ({pendingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("accepted")}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      statusFilter === "accepted"
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    Accepted ({acceptedCount})
                  </button>
                </div>
              </div>

              {filteredApplicants.length > 0 ? (
                <div className="space-y-4">
                  {filteredApplicants.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <h3 className="font-bold text-base text-gray-900">
                              {app.name}
                            </h3>
                            {app.status === "accepted" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                Accepted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold">
                                <Clock className="w-3 h-3" />
                                Pending
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs text-gray-600">
                            <a
                              href={`tel:${app.phone}`}
                              className="inline-flex items-center gap-1 hover:text-[#4b0f5e]"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#5a136b]" />
                              {app.phone}
                            </a>
                            {app.email && (
                              <a
                                href={`mailto:${app.email}`}
                                className="inline-flex items-center gap-1 hover:text-[#4b0f5e]"
                              >
                                <Mail className="w-3.5 h-3.5 text-[#5a136b]" />
                                {app.email}
                              </a>
                            )}
                          </div>
                        </div>

                        {app.status !== "accepted" && (
                          <button
                            type="button"
                            disabled={acceptingId === app.id}
                            onClick={() => handleAcceptApplicant(app.id)}
                            className="px-4 py-2 rounded-xl bg-[#4b0f5e] hover:bg-[#3a0a49] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {acceptingId === app.id
                              ? "Accepting..."
                              : "Accept Applicant"}
                          </button>
                        )}
                      </div>

                      {app.note && (
                        <div className="rounded-xl bg-gray-50 border border-gray-100 p-3.5 text-xs sm:text-sm text-gray-700 leading-relaxed">
                          {app.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-purple-100 p-10 text-center text-sm text-gray-500">
                  {applicants.length === 0
                    ? "No freelancers have applied to this job yet."
                    : `No ${statusFilter} applicants found.`}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
