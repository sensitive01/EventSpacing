"use client";

/**
 * @file VenueWizardContext.tsx
 * @description React Context managing the unified state across all 6 steps of the "List Your Venue" onboarding flow.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { api } from "@/lib/api";
import {
  VenueWizardState,
  Step1Data,
  Step2Data,
  Step3Data,
  Step4Data,
  Step5Data,
  Step6Data,
} from "@/types/wizard";

/**
 * Clean initial state for Step 1: Basic Information.
 */
const cleanStep1: Step1Data = {
  venueName: "",
  businessName: "",
  venueType: "Banquet Hall",
  eventCategories: [],
  shortDescription: "",
  detailedDescription: "",
};

/**
 * Clean initial state for Step 2: Location and Contact.
 */
const cleanStep2: Step2Data = {
  addressLine1: "",
  addressLine2: "",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "",
  mapCoordinates: { lat: 12.9784, lng: 77.6408 },
  primaryContactName: "",
  phoneNumber: "",
  emailAddress: "",
  alternateContactNumber: "",
  website: "",
  showContactOnListing: true,
  safetyContacts: [],
};

/**
 * Clean initial state for Step 3: Amenities and Facilities.
 */
const cleanStep3: Step3Data = {
  selectedAmenities: [],
  totalCapacity: 0,
  seatingCapacity: 0,
  floatingCapacity: 0,
  numberOfHalls: 1,
  numberOfRooms: 0,
  halls: [],
  otherFacilities: "",
};

/**
 * Clean initial state for Step 4: Pricing and Availability.
 */
const cleanStep4: Step4Data = {
  activeTab: "pricing_packages",
  pricingType: "Per Day",
  startingPrice: 0,
  securityDeposit: 0,
  advancePaymentPercentage: 30,
  eventWisePricing: [],
  cancellationPolicyNotes: "",
};

/**
 * Clean initial state for Step 5: Photos and Media.
 */
const cleanStep5: Step5Data = {
  activeTab: "venue_photos",
  photos: [],
  videoTourUrl: "",
  floorPlanFiles: [],
  verificationDocuments: [],
};

/**
 * Clean initial state for Step 6: Review & Submit.
 */
const cleanStep6: Step6Data = {
  isInformationAccurate: false,
  agreeToTermsAndPrivacy: false,
  understandVerificationReview: false,
  submissionStatus: "draft",
};

/**
 * Sample test data for quick 1-click preview filling.
 */
const sampleStep1: Step1Data = {
  venueName: "The Grand Celebration Hall",
  businessName: "Grand Events Pvt Ltd",
  venueType: "Banquet Hall",
  eventCategories: ["Wedding", "Corporate Events", "Birthday Parties", "Get Together"],
  shortDescription: "Luxurious banquet hall with modern amenities, royal ambiance, and ample parking space.",
  detailedDescription: "The Grand Celebration Hall is an exquisite event destination located in the prime area of Indiranagar. Featuring opulent decor, customizable banquet configurations, state-of-the-art acoustics, and dedicated culinary spaces, it is designed to create unforgettable experiences for weddings, corporate conferences, and gala evenings.",
};

const sampleStep2: Step2Data = {
  addressLine1: "123, 100 Feet Road",
  addressLine2: "Near Metro Station, Indiranagar",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560038",
  mapCoordinates: { lat: 12.9784, lng: 77.6408 },
  primaryContactName: "Rajesh Kumar",
  phoneNumber: "9876543210",
  emailAddress: "contact@grandcelebration.com",
  alternateContactNumber: "9876543211",
  website: "https://www.grandcelebration.com",
  showContactOnListing: true,
};

const sampleStep3: Step3Data = {
  selectedAmenities: [
    "AC Hall",
    "Parking",
    "WiFi",
    "Power Backup",
    "Stage",
    "Sound System",
    "Dining Area",
    "Bridal Room",
    "Projector / AV Setup",
    "CCTV Security",
    "Valet Parking",
    "Elevator",
  ],
  totalCapacity: 600,
  seatingCapacity: 400,
  floatingCapacity: 600,
  numberOfHalls: 2,
  numberOfRooms: 4,
  halls: [
    {
      id: "space-1",
      name: "Grand Banquet Hall",
      spaceType: "Banquet Hall",
      seatingCapacity: 400,
      floatingCapacity: 600,
      pricePerDay: 85000,
      carpetAreaSqFt: 7200,
      isAirConditioned: true,
    },
    {
      id: "space-2",
      name: "Pre-Function & Dining Hall",
      spaceType: "Dining Hall",
      seatingCapacity: 220,
      floatingCapacity: 320,
      pricePerDay: 45000,
      carpetAreaSqFt: 3800,
      isAirConditioned: true,
    },
  ],
  otherFacilities: "Grand chandeliers, private green room for artists, separate catering kitchen, generator backup.",
};

