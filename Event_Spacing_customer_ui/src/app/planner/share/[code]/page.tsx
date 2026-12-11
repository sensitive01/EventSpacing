"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Calendar,
  MapPin,
  Phone,
  Clock,
  CheckSquare,
  Square,
  RefreshCw,
  Sparkles,
  Users,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { api } from "@/lib/api";
import { SafetyContactsGrid } from "@/components/common/SafetyContactsGrid";

function PublicShareContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const code = String(params?.code || "");
  const groupCode = searchParams.get("group") || "";

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchProgram = useCallback(async () => {
    if (!code) return;
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.getPublicByCode(code, groupCode || undefined);
      setData(res?.data || null);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || "Event program not found or sharing is currently disabled."
      );
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [code, groupCode]);

  useEffect(() => {
    fetchProgram();
  }, [fetchProgram]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#fbf9fc] flex items-center justify-center py-20">
        <div className="flex items-center gap-2 text-brand-900 font-semibold text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading Event Program...</span>
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-[#fbf9fc] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 max-w-md w-full text-center space-y-3 shadow-soft">
          <Sparkles className="w-10 h-10 text-gray-400 mx-auto" />
          <h1 className="font-serif text-xl font-bold text-gray-900">Program Unavailable</h1>
          <p className="text-xs text-gray-500">{errorMsg}</p>
        </div>
      </div>
    );
  }

  const programs = Array.isArray(data.programs) ? data.programs : [];
  const completedCount = programs.filter((p: any) => p.isCompleted).length;

  return (
    <div className="min-h-screen bg-[#fbf9fc] pb-16">
      <div className="bg-gradient-to-br from-[#23062e] via-[#380c48] to-[#1a0522] text-white py-12 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>OFFICIAL EVENT SCHEDULE</span>
            </span>
            {data.groupName && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-bold">
                <Users className="w-3.5 h-3.5" />
                <span>Invited Group: {data.groupName}</span>
              </span>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold">{data.eventTitle}</h1>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/80 pt-1">
            {data.eventDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gold-300" />
                {data.eventDate}
              </span>
            )}
            {data.venueName && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gold-300" />
                {data.venueName}
                {data.venueAddress ? ` — ${data.venueAddress}` : ""}
              </span>
            )}
            {data.hostPhone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-gold-300" />
                {data.hostName ? `${data.hostName}: ` : ""}
                {data.hostPhone}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-6 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-950">
                Program Schedule
              </h2>
              <p className="text-xs text-gray-500">
                {completedCount} of {programs.length} completed
              </p>
            </div>
            <button
              type="button"
              onClick={fetchProgram}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {programs.length > 0 && (
            <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${Math.round((completedCount / programs.length) * 100)}%` }}
              />
            </div>
          )}

          <div className="space-y-2.5">
            {programs.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500 bg-gray-50 rounded-xl">
                No program items have been added yet.
              </div>
            ) : (
              programs.map((item: any) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    item.isCompleted
                      ? "bg-emerald-50/50 border-emerald-200"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {item.isCompleted ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Square className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.date && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 text-[11px] font-semibold">
                          <Calendar className="w-3 h-3" />
                          {item.date}
                        </span>
                      )}
                      {item.time && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-50 text-brand-900 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {item.time}
                        </span>
                      )}
                      <span
                        className={`text-sm font-bold ${
                          item.isCompleted ? "line-through text-gray-500" : "text-gray-900"
                        }`}
                      >
                        {item.title}
                      </span>
                      {item.locationZone && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                          <MapPin className="w-3 h-3" />
                          {item.locationZone}
                        </span>
                      )}
                    </div>
                    {item.notes && <p className="text-xs text-gray-500 mt-1">{item.notes}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Emergency & Safety Contacts (#14) */}
        {Array.isArray(data.safetyContacts) && data.safetyContacts.length > 0 && (
          <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-soft space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-red-50 text-red-700">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-brand-950">
                  Emergency &amp; Safety Contacts
                </h2>
                <p className="text-xs text-gray-500">
                  Police, Ambulance, Fire Service &amp; Event Support
                </p>
              </div>
            </div>
            <SafetyContactsGrid contacts={data.safetyContacts} compact />
          </div>
        )}
      </div>
    </div>
  );
}

export default function PublicPlannerSharePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fbf9fc] flex items-center justify-center py-20 text-sm text-brand-900">
          Loading Event Program...
        </div>
      }
    >
      <PublicShareContent />
    </Suspense>
  );
}
