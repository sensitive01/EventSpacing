import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Freebie, IFreebie } from "../models/Freebie";
import { PlatformSettings } from "../models/Settings";

async function getMaxFreebiesLimit(): Promise<number> {
  const settings = await PlatformSettings.findOne({ key: "platform_config" });
  const limit = settings?.maxFreebiesPerBooking;
  return typeof limit === "number" && limit >= 0 ? limit : 2;
}

function isFreebieEligibleForEvent(freebie: IFreebie, eventType?: string): boolean {
  if (!freebie.applicableEventTypes || freebie.applicableEventTypes.length === 0) {
    return true;
  }
  if (!eventType) return true;
  const normalized = eventType.trim().toLowerCase();
  return freebie.applicableEventTypes.some((t) => {
    const target = t.trim().toLowerCase();
    return normalized.includes(target) || target.includes(normalized);
  });
}

/**
 * Helper used during booking creation to validate selected freebie IDs server-side
 * against active items, minimum booking amount, event category, and max selection limit.
 */
export async function resolveSelectedFreebies(
  selectedIds: string[] | undefined,
  totalAmount: number,
  eventCategory?: string
) {
  if (!Array.isArray(selectedIds) || selectedIds.length === 0) {
    return [];
  }

  const maxLimit = await getMaxFreebiesLimit();
  if (maxLimit <= 0) return [];

  const validObjectIds = Array.from(
    new Set(selectedIds.filter((id) => mongoose.Types.ObjectId.isValid(id)))
  ).slice(0, maxLimit);

  if (validObjectIds.length === 0) return [];

  const freebies = await Freebie.find({
    _id: { $in: validObjectIds },
    isActive: true,
    minBookingAmount: { $lte: totalAmount },
  });

  return freebies
    .filter((f) => isFreebieEligibleForEvent(f, eventCategory))
    .slice(0, maxLimit)
    .map((f) => ({
      freebieId: f._id as mongoose.Types.ObjectId,
      title: f.title,
      description: f.description,
      category: f.category,
      estimatedValue: f.estimatedValue || 0,
    }));
}

/**
 * Public: GET /api/freebies/active
 */
export const getActiveFreebies = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const eventType = typeof req.query.eventType === "string" ? req.query.eventType : undefined;
    const [maxFreebiesPerBooking, items] = await Promise.all([
      getMaxFreebiesLimit(),
      Freebie.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }),
    ]);

    const filtered = items
      .filter((f) => isFreebieEligibleForEvent(f, eventType))
      .map((f) => ({
        id: f._id.toString(),
        _id: f._id.toString(),
        title: f.title,
        description: f.description,
        category: f.category,
        estimatedValue: f.estimatedValue,
        minBookingAmount: f.minBookingAmount,
        applicableEventTypes: f.applicableEventTypes,
        isActive: f.isActive,
        sortOrder: f.sortOrder,
      }));

    res.status(200).json({
      success: true,
      maxFreebiesPerBooking,
      data: filtered,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: GET /api/freebies
 */
export const getAllFreebies = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [maxFreebiesPerBooking, items] = await Promise.all([
      getMaxFreebiesLimit(),
      Freebie.find().sort({ sortOrder: 1, createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      maxFreebiesPerBooking,
      data: items.map((f) => ({
        id: f._id.toString(),
        _id: f._id.toString(),
        title: f.title,
        description: f.description,
        category: f.category,
        estimatedValue: f.estimatedValue,
        minBookingAmount: f.minBookingAmount,
        applicableEventTypes: f.applicableEventTypes,
        isActive: f.isActive,
        sortOrder: f.sortOrder,
        createdAt: f.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: POST /api/freebies
 */
export const createFreebie = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      title,
      description = "",
      category = "Event Perk",
      estimatedValue = 0,
      minBookingAmount = 0,
      applicableEventTypes = [],
      isActive = true,
      sortOrder = 0,
    } = req.body;

    if (!title || !String(title).trim()) {
      res.status(400).json({ success: false, message: "Freebie title is required." });
      return;
    }

    const created = await Freebie.create({
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim() || "Event Perk",
      estimatedValue: Math.max(0, Number(estimatedValue) || 0),
      minBookingAmount: Math.max(0, Number(minBookingAmount) || 0),
      applicableEventTypes: Array.isArray(applicableEventTypes) ? applicableEventTypes : [],
      isActive: Boolean(isActive),
      sortOrder: Number(sortOrder) || 0,
    });

    res.status(201).json({
      success: true,
      message: "Freebie created successfully.",
      data: { ...created.toObject(), id: created._id.toString() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: PUT /api/freebies/:id
 */
export const updateFreebie = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid freebie ID." });
      return;
    }

    const updated = await Freebie.findByIdAndUpdate(id, req.body, { new: true });
    if (!updated) {
      res.status(404).json({ success: false, message: "Freebie not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Freebie updated successfully.",
      data: { ...updated.toObject(), id: updated._id.toString() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: DELETE /api/freebies/:id
 */
export const deleteFreebie = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid freebie ID." });
      return;
    }

    const deleted = await Freebie.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: "Freebie not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Freebie deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: PUT /api/freebies/settings/limit
 */
export const updateFreebiesLimit = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const rawLimit = Number(req.body.maxFreebiesPerBooking);
    if (Number.isNaN(rawLimit) || rawLimit < 0 || rawLimit > 10) {
      res.status(400).json({
        success: false,
        message: "maxFreebiesPerBooking must be between 0 and 10.",
      });
      return;
    }

    const settings = await PlatformSettings.findOneAndUpdate(
      { key: "platform_config" },
      { $set: { maxFreebiesPerBooking: Math.floor(rawLimit) } },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      maxFreebiesPerBooking: settings.maxFreebiesPerBooking,
      message: `Max freebies per booking updated to ${settings.maxFreebiesPerBooking}.`,
    });
  } catch (error) {
    next(error);
  }
};
