"use client";

import React, { useState } from "react";
import {
  ShieldAlert,
  Phone,
  Flame,
  Ambulance,
  Shield,
  HeartPulse,
  Copy,
  Check,
  Trash2,
} from "lucide-react";

export interface SafetyContactItem {
  id: string;
  category: string;
  name: string;
  phone: string;
  alternatePhone?: string;
  city?: string;
  locality?: string;
  notes?: string;
  scope?: string;
}

const CATEGORY_META: Record<
  string,
  { label: string; bg: string; badge: string; icon: React.ReactNode }
> = {
  police: {
    label: "Police",
    bg: "bg-blue-50/70 border-blue-200",
    badge: "bg-blue-100 text-blue-800",
    icon: <Shield className="w-4 h-4 text-blue-700" />,
  },
  ambulance: {
    label: "Ambulance",
    bg: "bg-emerald-50/70 border-emerald-200",
    badge: "bg-emerald-100 text-emerald-800",
    icon: <Ambulance className="w-4 h-4 text-emerald-700" />,
  },
  fire: {
    label: "Fire Service",
    bg: "bg-orange-50/70 border-orange-200",
    badge: "bg-orange-100 text-orange-800",
    icon: <Flame className="w-4 h-4 text-orange-700" />,
  },
  disaster: {
    label: "Emergency 112",
    bg: "bg-red-50/70 border-red-200",
    badge: "bg-red-100 text-red-800",
    icon: <ShieldAlert className="w-4 h-4 text-red-700" />,
  },
  women_helpline: {
    label: "Women Helpline",
    bg: "bg-purple-50/70 border-purple-200",
    badge: "bg-purple-100 text-purple-800",
    icon: <HeartPulse className="w-4 h-4 text-purple-700" />,
  },
  hospital: {
    label: "Hospital",
    bg: "bg-teal-50/70 border-teal-200",
    badge: "bg-teal-100 text-teal-800",
    icon: <HeartPulse className="w-4 h-4 text-teal-700" />,
  },
  security: {
    label: "Event Security",
    bg: "bg-amber-50/70 border-amber-200",
    badge: "bg-amber-100 text-amber-800",
    icon: <Shield className="w-4 h-4 text-amber-700" />,
  },
};

export function SafetyContactsGrid({
  contacts,
  onDeleteCustom,
  compact = false,
}: {
  contacts: SafetyContactItem[];
  onDeleteCustom?: (id: string) => void;
  compact?: boolean;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  if (!contacts || contacts.length === 0) {
    return (
      <div className="text-sm text-gray-500 py-4 text-center">
        No safety contacts available.
      </div>
    );
  }

  return (
    <div
      className={`grid gap-3 ${
        compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      }`}
    >
      {contacts.map((c) => {
        const meta = CATEGORY_META[c.category] || {
          label: "Safety Contact",
          bg: "bg-gray-50 border-gray-200",
          badge: "bg-gray-200 text-gray-800",
          icon: <Phone className="w-4 h-4 text-gray-700" />,
        };

        return (
          <div
            key={`${c.scope || "def"}-${c.id}-${c.phone}`}
            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${meta.bg}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="p-1.5 rounded-lg bg-white shadow-xs shrink-0">
                  {meta.icon}
                </span>
                <div className="min-w-0">
                  <span
                    className={`inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                  <h4 className="text-sm font-bold text-gray-900 mt-1 truncate">
                    {c.name}
                  </h4>
                </div>
              </div>
              {c.scope === "event" && onDeleteCustom && (
                <button
                  type="button"
                  onClick={() => onDeleteCustom(c.id)}
                  className="text-red-500 hover:text-red-700 p-1 rounded"
                  title="Remove custom contact"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {c.notes && (
              <p className="text-xs text-gray-600 line-clamp-2">{c.notes}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-black/5">
              <div className="text-sm font-extrabold text-gray-900 tracking-wide">
                {c.phone}
                {c.alternatePhone ? (
                  <span className="text-xs font-medium text-gray-500 ml-1.5">
                    / {c.alternatePhone}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy(c.id, c.phone)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  title="Copy number"
                >
                  {copiedId === c.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <a
                  href={`tel:${c.phone}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Phone className="w-3 h-3" />
                  <span>Call</span>
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
