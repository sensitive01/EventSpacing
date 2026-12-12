import { Router, Request, Response } from "express";
import { PlatformSettings } from "../models/Settings";
import { PromoBanner } from "../models/PromoBanner";

const router = Router();

function resolveTargetPageFromPathname(pathname?: string): string {
  if (!pathname || pathname === "/") return "home";
  if (pathname.startsWith("/venues")) return "venues";
  if (pathname.startsWith("/marketplace")) return "marketplace";
  if (pathname.startsWith("/free-venues")) return "free-venues";
  return "other";
}

function sanitizePayload(body: any) {
  const validMedia = ["image", "gif", "video"].includes(body.mediaType)
    ? body.mediaType
    : "image";
  const validTarget = ["home", "venues", "marketplace", "free-venues", "all"].includes(
    body.targetPage
  )
    ? body.targetPage
    : "home";
  const validDisplay = ["popup", "banner"].includes(body.displayType)
    ? body.displayType
    : "popup";
  const validTrigger = ["on_load", "immediate", "on_scroll"].includes(
    body.triggerCondition
  )
    ? body.triggerCondition
    : "on_load";

  return {
    active: Boolean(body.active && String(body.imageUrl || "").trim()),
    title: body.title ? String(body.title).trim() : "",
    subtitle: body.subtitle ? String(body.subtitle).trim() : "",
    imageUrl: String(body.imageUrl || "").trim(),
    mediaType: validMedia,
    description: body.description ? String(body.description).trim() : "",
    targetPage: validTarget,
    displayType: validDisplay,
    triggerCondition: validTrigger,
    delaySeconds: Number.isFinite(Number(body.delaySeconds))
      ? Math.max(0, Number(body.delaySeconds))
      : 3,
    ctaText: body.ctaText ? String(body.ctaText).trim() : "Explore Venues",
    ctaUrl: body.ctaUrl ? String(body.ctaUrl).trim() : "/venues",
  };
}

/**
 * Migrates legacy single PlatformSettings.promoPopup into PromoBanner collection once if empty.
 */
async function migrateLegacyIfEmpty(): Promise<void> {
  const count = await PromoBanner.countDocuments();
  if (count > 0) return;

  const settings = await PlatformSettings.findOne({ key: "platform_config" }).lean();
  const legacy = settings?.promoPopup;
  if (legacy && legacy.imageUrl?.trim()) {
    await PromoBanner.create({
      active: Boolean(legacy.active),
      title: legacy.title || "Special Offer",
      subtitle: legacy.subtitle || "",
      imageUrl: legacy.imageUrl,
      mediaType: legacy.mediaType || "image",
      description: legacy.description || "",
      targetPage: legacy.targetPage || "home",
      displayType: legacy.displayType || "popup",
      triggerCondition: legacy.triggerCondition || "on_load",
      delaySeconds: typeof legacy.delaySeconds === "number" ? legacy.delaySeconds : 3,
      ctaText: legacy.ctaText || "Explore Venues",
      ctaUrl: legacy.ctaUrl || "/venues",
    });
  }
}

/**
 * GET /api/promo-popup
 * Public endpoint returning the active promo matching the current pathname (or none).
 */
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    await migrateLegacyIfEmpty();

    const pathname =
      typeof req.query.pathname === "string" ? req.query.pathname : "/";
    const pageKey = resolveTargetPageFromPathname(pathname);

    const promo = await PromoBanner.findOne({
      active: true,
      imageUrl: { $ne: "" },
      targetPage: { $in: [pageKey, "all"] },
    })
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    if (!promo) {
      res.status(200).json({
        success: true,
        active: false,
        imageUrl: "",
      });
      return;
    }

    res.status(200).json({
      success: true,
      id: String(promo._id),
      active: true,
      title: promo.title || "",
      subtitle: promo.subtitle || "",
      imageUrl: promo.imageUrl || "",
      mediaType: promo.mediaType || "image",
      description: promo.description || "",
      targetPage: promo.targetPage || "home",
      displayType: promo.displayType || "popup",
      triggerCondition: promo.triggerCondition || "on_load",
      delaySeconds: typeof promo.delaySeconds === "number" ? promo.delaySeconds : 3,
      ctaText: promo.ctaText || "Explore Venues",
      ctaUrl: promo.ctaUrl || "/venues",
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      active: false,
      imageUrl: "",
      message: error?.message || "Failed to fetch promo",
    });
  }
});

/**
 * GET /api/promo-popup/all
 * Admin endpoint returning all configured promos for the Datatable.
 */
router.get("/all", async (_req: Request, res: Response): Promise<void> => {
  try {
    await migrateLegacyIfEmpty();
    const list = await PromoBanner.find({})
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({
      success: true,
      data: list.map((p) => ({ ...p, id: String(p._id) })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to list promos",
    });
  }
});

/**
 * POST /api/promo-popup
 * Admin endpoint to create a new promo popup / banner.
 */
router.post("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const clean = sanitizePayload(req.body);
    if (!clean.title || !clean.imageUrl) {
      res.status(400).json({
        success: false,
        message: "Banner Title and Media File URL are required.",
      });
      return;
    }

    const created = await PromoBanner.create(clean);
    res.status(201).json({
      success: true,
      data: { ...created.toObject(), id: String(created._id) },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to create promo",
    });
  }
});

/**
 * PUT /api/promo-popup/:id
 * Admin endpoint to update an existing promo or toggle its active status.
 */
router.put("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const existing = await PromoBanner.findById(id).lean();
    if (!existing) {
      res.status(404).json({ success: false, message: "Promo not found" });
      return;
    }

    const clean = sanitizePayload({ ...existing, ...req.body });
    const updated = await PromoBanner.findByIdAndUpdate(
      id,
      { $set: clean },
      { new: true }
    ).lean();

    res.status(200).json({
      success: true,
      data: updated ? { ...updated, id: String(updated._id) } : null,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to update promo",
    });
  }
});

/**
 * DELETE /api/promo-popup/:id
 * Admin endpoint to delete a promo.
 */
router.delete("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await PromoBanner.findByIdAndDelete(id).lean();
    if (!deleted) {
      res.status(404).json({ success: false, message: "Promo not found" });
      return;
    }
    res.status(200).json({ success: true, message: "Promo deleted" });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to delete promo",
    });
  }
});

export default router;
