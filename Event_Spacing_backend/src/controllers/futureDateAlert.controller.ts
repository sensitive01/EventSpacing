import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { FutureDateAlert } from "../models/FutureDateAlert";
import { Venue } from "../models/Venue";
import { Notification } from "../models/Notification";

function isFutureIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  return dateStr > todayStr;
}

/**
 * POST /api/future-date-alerts
 * Creates a future-date availability & budget alert (supports both logged-in users and guests).
 */
export const createFutureDateAlert = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      venueId,
      eventDate,
      flexibleDays = 0,
      city = "Bengaluru",
      locality = "",
      eventType = "",
      guestCount,
      maxBudget,
      notifyEmail,
      notifyPhone,
      notes = "",
    } = req.body || {};

    const cleanDate = String(eventDate || "").trim();
    if (!isFutureIsoDate(cleanDate)) {
      res.status(400).json({
        success: false,
        message: "Please select a valid future date (YYYY-MM-DD).",
      });
      return;
    }

    const email = String(notifyEmail || req.user?.email || "").trim().toLowerCase();
    const phone = String(notifyPhone || req.user?.phone || "").trim();

    if (!email && !phone) {
      res.status(400).json({
        success: false,
        message: "Please provide an email address or phone number for the alert.",
      });
      return;
    }

    let resolvedVenueId: mongoose.Types.ObjectId | null = null;
    let venueName = "";
    if (venueId) {
      if (!mongoose.Types.ObjectId.isValid(String(venueId))) {
        res.status(400).json({ success: false, message: "Invalid Venue ID." });
        return;
      }
      const venue = await Venue.findById(venueId).select("name");
      if (!venue) {
        res.status(404).json({ success: false, message: "Venue not found." });
        return;
      }
      resolvedVenueId = venue._id as mongoose.Types.ObjectId;
      venueName = venue.name;
    }

    const parsedFlex = Math.max(0, Math.min(30, Number(flexibleDays) || 0));
    const parsedGuests = guestCount ? Math.max(1, Number(guestCount)) : undefined;
    const parsedBudget = maxBudget !== undefined && maxBudget !== "" ? Math.max(0, Number(maxBudget)) : undefined;

    const alert = await FutureDateAlert.create({
      userId: req.user?._id || null,
      venueId: resolvedVenueId,
      eventDate: cleanDate,
      flexibleDays: parsedFlex,
      city: String(city || "Bengaluru").trim(),
      locality: String(locality || "").trim(),
      eventType: String(eventType || "").trim(),
      guestCount: parsedGuests,
      maxBudget: parsedBudget,
      notifyEmail: email,
      notifyPhone: phone,
      notes: String(notes || "").trim(),
      isActive: true,
    });

    if (req.user?._id) {
      await Notification.create({
        userId: req.user._id,
        title: "Future Date Alert Activated",
        message: venueName
          ? `We will notify you if ${venueName} has availability around ${cleanDate}.`
          : `We will notify you when budget-friendly venues match your criteria for ${cleanDate}.`,
        type: "alert",
        link: resolvedVenueId ? `/venues/${resolvedVenueId.toString()}` : "/venues",
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: "Future date alert saved successfully! We will notify you when a matching slot opens.",
      data: {
        id: alert._id.toString(),
        venueId: alert.venueId ? alert.venueId.toString() : null,
        eventDate: alert.eventDate,
        flexibleDays: alert.flexibleDays,
        city: alert.city,
        locality: alert.locality,
        eventType: alert.eventType,
        guestCount: alert.guestCount,
        maxBudget: alert.maxBudget,
        notifyEmail: alert.notifyEmail,
        notifyPhone: alert.notifyPhone,
        notes: alert.notes,
        isActive: alert.isActive,
        createdAt: alert.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/future-date-alerts/my
 * Lists active future-date alerts for the authenticated user.
 */
export const getMyFutureDateAlerts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const alerts = await FutureDateAlert.find({
      userId: req.user._id,
      isActive: true,
    })
      .populate("venueId", "name slug location pricing")
      .sort({ eventDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: alerts.map((a) => ({
        id: a._id.toString(),
        venue: a.venueId || null,
        eventDate: a.eventDate,
        flexibleDays: a.flexibleDays,
        city: a.city,
        locality: a.locality,
        eventType: a.eventType,
        guestCount: a.guestCount,
        maxBudget: a.maxBudget,
        notifyEmail: a.notifyEmail,
        notifyPhone: a.notifyPhone,
        notes: a.notes,
        isActive: a.isActive,
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/future-date-alerts/:id
 * Deactivates a future-date alert owned by the authenticated user.
 */
export const deleteFutureDateAlert = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const alertId = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(alertId)) {
      res.status(400).json({ success: false, message: "Invalid Alert ID." });
      return;
    }

    const alert = await FutureDateAlert.findOneAndUpdate(
      { _id: alertId, userId: req.user._id },
      { isActive: false },
      { new: true }
    );

    if (!alert) {
      res.status(404).json({ success: false, message: "Alert not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Future date alert removed.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper to trigger in-app notifications when a venue date becomes available.
 */
export const triggerFutureDateAlertsForVenueDate = async (
  venueId: string,
  eventDate: string
): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(venueId) || !eventDate) return;
    const venue = await Venue.findById(venueId).select("name location pricing");
    if (!venue) return;

    const matchingAlerts = await FutureDateAlert.find({
      isActive: true,
      eventDate,
      $or: [{ venueId: venue._id }, { venueId: null }],
    });

    for (const alert of matchingAlerts) {
      if (
        alert.maxBudget &&
        venue.pricing?.pricePerDay &&
        venue.pricing.pricePerDay > alert.maxBudget &&
        !venue.pricing.hasFreeVenueOption
      ) {
        continue;
      }

      if (alert.userId) {
        await Notification.create({
          userId: alert.userId,
          title: "Venue Date Available!",
          message: `${venue.name} has availability on ${eventDate}. Book before it fills up!`,
          type: "alert",
          link: `/venues/${venue._id.toString()}`,
        }).catch(() => {});
      }

      alert.lastTriggeredAt = new Date();
      await alert.save().catch(() => {});
    }
  } catch {
    // Non-blocking background notification helper
  }
};
