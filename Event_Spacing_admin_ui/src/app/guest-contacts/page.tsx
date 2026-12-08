"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  PhoneCall,
  Search,
  Download,
  Copy,
  Check,
  Trash2,
  Loader2,
  Users,
  Calendar,
} from "lucide-react";
import { api } from "@/lib/api";

interface GuestContactRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  groupName: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  source: string;
  addedBy?: {
    id?: string;
    name: string;
    phone: string;
  } | null;
  createdAt: string;
}

export default function AdminGuestContactsPage() {
  const [contacts, setContacts] = useState<GuestContactRow[]>([]);
  const [uniquePhoneCount, setUniquePhoneCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [copiedPhones, setCopiedPhones] = useState(false);

  const loadContacts = useCallback(async (q = "") => {
    setIsLoading(true);
    try {
      const res = await api.admin.getGuestContacts(q ? { q } : undefined);
      setContacts(Array.isArray(res?.data) ? res.data : []);
      setUniquePhoneCount(Number((res as any)?.uniquePhoneCount || 0));
    } catch {
      setContacts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadContacts(searchQuery.trim());
  };

  const handleCopyAllPhones = () => {
    const phones = Array.from(
      new Set(contacts.map((c) => c.phone.trim()).filter(Boolean))
    );
    if (phones.length === 0) return;
    navigator.clipboard.writeText(phones.join("\n"));
    setCopiedPhones(true);
    setTimeout(() => setCopiedPhones(false), 2000);
  };

  const handleExportCsv = () => {
    if (contacts.length === 0) return;
    const headers = [
      "Name",
      "Mobile Number",
      "Email",
      "Guest Group",
      "Event Title",
      "Venue Name",
      "Event Date",
      "Host Name",
      "Captured At",
    ];
    const escape = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;
    const rows = contacts.map((c) =>
      [
        c.name,
        c.phone,
        c.email,
        c.groupName,
        c.eventTitle,
        c.venueName,
        c.eventDate,
        c.addedBy?.name || "",
        c.createdAt ? new Date(c.createdAt).toLocaleString("en-IN") : "",
      ]
        .map(escape)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eventspacing-guest-contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this guest contact?")) return;
    try {
      await api.admin.deleteGuestContact(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch {
      alert("Could not delete contact.");
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-gold-400">
            Guest Directory
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">
            Guest Contacts
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Mobile numbers and emails added by hosts in Function Planner guest groups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAllPhones}
            disabled={contacts.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 border border-brand-700 text-xs font-semibold text-white disabled:opacity-50"
          >
            {copiedPhones ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPhones ? "Copied Numbers!" : "Copy Mobile Numbers"}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={contacts.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-brand-950 text-xs font-bold disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#1a0926] border border-brand-900/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 block">Unique Mobile Numbers</span>
            <span className="text-xl font-bold text-white">{uniquePhoneCount}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1a0926] border border-brand-900/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 block">Total Guest Records</span>
            <span className="text-xl font-bold text-white">{contacts.length}</span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by mobile number, name, event, or venue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#1a0926] border border-brand-800/80 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gold-400"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-600 text-xs font-bold text-white"
        >
          Search
        </button>
      </form>

      {/* Contacts Table */}
      <div className="bg-[#14061d] rounded-2xl border border-brand-900/60 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading guest contacts...</span>
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-400">
            No guest contacts found yet. Contacts appear here when hosts add guests to Function Planner groups.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1e0a2c] text-gray-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Guest Name</th>
                  <th className="px-4 py-3">Mobile Number</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Event &amp; Venue</th>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Added By</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-900/40">
                {contacts.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-semibold text-white">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-emerald-400 font-bold">
                      {c.phone || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-300">{c.email || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="text-white font-medium">{c.eventTitle || "—"}</div>
                      <div className="text-[11px] text-gray-400">
                        {c.venueName} {c.eventDate ? `• ${c.eventDate}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 text-[11px] font-semibold">
                        {c.groupName || "General"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">
                      {c.addedBy?.name || "Host"}
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                        title="Delete contact"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
