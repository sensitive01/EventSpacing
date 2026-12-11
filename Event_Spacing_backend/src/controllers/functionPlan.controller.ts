import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { EventFunctionPlan } from "../models/EventFunctionPlan";
import { GuestContact } from "../models/GuestContact";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";
import { getResolvedSafetyContacts } from "./safetyContact.controller";

function generateShortCode(length = 8): string {
  return crypto.randomBytes(Math.ceil(length / 2)).toString("hex").slice(0, length);
}

function serializePlan(plan: any) {
  return {
    id: plan._id.toString(),
    userId: plan.userId.toString(),
    bookingId: plan.bookingId.toString(),
    shareCode: plan.shareCode,
    eventTitle: plan.eventTitle,
    eventDate: plan.eventDate,
    venueName: plan.venueName,
    venueAddress: plan.venueAddress,
    hostName: plan.hostName,
    hostPhone: plan.hostPhone,
    isPublic: plan.isPublic,
    programs: (plan.programs || [])
      .slice()
      .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((p: any) => ({
        id: p._id.toString(),
        date: p.date || "",
        time: p.time || "",
        title: p.title,
        locationZone: p.locationZone || "",
        notes: p.notes || "",
        isCompleted: Boolean(p.isCompleted),
        sortOrder: p.sortOrder ?? 0,
      })),
    guestGroups: (plan.guestGroups || []).map((g: any) => ({
      id: g._id.toString(),
      groupName: g.groupName,
      groupShareCode: g.groupShareCode,
      selectedProgramIds: (g.selectedProgramIds || []).map((pid: any) => pid.toString()),
      guests: (g.guests || []).map((r: any) => ({
        id: r._id ? r._id.toString() : undefined,
        name: r.name,
        phone: r.phone || "",
        email: r.email || "",
      })),
    })),
    dispatchPayment: {
      status: plan.dispatchPayment?.status || "unpaid",
      amountPaid: plan.dispatchPayment?.amountPaid || 0,
      paymentMethod: plan.dispatchPayment?.paymentMethod || "",
      transactionRef: plan.dispatchPayment?.transactionRef || "",
      paidAt: plan.dispatchPayment?.paidAt || null,
    },
    dispatchLogs: (plan.dispatchLogs || []).map((l: any) => ({
      id: l._id ? l._id.toString() : undefined,
      guestGroupId: l.guestGroupId?.toString(),
      groupName: l.groupName,
      channel: l.channel,
      recipientCount: l.recipientCount,
      programIdsSent: (l.programIdsSent || []).map((pid: any) => pid.toString()),
      sentAt: l.sentAt,
    })),
    procurementItems: (plan.procurementItems || []).map((item: any) => ({
      id: item._id.toString(),
      itemName: item.itemName,
      itemType: item.itemType || "item",
      quantity: item.quantity || "",
      deadlineDate: item.deadlineDate || "",
      deadlineTime: item.deadlineTime || "",
      reminderEnabled: item.reminderEnabled !== false,
      isProcured: Boolean(item.isProcured),
      procuredAt: item.procuredAt || null,
      notes: item.notes || "",
    })),
    safetyContacts: (plan.safetyContacts || []).map((sc: any) => ({
      id: sc._id ? sc._id.toString() : "",
      category: sc.category || "security",
      name: sc.name,
      phone: sc.phone,
      notes: sc.notes || "",
      scope: "event",
    })),
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  };
}

/**
 * POST /api/function-plans
 * Creates a function plan linked to a confirmed or completed booking.
 */
