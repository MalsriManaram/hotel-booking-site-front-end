import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const rawBase =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:8000/api/";
const BACKEND_URL = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

let clerkTokenGetter = null;

export function registerClerkTokenGetter(fn) {
  clerkTokenGetter = typeof fn === "function" ? fn : null;
}

async function resolveAuthToken() {
  try {
    if (clerkTokenGetter) {
      const token = await clerkTokenGetter();
      if (token) return token;
    }
  } catch {
    // Fall back to window.Clerk
  }
  try {
    if (window.Clerk?.session?.getToken) {
      return await window.Clerk.session.getToken();
    }
  } catch {
    // Unauthenticated
  }
  return null;
}

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: BACKEND_URL,
    prepareHeaders: async (headers) => {
      const token = await resolveAuthToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [
    "Hotels",
    "Hotel",
    "Availability",
    "Bookings",
    "Reviews",
    "Wishlist",
    "Contacts",
    "AdminStats",
    "Offers",
    "Faqs",
    "Destinations",
    "PartnerHotels",
    "PartnerStats",
    "PartnerApplications",
    "PartnerBookings",
    "PartnerFinance",
    "AdminFinance",
    "PartnerOffers",
    "SiteContent",
  ],
  endpoints: () => ({}),
});