const sampleStep4: Step4Data = {
  activeTab: "pricing_packages",
  pricingType: "Per Day",
  startingPrice: 85000,
  securityDeposit: 20000,
  advancePaymentPercentage: 30,
  eventWisePricing: [
    { id: "p-1", eventType: "Wedding", fullDayPrice: 85000, halfDayPrice: 55000, perHourPrice: 12000 },
    { id: "p-2", eventType: "Corporate Event", fullDayPrice: 50000, halfDayPrice: 35000, perHourPrice: 8000 },
    { id: "p-3", eventType: "Birthday Party", fullDayPrice: 40000, halfDayPrice: 28000, perHourPrice: 6000 },
  ],
  cancellationPolicyNotes: "100% refund if cancelled 30 days prior. 50% refund up to 15 days prior.",
};

const sampleStep5: Step5Data = {
  activeTab: "venue_photos",
  photos: [
    {
      id: "ph-1",
      url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80",
      tag: "Main Hall",
      isCover: true,
      fileSize: "2.4 MB",
    },
    {
      id: "ph-2",
      url: "https://images.unsplash.com/photo-1545232979-fbf6c63a6a12?auto=format&fit=crop&w=600&q=80",
      tag: "Stage Setup",
      isCover: false,
      fileSize: "1.8 MB",
    },
    {
      id: "ph-3",
      url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=600&q=80",
      tag: "Dining Area",
      isCover: false,
      fileSize: "3.1 MB",
    },
  ],
  videoTourUrl: "https://www.youtube.com/watch?v=example",
  floorPlanFiles: ["Main_Hall_Floor_Plan_v1.pdf"],
  verificationDocuments: ["Trade_License.pdf"],
};

/**
 * Context properties and dispatcher methods interface.
 */
export interface VenueWizardContextType {
  state: VenueWizardState;
  isLoadingEdit: boolean;
  isSavingEdit: boolean;
  saveEditMessage: string;
  loadVenueForEdit: (venueId: string) => Promise<void>;
  saveEditedVenue: () => Promise<boolean>;
  goToStep: (stepNumber: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  updateStep1: (data: Partial<Step1Data>) => void;
  updateStep2: (data: Partial<Step2Data>) => void;
  updateStep3: (data: Partial<Step3Data>) => void;
  updateStep4: (data: Partial<Step4Data>) => void;
  updateStep5: (data: Partial<Step5Data>) => void;
  updateStep6: (data: Partial<Step6Data>) => void;
  resetWizard: () => void;
  fillSampleData: () => void;
}

const VenueWizardContext = createContext<VenueWizardContextType | undefined>(undefined);

const STORAGE_KEY = "event_spacing_venue_draft";

/**
 * Provider component wrapping the venue onboarding funnel.
 * Handles client-side hydration, local persistence, step transitions, and validation.
 *
 * @param children - Child components rendering the wizard steps
 */
export const VenueWizardProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [saveEditMessage, setSaveEditMessage] = useState("");
  const [state, setState] = useState<VenueWizardState>(() => {
    return {
      editingVenueId: null,
      currentStep: 1,
      completedSteps: [],
      step1: cleanStep1,
      step2: cleanStep2,
      step3: cleanStep3,
      step4: cleanStep4,
      step5: cleanStep5,
      step6: cleanStep6,
    };
  });

