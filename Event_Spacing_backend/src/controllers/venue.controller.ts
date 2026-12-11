import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Venue } from "../models/Venue";
import { Inquiry } from "../models/Inquiry";
import { Booking } from "../models/Booking";
import { CalendarOverride } from "../models/CalendarOverride";

export const getVenues = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      q,
      city,
      locality,
      eventType,
      venueType,
      capacityRange,
      minGuests,
      guestCount,
      minPrice,
      maxPrice,
      budgetTier,
      budgetFriendly,
      maxPricePerPlate,
      foodPreference,
      eventDate,
      startDate,
      endDate,
      isFreeVenueOnly,
      amenities,
      sortBy,
      page = "1",
      limit = "12",
    } = req.query;

    const filter: any = {
      isActive: true,
      status: { $nin: ["under_review", "rejected", "draft"] },
    };

    // Text search query
    if (q && typeof q === "string" && q.trim()) {
      const searchRegex = new RegExp(q.trim(), "i");
      filter.$or = [
        { name: searchRegex },
        { "location.locality": searchRegex },
        { shortDescription: searchRegex },
        { eventTypes: searchRegex },
        { venueType: searchRegex },
      ];
    }

    // City filter
    if (city && typeof city === "string" && city.trim() !== "All Cities") {
      filter["location.city"] = new RegExp(`^${city.trim()}$`, "i");
    }

    // Locality filter (supports comma-separated string or array)
    if (locality) {
      const localities = Array.isArray(locality)
        ? (locality as string[])
        : (locality as string).split(",").map((l) => l.trim());
      if (localities.length > 0 && !localities.includes("All Localities") && !localities.includes("Bengaluru")) {
        filter["location.locality"] = { $in: localities.map((l) => new RegExp(`^${String(l)}$`, "i")) };
      }
    }

    // Event Category / Type filter
    if (eventType) {
      const types = Array.isArray(eventType)
        ? (eventType as string[])
        : (eventType as string).split(",").map((t) => t.trim());
      if (types.length > 0 && !types.includes("All Events")) {
        filter.eventTypes = { $in: types.map((t) => new RegExp(String(t), "i")) };
      }
    }

    // Venue Type filter
    if (venueType) {
      const vTypes = Array.isArray(venueType)
        ? (venueType as string[])
        : (venueType as string).split(",").map((v) => v.trim());
      if (vTypes.length > 0 && !vTypes.includes("All Types")) {
        filter.venueType = { $in: vTypes.map((v) => new RegExp(`^${String(v)}$`, "i")) };
      }
    }

    // Capacity range
    if (capacityRange && typeof capacityRange === "string") {
      switch (capacityRange) {
        case "upto_50":
          filter["capacity.maxGuests"] = { $lte: 50 };
          break;
        case "51_100":
          filter["capacity.maxGuests"] = { $gte: 51, $lte: 100 };
          break;
        case "101_300":
          filter["capacity.maxGuests"] = { $gte: 101, $lte: 300 };
          break;
        case "301_500":
          filter["capacity.maxGuests"] = { $gte: 301, $lte: 500 };
          break;
        case "500_plus":
          filter["capacity.maxGuests"] = { $gte: 500 };
          break;
      }
    } else if (guestCount) {
      const parsedGuests = parseInt(guestCount as string, 10);
      if (!isNaN(parsedGuests) && parsedGuests > 0) {
        filter["capacity.maxGuests"] = { $gte: parsedGuests };
        if (String(isFreeVenueOnly) === "true") {
          const minGuestsCondition = [
            { "pricing.freeVenueMinGuests": { $exists: false } },
            { "pricing.freeVenueMinGuests": null },
            { "pricing.freeVenueMinGuests": { $lte: parsedGuests } },
          ];
          if (filter.$or) {
            filter.$and = [...(filter.$and || []), { $or: filter.$or }, { $or: minGuestsCondition }];
            delete filter.$or;
          } else {
            filter.$or = minGuestsCondition;
          }
        }
      }
    } else if (minGuests) {
      filter["capacity.maxGuests"] = { $gte: parseInt(minGuests as string, 10) };
    }

    // Food / Catering Preference (Veg / Non-Veg / Doesn't Matter)
    if (foodPreference && typeof foodPreference === "string") {
      const fp = foodPreference.trim().toLowerCase();
      if (fp === "veg") {
        filter.cateringPreference = { $in: ["veg", "both", null] };
      } else if (fp === "non_veg") {
        filter.cateringPreference = { $in: ["non_veg", "both", null] };
      }
    }

    // Price range (minPrice / maxPrice / budgetTier / budgetFriendly)
    const priceQuery: Record<string, number> = {};
    if (minPrice) {
      const parsedMinPrice = parseInt(minPrice as string, 10);
      if (!isNaN(parsedMinPrice) && parsedMinPrice >= 0) {
        priceQuery.$gte = parsedMinPrice;
      }
    }
    if (maxPrice) {
      const parsedMaxPrice = parseInt(maxPrice as string, 10);
      if (!isNaN(parsedMaxPrice) && parsedMaxPrice > 0) {
        priceQuery.$lte = parsedMaxPrice;
      }
    }

    if (budgetTier && typeof budgetTier === "string") {
      const tierCeilingMap: Record<string, number> = {
        under_25k: 25000,
        under_50k: 50000,
        under_1l: 100000,
      };
      const tierCap = tierCeilingMap[budgetTier];
      if (tierCap) {
        priceQuery.$lte = priceQuery.$lte ? Math.min(priceQuery.$lte, tierCap) : tierCap;
      }
    }

    if (Object.keys(priceQuery).length > 0) {
      filter["pricing.pricePerDay"] = priceQuery;
    }

    // Budget Friendly quick filter (<= 50,000/day or Free Venue Plan)
    if (String(budgetFriendly) === "true") {
      const budgetCondition = [
        { "pricing.pricePerDay": { $lte: 50000 } },
        { "pricing.hasFreeVenueOption": true },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: budgetCondition }];
        delete filter.$or;
      } else {
        filter.$or = budgetCondition;
      }
    }

    // Max Price Per Plate filter
    if (maxPricePerPlate) {
      const parsedPlateMax = parseInt(maxPricePerPlate as string, 10);
      if (!isNaN(parsedPlateMax) && parsedPlateMax > 0) {
        filter["pricing.pricePerPlate"] = { $gt: 0, $lte: parsedPlateMax };
      }
    }

    // Free Venue Only filter
    if (String(isFreeVenueOnly) === "true") {
      filter["pricing.hasFreeVenueOption"] = true;
    }

    // Event Date / Date Range availability filter (YYYY-MM-DD)
    const rangeStart =
      typeof startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())
        ? startDate.trim()
        : typeof eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(eventDate.trim())
        ? eventDate.trim()
        : "";
    const rangeEnd =
      typeof endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())
        ? endDate.trim()
        : rangeStart;

    if (rangeStart) {
      const datesInRange: string[] = [];
      const cursor = new Date(`${rangeStart}T00:00:00Z`);
      const endDt = new Date(`${(rangeEnd >= rangeStart ? rangeEnd : rangeStart)}T00:00:00Z`);
      while (cursor <= endDt && datesInRange.length < 31) {
        datesInRange.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      const [bookingsInRange, overridesInRange] = await Promise.all([
        Booking.find({
          bookingType: "venue",
          eventDate: { $in: datesInRange },
          timeSlot: "Full Day (8 AM - 11 PM)",
          status: { $in: ["confirmed", "pending", "pending_approval"] },
          venueId: { $ne: null },
        }).select("venueId eventDate"),
        CalendarOverride.find({
          date: { $in: datesInRange },
          status: { $in: ["blocked", "booked"] },
        }).select("venueId date"),
      ]);

      const blockedDatesByVenue = new Map<string, Set<string>>();
      for (const b of bookingsInRange) {
        if (!b.venueId) continue;
        const vid = b.venueId.toString();
        if (!blockedDatesByVenue.has(vid)) blockedDatesByVenue.set(vid, new Set());
        blockedDatesByVenue.get(vid)!.add(b.eventDate);
      }
      for (const o of overridesInRange) {
        if (!o.venueId) continue;
        const vid = o.venueId.toString();
        if (!blockedDatesByVenue.has(vid)) blockedDatesByVenue.set(vid, new Set());
        blockedDatesByVenue.get(vid)!.add(o.date);
      }

      const fullyBlockedIds = Array.from(blockedDatesByVenue.entries())
        .filter(([, blockedSet]) => blockedSet.size >= datesInRange.length)
        .map(([vid]) => new mongoose.Types.ObjectId(vid));

      if (fullyBlockedIds.length > 0) {
        filter._id = { $nin: fullyBlockedIds };
      }
    }

    // Amenities
    if (amenities) {
      const amenitiesList = Array.isArray(amenities)
        ? (amenities as string[])
        : (amenities as string).split(",").map((a) => a.trim());
      if (amenitiesList.length > 0) {
        filter.amenities = { $all: amenitiesList };
      }
    }

    // Sorting
    const effectiveSortBy =
      typeof sortBy === "string" && sortBy.trim()
        ? sortBy.trim()
        : String(budgetFriendly) === "true" || (typeof budgetTier === "string" && budgetTier !== "any")
        ? "price_low_high"
        : "recommended";

    let sortOptions: any = { rating: -1 };
    switch (effectiveSortBy) {
      case "price_low_high":
        sortOptions = { "pricing.pricePerDay": 1 };
        break;
      case "price_high_low":
        sortOptions = { "pricing.pricePerDay": -1 };
        break;
      case "rating_high_low":
        sortOptions = { rating: -1, reviewCount: -1 };
        break;
      case "recommended":
      default:
        sortOptions = { badge: 1, rating: -1 };
        break;
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [venues, totalCount] = await Promise.all([
      Venue.find(filter).sort(sortOptions).skip(skip).limit(limitNum),
      Venue.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: venues,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedVenues = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let venues = await Venue.find({
      isActive: true,
      status: { $nin: ["under_review", "rejected", "draft"] },
      badge: { $in: ["Popular", "Featured", "Free Venue Plan", "Premium", "New", "Live"] },
    })
      .sort({ rating: -1, createdAt: -1 })
      .limit(6);

    if (venues.length === 0) {
      venues = await Venue.find({
        isActive: true,
        status: { $nin: ["under_review", "rejected", "draft"] },
      })
        .sort({ createdAt: -1 })
        .limit(6);
    }

    res.status(200).json({
      success: true,
      data: venues,
    });
  } catch (error) {
    next(error);
  }
};

export const getVenueBySlugOrId = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const slugOrId = (req.params.slugOrId as string) || "";

    let venue = null;
    if (mongoose.Types.ObjectId.isValid(slugOrId)) {
      venue = await Venue.findById(slugOrId);
    }

    if (!venue) {
      venue = await Venue.findOne({ slug: slugOrId.toLowerCase() });
    }

    if (!venue) {
      res.status(404).json({
        success: false,
        message: "Venue not found with the requested identifier.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: venue,
    });
  } catch (error) {
    next(error);
  }
};

export const inquireVenue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { name, email, phone, eventType, eventDate, guestCount, message } = req.body;

    const venue = await Venue.findById(id);
    if (!venue) {
      res.status(404).json({
        success: false,
        message: "Venue not found.",
      });
      return;
    }

    const inquiry = await Inquiry.create({
      inquiryType: "venue",
      venueId: venue._id,
      venueName: venue.name,
      name,
      email,
      phone,
      eventType,
      eventDate,
      guestCount,
      message,
    });

    res.status(201).json({
      success: true,
      message: `Your inquiry for ${venue.name} has been sent successfully. The venue manager will contact you shortly.`,
      data: inquiry,
    });
  } catch (error) {
    next(error);
  }
};

