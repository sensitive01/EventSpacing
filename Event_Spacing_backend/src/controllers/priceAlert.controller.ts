import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { PriceAlert } from "../models/PriceAlert";
import { Notification } from "../models/Notification";
import { Venue } from "../models/Venue";
import { User } from "../models/User";

const ALLOWED_DURATION_DAYS = new Set([0, 7, 15, 30, 60, 90]);

/**
 * GET /api/auth/price-alerts
 * Returns all active (and non-expired) price-drop alerts for the authenticated user.
 */
export const getMyPriceAlerts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const now = new Date();
    const alerts = await PriceAlert.find({
      userId: req.user._id,
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: alerts.map((a) => ({
        id: a._id.toString(),
        venueId: a.venueId.toString(),
        baselinePrice: a.baselinePrice,
        alertMode: a.alertMode,
        targetPrice: a.targetPrice,
        notifyEmail: a.notifyEmail,
        notifyPhone: a.notifyPhone,
        durationDays: a.durationDays,
        expiresAt: a.expiresAt,
        note: a.note,
        isActive: a.isActive,
        lastNotifiedPrice: a.lastNotifiedPrice,
        lastNotifiedAt: a.lastNotifiedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/price-alerts/:venueId
 * Creates or updates a price-drop alert subscription for a venue and ensures it is saved in wishlist.
 */
export const upsertPriceAlert = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const venueId = String(req.params.venueId || "");
    if (!mongoose.Types.ObjectId.isValid(venueId)) {
      res.status(400).json({ success: false, message: "Invalid Venue ID." });
      return;
    }

    const venue = await Venue.findById(venueId);
    if (!venue) {
      res.status(404).json({ success: false, message: "Venue not found." });
      return;
    }

    const currentPrice = Number(venue.pricing?.pricePerDay || 0);
    const alertMode = req.body.alertMode === "target_price" ? "target_price" : "any_drop";
    const rawTarget = req.body.targetPrice !== undefined ? Number(req.body.targetPrice) : undefined;

    if (alertMode === "target_price" && (!rawTarget || Number.isNaN(rawTarget) || rawTarget <= 0)) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid target budget price.",
      });
      return;
    }

    const rawDuration = Number(req.body.durationDays ?? 30);
    const durationDays = ALLOWED_DURATION_DAYS.has(rawDuration) ? rawDuration : 30;
    const expiresAt =
      durationDays === 0
        ? null
        : new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

    const notifyEmail =
      typeof req.body.notifyEmail === "string" && req.body.notifyEmail.trim()
        ? req.body.notifyEmail.trim().toLowerCase()
        : req.user.email;
    const notifyPhone =
      typeof req.body.notifyPhone === "string" && req.body.notifyPhone.trim()
        ? req.body.notifyPhone.trim()
        : req.user.phone;
    const note = typeof req.body.note === "string" ? req.body.note.trim() : undefined;

    const alert = await PriceAlert.findOneAndUpdate(
      { userId: req.user._id, venueId: venue._id },
      {
        $set: {
          baselinePrice: currentPrice,
          alertMode,
          targetPrice: alertMode === "target_price" ? rawTarget : undefined,
          notifyEmail,
          notifyPhone,
          durationDays,
          expiresAt,
          note,
          isActive: true,
        },
        $unset: { lastNotifiedPrice: "", lastNotifiedAt: "" },
      },
      { new: true, upsert: true }
    );

    // Ensure alerted venue is also in user's savedVenues wishlist
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { savedVenues: venue._id },
    });

    res.status(200).json({
      success: true,
      message: `Price drop alert activated for ${venue.name}!`,
      data: {
        id: alert._id.toString(),
        venueId: alert.venueId.toString(),
        baselinePrice: alert.baselinePrice,
        alertMode: alert.alertMode,
        targetPrice: alert.targetPrice,
        notifyEmail: alert.notifyEmail,
        notifyPhone: alert.notifyPhone,
        durationDays: alert.durationDays,
        expiresAt: alert.expiresAt,
        note: alert.note,
        isActive: alert.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/auth/price-alerts/:venueId
 * Disables an active price-drop alert for a venue.
 */
export const disablePriceAlert = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const venueId = String(req.params.venueId || "");
    if (!mongoose.Types.ObjectId.isValid(venueId)) {
      res.status(400).json({ success: false, message: "Invalid Venue ID." });
      return;
    }

    await PriceAlert.findOneAndUpdate(
      { userId: req.user._id, venueId },
      { $set: { isActive: false } }
    );

    res.status(200).json({
      success: true,
      message: "Price drop alert turned off.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger helper called when a venue's pricing.pricePerDay is reduced.
 */
export async function triggerPriceDropAlerts(
  venue: any,
  oldPrice: number,
  newPrice: number
): Promise<void> {
  try {
    if (!venue?._id || !(newPrice > 0 && newPrice < oldPrice)) return;

    const now = new Date();
    const activeAlerts = await PriceAlert.find({
      venueId: venue._id,
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    });

    if (activeAlerts.length === 0) return;

    const dropAmount = Math.round(oldPrice - newPrice);
    const dropPercent = Math.max(1, Math.round((dropAmount / oldPrice) * 100));
    const venueLink = `/venues/${venue.slug || venue._id.toString()}`;

    const notificationsToCreate: any[] = [];
    const matchedAlertIds: mongoose.Types.ObjectId[] = [];

    for (const alert of activeAlerts) {
      const meetsCondition =
        alert.alertMode === "target_price"
          ? typeof alert.targetPrice === "number" && newPrice <= alert.targetPrice
          : newPrice < alert.baselinePrice;

      const notDuplicate =
        typeof alert.lastNotifiedPrice !== "number" || newPrice < alert.lastNotifiedPrice;

      if (meetsCondition && notDuplicate) {
        matchedAlertIds.push(alert._id as mongoose.Types.ObjectId);
        notificationsToCreate.push({
          userId: alert.userId,
          type: "price_drop",
          title: `Price Drop Alert: ${venue.name}`,
          message: `Tariff dropped from ₹${oldPrice.toLocaleString(
            "en-IN"
          )} to ₹${newPrice.toLocaleString("en-IN")}/day (Save ₹${dropAmount.toLocaleString(
            "en-IN"
          )} • ${dropPercent}% off)!`,
          link: venueLink,
          metadata: {
            venueId: venue._id,
            oldPrice,
            newPrice,
            dropAmount,
            dropPercent,
          },
          isRead: false,
        });
      }
    }

    if (notificationsToCreate.length > 0) {
      await Notification.insertMany(notificationsToCreate);
      await PriceAlert.updateMany(
        { _id: { $in: matchedAlertIds } },
        {
          $set: {
            lastNotifiedPrice: newPrice,
            lastNotifiedAt: now,
            baselinePrice: newPrice,
          },
        }
      );
    }
  } catch (err) {
    console.warn("[PriceAlert] Failed to dispatch price-drop alerts:", err);
  }
}