  // Attempt restoring saved draft on client mount (only when not editing an existing venue)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("edit=")) {
      return;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setState(parsed);
      }
    } catch {
      // Ignore storage errors in private browsing or SSR
    }
  }, []);

  // Sync state to local storage on changes (only for new venue drafts)
  useEffect(() => {
    if (state.editingVenueId) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const loadVenueForEdit = useCallback(async (venueId: string) => {
    if (!venueId) return;
    setIsLoadingEdit(true);
    try {
      const res = await api.vendor.getVenues();
      const list = Array.isArray(res?.data) ? res.data : [];
      const v = list.find((item: any) => (item.id || item._id) === venueId);
      if (!v) {
        setIsLoadingEdit(false);
        return;
      }

      let storedUser: any = {};
      try {
        const raw = localStorage.getItem("es_vendor_user");
        if (raw) storedUser = JSON.parse(raw);
      } catch {
        // ignore
      }

      const fullAddr = String(v.location?.fullAddress || "");
      const addrParts = fullAddr.split(",").map((p: string) => p.trim()).filter(Boolean);
      const photoUrls: string[] = Array.from(
        new Set(
          [v.coverImage, ...(Array.isArray(v.images) ? v.images : [])].filter(Boolean)
        )
      );

      setState({
        editingVenueId: venueId,
        currentStep: 1,
        completedSteps: [1, 2, 3, 4, 5, 6],
        step1: {
          venueName: v.name || "",
          businessName: v.businessName || storedUser.businessName || v.name || "",
          venueType: v.venueType || "Banquet Hall",
          eventCategories: Array.isArray(v.eventTypes) ? v.eventTypes : [],
          shortDescription: v.shortDescription || "",
          detailedDescription: v.detailedDescription || v.shortDescription || "",
        },
        step2: {
          addressLine1: addrParts[0] || fullAddr || "",
          addressLine2: v.location?.locality || addrParts[1] || "",
          city: v.location?.city || "Bengaluru",
          state: "Karnataka",
          pincode: addrParts.find((p: string) => /^\d{6}$/.test(p)) || "560001",
          mapCoordinates: {
            lat: v.location?.coordinates?.lat || 12.9716,
            lng: v.location?.coordinates?.lng || 77.5946,
          },
          primaryContactName: storedUser.name || "",
          phoneNumber: storedUser.phone || "",
          emailAddress: storedUser.email || "",
          alternateContactNumber: "",
          website: "",
          showContactOnListing: true,
          safetyContacts: Array.isArray(v.safetyContacts) ? v.safetyContacts : [],
        },
        step3: {
          selectedAmenities: Array.isArray(v.amenities) ? v.amenities : [],
          totalCapacity: v.capacity?.maxGuests || 500,
          seatingCapacity: v.capacity?.seatingCapacity || 300,
          floatingCapacity: v.capacity?.floatingCapacity || v.capacity?.maxGuests || 500,
          numberOfHalls: v.capacity?.hallCount || (Array.isArray(v.spaces) && v.spaces.length > 0 ? v.spaces.length : 1),
          numberOfRooms: v.capacity?.roomCount ?? 0,
          halls: Array.isArray(v.spaces)
            ? v.spaces.map((sp: any, idx: number) => ({
                id: sp.id || `space-${idx + 1}`,
                name: sp.name || `Hall ${idx + 1}`,
                spaceType: sp.spaceType || v.venueType || "Banquet Hall",
                seatingCapacity: Number(sp.seatingCapacity || v.capacity?.seatingCapacity || 200),
                floatingCapacity: Number(sp.floatingCapacity || v.capacity?.floatingCapacity || 300),
                pricePerDay: Number(sp.pricePerDay || v.pricing?.pricePerDay || 50000),
                carpetAreaSqFt: sp.carpetAreaSqFt ? Number(sp.carpetAreaSqFt) : undefined,
                isAirConditioned:
                  typeof sp.isAirConditioned === "boolean" ? sp.isAirConditioned : true,
              }))
            : [],
          otherFacilities: "",
        },
        step4: {
          activeTab: "pricing_packages",
          pricingType: "Per Day",
          startingPrice: v.pricing?.pricePerDay || 25000,
          securityDeposit: v.pricing?.securityDeposit || 25000,
          advancePaymentPercentage: v.pricing?.advancePaymentPercent || 30,
          eventWisePricing: [],
          cancellationPolicyNotes: "",
          hasFreeVenueCateringOption: Boolean(v.pricing?.hasFreeVenueOption),
          freeVenueMinGuests: v.pricing?.freeVenueMinGuests || 200,
          freeVenuePlateStartingPrice: v.pricing?.freeVenuePlateStartingPrice || 950,
          cateringPreference: v.cateringPreference || "both",
        },
        step5: {
          activeTab: "venue_photos",
          photos: photoUrls.map((url, idx) => ({
            id: `existing-${idx}`,
            url,
            tag: idx === 0 ? "Main Hall" : "Gallery",
            isCover: idx === 0,
          })),
          videoTourUrl: v.videoUrl || "",
          floorPlanFiles: [],
          verificationDocuments: [],
        },
        step6: {
          isInformationAccurate: true,
          agreeToTermsAndPrivacy: true,
          understandVerificationReview: true,
          submissionStatus: "draft",
        },
      });
    } finally {
      setIsLoadingEdit(false);
    }
  }, []);

  /**
   * Navigates directly to a target step if valid.
   *
   * @param stepNumber - The step index (1-6) to navigate to
   */
  const goToStep = (stepNumber: number) => {
    if (stepNumber >= 1 && stepNumber <= 6) {
      setState((prev) => ({ ...prev, currentStep: stepNumber }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /**
   * Advances forward to the next step, marking the current step as completed.
   */
  const nextStep = () => {
    setState((prev) => {
      const nextStepNum = Math.min(prev.currentStep + 1, 6);
      const updatedCompleted = Array.from(new Set([...prev.completedSteps, prev.currentStep]));
      return {
        ...prev,
        currentStep: nextStepNum,
        completedSteps: updatedCompleted,
      };
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Moves back to the preceding step.
   */
  const prevStep = () => {
    setState((prev) => ({
      ...prev,
      currentStep: Math.max(prev.currentStep - 1, 1),
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Merges partial updates into Step 1 data.
   *
   * @param data - Partial fields for Step 1
   */
  const updateStep1 = (data: Partial<Step1Data>) => {
    setState((prev) => ({ ...prev, step1: { ...prev.step1, ...data } }));
  };

  /**
   * Merges partial updates into Step 2 data.
   *
   * @param data - Partial fields for Step 2
   */
  const updateStep2 = (data: Partial<Step2Data>) => {
    setState((prev) => ({ ...prev, step2: { ...prev.step2, ...data } }));
  };

  /**
   * Merges partial updates into Step 3 data.
   *
   * @param data - Partial fields for Step 3
   */
  const updateStep3 = (data: Partial<Step3Data>) => {
    setState((prev) => ({ ...prev, step3: { ...prev.step3, ...data } }));
  };

  /**
   * Merges partial updates into Step 4 data.
   *
   * @param data - Partial fields for Step 4
   */
  const updateStep4 = (data: Partial<Step4Data>) => {
    setState((prev) => ({ ...prev, step4: { ...prev.step4, ...data } }));
  };

  /**
   * Merges partial updates into Step 5 data.
   *
   * @param data - Partial fields for Step 5
   */
  const updateStep5 = (data: Partial<Step5Data>) => {
    setState((prev) => ({ ...prev, step5: { ...prev.step5, ...data } }));
  };

  /**
   * Merges partial updates into Step 6 data.
   *
   * @param data - Partial fields for Step 6
   */
  const updateStep6 = (data: Partial<Step6Data>) => {
    setState((prev) => ({ ...prev, step6: { ...prev.step6, ...data } }));
  };

  /**
   * Resets wizard to clean blank initial values.
   */
  const resetWizard = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setState({
      currentStep: 1,
      completedSteps: [],
      step1: cleanStep1,
      step2: cleanStep2,
      step3: cleanStep3,
      step4: cleanStep4,
      step5: cleanStep5,
      step6: cleanStep6,
    });
  };

  /**
   * Populates wizard with realistic sample data for fast testing.
   */
  const fillSampleData = () => {
    setState((prev) => ({
      ...prev,
      step1: sampleStep1,
      step2: sampleStep2,
      step3: sampleStep3,
      step4: sampleStep4,
      step5: sampleStep5,
      step6: {
        isInformationAccurate: true,
        agreeToTermsAndPrivacy: true,
        understandVerificationReview: true,
        submissionStatus: "draft",
      },
    }));
  };

  const saveEditedVenue = useCallback(async (): Promise<boolean> => {
    if (!state.editingVenueId) return false;
    setIsSavingEdit(true);
    setSaveEditMessage("");
    try {
      const { step1, step2, step3, step4, step5 } = state;
      const coverUrl =
        step5.photos.find((p) => p.isCover)?.url ||
        step5.photos[0]?.url ||
        "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80";

      const payload = {
        venueName: step1.venueName,
        businessName: step1.businessName,
        venueType: step1.venueType,
        eventCategories: step1.eventCategories,
        shortDescription: step1.shortDescription,
        detailedDescription: step1.detailedDescription,
        addressLine1: step2.addressLine1,
        addressLine2: step2.addressLine2,
        city: step2.city,
        locality: step2.addressLine2 || step2.city || "Bengaluru",
        state: step2.state,
        pincode: step2.pincode,
        primaryContactName: step2.primaryContactName,
        phoneNumber: step2.phoneNumber,
        emailAddress: step2.emailAddress,
        website: step2.website,
        safetyContacts: step2.safetyContacts || [],
        selectedAmenities: step3.selectedAmenities,
        seatingCapacity: step3.seatingCapacity,
        floatingCapacity: step3.floatingCapacity,
        totalCapacity: step3.totalCapacity,
        numberOfHalls: step3.numberOfHalls,
        numberOfRooms: step3.numberOfRooms || 0,
        ...(step3.numberOfHalls > 1 && Array.isArray(step3.halls) && step3.halls.length > 0
          ? {
              spaces: step3.halls.map((h, idx) => ({
                id: h.id || `space-${idx + 1}`,
                name: h.name?.trim() || `Hall ${idx + 1}`,
                spaceType: h.spaceType || step1.venueType || "Banquet Hall",
                seatingCapacity: Number(h.seatingCapacity || step3.seatingCapacity || 200),
                floatingCapacity: Number(h.floatingCapacity || step3.floatingCapacity || 300),
                pricePerDay: Number(h.pricePerDay || step4.startingPrice || 50000),
                halfDayPrice: Math.round(Number(h.pricePerDay || step4.startingPrice || 50000) * 0.6),
                perHourPrice: Math.round(Number(h.pricePerDay || step4.startingPrice || 50000) * 0.12),
                isAirConditioned: Boolean(h.isAirConditioned),
                carpetAreaSqFt: h.carpetAreaSqFt ? Number(h.carpetAreaSqFt) : undefined,
              })),
            }
          : {}),
        pricePerDay: step4.startingPrice || 120000,
        halfDayPrice:
          step4.eventWisePricing?.[0]?.halfDayPrice ||
          Math.round((step4.startingPrice || 120000) * 0.6),
        perHourPrice:
          step4.eventWisePricing?.[0]?.perHourPrice ||
          Math.round((step4.startingPrice || 120000) * 0.12),
        securityDeposit: step4.securityDeposit || 25000,
        advancePaymentPercentage: step4.advancePaymentPercentage || 30,
        eventWisePricing: step4.eventWisePricing,
        cancellationPolicyNotes: step4.cancellationPolicyNotes,
        hasFreeVenueOption: Boolean(step4.hasFreeVenueCateringOption),
        freeVenueMinGuests: step4.hasFreeVenueCateringOption
          ? step4.freeVenueMinGuests || 200
          : undefined,
        freeVenuePlateStartingPrice: step4.hasFreeVenueCateringOption
          ? step4.freeVenuePlateStartingPrice || 950
          : undefined,
        cateringPreference: step4.cateringPreference || "both",
        coverImage: coverUrl,
        galleryImages: step5.photos.map((p) => p.url),
        videoTourUrl: step5.videoTourUrl,
      };

      await api.vendor.updateVenue(state.editingVenueId, payload);
      setSaveEditMessage("All venue changes saved successfully!");
      setTimeout(() => setSaveEditMessage(""), 4000);
      return true;
    } catch {
      setSaveEditMessage("Failed to save venue changes. Please try again.");
      return false;
    } finally {
      setIsSavingEdit(false);
    }
  }, [state]);

  return (
    <VenueWizardContext.Provider
      value={{
        state,
        isLoadingEdit,
        isSavingEdit,
        saveEditMessage,
        loadVenueForEdit,
        saveEditedVenue,
        goToStep,
        nextStep,
        prevStep,
        updateStep1,
        updateStep2,
        updateStep3,
        updateStep4,
        updateStep5,
        updateStep6,
        resetWizard,
        fillSampleData,
      }}
    >
      {children}
    </VenueWizardContext.Provider>
  );
};

/**
 * Custom React hook for accessing the Venue Wizard Context.
 * Throws an error if invoked outside of VenueWizardProvider.
 *
 * @returns VenueWizardContextType object
 */
export const useVenueWizard = (): VenueWizardContextType => {
  const context = useContext(VenueWizardContext);
  if (!context) {
    throw new Error("useVenueWizard must be used within a VenueWizardProvider");
  }
  return context;
};