export const onboardVenue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const wizardData = req.body;
    const {
      venueName,
      businessName,
      venueType,
      eventCategories,
      shortDescription,
      detailedDescription,
      city,
      locality,
      addressLine1,
      seatingCapacity,
      totalCapacity,
      floatingCapacity,
      numberOfHalls,
      pricePerDay,
      hasFreeVenueOption,
      hasFreeVenueCateringOption,
      freeVenueMinGuests,
      freeVenuePlateStartingPrice,
      cateringPreference,
      safetyContacts,
      selectedAmenities,
      coverImage,
      galleryImages,
    } = wizardData;

    const slug = (venueName || "venue")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") + "-" + Date.now().toString().slice(-4);

    const newVenue = await Venue.create({
      name: venueName,
      businessName,
      slug,
      venueType: venueType || "Banquet Hall",
      coverImage: coverImage || "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80",
      images: galleryImages && galleryImages.length > 0 ? galleryImages : [coverImage],
      location: {
        city: city || "Bengaluru",
        locality: locality || "Indiranagar",
        fullAddress: addressLine1 || "Bengaluru, Karnataka",
      },
      capacity: {
        minGuests: 50,
        maxGuests: totalCapacity || floatingCapacity || 500,
        seatingCapacity: seatingCapacity || 300,
        floatingCapacity: floatingCapacity || 500,
        hallCount: numberOfHalls || 1,
      },
      pricing: {
        pricePerDay: pricePerDay || 75000,
        hasFreeVenueOption: Boolean(hasFreeVenueOption || hasFreeVenueCateringOption),
        freeVenueMinGuests:
          hasFreeVenueOption || hasFreeVenueCateringOption
            ? Number(freeVenueMinGuests || 200)
            : undefined,
        freeVenuePlateStartingPrice:
          hasFreeVenueOption || hasFreeVenueCateringOption
            ? Number(freeVenuePlateStartingPrice || 950)
            : undefined,
        currency: "INR",
      },
      cateringPreference:
        cateringPreference && ["veg", "non_veg", "both"].includes(cateringPreference)
          ? cateringPreference
          : "both",
      safetyContacts: Array.isArray(safetyContacts)
        ? safetyContacts
            .filter((sc: any) => sc?.name && sc?.phone)
            .map((sc: any) => ({
              category: sc.category || "security",
              name: String(sc.name).trim(),
              phone: String(sc.phone).trim(),
              notes: sc.notes ? String(sc.notes).trim() : "",
            }))
        : [],
      amenities: selectedAmenities || ["AC Hall", "Parking", "WiFi"],
      eventTypes: eventCategories || ["Marriage / Wedding", "Reception", "Birthday"],
      shortDescription: shortDescription || "Newly registered venue in Bengaluru",
      detailedDescription,
      badge: hasFreeVenueOption || hasFreeVenueCateringOption ? "Free Venue Plan" : "New",
      isVerified: false,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Venue submitted successfully! Our team will verify and activate your listing.",
      data: newVenue,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public Endpoint: Get all confirmed and completed booked slots for a venue
 * Used by Customer UI to disable booked slots and prevent double bookings.
 */
export const getVenueBookedSlots = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const slugOrId = String(req.params.slugOrId || "");
    let venue = null;
    if (mongoose.Types.ObjectId.isValid(slugOrId)) {
      venue = await Venue.findById(slugOrId);
    }
    if (!venue) {
      venue = await Venue.findOne({ slug: slugOrId.toLowerCase() });
    }

    if (!venue) {
      res.status(404).json({
        success: false,
        message: "Venue not found.",
      });
      return;
    }

    // Query all non-cancelled bookings for this venue
    const bookings = await Booking.find({
      venueId: venue._id,
      status: { $in: ["confirmed", "completed"] },
    }).select("eventDate timeSlot selectedSpaceName bookingRef -_id");

    // Also include vendor-blocked maintenance dates from MongoDB calendar overrides
    const blockedOverrides = await CalendarOverride.find({
      venueId: venue._id,
      status: "blocked",
    }).select("date -_id");

    const blockedSlots = blockedOverrides.map((s: any) => ({
      eventDate: s.date,
      timeSlot: "Full Day (8 AM - 11 PM)",
      selectedSpaceName: "All Spaces (Maintenance)",
      bookingRef: "MAINTENANCE-BLOCKED",
    }));

    const combinedSlots = [...bookings, ...blockedSlots];

    res.status(200).json({
      success: true,
      count: combinedSlots.length,
      data: combinedSlots,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteVenue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await Venue.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: "Venue deleted", data: deleted });
  } catch (err) {
    next(err);
  }
};

export const purgeDemoVenues = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const deleted = await Venue.deleteMany({ name: { $ne: "VenueBk" } });
    res.status(200).json({
      success: true,
      message: `Deleted ${deleted.deletedCount} demo venues. Only VenueBk is preserved.`,
      deletedCount: deleted.deletedCount,
    });
  } catch (err) {
    next(err);
  }
};


