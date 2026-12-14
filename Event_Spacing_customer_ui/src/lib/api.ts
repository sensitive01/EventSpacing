/**
 * @file api.ts
 * @description Centralized HTTP API client using Axios with Request & Response Interceptors for Event Spacing.
 */

import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosError } from "axios";

const rawUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://eventspacing.onrender.com/api");
const API_BASE_URL = rawUrl.endsWith("/api")
  ? rawUrl
  : `${rawUrl.replace(/\/$/, "")}/api`;

/**
 * Configure dedicated Axios instance
 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * 1. REQUEST INTERCEPTOR:
 * Automatically injects the JWT Bearer token from localStorage into Authorization headers.
 */
httpClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("es_auth_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * 2. RESPONSE INTERCEPTOR:
 * Extracts response data and handles global error codes (e.g. 401 Token Expiry, 403, 500).
 */
httpClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Unwraps response payload directly
    return response.data;
  },
  (error: AxiosError<any>) => {
    if (typeof window !== "undefined" && error.response) {
      const status = error.response.status;

      // Token expired or invalid session
      if (status === 401) {
        console.warn("[Axios Interceptor] Unauthorized request (401). Clearing stored auth token.");
        localStorage.removeItem("es_auth_token");
        localStorage.removeItem("es_user");

        // Optional: redirect to signin if user was attempting a protected action
        if (!window.location.pathname.includes("/signin")) {
          // Allow caller to catch before redirect or handle gracefully
        }
      }
    }

    // Standardize error message for frontend toast/error banners
    const serverMessage =
      error.response?.data?.message ||
      (error.response?.data?.errors ? error.response.data.errors.map((e: any) => e.message).join(", ") : null) ||
      error.message ||
      "An unexpected network error occurred.";

    const customError = new Error(serverMessage);
    (customError as any).status = error.response?.status;
    (customError as any).data = error.response?.data;

    return Promise.reject(customError);
  }
);

/**
 * Type-safe API service methods for Event Spacing
 */
