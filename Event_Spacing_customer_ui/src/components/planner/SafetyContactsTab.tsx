"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Plus, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import {
  SafetyContactsGrid,
  SafetyContactItem,
} from "@/components/common/SafetyContactsGrid";

export function SafetyContactsTab({
  planId,
  venueId,
  customContacts = [],
  onPlanUpdated,
}: {
  planId: string;
  venueId?: string;
  customContacts?: SafetyContactItem[];
  onPlanUpdated: (updatedPlan: any) => void;
}) {
  const [defaultContacts, setDefaultContacts] = useState<SafetyContactItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [category, setCategory] = useState("security");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    api.safetyContacts
      .list({ venueId: venueId || undefined })
      .then((res) => {
        if (mounted) {
          setDefaultContacts(res?.data || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [venueId]);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setIsSaving(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.addSafetyContact(planId, {
        category,
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim(),
      });
      if (res?.data) {
        onPlanUpdated(res.data);
      }
      setName("");
      setPhone("");
      setNotes("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to add safety contact.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCustom = async (contactId: string) => {
    try {
      const res = await api.functionPlans.deleteSafetyContact(planId, contactId);
      if (res?.data) {
        onPlanUpdated(res.data);
      }
    } catch {
      setErrorMsg("Could not remove safety contact.");
    }
  };

  const mergedContacts = [...customContacts, ...defaultContacts];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-50 text-red-700">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-950">
                Emergency &amp; Safety Contacts
              </h2>
              <p className="text-xs text-gray-500">
                Quick-dial Police, Ambulance, Fire Service, and your custom event safety contacts. These also appear on your shared guest schedule link.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleAddCustom}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-gray-50 p-3.5 rounded-xl border border-gray-200"
        >
          <div className="sm:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-medium"
            >
              <option value="security">Event Security</option>
              <option value="police">Local Police Station</option>
              <option value="ambulance">Ambulance / Paramedic</option>
              <option value="hospital">Nearby Hospital</option>
              <option value="fire">Fire Station</option>
              <option value="other">Venue Manager / Doctor</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contact Name (e.g. On-Site Security)"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900 disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Add Contact</span>
            </button>
          </div>
        </form>

        {errorMsg && (
          <p className="text-xs text-red-600 font-medium">{errorMsg}</p>
        )}

        {isLoading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading safety contacts...</span>
          </div>
        ) : (
          <SafetyContactsGrid
            contacts={mergedContacts}
            onDeleteCustom={handleDeleteCustom}
          />
        )}
      </div>
    </div>
  );
}
