import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { User } from "../models/User";
import { Venue } from "../models/Venue";

const TARGET_PHONE = "9790416823";

async function run() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/event_spacing";
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  let vendor = await User.findOne({
    phone: { $in: [TARGET_PHONE, `+91${TARGET_PHONE}`, `91${TARGET_PHONE}`] },
  });

  if (!vendor) {
    vendor = await User.create({
      name: "Vendor Partner 6823",
      phone: TARGET_PHONE,
      role: "vendor",
      businessName: "Prime Celebration Venues",
      companyName: "Prime Celebration Venues",
      kycStatus: "verified",
      isPhoneVerified: true,
    });
    console.log("Created vendor user:", vendor._id.toString());
  } else {
    if (vendor.role === "customer") vendor.role = "vendor";
    if (vendor.kycStatus !== "verified") vendor.kycStatus = "verified";
    await vendor.save();
    console.log("Found existing vendor user:", vendor._id.toString());
  }

  const sampleVenues = [
    {
      name: "Lotus Terrace Rooftop",
      slug: "lotus-terrace-rooftop-6823",
      venueType: "Rooftop Lounge",
      coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80"],
      badge: "Budget Friendly",
      rating: 4.6,
      reviewCount: 18,
      location: {
        city: "Bengaluru",
        locality: "Indiranagar",
        fullAddress: "100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038",
      },
      capacity: { minGuests: 15, maxGuests: 45, seatingCapacity: 35, floatingCapacity: 45, hallCount: 1 },
      pricing: {
        pricePerDay: 18000,
        halfDayPrice: 11000,
        perHourPrice: 2500,
        securityDeposit: 5000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: false,
      },
      cateringPreference: "both",
      amenities: ["AC Hall", "WiFi", "Music & DJ", "Parking"],
      eventTypes: ["Birthday Party", "Engagement", "Any Occasion"],
      shortDescription: "Cozy budget-friendly rooftop lounge for intimate birthdays and engagements in Indiranagar.",
    },
    {
      name: "Emerald Courtyard Hall",
      slug: "emerald-courtyard-hall-6823",
      venueType: "Banquet Hall",
      coverImage: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80"],
      badge: "Free Venue Plan",
      rating: 4.7,
      reviewCount: 24,
      location: {
        city: "Bengaluru",
        locality: "Koramangala",
        fullAddress: "80 Feet Road, 4th Block, Koramangala, Bengaluru, Karnataka 560034",
      },
      capacity: { minGuests: 30, maxGuests: 90, seatingCapacity: 70, floatingCapacity: 90, hallCount: 1 },
      pricing: {
        pricePerDay: 38000,
        halfDayPrice: 22000,
        perHourPrice: 4500,
        securityDeposit: 10000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: true,
        freeVenueMinGuests: 60,
        freeVenuePlateStartingPrice: 650,
      },
      cateringPreference: "veg",
      amenities: ["AC Hall", "In-house Catering", "Parking", "Stage & Lighting"],
      eventTypes: ["Birthday Party", "Reception", "Engagement"],
      shortDescription: "Pure-veg banquet hall with Free Venue offer for 60+ guests in Koramangala.",
    },
    {
      name: "Sapphire Executive Suites",
      slug: "sapphire-executive-suites-6823",
      venueType: "Conference Hall",
      coverImage: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80"],
      badge: "Popular",
      rating: 4.8,
      reviewCount: 31,
      location: {
        city: "Bengaluru",
        locality: "Whitefield",
        fullAddress: "ITPL Main Road, Whitefield, Bengaluru, Karnataka 560066",
      },
      capacity: { minGuests: 40, maxGuests: 200, seatingCapacity: 150, floatingCapacity: 200, hallCount: 2 },
      pricing: {
        pricePerDay: 45000,
        halfDayPrice: 28000,
        perHourPrice: 6000,
        securityDeposit: 15000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: false,
      },
      cateringPreference: "both",
      amenities: ["AC Hall", "WiFi", "Projector & AV", "Valet Parking", "Power Backup"],
      eventTypes: ["Corporate Events", "Conference", "Any Occasion"],
      shortDescription: "Modern corporate conference & seminar venue under ₹50,000/day in Whitefield.",
    },
    {
      name: "Aurelia Garden Lawn",
      slug: "aurelia-garden-lawn-6823",
      venueType: "Outdoor Lawn",
      coverImage: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80"],
      badge: "Free Venue Plan",
      rating: 4.9,
      reviewCount: 42,
      location: {
        city: "Bengaluru",
        locality: "Yelahanka",
        fullAddress: "Bellary Road, Yelahanka, Bengaluru, Karnataka 560064",
      },
      capacity: { minGuests: 100, maxGuests: 450, seatingCapacity: 320, floatingCapacity: 450, hallCount: 2 },
      pricing: {
        pricePerDay: 85000,
        halfDayPrice: 50000,
        perHourPrice: 10000,
        securityDeposit: 20000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: true,
        freeVenueMinGuests: 200,
        freeVenuePlateStartingPrice: 750,
      },
      cateringPreference: "both",
      amenities: ["Outdoor Lawn", "Valet Parking", "Bridal Suite", "Stage & Lighting", "Power Backup"],
      eventTypes: ["Marriage / Wedding", "Reception", "Engagement"],
      shortDescription: "Spacious outdoor wedding lawn with Free Venue catering plan (Veg & Non-Veg) for 200+ guests.",
    },
    {
      name: "Royal Spice Banquet",
      slug: "royal-spice-banquet-6823",
      venueType: "Banquet Hall",
      coverImage: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80"],
      badge: "Free Venue Plan",
      rating: 4.6,
      reviewCount: 19,
      location: {
        city: "Bengaluru",
        locality: "HSR Layout",
        fullAddress: "27th Main Road, Sector 1, HSR Layout, Bengaluru, Karnataka 560102",
      },
      capacity: { minGuests: 80, maxGuests: 300, seatingCapacity: 220, floatingCapacity: 300, hallCount: 1 },
      pricing: {
        pricePerDay: 65000,
        halfDayPrice: 40000,
        perHourPrice: 8000,
        securityDeposit: 15000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: true,
        freeVenueMinGuests: 150,
        freeVenuePlateStartingPrice: 900,
      },
      cateringPreference: "non_veg",
      amenities: ["AC Hall", "In-house Catering", "Music & DJ", "Parking"],
      eventTypes: ["Marriage / Wedding", "Engagement", "Reception"],
      shortDescription: "Non-Veg specialty banquet hall with Free Venue offer for 150+ guests in HSR Layout.",
    },
    {
      name: "Velvet Palms Resort",
      slug: "velvet-palms-resort-6823",
      venueType: "Resort",
      coverImage: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"],
      badge: "Featured",
      rating: 4.9,
      reviewCount: 55,
      location: {
        city: "Bengaluru",
        locality: "Electronic City",
        fullAddress: "Phase 1, Hosur Road, Electronic City, Bengaluru, Karnataka 560100",
      },
      capacity: { minGuests: 150, maxGuests: 600, seatingCapacity: 400, floatingCapacity: 600, hallCount: 3 },
      pricing: {
        pricePerDay: 165000,
        halfDayPrice: 95000,
        perHourPrice: 20000,
        securityDeposit: 35000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: false,
      },
      cateringPreference: "both",
      amenities: ["Poolside", "AC Hall", "Valet Parking", "Rooms Available", "Power Backup"],
      eventTypes: ["Marriage / Wedding", "Corporate Events", "Reception"],
      shortDescription: "Luxury poolside resort for destination-style weddings and corporate offsites in Electronic City.",
    },
    {
      name: "Grandeur Convention Palace",
      slug: "grandeur-convention-palace-6823",
      venueType: "Convention Center",
      coverImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80"],
      badge: "Premium",
      rating: 4.9,
      reviewCount: 68,
      location: {
        city: "Bengaluru",
        locality: "JP Nagar",
        fullAddress: "Outer Ring Road, JP Nagar 3rd Phase, Bengaluru, Karnataka 560078",
      },
      capacity: { minGuests: 300, maxGuests: 900, seatingCapacity: 650, floatingCapacity: 900, hallCount: 3 },
      pricing: {
        pricePerDay: 250000,
        halfDayPrice: 150000,
        perHourPrice: 30000,
        securityDeposit: 50000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: false,
      },
      cateringPreference: "both",
      amenities: ["AC Hall", "Valet Parking", "Bridal Suite", "Stage & Lighting", "Power Backup"],
      eventTypes: ["Marriage / Wedding", "Reception", "Corporate Events"],
      shortDescription: "Grand 900-guest convention palace for royal weddings and large-scale receptions.",
    },
    {
      name: "Breeze Bistro Party Hall",
      slug: "breeze-bistro-party-hall-6823",
      venueType: "Party Hall",
      coverImage: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80",
      images: ["https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80"],
      badge: "Free Venue Plan",
      rating: 4.5,
      reviewCount: 14,
      location: {
        city: "Bengaluru",
        locality: "Indiranagar",
        fullAddress: "12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560008",
      },
      capacity: { minGuests: 20, maxGuests: 75, seatingCapacity: 60, floatingCapacity: 75, hallCount: 1 },
      pricing: {
        pricePerDay: 22000,
        halfDayPrice: 14000,
        perHourPrice: 3000,
        securityDeposit: 5000,
        advancePaymentPercent: 30,
        currency: "INR",
        hasFreeVenueOption: true,
        freeVenueMinGuests: 50,
        freeVenuePlateStartingPrice: 550,
      },
      cateringPreference: "veg",
      amenities: ["AC Hall", "WiFi", "Music & DJ", "In-house Catering"],
      eventTypes: ["Birthday Party", "Any Occasion", "Engagement"],
      shortDescription: "Affordable Veg party hall under ₹25k with Free Venue offer for 50+ guests.",
    },
  ];

  for (const v of sampleVenues) {
    await Venue.findOneAndUpdate(
      { slug: v.slug },
      {
        $set: {
          ...v,
          vendorId: vendor._id,
          businessName: vendor.businessName || "Prime Celebration Venues",
          isVerified: true,
          isActive: true,
          status: "live",
          spaces: [
            {
              id: "space-1",
              name: `${v.name} Main Hall`,
              spaceType: v.venueType,
              seatingCapacity: v.capacity.seatingCapacity,
              floatingCapacity: v.capacity.floatingCapacity,
              pricePerDay: v.pricing.pricePerDay,
              halfDayPrice: v.pricing.halfDayPrice,
              perHourPrice: v.pricing.perHourPrice,
              isAirConditioned: true,
            },
          ],
        },
      },
      { upsert: true, new: true }
    );
    console.log("Upserted venue:", v.name);
  }

  console.log(`Done! Seeded ${sampleVenues.length} venues for vendor ${TARGET_PHONE}.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