export const createFunctionPlan = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const {
      bookingId,
      eventTitle,
      eventDate,
      venueName,
      venueAddress,
      hostName,
      hostPhone,
      isPublic = true,
      programs = [],
    } = req.body || {};

    if (!bookingId || !mongoose.Types.ObjectId.isValid(String(bookingId))) {
      res.status(400).json({
        success: false,
        message: "A valid confirmed or completed bookingId is required.",
      });
      return;
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      userId: req.user._id,
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        message: "Booking not found for your account.",
      });
      return;
    }

    if (!["confirmed", "completed"].includes(booking.status)) {
      res.status(403).json({
        success: false,
        message: "Function Planner is available only after your booking is confirmed or completed.",
      });
      return;
    }

    const existing = await EventFunctionPlan.findOne({
      userId: req.user._id,
      bookingId: booking._id,
    });
    if (existing) {
      res.status(200).json({
        success: true,
        data: serializePlan(existing),
      });
      return;
    }

    let shareCode = generateShortCode(8);
    while (await EventFunctionPlan.exists({ shareCode })) {
      shareCode = generateShortCode(8);
    }

    const normalizedPrograms = Array.isArray(programs)
      ? programs
          .filter((p: any) => p && String(p.title || "").trim())
          .map((p: any, idx: number) => ({
            date: String(p.date || booking.eventDate || "").trim(),
            time: String(p.time || "").trim(),
            title: String(p.title).trim(),
            locationZone: String(p.locationZone || "").trim(),
            notes: String(p.notes || "").trim(),
            isCompleted: Boolean(p.isCompleted),
            sortOrder: typeof p.sortOrder === "number" ? p.sortOrder : idx,
          }))
      : [];

    const plan = await EventFunctionPlan.create({
      userId: req.user._id,
      bookingId: booking._id,
      shareCode,
      eventTitle: String(eventTitle || `${booking.eventCategory} at ${booking.venueName}`).trim(),
      eventDate: String(eventDate || booking.eventDate || "").trim(),
      venueName: String(venueName || booking.venueName || "").trim(),
      venueAddress: String(
        venueAddress || [booking.locality, booking.city].filter(Boolean).join(", ")
      ).trim(),
      hostName: String(hostName || booking.customerName || req.user.name || "").trim(),
      hostPhone: String(hostPhone || booking.customerPhone || req.user.phone || "").trim(),
      isPublic: Boolean(isPublic),
      programs: normalizedPrograms,
      guestGroups: [],
      dispatchPayment: { status: "unpaid", amountPaid: 0 },
      dispatchLogs: [],
    });

    res.status(201).json({
      success: true,
      data: serializePlan(plan),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/function-plans/my-plans
 */
export const getMyFunctionPlans = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const filter: any = { userId: req.user._id };
    if (req.query.bookingId && mongoose.Types.ObjectId.isValid(String(req.query.bookingId))) {
      filter.bookingId = req.query.bookingId;
    }

    const plans = await EventFunctionPlan.find(filter).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: plans.map(serializePlan),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/function-plans/:id
 */
export const updateFunctionPlan = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const {
      eventTitle,
      eventDate,
      venueName,
      venueAddress,
      hostName,
      hostPhone,
      isPublic,
      programs,
    } = req.body || {};

    if (eventTitle !== undefined) plan.eventTitle = String(eventTitle).trim();
    if (eventDate !== undefined) plan.eventDate = String(eventDate).trim();
    if (venueName !== undefined) plan.venueName = String(venueName).trim();
    if (venueAddress !== undefined) plan.venueAddress = String(venueAddress).trim();
    if (hostName !== undefined) plan.hostName = String(hostName).trim();
    if (hostPhone !== undefined) plan.hostPhone = String(hostPhone).trim();
    if (isPublic !== undefined) plan.isPublic = Boolean(isPublic);

    if (Array.isArray(programs)) {
      plan.programs = programs
        .filter((p: any) => p && String(p.title || "").trim())
        .map((p: any, idx: number) => ({
          _id:
            p.id && mongoose.Types.ObjectId.isValid(String(p.id))
              ? new mongoose.Types.ObjectId(String(p.id))
              : new mongoose.Types.ObjectId(),
          date: String(p.date || "").trim(),
          time: String(p.time || "").trim(),
          title: String(p.title).trim(),
          locationZone: String(p.locationZone || "").trim(),
          notes: String(p.notes || "").trim(),
          isCompleted: Boolean(p.isCompleted),
          sortOrder: typeof p.sortOrder === "number" ? p.sortOrder : idx,
        }));
    }

    await plan.save();
    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/function-plans/:id/programs/:programId/toggle
 */
export const toggleProgramCheckbox = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const programId = String(req.params.programId || "");
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(programId)) {
      res.status(400).json({ success: false, message: "Invalid ID." });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const item = plan.programs.find((p) => p._id.toString() === programId);
    if (!item) {
      res.status(404).json({ success: false, message: "Program item not found." });
      return;
    }

    item.isCompleted = !item.isCompleted;
    await plan.save();

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/function-plans/:id
 */
export const deleteFunctionPlan = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const deleted = await EventFunctionPlan.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });
    if (!deleted) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    res.status(200).json({ success: true, message: "Function plan deleted." });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/groups
 * Creates or updates a guest group with selected itemized programs (#12).
 */
export const upsertGuestGroup = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const { groupId, groupName, selectedProgramIds = [], guests = [] } = req.body || {};
    if (!String(groupName || "").trim()) {
      res.status(400).json({ success: false, message: "Group name is required." });
      return;
    }

    const validProgramIds = new Set(plan.programs.map((p) => p._id.toString()));
    const filteredProgramIds = (Array.isArray(selectedProgramIds) ? selectedProgramIds : [])
      .map((pid: any) => String(pid))
      .filter((pid: string) => validProgramIds.has(pid))
      .map((pid: string) => new mongoose.Types.ObjectId(pid));

    const cleanGuests = (Array.isArray(guests) ? guests : [])
      .filter((g: any) => g && String(g.name || "").trim())
      .map((g: any) => ({
        name: String(g.name).trim(),
        phone: String(g.phone || "").trim(),
        email: String(g.email || "").trim().toLowerCase(),
      }));

    if (groupId && mongoose.Types.ObjectId.isValid(String(groupId))) {
      const existingGroup = plan.guestGroups.find((g) => g._id.toString() === String(groupId));
      if (!existingGroup) {
        res.status(404).json({ success: false, message: "Guest group not found." });
        return;
      }
      existingGroup.groupName = String(groupName).trim();
      existingGroup.selectedProgramIds = filteredProgramIds;
      existingGroup.guests = cleanGuests;
    } else {
      plan.guestGroups.push({
        _id: new mongoose.Types.ObjectId(),
        groupName: String(groupName).trim(),
        groupShareCode: generateShortCode(6),
        selectedProgramIds: filteredProgramIds,
        guests: cleanGuests,
      });
    }

    await plan.save();

    // Persist guest contacts for Admin marketing & ads audience
    for (const g of cleanGuests) {
      if (!g.phone && !g.email) continue;
      const matchFilter: any = { planId: plan._id };
      if (g.phone) matchFilter.phone = g.phone;
      else matchFilter.email = g.email;

      await GuestContact.findOneAndUpdate(
        matchFilter,
        {
          $set: {
            name: g.name,
            phone: g.phone || "",
            email: g.email || "",
            groupName: String(groupName).trim(),
            eventTitle: plan.eventTitle,
            eventDate: plan.eventDate,
            venueName: plan.venueName,
            planId: plan._id,
            addedByUserId: req.user._id,
            source: "function_planner_group",
          },
        },
        { upsert: true, new: true }
      ).catch(() => {});
    }

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/function-plans/:id/groups/:groupId
 */
export const deleteGuestGroup = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const groupId = String(req.params.groupId || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    plan.guestGroups = plan.guestGroups.filter((g) => g._id.toString() !== groupId);
    await plan.save();

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/pay-dispatch
 * Records owner payment to unlock sending event programs & schedules to guest groups (#12).
 */
export const payForGuestDispatch = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const { amount = 199, paymentMethod = "upi", transactionRef } = req.body || {};

    plan.dispatchPayment = {
      status: "paid",
      amountPaid: Number(amount) > 0 ? Number(amount) : 199,
      paymentMethod: String(paymentMethod || "upi"),
      transactionRef: String(transactionRef || `ES-DISP-${Date.now().toString().slice(-6)}`),
      paidAt: new Date(),
    };

    await plan.save();
    res.status(200).json({
      success: true,
      message: "Guest schedule dispatch unlocked!",
      data: serializePlan(plan),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/send
 * Dispatches selected event programs to chosen guest group(s) after owner payment (#12).
 */
export const sendScheduleToGuestGroups = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    if (plan.dispatchPayment?.status !== "paid") {
      res.status(402).json({
        success: false,
        message: "Please complete the event owner dispatch payment before sending schedules to guests.",
      });
      return;
    }

    const { guestGroupIds = [], channel = "whatsapp" } = req.body || {};
    const selectedIds = Array.isArray(guestGroupIds) ? guestGroupIds.map(String) : [];
    const targetGroups = plan.guestGroups.filter((g) => selectedIds.includes(g._id.toString()));

    if (targetGroups.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please select at least one guest group to send.",
      });
      return;
    }

    const validChannel = ["email", "whatsapp", "sms", "link_qr"].includes(channel)
      ? channel
      : "whatsapp";

    const dispatched = targetGroups.map((group) => {
      const selectedSet = new Set(group.selectedProgramIds.map((pid) => pid.toString()));
      const groupPrograms = plan.programs.filter((p) => selectedSet.has(p._id.toString()));

      plan.dispatchLogs.push({
        guestGroupId: group._id,
        groupName: group.groupName,
        channel: validChannel,
        recipientCount: group.guests.length,
        programIdsSent: group.selectedProgramIds,
        sentAt: new Date(),
      });

      return {
        groupId: group._id.toString(),
        groupName: group.groupName,
        groupShareCode: group.groupShareCode,
        recipientCount: group.guests.length,
        programCount: groupPrograms.length,
      };
    });

    await plan.save();

    res.status(200).json({
      success: true,
      message: `Event schedule sent to ${targetGroups.length} guest group(s).`,
      dispatched,
      data: serializePlan(plan),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/function-plans/public/:shareCode?group=<groupShareCode>
 * Public endpoint for guests opening the Link or scanning the QR Code.
 */
export const getPublicFunctionPlan = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const shareCode = String(req.params.shareCode || "").trim();
    const groupCode = String(req.query.group || "").trim();

    const plan = await EventFunctionPlan.findOne({ shareCode, isPublic: true });
    if (!plan) {
      res.status(404).json({
        success: false,
        message: "Event program not found or sharing is disabled.",
      });
      return;
    }

    const serialized = serializePlan(plan);
    let visiblePrograms = serialized.programs;
    let groupName = "";

    if (groupCode) {
      const matchedGroup = serialized.guestGroups.find(
        (g: any) => g.groupShareCode === groupCode
      );
      if (matchedGroup) {
        groupName = matchedGroup.groupName;
        const allowed = new Set(matchedGroup.selectedProgramIds);
        visiblePrograms = serialized.programs.filter((p: any) => allowed.has(p.id));
      }
    }

    const linkedBooking = plan.bookingId
      ? await Booking.findById(plan.bookingId).select("venueId").lean()
      : null;
    const resolvedDefaults = await getResolvedSafetyContacts({
      venueId: linkedBooking?.venueId ? String(linkedBooking.venueId) : undefined,
    });
    const mergedSafetyContacts = [
      ...(serialized.safetyContacts || []),
      ...resolvedDefaults,
    ];

    res.status(200).json({
      success: true,
      data: {
        eventTitle: serialized.eventTitle,
        eventDate: serialized.eventDate,
        venueName: serialized.venueName,
        venueAddress: serialized.venueAddress,
        hostName: serialized.hostName,
        hostPhone: serialized.hostPhone,
        shareCode: serialized.shareCode,
        groupName,
        programs: visiblePrograms,
        safetyContacts: mergedSafetyContacts,
        updatedAt: serialized.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/procurement
 * Adds an item or service to the event's procurement checklist (#15 & #16).
 */
export const addProcurementItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const {
      itemName,
      itemType = "item",
      quantity = "",
      deadlineDate = "",
      deadlineTime = "",
      reminderEnabled = true,
      notes = "",
    } = req.body || {};

    if (!String(itemName || "").trim()) {
      res.status(400).json({ success: false, message: "Item or service name is required." });
      return;
    }

    plan.procurementItems.push({
      _id: new mongoose.Types.ObjectId(),
      itemName: String(itemName).trim(),
      itemType: itemType === "service" ? "service" : "item",
      quantity: String(quantity || "").trim(),
      deadlineDate: String(deadlineDate || "").trim(),
      deadlineTime: String(deadlineTime || "").trim(),
      reminderEnabled: Boolean(reminderEnabled),
      isProcured: false,
      procuredAt: null,
      notes: String(notes || "").trim(),
    });

    await plan.save();
    res.status(201).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/function-plans/:id/procurement/:itemId/toggle
 * Marks a procurement item as Procured or Unprocured (#16).
 */
export const toggleProcurementItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const itemId = String(req.params.itemId || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const item = plan.procurementItems.find((p) => p._id.toString() === itemId);
    if (!item) {
      res.status(404).json({ success: false, message: "Procurement item not found." });
      return;
    }

    item.isProcured = !item.isProcured;
    item.procuredAt = item.isProcured ? new Date() : null;
    await plan.save();

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/function-plans/:id/procurement/:itemId
 * Updates a procurement item's details or deadline.
 */
export const updateProcurementItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const itemId = String(req.params.itemId || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const item = plan.procurementItems.find((p) => p._id.toString() === itemId);
    if (!item) {
      res.status(404).json({ success: false, message: "Procurement item not found." });
      return;
    }

    const { itemName, itemType, quantity, deadlineDate, deadlineTime, reminderEnabled, notes } =
      req.body || {};

    if (itemName !== undefined && String(itemName).trim()) item.itemName = String(itemName).trim();
    if (itemType !== undefined) item.itemType = itemType === "service" ? "service" : "item";
    if (quantity !== undefined) item.quantity = String(quantity).trim();
    if (deadlineDate !== undefined) item.deadlineDate = String(deadlineDate).trim();
    if (deadlineTime !== undefined) item.deadlineTime = String(deadlineTime).trim();
    if (reminderEnabled !== undefined) item.reminderEnabled = Boolean(reminderEnabled);
    if (notes !== undefined) item.notes = String(notes).trim();

    await plan.save();
    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/function-plans/:id/procurement/:itemId
 */
export const deleteProcurementItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const itemId = String(req.params.itemId || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    plan.procurementItems = plan.procurementItems.filter((p) => p._id.toString() !== itemId);
    await plan.save();

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/procurement/check-reminders
 * Sends in-app Notification reminders for unprocured items due within 48h or overdue (#15).
 */
export const checkProcurementReminders = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const twoDaysLaterStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    let remindersCreated = 0;

    for (const item of plan.procurementItems || []) {
      if (
        item.isProcured ||
        item.reminderEnabled === false ||
        !item.deadlineDate ||
        item.lastRemindedDate === todayStr
      ) {
        continue;
      }

      if (item.deadlineDate <= twoDaysLaterStr) {
        const isOverdue = item.deadlineDate < todayStr;
        await Notification.create({
          userId: req.user._id,
          title: isOverdue
            ? `Overdue Item: ${item.itemName}`
            : `Upcoming Deadline: ${item.itemName}`,
          message: `${item.itemName} for ${plan.eventTitle} is still unprocured (Deadline: ${item.deadlineDate}${
            item.deadlineTime ? ` ${item.deadlineTime}` : ""
          }).`,
          type: "alert",
          link: `/planner?bookingId=${plan.bookingId.toString()}`,
        }).catch(() => {});

        item.lastRemindedDate = todayStr;
        remindersCreated++;
      }
    }

    if (remindersCreated > 0) {
      await plan.save();
    }

    res.status(200).json({
      success: true,
      remindersCreated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/function-plans/:id/safety-contacts
 * Adds a custom event-specific safety contact (e.g. On-Site Security, Family Doctor).
 */
export const addPlanSafetyContact = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const { category, name, phone, notes } = req.body;
    if (!name || !phone) {
      res.status(400).json({
        success: false,
        message: "Contact name and phone are required.",
      });
      return;
    }

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    plan.safetyContacts = plan.safetyContacts || [];
    plan.safetyContacts.push({
      category: String(category || "security").trim(),
      name: String(name).trim(),
      phone: String(phone).trim(),
      notes: notes ? String(notes).trim() : "",
    });
    await plan.save();

    res.status(201).json({
      success: true,
      data: serializePlan(plan),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/function-plans/:id/safety-contacts/:contactId
 * Removes a custom event-specific safety contact.
 */
export const deletePlanSafetyContact = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const contactId = String(req.params.contactId || "");

    const plan = await EventFunctionPlan.findOne({ _id: id, userId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Function plan not found." });
      return;
    }

    plan.safetyContacts = (plan.safetyContacts || []).filter(
      (sc: any) => sc._id?.toString() !== contactId
    );
    await plan.save();

    res.status(200).json({
      success: true,
      data: serializePlan(plan),
    });
  } catch (error) {
    next(error);
  }
};
