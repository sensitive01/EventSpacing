import { Request, Response, NextFunction } from "express";
import { Venue } from "../models/Venue";
import { config } from "../config/env";

interface ExtractedVenueFilters {
  eventType?: string;
  city?: string;
  locality?: string;
  capacityRange?: string;
  minGuests?: number;
  maxPrice?: number;
  isFreeVenueOnly?: boolean;
  venueType?: string;
}

const KNOWN_LOCALITIES = [
  "Indiranagar",
  "Whitefield",
  "Koramangala",
  "Jayanagar",
  "Sarakki",
  "MG Road",
  "Yelahanka",
  "Hebbal",
  "JP Nagar",
  "HSR Layout",
  "Marathahalli",
];

function parsePromptDeterministic(text: string): ExtractedVenueFilters {
  const lower = text.toLowerCase();
  const out: ExtractedVenueFilters = {};

  if (/free\s*(venue|hall|rental)|zero\s*rental/.test(lower)) {
    out.isFreeVenueOnly = true;
  }

  // Budget extraction: "under 50k", "below 1.5 lakh", "max 75000"
  const lakhMatch = lower.match(/(?:under|below|max|budget|upto|up to)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/);
  const kMatch = lower.match(/(?:under|below|max|budget|upto|up to)?\s*(\d+(?:\.\d+)?)\s*k\b/);
  const numBudgetMatch = lower.match(/(?:under|below|max|budget|upto|up to|₹|rs\.?)\s*([\d,]{4,7})/);

  if (lakhMatch) {
    out.maxPrice = Math.round(parseFloat(lakhMatch[1]) * 100000);
  } else if (kMatch) {
    out.maxPrice = Math.round(parseFloat(kMatch[1]) * 1000);
  } else if (numBudgetMatch) {
    const val = parseInt(numBudgetMatch[1].replace(/,/g, ""), 10);
    if (!isNaN(val) && val >= 1000) out.maxPrice = val;
  }

  // Guest count extraction
  const guestMatch = lower.match(/(\d{2,4})\s*(?:guests|people|pax|members|persons)/);
  if (guestMatch) {
    const g = parseInt(guestMatch[1], 10);
    out.minGuests = g;
    if (g <= 50) out.capacityRange = "upto_50";
    else if (g <= 100) out.capacityRange = "51_100";
    else if (g <= 300) out.capacityRange = "101_300";
    else if (g <= 500) out.capacityRange = "301_500";
    else out.capacityRange = "500_plus";
  }

  // Event type
  if (/wedding|marriage|shaadi|reception|sangeet|mehendi/.test(lower)) {
    out.eventType = "Marriage / Wedding";
  } else if (/birthday|bday/.test(lower)) {
    out.eventType = "Birthday Party";
  } else if (/corporate|conference|meeting|seminar|offsite/.test(lower)) {
    out.eventType = "Corporate Events";
  } else if (/engagement/.test(lower)) {
    out.eventType = "Engagement";
  }

  // Venue type
  if (/banquet/.test(lower)) out.venueType = "Banquet Hall";
  else if (/resort/.test(lower)) out.venueType = "Resort";
  else if (/lawn|garden|outdoor/.test(lower)) out.venueType = "Lawn / Farmhouse";
  else if (/convention/.test(lower)) out.venueType = "Convention Center";
  else if (/hotel/.test(lower)) out.venueType = "Hotel";

  // Locality
  for (const loc of KNOWN_LOCALITIES) {
    if (lower.includes(loc.toLowerCase())) {
      out.locality = loc;
      break;
    }
  }
  if (lower.includes("bengaluru") || lower.includes("bangalore")) {
    out.city = "Bengaluru";
  }

  return out;
}