export const api = {
  // Venues API
  venues: {
    getAll: (params?: Record<string, any>): Promise<any> =>
      httpClient.get("/venues", { params }),

    getFeatured: (): Promise<any> =>
      httpClient.get("/venues/featured"),

    getBySlug: (slugOrId: string): Promise<any> =>
      httpClient.get(`/venues/${slugOrId}`),

    getBookedSlots: (slugOrId: string): Promise<any> =>
      httpClient.get(`/venues/${slugOrId}/booked-slots`),

    inquire: (
      venueId: string,
      data: {
        name: string;
        email: string;
        phone: string;
        eventType?: string;
        eventDate?: string;
        guestCount?: any;
        message?: string;
      }
    ): Promise<any> => httpClient.post(`/venues/${venueId}/inquire`, data),

    onboard: (wizardData: any): Promise<any> =>
      httpClient.post("/venues/onboard", wizardData),

    aiSuggest: (payload: { prompt?: string; answers?: Record<string, any> }): Promise<any> =>
      httpClient.post("/venues/ai-suggest", payload),
  },

  // Auth API
  auth: {
    login: (credentials: { email?: string; phone?: string; password: string }): Promise<any> =>
      httpClient.post("/auth/login", credentials),

    register: (userData: {
      name: string;
      email?: string;
      phone?: string;
      password: string;
      role?: string;
      companyName?: string;
      referralCode?: string;
    }): Promise<any> => httpClient.post("/auth/register", userData),

    sendOtp: (phone: string): Promise<any> =>
      httpClient.post("/auth/send-otp", { phone }),

    verifyOtp: (phone: string, otp: string, name?: string): Promise<any> =>
      httpClient.post("/auth/verify-otp", { phone, otp, name }),

    getMe: (): Promise<any> => httpClient.get("/auth/me"),

    getWishlist: (): Promise<any> => httpClient.get("/auth/wishlist"),

    toggleWishlist: (venueId: string): Promise<any> =>
      httpClient.post(`/auth/wishlist/${venueId}`, {}),

    updateProfile: (data: {
      name?: string;
      email?: string;
      phone?: string;
      companyName?: string;
      avatarUrl?: string;
    }): Promise<any> => httpClient.put("/auth/profile", data),

    changePassword: (data: {
      currentPassword?: string;
      newPassword: string;
    }): Promise<any> => httpClient.put("/auth/change-password", data),
  },

  // Bookings API
  bookings: {
    create: (bookingData: any): Promise<any> =>
      httpClient.post("/bookings", bookingData),

    checkoutCart: (cartData: any): Promise<any> =>
      httpClient.post("/bookings/checkout-cart", cartData),

    getMyBookings: (): Promise<any> =>
      httpClient.get("/bookings/my-bookings"),

    getById: (id: string): Promise<any> =>
      httpClient.get(`/bookings/${id}`),

    cancel: (id: string): Promise<any> =>
      httpClient.post(`/bookings/${id}/cancel`),

    getPendingApprovals: (): Promise<any> =>
      httpClient.get("/bookings/pending-approvals"),

    approve: (id: string, data?: { notes?: string; approvedBy?: string }): Promise<any> =>
      httpClient.put(`/bookings/${id}/approve`, data || {}),

    reject: (id: string, data?: { reason?: string }): Promise<any> =>
      httpClient.put(`/bookings/${id}/reject`, data || {}),
  },

  // Inquiries / Leads API
  inquiries: {
    submitConcierge: (data: {
      name: string;
      email: string;
      phone: string;
      eventType?: string;
      eventDate?: string;
      guestCount?: any;
      budget?: number;
      message?: string;
    }): Promise<any> => httpClient.post("/inquiries/concierge", data),

    submitCorporate: (data: {
      name: string;
      email: string;
      phone: string;
      companyName: string;
      eventType?: string;
      eventDate?: string;
      guestCount?: any;
      budget?: number;
      message?: string;
    }): Promise<any> => httpClient.post("/inquiries/corporate", data),
  },

  // Vendor Marketplace API
  vendors: {
    getAll: (params?: {
      category?: string;
      locality?: string;
      q?: string;
      page?: number;
      limit?: number;
    }): Promise<any> => httpClient.get("/vendors", { params }),

    getById: (id: string): Promise<any> =>
      httpClient.get(`/vendors/${id}`),

    getBookedSlots: (id: string): Promise<any> =>
      httpClient.get(`/vendors/${id}/booked-slots`),

    inquire: (
      vendorId: string,
      data: {
        name: string;
        email: string;
        phone: string;
        eventDate?: string;
        message?: string;
      }
    ): Promise<any> => httpClient.post(`/vendors/${vendorId}/inquire`, data),
  },

  // Taxonomies API
  categories: {
    getAll: (): Promise<any> => httpClient.get("/categories"),
    getLocalities: (): Promise<any> => httpClient.get("/categories/localities"),
  },

  // Refer & Earn API
  referrals: {
    getMe: (): Promise<any> => httpClient.get("/referrals/me"),
    applyCode: (referralCode: string): Promise<any> =>
      httpClient.post("/referrals/apply", { referralCode }),
    invite: (data: {
      referralType: "user" | "venue" | "marketplace";
      nomineeName: string;
      nomineePhone?: string;
      nomineeEmail?: string;
      businessOrVenueName?: string;
      category?: string;
    }): Promise<any> => httpClient.post("/referrals/invite", data),
  },

  // Platform Settings API
  settings: {
    getUpi: (): Promise<any> => httpClient.get("/settings/upi"),
    updateUpi: (data: any): Promise<any> => httpClient.put("/settings/upi", data),
  },

  // Reviews & Feedback API
  reviews: {
    create: (data: any): Promise<any> => httpClient.post("/reviews", data),
    getPlatform: (params?: { page?: number; limit?: number }): Promise<any> =>
      httpClient.get("/reviews/platform", { params }),
    getByTarget: (
      targetType: "venue" | "service",
      targetId: string,
      params?: { page?: number; limit?: number }
    ): Promise<any> =>
      httpClient.get(`/reviews/target/${targetType}/${targetId}`, { params }),
    getMyReviews: (): Promise<any> => httpClient.get("/reviews/my-reviews"),
  },

  // Complimentary Event Spacing Freebies API
  freebies: {
    getActive: (eventType?: string): Promise<any> =>
      httpClient.get("/freebies/active", {
        params: eventType ? { eventType } : undefined,
      }),
  },

  // Support, Bug Reports, Feature Requests & Feedback API
  support: {
    create: (data: {
      type: "feature_request" | "bug_report" | "feedback" | "support";
      subject: string;
      description: string;
      category?: string;
      priority?: "low" | "medium" | "high";
      rating?: number;
      bookingRef?: string;
      pageUrl?: string;
      screenshotUrl?: string;
      contactName: string;
      contactEmail: string;
      contactPhone?: string;
    }): Promise<any> => httpClient.post("/support", data),
    getMyTickets: (): Promise<any> => httpClient.get("/support/my-tickets"),
  },

  // Price Drop Alerts & Notifications API
  priceAlerts: {
    list: (): Promise<any> => httpClient.get("/auth/price-alerts"),
    save: (
      venueId: string,
      data: {
        alertMode: "any_drop" | "target_price";
        targetPrice?: number;
        durationDays: number;
        notifyEmail?: string;
        notifyPhone?: string;
        note?: string;
      }
    ): Promise<any> => httpClient.post(`/auth/price-alerts/${venueId}`, data),
    remove: (venueId: string): Promise<any> =>
      httpClient.delete(`/auth/price-alerts/${venueId}`),
  },

  notifications: {
    list: (): Promise<any> => httpClient.get("/notifications"),
    markRead: (id: string): Promise<any> =>
      httpClient.patch(`/notifications/${id}/read`, {}),
    markAllRead: (): Promise<any> => httpClient.patch("/notifications/read-all", {}),
  },

  // Future Date Availability & Budget Alerts API
  futureDateAlerts: {
    create: (data: {
      venueId?: string;
      eventDate: string;
      flexibleDays?: number;
      city?: string;
      locality?: string;
      eventType?: string;
      guestCount?: number;
      maxBudget?: number;
      notifyEmail?: string;
      notifyPhone?: string;
      notes?: string;
    }): Promise<any> => httpClient.post("/future-date-alerts", data),
    getMyAlerts: (): Promise<any> => httpClient.get("/future-date-alerts/my"),
    remove: (id: string): Promise<any> => httpClient.delete(`/future-date-alerts/${id}`),
  },

  // Function Planner & Guest Group Dispatch API (#11 & #12)
  functionPlans: {
    create: (data: {
      bookingId: string;
      eventTitle?: string;
      eventDate?: string;
      venueName?: string;
      venueAddress?: string;
      hostName?: string;
      hostPhone?: string;
      isPublic?: boolean;
      programs?: any[];
    }): Promise<any> => httpClient.post("/function-plans", data),
    getMyPlans: (bookingId?: string): Promise<any> =>
      httpClient.get("/function-plans/my-plans", {
        params: bookingId ? { bookingId } : undefined,
      }),
    update: (id: string, data: any): Promise<any> =>
      httpClient.put(`/function-plans/${id}`, data),
    toggleProgram: (planId: string, programId: string): Promise<any> =>
      httpClient.patch(`/function-plans/${planId}/programs/${programId}/toggle`, {}),
    remove: (id: string): Promise<any> => httpClient.delete(`/function-plans/${id}`),
    saveGroup: (
      planId: string,
      data: {
        groupId?: string;
        groupName: string;
        selectedProgramIds: string[];
        guests: Array<{ name: string; phone?: string; email?: string }>;
      }
    ): Promise<any> => httpClient.post(`/function-plans/${planId}/groups`, data),
    deleteGroup: (planId: string, groupId: string): Promise<any> =>
      httpClient.delete(`/function-plans/${planId}/groups/${groupId}`),
    payDispatch: (
      planId: string,
      data: { amount?: number; paymentMethod?: string; transactionRef?: string }
    ): Promise<any> => httpClient.post(`/function-plans/${planId}/pay-dispatch`, data),
    sendToGuests: (
      planId: string,
      data: { guestGroupIds: string[]; channel: "whatsapp" | "email" | "sms" | "link_qr" }
    ): Promise<any> => httpClient.post(`/function-plans/${planId}/send`, data),
    getPublicByCode: (shareCode: string, groupCode?: string): Promise<any> =>
      httpClient.get(`/function-plans/public/${shareCode}`, {
        params: groupCode ? { group: groupCode } : undefined,
      }),
    addProcurementItem: (
      planId: string,
      data: {
        itemName: string;
        itemType?: "item" | "service";
        quantity?: string;
        deadlineDate?: string;
        deadlineTime?: string;
        reminderEnabled?: boolean;
        notes?: string;
      }
    ): Promise<any> => httpClient.post(`/function-plans/${planId}/procurement`, data),
    toggleProcurementItem: (planId: string, itemId: string): Promise<any> =>
      httpClient.patch(`/function-plans/${planId}/procurement/${itemId}/toggle`, {}),
    updateProcurementItem: (planId: string, itemId: string, data: any): Promise<any> =>
      httpClient.put(`/function-plans/${planId}/procurement/${itemId}`, data),
    deleteProcurementItem: (planId: string, itemId: string): Promise<any> =>
      httpClient.delete(`/function-plans/${planId}/procurement/${itemId}`),
    checkProcurementReminders: (planId: string): Promise<any> =>
      httpClient.post(`/function-plans/${planId}/procurement/check-reminders`, {}),
    addSafetyContact: (
      planId: string,
      data: { category: string; name: string; phone: string; notes?: string }
    ): Promise<any> => httpClient.post(`/function-plans/${planId}/safety-contacts`, data),
    deleteSafetyContact: (planId: string, contactId: string): Promise<any> =>
      httpClient.delete(`/function-plans/${planId}/safety-contacts/${contactId}`),
  },

  // Safety Contacts (Police, Ambulance, Fire Service, Helplines) (#14)
  safetyContacts: {
    list: (params?: {
      city?: string;
      locality?: string;
      venueId?: string;
      category?: string;
    }): Promise<any> => httpClient.get("/safety-contacts", { params }),
  },

  // Event Finance Planning & Shared Expenses (Google Pay Split) API (#17)
  financePlans: {
    create: (data: {
      bookingId?: string;
      title: string;
      eventDate?: string;
      totalBudget?: number;
    }): Promise<any> => httpClient.post("/finance-plans", data),
    getMyPlans: (bookingId?: string): Promise<any> =>
      httpClient.get("/finance-plans", {
        params: bookingId ? { bookingId } : undefined,
      }),
    getById: (id: string): Promise<any> => httpClient.get(`/finance-plans/${id}`),
    update: (id: string, data: any): Promise<any> =>
      httpClient.put(`/finance-plans/${id}`, data),
    addMember: (
      planId: string,
      data: { name: string; phone?: string; email?: string; role?: string }
    ): Promise<any> => httpClient.post(`/finance-plans/${planId}/members`, data),
    removeMember: (planId: string, memberId: string): Promise<any> =>
      httpClient.delete(`/finance-plans/${planId}/members/${memberId}`),
    addExpense: (planId: string, data: any): Promise<any> =>
      httpClient.post(`/finance-plans/${planId}/expenses`, data),
    getExpenses: (planId: string, params?: Record<string, any>): Promise<any> =>
      httpClient.get(`/finance-plans/${planId}/expenses`, { params }),
    updateExpense: (planId: string, expenseId: string, data: any): Promise<any> =>
      httpClient.put(`/finance-plans/${planId}/expenses/${expenseId}`, data),
    updateExpenseStatus: (
      planId: string,
      expenseId: string,
      status: "pending" | "completed" | "cancelled"
    ): Promise<any> =>
      httpClient.patch(`/finance-plans/${planId}/expenses/${expenseId}/status`, { status }),
    deleteExpense: (planId: string, expenseId: string): Promise<any> =>
      httpClient.delete(`/finance-plans/${planId}/expenses/${expenseId}`),
    getSummary: (planId: string): Promise<any> =>
      httpClient.get(`/finance-plans/${planId}/summary`),
    settle: (
      planId: string,
      data: {
        fromMemberId: string;
        toMemberId: string;
        amount: number;
        paymentMethod?: string;
        transactionRef?: string;
        note?: string;
      }
    ): Promise<any> => httpClient.post(`/finance-plans/${planId}/settle`, data),
  },

  // Freelance Jobs API
  freelanceJobs: {
    getAll: (params?: {
      category?: string;
      location?: string;
      date?: string;
    }): Promise<any> => httpClient.get("/freelance-jobs", { params }),

    getById: (id: string): Promise<any> =>
      httpClient.get(`/freelance-jobs/${id}`),

    create: (data: {
      bookingId?: string;
      postDetails: string;
      requiresExperience: boolean;
      category?: string;
      preferredLanguage?: string;
      contactSharing: "on_accept" | "public";
      contactPhone?: string;
      contactEmail?: string;
      voiceNoteDataUrl?: string;
      location?: string;
      eventDate?: string;
    }): Promise<any> => httpClient.post("/freelance-jobs", data),

    apply: (
      jobId: string,
      data: { name: string; phone: string; email?: string; note?: string }
    ): Promise<any> => httpClient.post(`/freelance-jobs/${jobId}/apply`, data),

    acceptApplicant: (jobId: string, applicantId: string): Promise<any> =>
      httpClient.patch(`/freelance-jobs/${jobId}/applicants/${applicantId}/accept`),
  },
};
