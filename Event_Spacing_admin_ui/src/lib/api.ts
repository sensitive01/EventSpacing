/**
 * @file api.ts
 * @description Centralized HTTP API client for Event Spacing Admin UI connecting to MongoDB Atlas backend.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function request<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data: T; message?: string; count?: number; summary?: any }> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });
    const json = await res.json();
    return json;
  } catch (err: any) {
    console.error(`API Error [${endpoint}]:`, err);
    throw err;
  }
}

export const api = {
  admin: {
    getMetrics: () => request<any>("/admin/metrics"),
    getTransactions: () => request<any[]>("/admin/transactions"),
    getVenues: () => request<any[]>("/admin/venues"),
    toggleVenueVerified: (id: string, data: { isVerified?: boolean; badge?: string; status?: string }) =>
      request(`/admin/venues/${id}/verify`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    getVenueApprovals: () => request<any[]>("/admin/venues/approvals"),
    approveVenue: (id: string) =>
      request(`/admin/venues/${id}/approve`, { method: "PUT" }),
    rejectVenue: (id: string) =>
      request(`/admin/venues/${id}/reject`, { method: "PUT" }),
    getUsers: () => request<any[]>("/admin/users"),
    getUserById: (id: string) => request<any>(`/admin/users/${id}`),
    updateUser: (id: string, data: Record<string, any>) =>
      request<any>(`/admin/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    toggleUserBlock: (id: string, data: { isBlocked: boolean; blockedReason?: string }) =>
      request<any>(`/admin/users/${id}/block`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteUser: (id: string) =>
      request(`/admin/users/${id}`, { method: "DELETE" }),
    getVendors: () => request<any[]>("/admin/vendors"),
    getVendorApprovals: () => request<any[]>("/admin/vendors/approvals"),
    approveVendorPartner: (userId: string) =>
      request<any>(`/admin/vendors/partner/${userId}/approve`, { method: "PUT" }),
    rejectVendorPartner: (userId: string, data?: { reason?: string }) =>
      request<any>(`/admin/vendors/partner/${userId}/reject`, {
        method: "PUT",
        body: JSON.stringify(data || {}),
      }),
    updateVendorPartner: (userId: string, data: Record<string, any>) =>
      request<any>(`/admin/vendors/partner/${userId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    updateVendor: (id: string, data: Record<string, any>) =>
      request<any>(`/admin/vendors/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteVendor: (id: string) =>
      request(`/admin/vendors/${id}`, { method: "DELETE" }),
    getInquiries: (params?: Record<string, any>) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : "";
      return request<any>(`/admin/inquiries${q}`);
    },
    updateInquiry: (id: string, data: { status?: string; notes?: string }) =>
      request<any>(`/admin/inquiries/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteInquiry: (id: string) =>
      request(`/admin/inquiries/${id}`, { method: "DELETE" }),
    getBookings: (params?: Record<string, any>) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : "";
      return request<any>(`/admin/bookings${q}`);
    },
    getGuestContacts: (params?: Record<string, any>) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : "";
      return request<any>(`/admin/guest-contacts${q}`);
    },
    deleteGuestContact: (id: string) =>
      request(`/admin/guest-contacts/${id}`, { method: "DELETE" }),
    getSafetyContacts: () =>
      request<any>(`/safety-contacts?includeInactive=true`),
    createSafetyContact: (data: any) =>
      request<any>(`/safety-contacts`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateSafetyContact: (id: string, data: any) =>
      request<any>(`/safety-contacts/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteSafetyContact: (id: string) =>
      request(`/safety-contacts/${id}`, { method: "DELETE" }),
    listPromos: () => request<any[]>(`/promo-popup/all`),
    createPromo: (data: any) =>
      request<any>(`/promo-popup`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updatePromo: (id: string, data: any) =>
      request<any>(`/promo-popup/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deletePromo: (id: string) =>
      request<any>(`/promo-popup/${id}`, {
        method: "DELETE",
      }),
    updateBookingStatus: (id: string, data: { status: string; adminApprovalNotes?: string }) =>
      request<any>(`/admin/bookings/${id}/status`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    getSupportTickets: (params?: Record<string, any>) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : "";
      return request<any>(`/admin/support${q}`);
    },
    updateSupportTicket: (
      id: string,
      data: { status?: string; priority?: string; adminReply?: string }
    ) =>
      request<any>(`/admin/support/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteSupportTicket: (id: string) =>
      request<any>(`/admin/support/${id}`, { method: "DELETE" }),
  },
  venues: {
    getAll: () => request<any[]>("/venues"),
  },
  vendors: {
    getAll: () => request<any[]>("/vendors"),
  },
  bookings: {
    getPendingApprovals: () => request<any[]>("/bookings/pending-approvals"),
    approve: (id: string, notes?: string) =>
      request(`/bookings/${id}/approve`, {
        method: "PUT",
        body: JSON.stringify({ notes }),
      }),
    reject: (id: string, reason?: string) =>
      request(`/bookings/${id}/reject`, {
        method: "PUT",
        body: JSON.stringify({ reason }),
      }),
  },
  settings: {
    getUpi: () => request<any>("/settings/upi"),
    updateUpi: (data: any) =>
      request("/settings/upi", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
  },
  categories: {
    getAll: () => request<any>("/categories"),
  },
  freebies: {
    getAll: () => request<any>("/freebies"),
    create: (data: any) =>
      request("/freebies", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      request(`/freebies/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    remove: (id: string) =>
      request(`/freebies/${id}`, {
        method: "DELETE",
      }),
    updateLimit: (maxFreebiesPerBooking: number) =>
      request("/freebies/settings/limit", {
        method: "PUT",
        body: JSON.stringify({ maxFreebiesPerBooking }),
      }),
  },
};

