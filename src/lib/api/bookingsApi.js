import { baseApi } from "./baseApi";

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
        "PartnerBookings",
        "PartnerStats",
        { type: "Availability", id: arg.hotelId },
      ],
    }),
    submitPaymentProof: builder.mutation({
      query: ({ id, paymentReference, paymentProofImage }) => ({
        url: `bookings/${id}/payment-proof`,
        method: "POST",
        body: { paymentReference, paymentProofImage },
      }),
      invalidatesTags: ["Bookings", "AdminStats", "Availability"],
    }),
    rejectPaymentProofAdmin: builder.mutation({
      query: ({ id, reason }) => ({
        url: `bookings/${id}/reject-slip`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: [
        "Bookings",
        "AdminStats",
        "PartnerBookings",
        "Availability",
      ],
    }),
    cancelBooking: builder.mutation({
      query: (booking) => ({
        url: "bookings/cancel",
        method: "POST",
        body: booking,
      }),
      invalidatesTags: [
        "Bookings",
        "Availability",
        "AdminStats",
        "AdminFinance",
        "PartnerBookings",
        "PartnerFinance",
        "PartnerStats",
      ],
    }),
    requestBookingRefund: builder.mutation({
      query: ({ id, refundBankDetails, reason }) => ({
        url: `bookings/${id}/request-refund`,
        method: "POST",
        body: { refundBankDetails, reason },
      }),
      invalidatesTags: [
        "Bookings",
        "Availability",
        "AdminStats",
        "AdminFinance",
        "PartnerBookings",
        "PartnerFinance",
        "PartnerStats",
      ],
    }),
    deleteOldBookingUser: builder.mutation({
      query: (id) => ({
        url: `bookings/user/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Bookings"],
    }),
    deleteOldBookingPartner: builder.mutation({
      query: (id) => ({
        url: `bookings/partner/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PartnerBookings", "PartnerFinance", "PartnerStats"],
    }),
    updateBookingStatusAdmin: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `bookings/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "Bookings",
        "Availability",
        "AdminStats",
        "AdminFinance",
        "PartnerBookings",
        "PartnerFinance",
        "PartnerStats",
      ],
    }),
    markBookingRefundedAdmin: builder.mutation({
      query: ({ id, refundReference, refundProofImage }) => ({
        url: `bookings/${id}/refund`,
        method: "PATCH",
        body: { refundReference, refundProofImage },
      }),
      invalidatesTags: ["Bookings", "AdminStats", "AdminFinance"],
    }),
    deleteBookingAdmin: builder.mutation({
      query: (id) => ({
        url: `bookings/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        "Bookings",
        "Availability",
        "AdminStats",
        "AdminFinance",
        "PartnerBookings",
        "PartnerFinance",
        "PartnerStats",
      ],
    }),
  }),
});

export const {
  useGetBookingsbyUserIdQuery,
  useGetBookingsbyHotelIdQuery,
  useGetAllBookingsQuery,
  useGetPartnerBookingsQuery,
  useValidatePromoMutation,
  useCreateBookingMutation,
  useSubmitPaymentProofMutation,
  useRejectPaymentProofAdminMutation,
  useCancelBookingMutation,
  useRequestBookingRefundMutation,
  useDeleteOldBookingUserMutation,
  useDeleteOldBookingPartnerMutation,
  useUpdateBookingStatusAdminMutation,
  useMarkBookingRefundedAdminMutation,
  useDeleteBookingAdminMutation,
} = bookingsApi;
