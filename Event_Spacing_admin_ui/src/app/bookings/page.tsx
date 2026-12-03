"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  CalendarCheck,
  Search,
  RefreshCw,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Gift,
  Wallet,
  X,
  Users,
  Building2,
  Loader2,
  ExternalLink,
  ShieldCheck,
  FileText,
  Save,
} from "lucide-react";
import { api } from "@/lib/api";

interface BookingFreebie {
  freebieId?: string;
  title: string;
  description?: string;
  category?: string;
  estimatedValue?: number;
}

interface AdminBookingItem {
  id: string;
  bookingRef: string;
  bookingType: "venue" | "service";
  bookingSource: "online" | "walk_in";
  cartGroupId?: string;
  venueName: string;
  venueCoverImage?: string;
  selectedSpaceName?: string;
  packageTitle: string;
  serviceCategory?: string;
  locality: string;
  city: string;
  eventCategory: string;
  eventDate: string;
  timeSlot: string;
  guestCount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests?: string;
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  walletCreditsUsed?: number;
  securityDeposit?: number;
  status: string;
  paymentStatus: string;
  paymentGateway: string;
  utrNumber?: string;
  paymentProofUrl?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentDetails?: {
    transactionId?: string;
    paymentMethod?: string;
    paidAt?: string;
    invoiceNumber?: string;
  };
  cancellationPolicy?: {
    refundableUntilDate?: string;
    refundPercentage?: number;
    termsSummary?: string;
  };
  approvedAt?: string;
  approvedBy?: string;
  adminApprovalNotes?: string;
  includedFreebies?: BookingFreebie[];
  createdAt: string;
  updatedAt?: string;
}

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "confirmed", label: "Confirmed" },
  { key: "pending_approval", label: "Pending Approval" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Rejected" },
];

const STATUS_BADGE: Record<string, string> = {
  confirmed: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  completed: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  pending_approval: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  pending: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  cancelled: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  rejected: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  refunded: "bg-purple-500/20 text-purple-300 border-purple-500/30",
};

