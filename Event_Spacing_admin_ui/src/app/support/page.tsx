"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  LifeBuoy,
  Bug,
  Lightbulb,
  MessageSquareHeart,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  X,
  Star,
  ExternalLink,
  Save,
  Loader2,
} from "lucide-react";
import { api } from "@/lib/api";

interface SupportTicketItem {
  id: string;
  ticketRef: string;
  type: "support" | "bug_report" | "feature_request" | "feedback";
  subject: string;
  description: string;
  category: string;
  priority: "low" | "medium" | "high";
  rating?: number;
  bookingRef?: string;
  pageUrl?: string;
  screenshotUrl?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  adminReply?: string;
  createdAt: string;
}

const TYPE_FILTERS = [
  { key: "all", label: "All" },
  { key: "support", label: "Support" },
  { key: "bug_report", label: "Bug Reports" },
  { key: "feature_request", label: "Feature Requests" },
  { key: "feedback", label: "Feedback" },
];

const STATUS_BADGE: Record<string, string> = {
  open: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  in_progress: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  resolved: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  closed: "bg-gray-700/40 text-gray-300 border-gray-600",
};

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [replyText, setReplyText] = useState("");
  const [modalStatus, setModalStatus] = useState("open");
  const [modalPriority, setModalPriority] = useState("medium");
  const [isSaving, setIsSaving] = useState(false);

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: any = await api.admin.getSupportTickets();
      if (res?.success) {
        setTickets(res.data || []);
        if (res.summary) setSummary(res.summary);
      }
    } catch (err) {
      console.error("Failed to load support tickets:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          t.ticketRef,
          t.subject,
          t.description,
          t.contactName,
          t.contactEmail,
          t.bookingRef,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, typeFilter, statusFilter, searchQuery]);

  const openModal = (ticket: SupportTicketItem) => {
    setSelectedTicket(ticket);
    setReplyText(ticket.adminReply || "");
    setModalStatus(ticket.status);
    setModalPriority(ticket.priority);
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setIsSaving(true);
    try {
      const res: any = await api.admin.updateSupportTicket(selectedTicket.id, {
        status: modalStatus,
        priority: modalPriority,
        adminReply: replyText,
      });
      if (res?.success) {
        setSelectedTicket(null);
        await fetchTickets();
      }
    } catch (err) {
      console.error("Failed to update ticket:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.admin.deleteSupportTicket(id);
      setTickets((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Failed to delete ticket:", err);
    }
  };

  const renderTypeBadge = (type: SupportTicketItem["type"]) => {
    if (type === "bug_report") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 text-[10px] font-bold">
          <Bug className="w-3 h-3" /> Bug
        </span>
      );
    }
    if (type === "feature_request") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-[10px] font-bold">
          <Lightbulb className="w-3 h-3" /> Feature
        </span>
      );
    }
    if (type === "feedback") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 text-[10px] font-bold">
          <MessageSquareHeart className="w-3 h-3" /> Feedback
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[10px] font-bold">
        <LifeBuoy className="w-3 h-3" /> Support
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-gold-400 tracking-wider">
            Customer Care &amp; Product Triage
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
            Support, Bugs, Features &amp; Feedback
          </h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Review customer support tickets, bug reports, feature suggestions, and platform feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchTickets}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs font-semibold text-gray-200 hover:text-white cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60">
          <span className="text-[11px] font-bold uppercase text-gray-400 block">Total Tickets</span>
          <span className="font-serif text-3xl font-extrabold text-white">{summary.total}</span>
        </div>
        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60">
          <span className="text-[11px] font-bold uppercase text-amber-400 block">Open</span>
          <span className="font-serif text-3xl font-extrabold text-white">{summary.open}</span>
        </div>
        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60">
          <span className="text-[11px] font-bold uppercase text-sky-400 block">In Progress</span>
          <span className="font-serif text-3xl font-extrabold text-white">
            {summary.inProgress}
          </span>
        </div>
        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60">
          <span className="text-[11px] font-bold uppercase text-emerald-400 block">Resolved</span>
          <span className="font-serif text-3xl font-extrabold text-white">{summary.resolved}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#14061d] border border-brand-900/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setTypeFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                typeFilter === f.key
                  ? "bg-gold-500 text-brand-950"
                  : "bg-brand-950 text-gray-300 border border-brand-800 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ref, subject, user..."
              className="w-full sm:w-60 pl-9 pr-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#14061d] rounded-3xl border border-brand-900/60 shadow-soft overflow-x-auto">
        {isLoading ? (
          <div className="py-16 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-gold-400" />
            <span>Loading submissions...</span>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-xs">
            No support tickets or feedback items found.
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="border-b border-brand-900/60 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-brand-950/40">
                <th className="py-3.5 px-4">Ticket Ref</th>
                <th className="py-3.5 px-4">Type &amp; Subject</th>
                <th className="py-3.5 px-4">Submitted By</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-900/40 text-xs">
              {filteredTickets.map((t) => (
                <tr key={t.id} className="hover:bg-brand-950/40 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-mono font-bold text-gold-300 block">{t.ticketRef}</span>
                    <span className="text-[10px] text-gray-500">
                      {new Date(t.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="flex items-center gap-2 mb-1">
                      {renderTypeBadge(t.type)}
                      <span className="text-[10px] text-gray-400">{t.category}</span>
                    </div>
                    <span className="font-bold text-white block truncate">{t.subject}</span>
                    {typeof t.rating === "number" && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 mt-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {t.rating}/5
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-white block">{t.contactName}</span>
                    <span className="text-[11px] text-gray-400 block">{t.contactEmail}</span>
                  </td>
                  <td className="py-3.5 px-4 uppercase text-[11px] font-bold text-gray-300">
                    {t.priority}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${
                        STATUS_BADGE[t.status] || STATUS_BADGE.open
                      }`}
                    >
                      {t.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openModal(t)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-gold-400" />
                      <span>Inspect &amp; Reply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer inline-flex align-middle"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Inspect & Reply Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-xl w-full bg-[#14061d] rounded-3xl p-6 border border-brand-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-brand-900/60 pb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-gold-400">
                    {selectedTicket.ticketRef}
                  </span>
                  {renderTypeBadge(selectedTicket.type)}
                </div>
                <h2 className="font-serif text-lg font-bold text-white">
                  {selectedTicket.subject}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 text-xs space-y-2">
              <p className="text-gray-200 leading-relaxed">{selectedTicket.description}</p>
              <div className="pt-2 border-t border-brand-900/60 text-[11px] text-gray-400 space-y-1">
                <p>
                  From: <strong className="text-white">{selectedTicket.contactName}</strong> (
                  {selectedTicket.contactEmail}
                  {selectedTicket.contactPhone ? ` • ${selectedTicket.contactPhone}` : ""})
                </p>
                {selectedTicket.bookingRef && (
                  <p>
                    Booking Ref:{" "}
                    <strong className="text-gold-300 font-mono">{selectedTicket.bookingRef}</strong>
                  </p>
                )}
                {selectedTicket.pageUrl && <p>Page URL: {selectedTicket.pageUrl}</p>}
                {selectedTicket.screenshotUrl && (
                  <a
                    href={selectedTicket.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-gold-300 hover:underline"
                  >
                    <span>View Screenshot</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-gray-300 font-bold mb-1">Status</label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-white"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-300 font-bold mb-1">Priority</label>
                <select
                  value={modalPriority}
                  onChange={(e) => setModalPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-gray-300 font-bold mb-1">
                Admin Reply (Visible to Customer)
              </label>
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful response..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 rounded-xl border border-brand-800 text-xs text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveTicket}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 text-brand-950 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? "Saving..." : "Save & Reply"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
