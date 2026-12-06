import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const rawBase =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:8000/api/";
const BACKEND_URL = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: BACKEND_URL,
    prepareHeaders: async (headers) => {
      try {
        const token = await window.Clerk?.session?.getToken();
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
      } catch {
        // Proceed unauthenticated when session token is not ready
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
  ],
  endpoints: (builder) => ({
    getHotels: builder.query({
      query: () => "hotels",
      providesTags: ["Hotels"],
    }),
    getAdminAllHotels: builder.query({
      query: () => "hotels/admin/all",
      providesTags: ["Hotels"],
    }),
    updateHotelApproval: builder.mutation({
      query: ({ id, approvalStatus, rejectionReason }) => ({
        url: `hotels/${id}/approval`,
        method: "PATCH",
        body: { approvalStatus, rejectionReason },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "Hotels",
        { type: "Hotel", id },
        "AdminStats",
        "PartnerHotels",
      ],
    }),
    getPartnerHotels: builder.query({
      query: () => "hotels/partner/my-hotels",
      providesTags: ["PartnerHotels"],
    }),
    getPartnerStats: builder.query({
      query: () => "hotels/partner/stats",
      providesTags: ["PartnerStats"],
    }),
    createPartnerHotel: builder.mutation({
      query: (hotel) => ({
        url: "hotels/partner",
        method: "POST",
        body: hotel,
      }),
      invalidatesTags: ["PartnerHotels", "PartnerStats", "Hotels", "AdminStats"],
    }),
    updatePartnerHotel: builder.mutation({
      query: ({ id, ...hotel }) => ({
        url: `hotels/partner/${id}`,
        method: "PUT",
        body: hotel,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "PartnerHotels",
        "PartnerStats",
        "Hotels",
        { type: "Hotel", id },
        { type: "Availability", id },
      ],
    }),
    deletePartnerHotel: builder.mutation({
      query: (id) => ({
        url: `hotels/partner/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PartnerHotels", "PartnerStats", "Hotels", "AdminStats"],
    }),
    togglePartnerHotelListing: builder.mutation({
      query: ({ id, isListed }) => ({
        url: `hotels/partner/${id}/listing`,
        method: "PATCH",
        body: { isListed },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "PartnerHotels",
        "Hotels",
        { type: "Hotel", id },
      ],
    }),

    // Partner Onboarding & Applications
    getMyPartnerStatus: builder.query({
      query: () => "partners/me",
      providesTags: ["PartnerApplications"],
    }),
    submitPartnerApplication: builder.mutation({
      query: (body) => ({
        url: "partners/apply",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
    }),
    getAdminPartnerApplications: builder.query({
      query: () => "partners/admin",
      providesTags: ["PartnerApplications"],
    }),
    reviewPartnerApplication: builder.mutation({
      query: ({ id, status, rejectionReason }) => ({
        url: `partners/admin/${id}/review`,
        method: "PATCH",
        body: { status, rejectionReason },
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
    }),
    revokePartnerAccess: builder.mutation({
      query: ({ id, reason }) => ({
        url: `partners/admin/${id}/revoke`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
    }),
    getHotelLocations: builder.query({
      query: () => "hotels/locations",
      providesTags: ["Hotels"],
    }),
    getHotelsForSearchQuery: builder.query({
      query: ({
        query,
        description,
        rating,
        location,
        price,
        minPrice,
        amenities,
        checkIn,
        checkOut,
        sortBy,
      }) => {
        const params = {};
        if (query) params.query = query;
        if (description) params.description = description;
        if (rating) params.rating = rating;
        if (location && location !== "ALL") params.location = location;
        if (price) params.price = price;
        if (minPrice) params.minPrice = minPrice;
        if (amenities?.length) {
          params.amenities = Array.isArray(amenities)
            ? amenities.join(",")
            : amenities;
        }
        if (checkIn) params.checkIn = checkIn;
        if (checkOut) params.checkOut = checkOut;
        if (sortBy) params.sortBy = sortBy;

        return {
          url: "hotels/search/retrieve",
          method: "GET",
          params,
        };
      },
      providesTags: ["Hotels"],
    }),
    getHotelById: builder.query({
      query: (id) => `hotels/${id}`,
      providesTags: (_res, _err, id) => [{ type: "Hotel", id }],
    }),
    getHotelAvailability: builder.query({
      query: (arg) => {
        if (typeof arg === "string") return `hotels/${arg}/availability`;
        const { id, checkIn, checkOut } = arg || {};
        const params = {};
        if (checkIn) params.checkIn = checkIn;
        if (checkOut) params.checkOut = checkOut;
        return { url: `hotels/${id}/availability`, params };
      },
      providesTags: (_res, _err, arg) => [
        { type: "Availability", id: typeof arg === "string" ? arg : arg?.id },
      ],
    }),
    getPartnerHotelInventory: builder.query({
      query: ({ id, days = 14, startDate }) => {
        const params = { days };
        if (startDate) params.startDate = startDate;
        return { url: `hotels/partner/${id}/inventory`, params };
      },
      providesTags: (_res, _err, { id }) => [
        { type: "Availability", id },
        "PartnerHotels",
      ],
    }),
    updatePartnerRoomInventory: builder.mutation({
      query: ({ id, roomTypes }) => ({
        url: `hotels/partner/${id}/rooms`,
        method: "PATCH",
        body: { roomTypes },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "PartnerHotels",
        "PartnerStats",
        "Hotels",
        { type: "Hotel", id },
        { type: "Availability", id },
      ],
    }),
    createRoomBlock: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `hotels/partner/${id}/blocks`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [{ type: "Availability", id }],
    }),
    deleteRoomBlock: builder.mutation({
      query: ({ id, blockId }) => ({
        url: `hotels/partner/${id}/blocks/${blockId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { id }) => [{ type: "Availability", id }],
    }),
    createHotel: builder.mutation({
      query: (hotel) => ({
        url: "hotels",
        method: "POST",
        body: hotel,
      }),
      invalidatesTags: ["Hotels", "AdminStats"],
    }),
    updateHotel: builder.mutation({
      query: ({ id, ...hotel }) => ({
        url: `hotels/${id}`,
        method: "PUT",
        body: hotel,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "Hotels",
        { type: "Hotel", id },
        "AdminStats",
      ],
    }),
    deleteHotel: builder.mutation({
      query: (id) => ({
        url: `hotels/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Hotels", "AdminStats"],
    }),
    syncEmbeddings: builder.mutation({
      query: () => ({
        url: "hotels/embeddings/create",
        method: "POST",
      }),
    }),
    getAdminStats: builder.query({
      query: () => "hotels/admin/stats",
      providesTags: ["AdminStats"],
    }),
    sendConciergeMessage: builder.mutation({
      query: (body) => ({
        url: "hotels/concierge",
        method: "POST",
        body,
      }),
    }),

    // Bookings & Promos
    getBookingsbyUserId: builder.query({
      query: (userId) => `bookings/users/${userId}`,
      providesTags: ["Bookings"],
    }),
    getBookingsbyHotelId: builder.query({
      query: (hotelId) => `bookings/hotels/${hotelId}`,
      providesTags: ["Bookings"],
    }),
    getAllBookings: builder.query({
      query: () => "bookings",
      providesTags: ["Bookings"],
    }),
    getPartnerBookings: builder.query({
      query: () => "bookings/partner",
      providesTags: ["PartnerBookings"],
    }),
    updateBookingStatusPartner: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `bookings/partner/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "PartnerBookings",
        "PartnerStats",
        "PartnerFinance",
        "Bookings",
        "Availability",
        "AdminStats",
      ],
    }),
    validatePromo: builder.mutation({
      query: (body) => ({
        url: "bookings/promo/validate",
        method: "POST",
        body,
      }),
    }),
    createBooking: builder.mutation({
      query: (booking) => ({
        url: "bookings",
        method: "POST",
        body: booking,
      }),
      invalidatesTags: (_res, _err, arg) => [
        "Bookings",
        "AdminStats",
        { type: "Availability", id: arg.hotelId },
      ],
    }),
    cancelBooking: builder.mutation({
      query: (booking) => ({
        url: "bookings/cancel",
        method: "POST",
        body: booking,
      }),
      invalidatesTags: ["Bookings", "Availability", "AdminStats"],
    }),
    updateBookingStatusAdmin: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `bookings/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Bookings", "Availability", "AdminStats"],
    }),

    // Finance & Commission Ledgers
    getPartnerFinanceSummary: builder.query({
      query: () => "finance/partner/summary",
      providesTags: ["PartnerFinance", "PartnerBookings"],
    }),
    getAdminFinanceSummary: builder.query({
      query: () => "finance/admin/summary",
      providesTags: ["AdminFinance", "Bookings"],
    }),
    updatePlatformCommissionSettings: builder.mutation({
      query: (body) => ({
        url: "finance/admin/settings",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminFinance", "PartnerFinance"],
    }),
    updateHotelCommissionRate: builder.mutation({
      query: ({ hotelId, commissionRate }) => ({
        url: `finance/admin/hotels/${hotelId}/commission`,
        method: "PATCH",
        body: { commissionRate },
      }),
      invalidatesTags: ["AdminFinance", "PartnerFinance", "Hotels"],
    }),
    settleSingleBookingCommission: builder.mutation({
      query: ({ id, commissionStatus, settlementReference }) => ({
        url: `finance/admin/bookings/${id}/settle`,
        method: "PATCH",
        body: { commissionStatus, settlementReference },
      }),
      invalidatesTags: ["AdminFinance", "PartnerFinance", "Bookings", "PartnerStats"],
    }),
    settleHotelDueCommissions: builder.mutation({
      query: ({ hotelId, settlementReference }) => ({
        url: `finance/admin/hotels/${hotelId}/settle-due`,
        method: "POST",
        body: { settlementReference },
      }),
      invalidatesTags: ["AdminFinance", "PartnerFinance", "Bookings", "PartnerStats"],
    }),

    // Reviews
    getReviewsByHotel: builder.query({
      query: (hotelId) => `reviews/hotel/${hotelId}`,
      providesTags: (_res, _err, hotelId) => [{ type: "Reviews", id: hotelId }],
    }),
    getPartnerReviews: builder.query({
      query: () => "reviews/partner",
      providesTags: ["Reviews"],
    }),
    replyToReview: builder.mutation({
      query: ({ id, text }) => ({
        url: `reviews/${id}/reply`,
        method: "PATCH",
        body: { text },
      }),
      invalidatesTags: ["Reviews"],
    }),
    upsertReview: builder.mutation({
      query: (body) => ({
        url: "reviews",
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, arg) => [
        { type: "Reviews", id: arg.hotelId },
        { type: "Hotel", id: arg.hotelId },
        "Hotels",
      ],
    }),
    deleteReview: builder.mutation({
      query: ({ id }) => ({
        url: `reviews/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, arg) => [
        { type: "Reviews", id: arg.hotelId },
        { type: "Hotel", id: arg.hotelId },
        "Hotels",
      ],
    }),

    // Wishlists
    getWishlist: builder.query({
      query: () => "wishlists",
      providesTags: ["Wishlist"],
    }),
    toggleWishlist: builder.mutation({
      query: (hotelId) => ({
        url: "wishlists/toggle",
        method: "POST",
        body: { hotelId },
      }),
      invalidatesTags: ["Wishlist"],
    }),

    // Contacts
    createContact: builder.mutation({
      query: (contact) => ({
        url: "contacts",
        method: "POST",
        body: contact,
      }),
      invalidatesTags: ["Contacts", "AdminStats"],
    }),
    getAllContacts: builder.query({
      query: () => "contacts",
      providesTags: ["Contacts"],
    }),
    updateContactStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `contacts/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Contacts", "AdminStats"],
    }),

    // Offers & Promo Codes
    getOffers: builder.query({
      query: () => "offers",
      providesTags: ["Offers"],
    }),
    getOffersByHotel: builder.query({
      query: (hotelId) => `offers/hotel/${hotelId}`,
      providesTags: ["Offers", "PartnerOffers"],
    }),
    getAdminOffers: builder.query({
      query: () => "offers/admin",
      providesTags: ["Offers", "PartnerOffers"],
    }),
    getPartnerOffers: builder.query({
      query: () => "offers/partner",
      providesTags: ["PartnerOffers"],
    }),
    createPartnerOffer: builder.mutation({
      query: (body) => ({
        url: "offers/partner",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PartnerOffers", "Offers"],
    }),
    updatePartnerOffer: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `offers/partner/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["PartnerOffers", "Offers"],
    }),
    deletePartnerOffer: builder.mutation({
      query: (id) => ({
        url: `offers/partner/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PartnerOffers", "Offers"],
    }),
    createOffer: builder.mutation({
      query: (body) => ({
        url: "offers",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Offers"],
    }),
    updateOffer: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `offers/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Offers"],
    }),
    deleteOffer: builder.mutation({
      query: (id) => ({
        url: `offers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Offers"],
    }),

    // FAQs
    getFaqs: builder.query({
      query: () => "faqs",
      providesTags: ["Faqs"],
    }),
    getAdminFaqs: builder.query({
      query: () => "faqs/admin",
      providesTags: ["Faqs"],
    }),
    createFaq: builder.mutation({
      query: (body) => ({
        url: "faqs",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Faqs"],
    }),
    updateFaq: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `faqs/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Faqs"],
    }),
    deleteFaq: builder.mutation({
      query: (id) => ({
        url: `faqs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Faqs"],
    }),

    // Destinations
    getDestinations: builder.query({
      query: () => "destinations",
      providesTags: ["Destinations"],
    }),
    getAdminDestinations: builder.query({
      query: () => "destinations/admin",
      providesTags: ["Destinations"],
    }),
    createDestination: builder.mutation({
      query: (body) => ({
        url: "destinations",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Destinations"],
    }),
    updateDestination: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `destinations/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Destinations"],
    }),
    deleteDestination: builder.mutation({
      query: (id) => ({
        url: `destinations/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Destinations"],
    }),
  }),
});

export const {
  useGetHotelsQuery,
  useGetAdminAllHotelsQuery,
  useUpdateHotelApprovalMutation,
  useGetPartnerHotelsQuery,
  useGetPartnerStatsQuery,
  useCreatePartnerHotelMutation,
  useUpdatePartnerHotelMutation,
  useDeletePartnerHotelMutation,
  useTogglePartnerHotelListingMutation,
  useGetMyPartnerStatusQuery,
  useSubmitPartnerApplicationMutation,
  useGetAdminPartnerApplicationsQuery,
  useReviewPartnerApplicationMutation,
  useRevokePartnerAccessMutation,
  useGetHotelLocationsQuery,
  useGetHotelsForSearchQueryQuery,
  useGetHotelByIdQuery,
  useGetHotelAvailabilityQuery,
  useGetPartnerHotelInventoryQuery,
  useUpdatePartnerRoomInventoryMutation,
  useCreateRoomBlockMutation,
  useDeleteRoomBlockMutation,
  useCreateHotelMutation,
  useUpdateHotelMutation,
  useDeleteHotelMutation,
  useSyncEmbeddingsMutation,
  useGetAdminStatsQuery,
  useSendConciergeMessageMutation,
  useGetBookingsbyUserIdQuery,
  useGetBookingsbyHotelIdQuery,
  useGetAllBookingsQuery,
  useGetPartnerBookingsQuery,
  useUpdateBookingStatusPartnerMutation,
  useValidatePromoMutation,
  useCreateBookingMutation,
  useCancelBookingMutation,
  useUpdateBookingStatusAdminMutation,
  useGetPartnerFinanceSummaryQuery,
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
  useGetReviewsByHotelQuery,
  useGetPartnerReviewsQuery,
  useReplyToReviewMutation,
  useUpsertReviewMutation,
  useDeleteReviewMutation,
  useGetWishlistQuery,
  useToggleWishlistMutation,
  useCreateContactMutation,
  useGetAllContactsQuery,
  useUpdateContactStatusMutation,
  useGetOffersQuery,
  useGetOffersByHotelQuery,
  useGetAdminOffersQuery,
  useGetPartnerOffersQuery,
  useCreatePartnerOfferMutation,
  useUpdatePartnerOfferMutation,
  useDeletePartnerOfferMutation,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useDeleteOfferMutation,
  useGetFaqsQuery,
  useGetAdminFaqsQuery,
  useCreateFaqMutation,
  useUpdateFaqMutation,
  useDeleteFaqMutation,
  useGetDestinationsQuery,
  useGetAdminDestinationsQuery,
  useCreateDestinationMutation,
  useUpdateDestinationMutation,
  useDeleteDestinationMutation,
} = api;
