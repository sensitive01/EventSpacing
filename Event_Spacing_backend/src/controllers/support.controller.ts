import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { SupportTicket } from "../models/SupportTicket";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

const VALID_TYPES = ["feature_request", "bug_report", "feedback", "support"] as const;
const VALID_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
const VALID_PRIORITIES = ["low", "medium", "high"] as const;

/**
 * Public / Optional Auth: POST /api/support
 */
export const createSupportTicket = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      type,
      subject,
      description,
      category = "General",
      priority = "medium",
      rating,
      bookingRef,
      pageUrl,
      screenshotUrl,
      contactName,
      contactEmail,
      contactPhone,
    } = req.body;

    if (!type || !VALID_TYPES.includes(type)) {
      res.status(400).json({ success: false, message: "Invalid ticket type." });
      return;
    }

    if (!subject || !String(subject).trim() || !description || !String(description).trim()) {
      res.status(400).json({
        success: false,
        message: "Subject and description are required.",
      });
      return;
    }

    const resolvedName = String(contactName || req.user?.name || "").trim();
    const resolvedEmail = String(contactEmail || req.user?.email || "").trim();
    if (!resolvedName || !resolvedEmail) {
      res.status(400).json({
        success: false,
        message: "Contact name and email are required.",
      });
      return;
    }

    const ticketRef = `SUP-${Math.floor(1000 + Math.random() * 9000)}-${Date.now()
      .toString()
      .slice(-3)}`;

    const ticket = await SupportTicket.create({
      ticketRef,
      userId: req.user ? (req.user._id as mongoose.Types.ObjectId) : undefined,
      type,
      subject: String(subject).trim(),
      description: String(description).trim(),
      category: String(category).trim() || "General",
      priority: VALID_PRIORITIES.includes(priority) ? priority : "medium",
      rating: typeof rating === "number" && rating >= 1 && rating <= 5 ? rating : undefined,
      bookingRef: bookingRef ? String(bookingRef).trim() : undefined,
      pageUrl: pageUrl ? String(pageUrl).trim() : undefined,
      screenshotUrl: screenshotUrl ? String(screenshotUrl).trim() : undefined,
      contactName: resolvedName,
      contactEmail: resolvedEmail,
      contactPhone: contactPhone ? String(contactPhone).trim() : req.user?.phone,
      status: "open",
    });

    res.status(201).json({
      success: true,
      message: `Submission ${ticket.ticketRef} received! Our team will review it shortly.`,
      data: { ...ticket.toObject(), id: ticket._id.toString() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticated Customer: GET /api/support/my-tickets
 */
export const getMySupportTickets = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const tickets = await SupportTicket.find({
      $or: [
        { userId: req.user._id },
        ...(req.user.email ? [{ contactEmail: req.user.email.toLowerCase() }] : []),
      ],
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets.map((t) => ({ ...t.toObject(), id: t._id.toString() })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: GET /api/admin/support
 */
export const getAdminSupportTickets = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const typeFilter = typeof req.query.type === "string" ? req.query.type : undefined;
    const statusFilter = typeof req.query.status === "string" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const query: Record<string, any> = {};
    if (typeFilter && typeFilter !== "all") query.type = typeFilter;
    if (statusFilter && statusFilter !== "all") query.status = statusFilter;
    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { ticketRef: regex },
        { subject: regex },
        { description: regex },
        { contactName: regex },
        { contactEmail: regex },
        { bookingRef: regex },
      ];
    }

    const [tickets, allForSummary] = await Promise.all([
      SupportTicket.find(query).sort({ createdAt: -1 }),
      SupportTicket.find().select("status type"),
    ]);

    const summary = allForSummary.reduce(
      (acc, t) => {
        acc.total += 1;
        if (t.status === "open") acc.open += 1;
        else if (t.status === "in_progress") acc.inProgress += 1;
        else if (t.status === "resolved" || t.status === "closed") acc.resolved += 1;
        return acc;
      },
      { total: 0, open: 0, inProgress: 0, resolved: 0 }
    );

    res.status(200).json({
      success: true,
      count: tickets.length,
      summary,
      data: tickets.map((t) => ({ ...t.toObject(), id: t._id.toString() })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: PUT /api/admin/support/:id
 */
export const updateAdminSupportTicket = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid ticket ID." });
      return;
    }

    const { status, priority, adminReply } = req.body;
    const updateFields: Record<string, any> = {};

    if (status && VALID_STATUSES.includes(status)) {
      updateFields.status = status;
      if (status === "resolved" || status === "closed") {
        updateFields.resolvedAt = new Date();
      }
    }
    if (priority && VALID_PRIORITIES.includes(priority)) {
      updateFields.priority = priority;
    }
    if (typeof adminReply === "string") {
      updateFields.adminReply = adminReply.trim();
    }

    const updated = await SupportTicket.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ success: false, message: "Support ticket not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Ticket ${updated.ticketRef} updated successfully.`,
      data: { ...updated.toObject(), id: updated._id.toString() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: DELETE /api/admin/support/:id
 */
export const deleteAdminSupportTicket = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid ticket ID." });
      return;
    }

    const deleted = await SupportTicket.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: "Support ticket not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Ticket ${deleted.ticketRef} deleted.`,
    });
  } catch (error) {
    next(error);
  }
};