export default function AdminAllBookingsPage() {
  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    confirmed: 0,
    pendingApproval: 0,
    completed: 0,
    cancelled: 0,
    totalBookingValue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingItem | null>(null);
  const [modalStatus, setModalStatus] = useState<string>("");
  const [modalNotes, setModalNotes] = useState<string>("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const openBookingModal = (booking: AdminBookingItem) => {
    setSelectedBooking(booking);
    setModalStatus(booking.status);
    setModalNotes(booking.adminApprovalNotes || "");
  };

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: any = await api.admin.getBookings();
      if (res?.success) {
        setBookings(res.data || []);
        if (res.summary) setSummary(res.summary);
      }
    } catch (err) {
      console.error("Failed to load bookings:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (typeFilter !== "all" && b.bookingType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          b.bookingRef,
          b.venueName,
          b.customerName,
          b.customerEmail,
          b.customerPhone,
          b.city,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, typeFilter, searchQuery]);

  const handleStatusChange = async (id: string, nextStatus: string, notes?: string) => {
    setUpdatingId(id);
    try {
      const res: any = await api.admin.updateBookingStatus(id, {
        status: nextStatus,
        ...(typeof notes === "string" ? { adminApprovalNotes: notes } : {}),
      });
      if (res?.success) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: nextStatus,
                  ...(typeof notes === "string" ? { adminApprovalNotes: notes } : {}),
                }
              : b
          )
        );
        if (selectedBooking?.id === id) {
          setSelectedBooking((prev) =>
            prev
              ? {
                  ...prev,
                  status: nextStatus,
                  ...(typeof notes === "string" ? { adminApprovalNotes: notes } : {}),
                }
              : null
          );
        }
        fetchBookings();
      }
    } catch (err) {
      console.error("Failed to update booking status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Booking Ref",
      "Type",
      "Venue / Service",
      "Customer",
      "Phone",
      "Email",
      "Event Date",
      "Time Slot",
      "Guests",
      "Total Amount",
      "Advance Paid",
      "Wallet Credits Used",
      "Status",
      "Gateway",
      "Created At",
    ];
    const rows = filteredBookings.map((b) => [
      b.bookingRef,
      b.bookingType,
      `"${(b.venueName || "").replace(/"/g, '""')}"`,
      `"${(b.customerName || "").replace(/"/g, '""')}"`,
      b.customerPhone,
      b.customerEmail,
      b.eventDate,
      `"${b.timeSlot || ""}"`,
      b.guestCount,
      b.totalAmount,
      b.advancePaid,
      b.walletCreditsUsed || 0,
      b.status,
      b.paymentGateway,
      b.createdAt ? `"${new Date(b.createdAt).toLocaleString("en-IN")}"` : "",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eventspacing-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-gold-400 tracking-wider">
            Reservations &amp; Fulfillment
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
            All Platform Bookings (Live)
          </h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Audit every venue and marketplace service booking, payment status, wallet redemptions, and Event Spacing freebies.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchBookings}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs font-semibold text-gray-200 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs font-semibold text-gold-300 hover:bg-brand-900 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60 space-y-1">
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold uppercase">
            <span>Total Bookings</span>
            <CalendarCheck className="w-4 h-4 text-gold-400" />
          </div>
          <div className="font-serif text-3xl font-extrabold text-white">{summary.total}</div>
          <span className="text-[11px] text-gray-400">
            ₹{summary.totalBookingValue.toLocaleString("en-IN")} total value
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-bold uppercase">
            <span>Confirmed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-serif text-3xl font-extrabold text-white">{summary.confirmed}</div>
          <span className="text-[11px] text-gray-400">Active &amp; slot locked</span>
        </div>

        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60 space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-400 font-bold uppercase">
            <span>Pending Approval</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-serif text-3xl font-extrabold text-white">
            {summary.pendingApproval}
          </div>
          <span className="text-[11px] text-gray-400">Awaiting UPI verification</span>
        </div>

        <div className="p-5 rounded-2xl bg-[#14061d] border border-brand-900/60 space-y-1">
          <div className="flex items-center justify-between text-xs text-rose-400 font-bold uppercase">
            <span>Cancelled / Rejected</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="font-serif text-3xl font-extrabold text-white">{summary.cancelled}</div>
          <span className="text-[11px] text-gray-400">{summary.completed} completed</span>
        </div>
      </div>

      {/* 3. Filters & Search */}
      <div className="p-4 rounded-2xl bg-[#14061d] border border-brand-900/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                statusFilter === f.key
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
              placeholder="Search ref, venue, customer..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-brand-950 border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
          >
            <option value="all">All Types</option>
            <option value="venue">Venue Bookings</option>
            <option value="service">Marketplace Services</option>
          </select>
        </div>
      </div>

      {/* 4. Bookings Table */}
      <div className="bg-[#14061d] rounded-3xl border border-brand-900/60 shadow-soft overflow-x-auto">
        {isLoading ? (
          <div className="py-16 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-gold-400" />
            <span>Loading platform bookings...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-xs">
            No bookings match your current filter.
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-brand-900/60 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-brand-950/40">
                <th className="py-3.5 px-4">Booking Ref</th>
                <th className="py-3.5 px-4">Venue / Service</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Event Slot</th>
                <th className="py-3.5 px-4">Financials</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-900/40 text-xs">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-brand-950/40 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-mono font-bold text-gold-300 block">{b.bookingRef}</span>
                    <span className="text-[10px] text-gray-400 uppercase block">{b.bookingType}</span>
                    {b.createdAt && (
                      <span className="text-[10px] text-gray-500 block mt-0.5">
                        Booked:{" "}
                        {new Date(b.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-bold text-white block">{b.venueName}</span>
                    <span className="text-[11px] text-gray-400 block">
                      {b.packageTitle} • {b.city}
                    </span>
                    {Array.isArray(b.includedFreebies) && b.includedFreebies.length > 0 && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                        <Gift className="w-3 h-3" />
                        {b.includedFreebies.length} Freebie(s)
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-white block">{b.customerName}</span>
                    <span className="text-[11px] text-gray-400 block">{b.customerPhone}</span>
                    <span className="text-[10px] text-gray-500 block">{b.customerEmail}</span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-gray-200 block">{b.eventDate}</span>
                    <span className="text-[11px] text-gray-400 block">{b.timeSlot}</span>
                    <span className="text-[10px] text-gray-500 inline-flex items-center gap-1">
                      <Users className="w-3 h-3" /> {b.guestCount} guests
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-bold text-white block">
                      Total: ₹{(b.totalAmount || 0).toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] text-emerald-400 block">
                      Adv: ₹{(b.advancePaid || 0).toLocaleString("en-IN")}
                    </span>
                    {(b.walletCreditsUsed || 0) > 0 && (
                      <span className="text-[10px] text-gold-300 inline-flex items-center gap-1">
                        <Wallet className="w-3 h-3" />
                        Wallet: -₹{b.walletCreditsUsed?.toLocaleString("en-IN")}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <select
                      value={b.status}
                      disabled={updatingId === b.id}
                      onChange={(e) => handleStatusChange(b.id, e.target.value)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none ${
                        STATUS_BADGE[b.status] || "bg-gray-800 text-gray-300 border-gray-700"
                      }`}
                    >
                      <option value="pending_approval" className="bg-[#14061d] text-white">
                        Pending Approval
                      </option>
                      <option value="confirmed" className="bg-[#14061d] text-white">
                        Confirmed
                      </option>
                      <option value="completed" className="bg-[#14061d] text-white">
                        Completed
                      </option>
                      <option value="cancelled" className="bg-[#14061d] text-white">
                        Cancelled
                      </option>
                      <option value="rejected" className="bg-[#14061d] text-white">
                        Rejected
                      </option>
                      <option value="refunded" className="bg-[#14061d] text-white">
                        Refunded
                      </option>
                    </select>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openBookingModal(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-gold-400" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 5. Detailed Booking Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-3xl w-full bg-[#14061d] rounded-3xl p-6 border border-brand-800 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            {/* Modal Header with Cover Thumbnail */}
            <div className="flex items-start justify-between gap-4 border-b border-brand-900/60 pb-4">
              <div className="flex items-start gap-4">
                {selectedBooking.venueCoverImage ? (
                  <img
                    src={selectedBooking.venueCoverImage}
                    alt={selectedBooking.venueName}
                    className="w-16 h-16 rounded-2xl object-cover border border-brand-800 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-brand-900/60 border border-brand-800 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6 text-gold-400" />
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-gold-400">
                      {selectedBooking.bookingRef}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-brand-900 text-gray-200 text-[10px] font-bold uppercase">
                      {selectedBooking.bookingType}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-brand-950 border border-brand-800 text-gray-300 text-[10px] font-semibold uppercase">
                      {selectedBooking.bookingSource === "walk_in" ? "Walk-In" : "Online"}
                    </span>
                    {selectedBooking.cartGroupId && (
                      <span className="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 text-[10px] font-mono">
                        {selectedBooking.cartGroupId}
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif text-xl font-bold text-white">
                    {selectedBooking.venueName}
                  </h2>
                  <p className="text-xs text-gray-400">
                    {selectedBooking.packageTitle}
                    {selectedBooking.selectedSpaceName ? ` • ${selectedBooking.selectedSpaceName}` : ""}
                    {selectedBooking.serviceCategory ? ` • ${selectedBooking.serviceCategory}` : ""}
                    {" • "}
                    {selectedBooking.locality}, {selectedBooking.city}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Created: {new Date(selectedBooking.createdAt).toLocaleString("en-IN")}
                    {selectedBooking.updatedAt
                      ? ` • Updated: ${new Date(selectedBooking.updatedAt).toLocaleString("en-IN")}`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Event Schedule */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-gold-400 block">
                  Customer Information
                </span>
                <p className="font-bold text-white text-sm">{selectedBooking.customerName}</p>
                <p className="text-gray-300">Phone: {selectedBooking.customerPhone}</p>
                <p className="text-gray-400">Email: {selectedBooking.customerEmail}</p>
                {selectedBooking.specialRequests && (
                  <p className="text-[11px] text-amber-200/90 pt-1.5 border-t border-brand-900/60">
                    Note: {selectedBooking.specialRequests}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-gold-400 block">
                  Event &amp; Space Schedule
                </span>
                <p className="font-bold text-white text-sm">{selectedBooking.eventDate}</p>
                <p className="text-gray-300">{selectedBooking.timeSlot}</p>
                <p className="text-gray-400">
                  Category: <strong className="text-gray-200">{selectedBooking.eventCategory}</strong>
                </p>
                <p className="text-gray-400">
                  Guests: <strong className="text-gray-200">{selectedBooking.guestCount}</strong>
                </p>
              </div>
            </div>

            {/* Full Financial & Payment Audit */}
            <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-gold-400">
                  Financial &amp; Payment Audit
                </span>
                <span className="px-2 py-0.5 rounded-full bg-brand-900 text-gray-200 text-[10px] font-bold uppercase">
                  Payment: {selectedBooking.paymentStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <span className="text-gray-400 block">Total Valuation</span>
                  <span className="font-bold text-white text-sm">
                    ₹{(selectedBooking.totalAmount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Advance Paid</span>
                  <span className="font-bold text-emerald-400 text-sm">
                    ₹{(selectedBooking.advancePaid || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Balance Due</span>
                  <span className="font-bold text-white text-sm">
                    ₹{(selectedBooking.balanceDue || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Wallet Credits</span>
                  <span className="font-bold text-gold-300 text-sm">
                    ₹{(selectedBooking.walletCreditsUsed || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Security Deposit</span>
                  <span className="font-bold text-gray-200 text-sm">
                    ₹{(selectedBooking.securityDeposit || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-brand-900/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-400">
                <div>
                  Gateway: <strong className="text-gray-200">{selectedBooking.paymentGateway}</strong>
                  {selectedBooking.paymentDetails?.paymentMethod
                    ? ` (${selectedBooking.paymentDetails.paymentMethod})`
                    : ""}
                </div>
                <div>
                  Invoice:{" "}
                  <strong className="text-gray-200 font-mono">
                    {selectedBooking.paymentDetails?.invoiceNumber || "—"}
                  </strong>
                </div>
                <div>
                  Txn / UTR Ref:{" "}
                  <strong className="text-gray-200 font-mono">
                    {selectedBooking.utrNumber ||
                      selectedBooking.razorpayPaymentId ||
                      selectedBooking.paymentDetails?.transactionId ||
                      "—"}
                  </strong>
                </div>
                <div>
                  {selectedBooking.paymentProofUrl ? (
                    <a
                      href={selectedBooking.paymentProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-gold-300 hover:underline font-semibold"
                    >
                      <span>View Payment Proof Screenshot</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span>
                      Paid At:{" "}
                      {selectedBooking.paymentDetails?.paidAt
                        ? new Date(selectedBooking.paymentDetails.paidAt).toLocaleString("en-IN")
                        : "—"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dedicated Event Spacing Freebies Details Card */}
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <Gift className="w-4 h-4" />
                  <span>
                    Event Spacing Freebies ({selectedBooking.includedFreebies?.length || 0} Selected)
                  </span>
                </div>
                {Array.isArray(selectedBooking.includedFreebies) &&
                  selectedBooking.includedFreebies.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                      Total Complimentary Value: ₹
                      {selectedBooking.includedFreebies
                        .reduce((sum, f) => sum + (f.estimatedValue || 0), 0)
                        .toLocaleString("en-IN")}
                    </span>
                  )}
              </div>

              {!selectedBooking.includedFreebies || selectedBooking.includedFreebies.length === 0 ? (
                <p className="text-[11px] text-gray-400">
                  No complimentary freebies were selected for this booking.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedBooking.includedFreebies.map((f, idx) => (
                    <div
                      key={f.freebieId || idx}
                      className="bg-brand-950/70 p-3 rounded-xl border border-emerald-500/20 flex items-start justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-white">{f.title}</span>
                          {f.category && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                              {f.category}
                            </span>
                          )}
                        </div>
                        {f.description && (
                          <p className="text-[11px] text-gray-400">{f.description}</p>
                        )}
                        {f.freebieId && (
                          <span className="text-[10px] text-gray-500 font-mono block">
                            ID: {f.freebieId}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        {(f.estimatedValue || 0) > 0 && (
                          <span className="text-[10px] text-gray-400 line-through block">
                            ₹{f.estimatedValue?.toLocaleString("en-IN")}
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-emerald-300 uppercase">
                          FREE
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cancellation Policy & Admin Governance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-gold-400 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  Cancellation Policy
                </span>
                <p className="text-gray-200 font-semibold">
                  {selectedBooking.cancellationPolicy?.refundPercentage ?? 85}% refund{" "}
                  ({selectedBooking.cancellationPolicy?.refundableUntilDate || "14 days prior"})
                </p>
                <p className="text-[11px] text-gray-400">
                  {selectedBooking.cancellationPolicy?.termsSummary ||
                    "Standard Event Spacing cancellation policy applies."}
                </p>
                {selectedBooking.approvedBy && (
                  <p className="text-[10px] text-emerald-300 pt-1.5 border-t border-brand-900/60 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Approved by {selectedBooking.approvedBy}
                    {selectedBooking.approvedAt
                      ? ` on ${new Date(selectedBooking.approvedAt).toLocaleDateString("en-IN")}`
                      : ""}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-brand-950/60 border border-brand-900 space-y-2.5">
                <span className="text-[10px] font-bold uppercase text-gold-400 block">
                  Admin Status &amp; Notes
                </span>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14061d] border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
                >
                  <option value="pending_approval">Pending Approval</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rejected">Rejected</option>
                  <option value="refunded">Refunded</option>
                </select>
                <textarea
                  rows={2}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Add internal verification or fulfillment notes..."
                  className="w-full px-3 py-2 rounded-xl bg-[#14061d] border border-brand-800 text-xs text-white focus:outline-none focus:border-gold-500"
                />
                <button
                  type="button"
                  disabled={updatingId === selectedBooking.id}
                  onClick={() =>
                    handleStatusChange(selectedBooking.id, modalStatus, modalNotes)
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 text-brand-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {updatingId === selectedBooking.id ? "Saving..." : "Save Booking Update"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
