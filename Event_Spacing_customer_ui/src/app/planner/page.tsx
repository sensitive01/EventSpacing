"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Check,
  QrCode,
  Download,
  Send,
  Users,
  CheckSquare,
  Square,
  Sparkles,
  Lock,
  Unlock,
  Loader2,
  CreditCard,
  Share2,
  ArrowRight,
  X,
  BellRing,
  PackageCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { FinanceSplitTab } from "@/components/planner/FinanceSplitTab";
import { SafetyContactsTab } from "@/components/planner/SafetyContactsTab";

interface ProgramItem {
  id: string;
  date?: string;
  time: string;
  title: string;
  locationZone?: string;
  notes?: string;
  isCompleted: boolean;
  sortOrder: number;
}

interface GuestRecipient {
  name: string;
  phone?: string;
  email?: string;
}

interface GuestGroup {
  id: string;
  groupName: string;
  groupShareCode: string;
  selectedProgramIds: string[];
  guests: GuestRecipient[];
}

interface ProcurementItem {
  id: string;
  itemName: string;
  itemType: "item" | "service";
  quantity?: string;
  deadlineDate?: string;
  deadlineTime?: string;
  reminderEnabled: boolean;
  isProcured: boolean;
  procuredAt?: string | null;
  notes?: string;
}

interface FunctionPlan {
  id: string;
  bookingId: string;
  shareCode: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  venueAddress?: string;
  hostName?: string;
  hostPhone?: string;
  isPublic: boolean;
  programs: ProgramItem[];
  guestGroups: GuestGroup[];
  procurementItems?: ProcurementItem[];
  safetyContacts?: any[];
  dispatchPayment: {
    status: "unpaid" | "paid";
    amountPaid: number;
    paymentMethod?: string;
    transactionRef?: string;
    paidAt?: string | null;
  };
  dispatchLogs: Array<{
    id?: string;
    groupName: string;
    channel: string;
    recipientCount: number;
    sentAt: string;
  }>;
}

const TIME_PRESETS = [
  "07:00 AM",
  "08:00 AM",
  "09:00 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
  "08:00 PM",
  "09:00 PM",
  "10:00 PM",
];

function format24To12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

const STARTER_TEMPLATES: Record<string, Array<{ time: string; title: string; locationZone: string; notes: string }>> = {
  Wedding: [
    { time: "08:00 AM", title: "Welcome Breakfast & Baraat", locationZone: "Main Entrance", notes: "Traditional attire" },
    { time: "10:30 AM", title: "Muhurtham / Ceremony", locationZone: "Main Mandapam", notes: "Auspicious ceremony" },
    { time: "01:00 PM", title: "Wedding Feast (Lunch)", locationZone: "Dining Hall", notes: "Banana leaf / buffet" },
    { time: "07:00 PM", title: "Evening Reception & DJ", locationZone: "Grand Lawn", notes: "Cocktail & dinner" },
  ],
  Birthday: [
    { time: "05:00 PM", title: "Guests Arrival & Welcome Drinks", locationZone: "Lobby", notes: "" },
    { time: "06:00 PM", title: "Games & Magic Show", locationZone: "Party Zone", notes: "Kids & family" },
    { time: "07:30 PM", title: "Cake Cutting Ceremony", locationZone: "Main Stage", notes: "" },
    { time: "08:15 PM", title: "Dinner Buffet", locationZone: "Dining Area", notes: "" },
  ],
  Corporate: [
    { time: "09:30 AM", title: "Registration & Morning Coffee", locationZone: "Foyer", notes: "Badge pickup" },
    { time: "10:15 AM", title: "Keynote & Leadership Address", locationZone: "Main Auditorium", notes: "" },
    { time: "01:00 PM", title: "Networking Lunch", locationZone: "Banquet Dining", notes: "" },
    { time: "04:00 PM", title: "Awards & Closing Tea", locationZone: "Main Auditorium", notes: "" },
  ],
};

function PlannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingIdParam = searchParams.get("bookingId") || "";

  const [isLoading, setIsLoading] = useState(true);
  const [bookings, setBookings] = useState<any[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string>("");
  const [plan, setPlan] = useState<FunctionPlan | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [activeTab, setActiveTab] = useState<
    "programs" | "guests" | "procurement" | "finance" | "safety"
  >("programs");

  // Procurement Checklist & Reminders (#15 & #16)
  const [procName, setProcName] = useState("");
  const [procType, setProcType] = useState<"item" | "service">("item");
  const [procQty, setProcQty] = useState("");
  const [procDeadlineDate, setProcDeadlineDate] = useState("");
  const [procDeadlineTime, setProcDeadlineTime] = useState("");
  const [procReminder, setProcReminder] = useState(true);
  const [procNotes, setProcNotes] = useState("");
  const [procFilter, setProcFilter] = useState<"all" | "unprocured" | "procured" | "due">("all");

  // New program item form
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newZone, setNewZone] = useState("");
  const [newNotes, setNewNotes] = useState("");

  // Share QR
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);

  // Guest Group builder (#12)
  const [groupName, setGroupName] = useState("");
  const [groupProgramIds, setGroupProgramIds] = useState<string[]>([]);
  const [groupGuests, setGroupGuests] = useState<GuestRecipient[]>([]);
  const [guestNameInput, setGuestNameInput] = useState("");
  const [guestPhoneInput, setGuestPhoneInput] = useState("");
  const [guestEmailInput, setGuestEmailInput] = useState("");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState<GuestGroup | null>(null);
  const [isDeletingGroup, setIsDeletingGroup] = useState(false);
  const [groupQrUrls, setGroupQrUrls] = useState<Record<string, string>>({});

  // Dispatch payment & send (#12)
  const [selectedDispatchGroupIds, setSelectedDispatchGroupIds] = useState<string[]>([]);
  const [dispatchChannel, setDispatchChannel] = useState<"whatsapp" | "email" | "sms">("whatsapp");
  const [paymentMethod, setPaymentMethod] = useState<string>("upi");
  const [isPaying, setIsPaying] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const shareBaseUrl =
    typeof window !== "undefined" ? `${window.location.origin}/planner/share` : "/planner/share";

  const loadPlanForBooking = useCallback(async (booking: any) => {
    const bId = booking.id || booking._id;
    setSelectedBookingId(bId);
    setErrorMsg("");
    try {
      const existingRes = await api.functionPlans.getMyPlans(bId);
      const list = Array.isArray(existingRes?.data) ? existingRes.data : [];
      if (list.length > 0) {
        setPlan(list[0]);
        api.functionPlans.checkProcurementReminders(list[0].id).catch(() => {});
      } else {
        const createdRes = await api.functionPlans.create({
          bookingId: bId,
          eventTitle: `${booking.eventCategory || "Event"} at ${booking.venueName}`,
          eventDate: booking.eventDate || "",
          venueName: booking.venueName || "",
          venueAddress: [booking.locality, booking.city].filter(Boolean).join(", "),
          hostName: booking.customerName || "",
          hostPhone: booking.customerPhone || "",
          programs: [],
        });
        setPlan(createdRes?.data || null);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not load function plan for this booking.");
      setPlan(null);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("es_auth_token") : null;
      if (!token) {
        router.replace("/signin?redirect=/planner");
        return;
      }

      setIsLoading(true);
      try {
        const res = await api.bookings.getMyBookings();
        const all = Array.isArray(res?.data) ? res.data : [];
        const eligible = all.filter((b: any) =>
          ["confirmed", "completed"].includes(String(b.status || "").toLowerCase())
        );
        setBookings(eligible);

        if (eligible.length > 0) {
          const matched =
            eligible.find((b: any) => (b.id || b._id) === bookingIdParam) || eligible[0];
          await loadPlanForBooking(matched);
        }
      } catch (err: any) {
        if (err?.status === 401) {
          router.replace("/signin?redirect=/planner");
          return;
        }
        setErrorMsg("Could not load your bookings.");
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [bookingIdParam, loadPlanForBooking, router]);

  // Generate QR code whenever shareCode changes
  useEffect(() => {
    if (!plan?.shareCode) return;
    const url = `${shareBaseUrl}/${plan.shareCode}`;
    QRCode.toDataURL(url, { width: 240, margin: 2 }).then(setQrDataUrl).catch(() => {});

    // Generate group QR codes
    (plan.guestGroups || []).forEach((g) => {
      const groupUrl = `${url}?group=${g.groupShareCode}`;
      QRCode.toDataURL(groupUrl, { width: 180, margin: 1 })
        .then((dataUrl) => {
          setGroupQrUrls((prev) => ({ ...prev, [g.id]: dataUrl }));
        })
        .catch(() => {});
    });
  }, [plan?.shareCode, plan?.guestGroups, shareBaseUrl]);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3000);
  };

  const persistPlanUpdate = async (updatedFields: Partial<FunctionPlan>) => {
    if (!plan) return;
    setIsSaving(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.update(plan.id, updatedFields);
      if (res?.data) {
        setPlan(res.data);
        showNotice("Changes saved.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan || !newTitle.trim()) return;
    const formattedTime = newTime.trim()
      ? newTime.includes(":") && !newTime.includes("M")
        ? format24To12Hour(newTime.trim())
        : newTime.trim()
      : "";
    const nextPrograms = [
      ...plan.programs,
      {
        id: "",
        date: newDate.trim() || plan.eventDate || "",
        time: formattedTime,
        title: newTitle.trim(),
        locationZone: newZone.trim(),
        notes: newNotes.trim(),
        isCompleted: false,
        sortOrder: plan.programs.length,
      },
    ];
    setNewTime("");
    setNewTitle("");
    setNewZone("");
    setNewNotes("");
    setIsProgramModalOpen(false);
    await persistPlanUpdate({ programs: nextPrograms });
  };

  const handleApplyTemplate = async (templateName: string) => {
    if (!plan) return;
    const items = STARTER_TEMPLATES[templateName] || [];
    const nextPrograms = [
      ...plan.programs,
      ...items.map((item, idx) => ({
        id: "",
        date: plan.eventDate || "",
        time: item.time,
        title: item.title,
        locationZone: item.locationZone,
        notes: item.notes,
        isCompleted: false,
        sortOrder: plan.programs.length + idx,
      })),
    ];
    await persistPlanUpdate({ programs: nextPrograms });
  };

  const handleToggleProgram = async (programId: string) => {
    if (!plan) return;
    try {
      const res = await api.functionPlans.toggleProgram(plan.id, programId);
      if (res?.data) setPlan(res.data);
    } catch {
      setErrorMsg("Could not update checkbox.");
    }
  };

  const handleMoveProgram = async (index: number, direction: -1 | 1) => {
    if (!plan) return;
    const target = index + direction;
    if (target < 0 || target >= plan.programs.length) return;
    const copy = [...plan.programs];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((item, idx) => ({ ...item, sortOrder: idx }));
    await persistPlanUpdate({ programs: reordered });
  };

  const handleDeleteProgram = async (programId: string) => {
    if (!plan) return;
    const remaining = plan.programs
      .filter((p) => p.id !== programId)
      .map((p, idx) => ({ ...p, sortOrder: idx }));
    await persistPlanUpdate({ programs: remaining });
  };

  const handleCopyShareLink = (code: string, groupCode?: string) => {
    const url = groupCode ? `${shareBaseUrl}/${code}?group=${groupCode}` : `${shareBaseUrl}/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    showNotice("Share link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadQr = (dataUrl: string, filename: string) => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  // Guest Group handlers (#12)
  const handleAddGuestToDraft = () => {
    if (!guestNameInput.trim()) return;
    setGroupGuests((prev) => [
      ...prev,
      {
        name: guestNameInput.trim(),
        phone: guestPhoneInput.trim(),
        email: guestEmailInput.trim(),
      },
    ]);
    setGuestNameInput("");
    setGuestPhoneInput("");
    setGuestEmailInput("");
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan || !groupName.trim()) {
      setErrorMsg("Please enter a guest group name.");
      return;
    }
    setIsSaving(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.saveGroup(plan.id, {
        groupId: editingGroupId || undefined,
        groupName: groupName.trim(),
        selectedProgramIds: groupProgramIds,
        guests: groupGuests,
      });
      if (res?.data) {
        setPlan(res.data);
        setGroupName("");
        setGroupProgramIds([]);
        setGroupGuests([]);
        setEditingGroupId(null);
        setIsGroupModalOpen(false);
        showNotice("Guest group saved!");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save guest group.");
    } finally {
      setIsSaving(false);
    }
  };

  const openCreateGroupModal = () => {
    setEditingGroupId(null);
    setGroupName("");
    setGroupProgramIds([]);
    setGroupGuests([]);
    setGuestNameInput("");
    setGuestPhoneInput("");
    setGuestEmailInput("");
    setIsGroupModalOpen(true);
  };

  const handleEditGroup = (group: GuestGroup) => {
    setEditingGroupId(group.id);
    setGroupName(group.groupName);
    setGroupProgramIds(group.selectedProgramIds || []);
    setGroupGuests(group.guests || []);
    setGuestNameInput("");
    setGuestPhoneInput("");
    setGuestEmailInput("");
    setIsGroupModalOpen(true);
  };

  const handleConfirmDeleteGroup = async () => {
    if (!plan || !deletingGroup) return;
    setIsDeletingGroup(true);
    try {
      const res = await api.functionPlans.deleteGroup(plan.id, deletingGroup.id);
      if (res?.data) {
        setPlan(res.data);
        setSelectedDispatchGroupIds((prev) =>
          prev.filter((id) => id !== deletingGroup.id)
        );
        setDeletingGroup(null);
        showNotice("Guest group removed.");
      }
    } catch {
      setErrorMsg("Failed to delete guest group.");
    } finally {
      setIsDeletingGroup(false);
    }
  };

  const handlePayDispatch = async () => {
    if (!plan) return;
    setIsPaying(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.payDispatch(plan.id, {
        amount: 199,
        paymentMethod,
      });
      if (res?.data) {
        setPlan(res.data);
        showNotice("Owner payment completed! You can now send schedules to guest groups.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Payment failed.");
    } finally {
      setIsPaying(false);
    }
  };

  const handleSendToSelectedGroups = async () => {
    if (!plan || selectedDispatchGroupIds.length === 0) {
      setErrorMsg("Select at least one guest group to send.");
      return;
    }
    setIsSending(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.sendToGuests(plan.id, {
        guestGroupIds: selectedDispatchGroupIds,
        channel: dispatchChannel,
      });
      if (res?.data) {
        setPlan(res.data);
        showNotice(res?.message || "Schedules sent to selected guest groups!");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to send schedules.");
    } finally {
      setIsSending(false);
    }
  };

  // Procurement Checklist & Reminders (#15 & #16)
  const handleAddProcurement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan || !procName.trim()) return;
    setIsSaving(true);
    setErrorMsg("");
    try {
      const res = await api.functionPlans.addProcurementItem(plan.id, {
        itemName: procName.trim(),
        itemType: procType,
        quantity: procQty.trim(),
        deadlineDate: procDeadlineDate.trim(),
        deadlineTime: procDeadlineTime.trim(),
        reminderEnabled: procReminder,
        notes: procNotes.trim(),
      });
      if (res?.data) {
        setPlan(res.data);
        setProcName("");
        setProcQty("");
        setProcDeadlineDate("");
        setProcDeadlineTime("");
        setProcNotes("");
        showNotice("Procurement item added!");
        api.functionPlans.checkProcurementReminders(plan.id).catch(() => {});
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to add procurement item.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleProcurement = async (itemId: string) => {
    if (!plan) return;
    try {
      const res = await api.functionPlans.toggleProcurementItem(plan.id, itemId);
      if (res?.data) setPlan(res.data);
    } catch {
      setErrorMsg("Could not update procurement status.");
    }
  };

  const handleDeleteProcurement = async (itemId: string) => {
    if (!plan) return;
    try {
      const res = await api.functionPlans.deleteProcurementItem(plan.id, itemId);
      if (res?.data) {
        setPlan(res.data);
        showNotice("Procurement item removed.");
      }
    } catch {
      setErrorMsg("Could not delete procurement item.");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#fbf9fc] flex items-center justify-center py-20">
        <div className="flex items-center gap-2 text-brand-900 font-semibold text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading your Function Planner...</span>
        </div>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="min-h-screen bg-[#fbf9fc] py-16 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-4 shadow-soft">
          <div className="w-14 h-14 rounded-2xl bg-brand-100 text-brand-800 flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-brand-950">
            Function Planner Unlocks After Booking
          </h1>
          <p className="text-sm text-gray-600">
            Once your venue booking is <strong>confirmed or completed</strong>, you can create an itemized event program, generate a shareable link &amp; QR code, and send tailored schedules to guest groups.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/venues"
              className="px-5 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>Explore Venues</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/my-bookings"
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold"
            >
              View My Bookings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const completedCount = plan ? plan.programs.filter((p) => p.isCompleted).length : 0;
  const totalPrograms = plan ? plan.programs.length : 0;
  const fullShareUrl = plan ? `${shareBaseUrl}/${plan.shareCode}` : "";

  return (
    <div className="min-h-screen bg-[#fbf9fc] pb-20">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#23062e] via-[#380c48] to-[#1a0522] text-white py-10 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-300 text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>EVENT FUNCTION PLANNER</span>
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold">
              Program Your Event &amp; Share with Guests
            </h1>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Build an itemized checklist of functions, share via Link &amp; QR, and send tailored schedules to guest groups.
            </p>
          </div>

          {/* Booking Selector */}
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/15 min-w-[260px]">
            <label className="block text-[10px] uppercase tracking-wider text-gold-300 font-bold mb-1">
              Confirmed / Completed Booking
            </label>
            <select
              value={selectedBookingId}
              onChange={(e) => {
                const found = bookings.find((b) => (b.id || b._id) === e.target.value);
                if (found) loadPlanForBooking(found);
              }}
              className="w-full text-xs bg-white text-gray-900 rounded-xl px-3 py-2 font-semibold focus:outline-none"
            >
              {bookings.map((b) => {
                const id = b.id || b._id;
                return (
                  <option key={id} value={id}>
                    {b.venueName} • {b.eventDate} ({b.status})
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-gray-200 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("programs")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "programs"
                ? "bg-brand-800 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            1. Itemized Programs &amp; QR Share ({totalPrograms})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("guests")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "guests"
                ? "bg-brand-800 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            2. Guest Groups, Payment &amp; Send ({plan?.guestGroups?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("procurement")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "procurement"
                ? "bg-brand-800 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            3. Procurement &amp; Reminders ({plan?.procurementItems?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("finance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "finance"
                ? "bg-brand-800 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            4. Finance &amp; Split
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("safety")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "safety"
                ? "bg-brand-800 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            5. Safety Contacts
          </button>
        </div>

        {plan && activeTab === "programs" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Event Details + Itemized Checkbox List */}
            <div className="lg:col-span-8 space-y-6">
              {/* Event Header Info */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-bold text-brand-950">Event Details</h2>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      persistPlanUpdate({
                        eventTitle: plan.eventTitle,
                        eventDate: plan.eventDate,
                        venueName: plan.venueName,
                        venueAddress: plan.venueAddress,
                        hostName: plan.hostName,
                        hostPhone: plan.hostPhone,
                        isPublic: plan.isPublic,
                      })
                    }
                    className="px-4 py-1.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold disabled:opacity-60"
                  >
                    {isSaving ? "Saving..." : "Save Details"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Event Title
                    </label>
                    <input
                      type="text"
                      value={plan.eventTitle}
                      onChange={(e) => setPlan({ ...plan, eventTitle: e.target.value })}
                      placeholder="Event Title"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Event Date
                    </label>
                    <input
                      type="date"
                      value={plan.eventDate}
                      onChange={(e) => setPlan({ ...plan, eventDate: e.target.value })}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Venue Name
                    </label>
                    <input
                      type="text"
                      value={plan.venueName}
                      onChange={(e) => setPlan({ ...plan, venueName: e.target.value })}
                      placeholder="Venue Name"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Venue Address
                    </label>
                    <input
                      type="text"
                      value={plan.venueAddress || ""}
                      onChange={(e) => setPlan({ ...plan, venueAddress: e.target.value })}
                      placeholder="Venue Address"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Host Name
                    </label>
                    <input
                      type="text"
                      value={plan.hostName || ""}
                      onChange={(e) => setPlan({ ...plan, hostName: e.target.value })}
                      placeholder="Host Name"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Host Phone
                    </label>
                    <input
                      type="text"
                      value={plan.hostPhone || ""}
                      onChange={(e) => setPlan({ ...plan, hostPhone: e.target.value })}
                      placeholder="Host Phone"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                </div>
              </div>

              {/* Itemized Event Programs Checkbox List */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-soft">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-serif text-lg font-bold text-brand-950">
                        Itemized Event Programs (Checkbox List)
                      </h2>
                      <p className="text-xs text-gray-500">
                        {completedCount} of {totalPrograms} programs completed
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsProgramModalOpen(true)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-xs shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Program</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Object.keys(STARTER_TEMPLATES).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl)}
                        className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-brand-900 text-[11px] font-semibold border border-purple-200"
                      >
                        + {tpl} Template
                      </button>
                    ))}
                  </div>
                </div>

                {/* Progress bar */}
                {totalPrograms > 0 && (
                  <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${Math.round((completedCount / totalPrograms) * 100)}%` }}
                    />
                  </div>
                )}

                {/* Program rows */}
                <div className="space-y-2">
                  {plan.programs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                      No program items yet. Add one below or load a starter template above.
                    </div>
                  ) : (
                    plan.programs.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition-all ${
                          item.isCompleted
                            ? "bg-emerald-50/50 border-emerald-200"
                            : "bg-white border-gray-200"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleProgram(item.id)}
                          className="mt-0.5 text-brand-800 shrink-0"
                          title="Toggle program completion"
                        >
                          {item.isCompleted ? (
                            <CheckSquare className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-400" />
                          )}
                        </button>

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
                          {item.notes && (
                            <p className="text-xs text-gray-500 mt-1">{item.notes}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveProgram(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveProgram(idx, 1)}
                            disabled={idx === plan.programs.length - 1}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProgram(item.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right: Share Link & QR Code */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-soft sticky top-24">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-brand-950 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-brand-700" />
                  <span>Share Link &amp; QR</span>
                </h3>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plan.isPublic}
                    onChange={(e) => persistPlanUpdate({ isPublic: e.target.checked })}
                    className="accent-brand-800"
                  />
                  <span>Public</span>
                </label>
              </div>

              {qrDataUrl && (
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col items-center gap-3">
                  <img src={qrDataUrl} alt="Event Program QR Code" className="w-44 h-44 rounded-lg" />
                  <button
                    type="button"
                    onClick={() => handleDownloadQr(qrDataUrl, `event-program-${plan.shareCode}.png`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-100 text-xs font-semibold text-gray-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download QR PNG</span>
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase">
                  Guest Share Link
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={fullShareUrl}
                    className="w-full text-[11px] px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-700"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(plan.shareCode)}
                    className="px-3 py-2 rounded-xl bg-brand-800 text-white text-xs font-bold shrink-0"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `You're invited to ${plan.eventTitle}! View our live event program here: ${fullShareUrl}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <Link
                    href={`/planner/share/${plan.shareCode}`}
                    target="_blank"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-800 text-xs font-bold"
                  >
                    <span>Preview</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Guest Groups, Selective Programs, Owner Payment & Send (#12) */}
        {plan && activeTab === "guests" && (
          <div className="space-y-6">
            {/* Owner Payment Card (#12) */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {plan.dispatchPayment?.status === "paid" ? (
                    <Unlock className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Lock className="w-5 h-5 text-amber-600" />
                  )}
                  <div>
                    <h3 className="font-serif text-base font-bold text-brand-950">
                      Guest Schedule Dispatch Pass (Event Owner Payment)
                    </h3>
                    <p className="text-xs text-gray-500">
                      {plan.dispatchPayment?.status === "paid"
                        ? `Unlocked (Paid ₹${plan.dispatchPayment.amountPaid} via ${plan.dispatchPayment.paymentMethod?.toUpperCase()})`
                        : "Pay ₹199 once to unlock sending tailored schedules to all guest groups."}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    plan.dispatchPayment?.status === "paid"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {plan.dispatchPayment?.status === "paid" ? "PAID & UNLOCKED" : "₹199 FEE DUE"}
                </span>
              </div>

              {plan.dispatchPayment?.status !== "paid" ? (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="upi">UPI / GPay / PhonePe</option>
                    <option value="card">Credit / Debit Card</option>
                    <option value="netbanking">NetBanking</option>
                  </select>
                  <button
                    type="button"
                    disabled={isPaying}
                    onClick={handlePayDispatch}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-brand-950 text-xs font-bold shadow-sm"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{isPaying ? "Processing..." : "Pay ₹199 & Unlock Sending"}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
                  <select
                    value={dispatchChannel}
                    onChange={(e) => setDispatchChannel(e.target.value as any)}
                    className="text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="whatsapp">Send via WhatsApp</option>
                    <option value="email">Send via Email</option>
                    <option value="sms">Send via SMS</option>
                  </select>
                  <button
                    type="button"
                    disabled={isSending || selectedDispatchGroupIds.length === 0}
                    onClick={handleSendToSelectedGroups}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isSending
                        ? "Sending..."
                        : `Send to ${selectedDispatchGroupIds.length} Selected Group(s)`}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Saved Guest Groups Header + Create Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-brand-950 flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand-700" />
                  <span>Guest Groups ({plan.guestGroups.length})</span>
                </h2>
                <p className="text-xs text-gray-500">
                  Create groups, choose which event programs each group receives, and share or send schedules.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateGroupModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create Guest Group</span>
              </button>
            </div>

            {/* Saved Guest Groups Grid */}
            {plan.guestGroups.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-3">
                <Users className="w-8 h-8 text-gray-400 mx-auto" />
                <p className="text-xs text-gray-500">
                  No guest groups created yet. Click <strong>Create Guest Group</strong> to add guests and choose which program items to send them.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plan.guestGroups.map((group) => {
                  const isSelected = selectedDispatchGroupIds.includes(group.id);
                  const groupQr = groupQrUrls[group.id];
                  return (
                    <div
                      key={group.id}
                      className="bg-white rounded-2xl border border-gray-200 p-4 shadow-soft flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              setSelectedDispatchGroupIds((prev) =>
                                isSelected
                                  ? prev.filter((id) => id !== group.id)
                                  : [...prev, group.id]
                              )
                            }
                            className="accent-brand-800"
                          />
                          <span className="font-serif text-base font-bold text-brand-950">
                            {group.groupName}
                          </span>
                        </label>
                        <div className="text-xs text-gray-600">
                          <strong>{group.guests.length}</strong> guests •{" "}
                          <strong>{group.selectedProgramIds.length}</strong> selected program(s)
                        </div>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => handleEditGroup(group)}
                            className="text-[11px] font-semibold text-brand-800 hover:underline"
                          >
                            Edit Group
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyShareLink(plan.shareCode, group.groupShareCode)
                            }
                            className="text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            Copy Group Link
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGroup(group)}
                            className="text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {groupQr && (
                        <div className="flex flex-col items-center gap-1 shrink-0">
                          <img src={groupQr} alt={`${group.groupName} QR`} className="w-20 h-20 rounded-lg border border-gray-100" />
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadQr(groupQr, `qr-${group.groupName.toLowerCase().replace(/\s+/g, "-")}.png`)
                            }
                            className="text-[10px] font-semibold text-gray-600 hover:text-brand-900"
                          >
                            Download QR
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Procurement Checklist & Item Reminders (#15 & #16) */}
        {plan && activeTab === "procurement" && (() => {
          const allItems = plan.procurementItems || [];
          const procuredCount = allItems.filter((i) => i.isProcured).length;
          const todayStr = new Date().toISOString().slice(0, 10);
          const twoDaysLaterStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
          const dueCount = allItems.filter(
            (i) => !i.isProcured && i.deadlineDate && i.deadlineDate <= twoDaysLaterStr
          ).length;

          const filteredItems = allItems.filter((item) => {
            if (procFilter === "procured") return item.isProcured;
            if (procFilter === "unprocured") return !item.isProcured;
            if (procFilter === "due") {
              return !item.isProcured && Boolean(item.deadlineDate) && item.deadlineDate! <= twoDaysLaterStr;
            }
            return true;
          });

          return (
            <div className="space-y-6">
              {/* Summary & Progress */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-soft space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-brand-950 flex items-center gap-2">
                      <PackageCheck className="w-5 h-5 text-emerald-600" />
                      <span>Procurement Checklist &amp; Deadline Reminders</span>
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {procuredCount} of {allItems.length} items/services procured
                      {dueCount > 0 && (
                        <span className="ml-2 font-bold text-amber-700">
                          • {dueCount} due soon or overdue
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Status Filter Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "all" as const, label: `All (${allItems.length})` },
                      { id: "unprocured" as const, label: `Unprocured (${allItems.length - procuredCount})` },
                      { id: "procured" as const, label: `Procured (${procuredCount})` },
                      { id: "due" as const, label: `Due / Overdue (${dueCount})` },
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setProcFilter(pill.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          procFilter === pill.id
                            ? "bg-brand-800 text-white border-brand-800"
                            : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                </div>

                {allItems.length > 0 && (
                  <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{
                        width: `${Math.round((procuredCount / allItems.length) * 100)}%`,
                      }}
                    />
                  </div>
                )}

                {/* Add Item / Service Form */}
                <form
                  onSubmit={handleAddProcurement}
                  className="pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-12 gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Item or Service Name * (e.g. Return Gifts, DJ)"
                    value={procName}
                    onChange={(e) => setProcName(e.target.value)}
                    className="sm:col-span-4 text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                  <select
                    value={procType}
                    onChange={(e) => setProcType(e.target.value as "item" | "service")}
                    className="sm:col-span-2 text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="item">Item</option>
                    <option value="service">Service</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Qty (e.g. 100 pcs)"
                    value={procQty}
                    onChange={(e) => setProcQty(e.target.value)}
                    className="sm:col-span-2 text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                  <input
                    type="date"
                    value={procDeadlineDate}
                    onChange={(e) => setProcDeadlineDate(e.target.value)}
                    title="Deadline Date"
                    className="sm:col-span-2 text-xs px-2.5 py-2 rounded-xl border border-gray-200"
                  />
                  <div className="sm:col-span-2 flex items-center gap-1">
                    <input
                      type="text"
                      list="program-time-presets"
                      placeholder="Time"
                      value={procDeadlineTime}
                      onChange={(e) => setProcDeadlineTime(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Notes / Vendor contact (optional)"
                    value={procNotes}
                    onChange={(e) => setProcNotes(e.target.value)}
                    className="sm:col-span-7 text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                  <label className="sm:col-span-3 flex items-center gap-1.5 text-xs font-semibold text-gray-700 px-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={procReminder}
                      onChange={(e) => setProcReminder(e.target.checked)}
                      className="accent-brand-800"
                    />
                    <BellRing className="w-3.5 h-3.5 text-amber-600" />
                    <span>Deadline Reminder</span>
                  </label>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              </div>

              {/* Checklist Items */}
              <div className="space-y-2.5">
                {filteredItems.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs text-gray-500">
                    No procurement items in this view. Add items or services with deadlines above.
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const isOverdue =
                      !item.isProcured && Boolean(item.deadlineDate) && item.deadlineDate! < todayStr;
                    const isDueSoon =
                      !item.isProcured &&
                      !isOverdue &&
                      Boolean(item.deadlineDate) &&
                      item.deadlineDate! <= twoDaysLaterStr;

                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                          item.isProcured
                            ? "border-emerald-200 bg-emerald-50/40"
                            : isOverdue
                            ? "border-rose-200 bg-rose-50/30"
                            : "border-gray-200"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-bold ${
                                item.isProcured ? "line-through text-gray-500" : "text-gray-900"
                              }`}
                            >
                              {item.itemName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-brand-900 text-[10px] font-bold uppercase">
                              {item.itemType}
                            </span>
                            {item.quantity && (
                              <span className="text-xs text-gray-600 font-medium">
                                Qty: {item.quantity}
                              </span>
                            )}
                            {item.deadlineDate && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                  isOverdue
                                    ? "bg-rose-100 text-rose-800"
                                    : isDueSoon
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                Due: {item.deadlineDate}
                                {item.deadlineTime ? ` ${item.deadlineTime}` : ""}
                              </span>
                            )}
                            {item.reminderEnabled && !item.isProcured && (
                              <span title="Reminder active">
                                <BellRing className="w-3.5 h-3.5 text-amber-600" />
                              </span>
                            )}
                          </div>
                          {item.notes && <p className="text-xs text-gray-500">{item.notes}</p>}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleProcurement(item.id)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                              item.isProcured
                                ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                                : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                            }`}
                          >
                            {item.isProcured ? "✓ Procured" : "Mark Procured"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProcurement(item.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}

        {/* Tab 4: Event Finance & Google Pay Split (#17) */}
        {plan && activeTab === "finance" && (
          <FinanceSplitTab
            bookingId={selectedBookingId}
            eventTitle={plan.eventTitle}
            eventDate={plan.eventDate}
          />
        )}

        {/* Tab 5: Emergency & Safety Contacts (#14) */}
        {plan && activeTab === "safety" && (() => {
          const activeBooking = bookings.find(
            (b) => String(b._id || b.id) === selectedBookingId
          );
          const linkedVenueId =
            activeBooking?.venueId?._id ||
            (typeof activeBooking?.venueId === "string"
              ? activeBooking.venueId
              : undefined);
          return (
            <SafetyContactsTab
              planId={plan.id}
              venueId={linkedVenueId}
              customContacts={plan.safetyContacts || []}
              onPlanUpdated={(updated) => setPlan(updated)}
            />
          );
        })()}

        {/* Add Event Program Modal Popup */}
        {plan && isProgramModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative space-y-4">
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="font-serif text-lg font-bold text-brand-950">
                Add Event Program
              </h3>

              <form onSubmit={handleAddProgram} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Program Date
                    </label>
                    <input
                      type="date"
                      value={newDate || plan.eventDate || ""}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Program Time *
                    </label>
                    <input
                      type="time"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Program Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Muhurtham, Lunch, DJ Night"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Hall / Zone
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Main Hall, Dining Area"
                    value={newZone}
                    onChange={(e) => setNewZone(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Notes / Dress Code
                  </label>
                  <input
                    type="text"
                    placeholder="Optional"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsProgramModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isSaving ? "Adding..." : "Add Program"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create / Edit Guest Group Popup Modal */}
        {plan && isGroupModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto space-y-4">
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="font-serif text-lg font-bold text-brand-950 flex items-center gap-2 pr-8">
                <Users className="w-5 h-5 text-brand-700" />
                <span>{editingGroupId ? "Edit Guest Group" : "Create Guest Group"}</span>
              </h2>

              <form onSubmit={handleSaveGroup} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Group Name * (e.g. Family, Office Colleagues, VIPs)
                  </label>
                  <input
                    type="text"
                    required
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. Office Colleagues"
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Choose Event Programs for This Group
                  </label>
                  {plan.programs.length === 0 ? (
                    <p className="text-xs text-gray-500">
                      Add itemized programs in Tab 1 first.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {plan.programs.map((prog) => {
                        const checked = groupProgramIds.includes(prog.id);
                        return (
                          <label
                            key={prog.id}
                            className="flex items-center gap-2 text-xs p-2 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setGroupProgramIds((prev) =>
                                  checked ? prev.filter((id) => id !== prog.id) : [...prev, prog.id]
                                )
                              }
                              className="accent-brand-800"
                            />
                            <span className="font-semibold text-gray-800">{prog.title}</span>
                            {prog.time && <span className="text-gray-400">({prog.time})</span>}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <label className="block text-xs font-bold text-gray-700">
                    Guests in Group ({groupGuests.length})
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      placeholder="Guest Name"
                      value={guestNameInput}
                      onChange={(e) => setGuestNameInput(e.target.value)}
                      className="text-xs px-2.5 py-2 rounded-xl border border-gray-200"
                    />
                    <input
                      type="tel"
                      placeholder="Phone"
                      value={guestPhoneInput}
                      onChange={(e) => setGuestPhoneInput(e.target.value)}
                      className="text-xs px-2.5 py-2 rounded-xl border border-gray-200"
                    />
                    <div className="flex gap-1">
                      <input
                        type="email"
                        placeholder="Email"
                        value={guestEmailInput}
                        onChange={(e) => setGuestEmailInput(e.target.value)}
                        className="w-full text-xs px-2.5 py-2 rounded-xl border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={handleAddGuestToDraft}
                        className="px-2.5 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {groupGuests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {groupGuests.map((g, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 text-[11px] font-medium"
                        >
                          <span>
                            {g.name}
                            {g.phone ? ` (${g.phone})` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setGroupGuests((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            className="text-rose-500 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsGroupModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold"
                  >
                    {isSaving
                      ? "Saving..."
                      : editingGroupId
                      ? "Update Group"
                      : "Save Guest Group"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Guest Group Confirmation Modal */}
        {deletingGroup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold text-gray-900">
                    Delete Guest Group?
                  </h3>
                  <p className="text-xs text-gray-500">
                    Are you sure you want to delete <strong>{deletingGroup.groupName}</strong>?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingGroup(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingGroup}
                  onClick={handleConfirmDeleteGroup}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  {isDeletingGroup ? "Deleting..." : "Delete Group"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FunctionPlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fbf9fc] flex items-center justify-center py-20 text-sm text-brand-900">
          Loading Function Planner...
        </div>
      }
    >
      <PlannerContent />
    </Suspense>
  );
}
