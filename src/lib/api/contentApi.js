import { baseApi } from "./baseApi";

export const contentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
    deleteReviewReply: builder.mutation({
      query: (id) => ({
        url: `reviews/${id}/reply`,
        method: "DELETE",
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
    deleteContact: builder.mutation({
      query: (id) => ({
        url: `contacts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Contacts", "AdminStats"],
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

    // Site Content (About Us & Contact Us CMS)
    getSiteContent: builder.query({
      query: () => "site-content",
      providesTags: ["SiteContent"],
    }),
    updateSiteContent: builder.mutation({
      query: (body) => ({
        url: "site-content",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["SiteContent"],
    }),
    resetSiteContent: builder.mutation({
      query: () => ({
        url: "site-content/reset",
        method: "POST",
      }),
      invalidatesTags: ["SiteContent"],
    }),
  }),
});

export const {
  useGetReviewsByHotelQuery,
  useGetPartnerReviewsQuery,
  useReplyToReviewMutation,
  useDeleteReviewReplyMutation,
  useUpsertReviewMutation,
  useDeleteReviewMutation,
  useGetWishlistQuery,
  useToggleWishlistMutation,
  useCreateContactMutation,
  useGetAllContactsQuery,
  useUpdateContactStatusMutation,
  useDeleteContactMutation,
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
  useGetSiteContentQuery,
  useUpdateSiteContentMutation,
  useResetSiteContentMutation,
} = contentApi;
