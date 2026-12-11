import { Request, Response } from "express";
import mongoose from "mongoose";
import { SafetyContact } from "../models/SafetyContact";
import { Venue } from "../models/Venue";

const DEFAULT_SAFETY_CONTACTS = [
  {
    category: "disaster",
    name: "National Emergency Helpline (All-in-One)",
    phone: "112",
    city: "All",
    notes: "24x7 Pan-India Police, Fire & Medical Dispatch",
    isNationalDefault: true,
    isActive: true,
    priority: 1,
  },
  {
    category: "police",
    name: "Police Control Room",
    phone: "100",
    city: "All",
    notes: "24x7 Emergency Police Assistance",
    isNationalDefault: true,
    isActive: true,
    priority: 2,
  },
  {
    category: "ambulance",
    name: "Ambulance & Medical Emergency",
    phone: "108",
    alternatePhone: "102",
    city: "All",
    notes: "24x7 Emergency Ambulance Service",
    isNationalDefault: true,
    isActive: true,
    priority: 3,
  },
  {
    category: "fire",
    name: "Fire & Rescue Service",
    phone: "101",
    city: "All",
    notes: "24x7 Fire Brigade & Rescue",
    isNationalDefault: true,
    isActive: true,
    priority: 4,
  },
  {
    category: "women_helpline",
    name: "Women Safety Helpline",
    phone: "1091",
    alternatePhone: "181",
    city: "All",
    notes: "24x7 Women Emergency Support",
    isNationalDefault: true,
    isActive: true,
    priority: 5,
  },
  {
    category: "other",
    name: "Road Accident / Highway Emergency",
    phone: "1073",
    city: "All",
    notes: "Traffic & Highway Medical Help",
    isNationalDefault: true,
    isActive: true,
    priority: 6,
  },
];

let seededDefaultsChecked = false;

export async function ensureDefaultSafetyContacts(): Promise<void> {
  if (seededDefaultsChecked) return;
  const count = await SafetyContact.countDocuments();
  if (count === 0) {
    await SafetyContact.insertMany(DEFAULT_SAFETY_CONTACTS);
  }
  seededDefaultsChecked = true;
}

export async function getResolvedSafetyContacts(opts: {
  city?: string;
  locality?: string;
  venueId?: string;
  category?: string;
}) {
  await ensureDefaultSafetyContacts();

  const { city, locality, venueId, category } = opts;
  const venueContacts: any[] = [];
  let resolvedCity = city?.trim() || "";
  let resolvedLocality = locality?.trim() || "";

  if (venueId && mongoose.Types.ObjectId.isValid(venueId)) {
    const venue = await Venue.findById(venueId)
      .select("name location safetyContacts")
      .lean();
    if (venue) {
      resolvedCity = resolvedCity || venue.location?.city || "";
      resolvedLocality = resolvedLocality || venue.location?.locality || "";
      if (Array.isArray(venue.safetyContacts)) {
        for (const vc of venue.safetyContacts) {
          if (category && vc.category !== category) continue;
          venueContacts.push({
            id: (vc as any)._id ? String((vc as any)._id) : `venue-${vc.phone}`,
            category: vc.category,
            name: vc.name,
            phone: vc.phone,
            notes: vc.notes || `Venue-specific contact (${venue.name})`,
            city: resolvedCity || "Local",
            locality: resolvedLocality,
            scope: "venue",
            isNationalDefault: false,
          });
        }
      }
    }
  }

  const query: any = { isActive: true };
  if (category) {
    query.category = category;
  }

  if (resolvedCity) {
    query.$or = [
      { isNationalDefault: true },
      { city: { $regex: new RegExp(`^all$`, "i") } },
      { city: { $regex: new RegExp(`^${resolvedCity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
    ];
  }

  const dbContacts = await SafetyContact.find(query)
    .sort({ isNationalDefault: 1, priority: 1, createdAt: 1 })
    .lean();

  const mappedDb = dbContacts.map((c) => ({
    id: String(c._id),
    category: c.category,
    name: c.name,
    phone: c.phone,
    alternatePhone: c.alternatePhone || "",
    city: c.city || "All",
    locality: c.locality || "",
    address: c.address || "",
    notes: c.notes || "",
    isNationalDefault: Boolean(c.isNationalDefault),
    scope: c.isNationalDefault ? "national" : "city",
    priority: c.priority ?? 10,
  }));

  return [...venueContacts, ...mappedDb];
}

export const listSafetyContacts = async (req: Request, res: Response): Promise<void> => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    if (includeInactive) {
      await ensureDefaultSafetyContacts();
      const all = await SafetyContact.find({})
        .sort({ priority: 1, createdAt: 1 })
        .lean();
      res.status(200).json({
        success: true,
        data: all.map((c) => ({ ...c, id: String(c._id) })),
      });
      return;
    }

    const contacts = await getResolvedSafetyContacts({
      city: typeof req.query.city === "string" ? req.query.city : undefined,
      locality: typeof req.query.locality === "string" ? req.query.locality : undefined,
      venueId: typeof req.query.venueId === "string" ? req.query.venueId : undefined,
      category: typeof req.query.category === "string" ? req.query.category : undefined,
    });

    res.status(200).json({
      success: true,
      data: contacts,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to fetch safety contacts",
    });
  }
};

export const createSafetyContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      category,
      name,
      phone,
      alternatePhone,
      city,
      locality,
      address,
      notes,
      isNationalDefault,
      isActive,
      priority,
    } = req.body;

    if (!name || !phone || !category) {
      res.status(400).json({
        success: false,
        message: "category, name, and phone are required",
      });
      return;
    }

    const created = await SafetyContact.create({
      category,
      name: String(name).trim(),
      phone: String(phone).trim(),
      alternatePhone: alternatePhone ? String(alternatePhone).trim() : "",
      city: city ? String(city).trim() : "All",
      locality: locality ? String(locality).trim() : "",
      address: address ? String(address).trim() : "",
      notes: notes ? String(notes).trim() : "",
      isNationalDefault: Boolean(isNationalDefault),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      priority: Number.isFinite(Number(priority)) ? Number(priority) : 10,
    });

    res.status(201).json({
      success: true,
      data: { ...created.toObject(), id: String(created._id) },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to create safety contact",
    });
  }
};

export const updateSafetyContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updated = await SafetyContact.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ success: false, message: "Safety contact not found" });
      return;
    }

    res.status(200).json({
      success: true,
      data: { ...updated, id: String(updated._id) },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to update safety contact",
    });
  }
};

export const deleteSafetyContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await SafetyContact.findByIdAndDelete(id).lean();
    if (!deleted) {
      res.status(404).json({ success: false, message: "Safety contact not found" });
      return;
    }
    res.status(200).json({
      success: true,
      message: "Safety contact deleted",
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to delete safety contact",
    });
  }
};