async function callGeminiJson(promptText: string): Promise<any | null> {
  if (!config.geminiApiKey) {
    console.log("[VenueAI] GEMINI_API_KEY not configured -> using deterministic fallback");
    return null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(
      config.geminiApiKey
    )}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    clearTimeout(timer);
    if (!res.ok) {
      console.warn(`[VenueAI] Gemini HTTP ${res.status} -> using deterministic fallback`);
      return null;
    }
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      console.warn("[VenueAI] Gemini returned empty text -> using deterministic fallback");
      return null;
    }
    const tokens = data?.usageMetadata?.totalTokenCount;
    console.log(
      `[VenueAI] Gemini API call succeeded${tokens ? ` (tokens: ${tokens})` : ""}`
    );
    return JSON.parse(rawText);
  } catch (err: any) {
    console.warn(
      `[VenueAI] Gemini call failed (${err?.message || "unknown error"}) -> using deterministic fallback`
    );
    return null;
  }
}

function buildMongoFilter(f: ExtractedVenueFilters): Record<string, any> {
  const filter: Record<string, any> = {
    isActive: true,
    status: { $nin: ["under_review", "rejected", "draft", "suspended"] },
  };

  if (f.locality && f.locality !== "Bengaluru (All)" && f.locality !== "Any") {
    const reg = new RegExp(f.locality, "i");
    filter.$or = [{ "location.locality": reg }, { "location.city": reg }];
  } else if (f.city && f.city !== "Any") {
    filter["location.city"] = new RegExp(f.city, "i");
  }

  if (f.eventType && f.eventType !== "Any Occasion") {
    filter.eventTypes = { $in: [new RegExp(f.eventType.split("/")[0].trim(), "i")] };
  }

  if (f.venueType && f.venueType !== "Any") {
    filter.venueType = new RegExp(f.venueType.split("/")[0].trim(), "i");
  }

  if (f.capacityRange) {
    switch (f.capacityRange) {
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
  } else if (f.minGuests && f.minGuests > 0) {
    filter["capacity.maxGuests"] = { $gte: f.minGuests };
  }

  if (f.maxPrice && f.maxPrice > 0) {
    filter["pricing.pricePerDay"] = { $lte: f.maxPrice };
  }

  if (f.isFreeVenueOnly) {
    filter["pricing.hasFreeVenueOption"] = true;
  }

  return filter;
}

/**
 * POST /api/venues/ai-suggest
 * Hybrid Gemini AI + deterministic venue suggestion endpoint.
 */
export const aiSuggestVenues = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { prompt = "", answers = {} } = req.body || {};
    let usedAi = false;

    let parsedFromPrompt: ExtractedVenueFilters = {};
    if (typeof prompt === "string" && prompt.trim()) {
      const deterministic = parsePromptDeterministic(prompt);
      const aiExtracted = await callGeminiJson(
        `Extract venue search filters from this user request as JSON with optional keys: eventType (string), city (string), locality (string), capacityRange ("upto_50"|"51_100"|"101_300"|"301_500"|"500_plus"), minGuests (number), maxPrice (number in INR), isFreeVenueOnly (boolean), venueType (string like "Banquet Hall", "Resort", "Convention Center", "Hotel"). Request: "${prompt.trim()}"`
      );
      if (aiExtracted && typeof aiExtracted === "object") {
        usedAi = true;
        parsedFromPrompt = { ...deterministic, ...aiExtracted };
      } else {
        parsedFromPrompt = deterministic;
      }
    }

    const mergedFilters: ExtractedVenueFilters = {
      ...parsedFromPrompt,
      ...Object.fromEntries(
        Object.entries(answers || {}).filter(([, v]) => v !== undefined && v !== "" && v !== null)
      ),
    };

    const exactMongoFilter = buildMongoFilter(mergedFilters);
    const exactMatches = await Venue.find(exactMongoFilter)
      .sort({ rating: -1, reviewCount: -1 })
      .limit(10);

    let candidates = exactMatches;
    let isNearMiss = false;

    if (candidates.length === 0) {
      isNearMiss = true;
      candidates = await Venue.find({
        isActive: true,
        status: { $nin: ["under_review", "rejected", "draft", "suspended"] },
      })
        .sort({ rating: -1, reviewCount: -1 })
        .limit(8);
    }

    // Ask Gemini to rank top 4 & write personalized "Why this fits" reasons
    let headline = isNearMiss
      ? "No exact matches found — here are the closest venue recommendations:"
      : `Found ${exactMatches.length} venue(s) matching your event preferences:`;
    let aiRankings: Array<{ venueId: string; matchScore: number; reason: string }> = [];

    if (candidates.length > 0 && config.geminiApiKey) {
      const compactCandidates = candidates.map((v: any) => ({
        id: v._id.toString(),
        name: v.name,
        venueType: v.venueType,
        locality: v.location?.locality,
        city: v.location?.city,
        maxGuests: v.capacity?.maxGuests,
        pricePerDay: v.pricing?.pricePerDay,
        hasFreeVenueOption: Boolean(v.pricing?.hasFreeVenueOption),
        rating: v.rating,
      }));

      const rankResponse = await callGeminiJson(
        `You are Event Spacing's venue recommendation engine. Given user preferences ${JSON.stringify(
          mergedFilters
        )} (exactMatches=${exactMatches.length}) and candidates ${JSON.stringify(
          compactCandidates
        )}, return JSON: { "headline": string (1 short helpful sentence), "picks": [{ "venueId": string, "matchScore": number (70-99), "reason": string (max 18 words explaining why this venue fits) }] } selecting up to 4 best venues.`
      );

      if (rankResponse && Array.isArray(rankResponse.picks) && rankResponse.picks.length > 0) {
        usedAi = true;
        if (typeof rankResponse.headline === "string" && rankResponse.headline.trim()) {
          headline = rankResponse.headline.trim();
        }
        aiRankings = rankResponse.picks;
      }
    } else if (!config.geminiApiKey) {
      console.log("[VenueAI] Skipped Gemini ranking: GEMINI_API_KEY is empty in loaded .env");
    }

    const candidateById = new Map(candidates.map((v: any) => [v._id.toString(), v]));
    const orderedSuggestions =
      aiRankings.length > 0
        ? aiRankings
            .map((pick) => {
              const v: any = candidateById.get(String(pick.venueId));
              if (!v) return null;
              return {
                id: v._id.toString(),
                slug: v.slug,
                name: v.name,
                coverImage: v.coverImage,
                locality: v.location?.locality || "",
                city: v.location?.city || "Bengaluru",
                venueType: v.venueType,
                pricePerDay: v.pricing?.pricePerDay || 0,
                hasFreeVenueOption: Boolean(v.pricing?.hasFreeVenueOption),
                maxGuests: v.capacity?.maxGuests || 500,
                rating: v.rating || 4.8,
                matchScore: Math.min(99, Math.max(70, Number(pick.matchScore) || 92)),
                reason: pick.reason || "Great match for your event size and budget.",
              };
            })
            .filter(Boolean)
        : candidates.slice(0, 4).map((v: any, idx: number) => ({
            id: v._id.toString(),
            slug: v.slug,
            name: v.name,
            coverImage: v.coverImage,
            locality: v.location?.locality || "",
            city: v.location?.city || "Bengaluru",
            venueType: v.venueType,
            pricePerDay: v.pricing?.pricePerDay || 0,
            hasFreeVenueOption: Boolean(v.pricing?.hasFreeVenueOption),
            maxGuests: v.capacity?.maxGuests || 500,
            rating: v.rating || 4.8,
            matchScore: isNearMiss ? Math.max(75, 86 - idx * 3) : Math.max(85, 97 - idx * 3),
            reason: v.pricing?.hasFreeVenueOption
              ? `Offers ₹0 Hall Rental with catering • Up to ${v.capacity?.maxGuests || 500} guests`
              : `${v.venueType} in ${v.location?.locality || v.location?.city} • ₹${(
                  v.pricing?.pricePerDay || 0
                ).toLocaleString("en-IN")}/day`,
          }));

    console.log(
      `[VenueAI] Request completed | usedAi=${usedAi} | isNearMiss=${isNearMiss} | exactMatches=${exactMatches.length} | suggestions=${orderedSuggestions.length} | filters=${JSON.stringify(
        mergedFilters
      )}`
    );

    res.status(200).json({
      success: true,
      usedAi,
      isNearMiss,
      headline,
      totalExactMatches: exactMatches.length,
      appliedFilters: mergedFilters,
      suggestions: orderedSuggestions,
    });
  } catch (error) {
    next(error);
  }
};
