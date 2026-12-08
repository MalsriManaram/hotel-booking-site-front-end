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
      invalidatesTags: ["Bookings", "AdminStats"],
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
      query: ({ id, refundReference }) => ({
        url: `bookings/${id}/refund`,
        method: "PATCH",
        body: { refundReference },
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
  useCancelBookingMutation,
  useUpdateBookingStatusAdminMutation,
  useMarkBookingRefundedAdminMutation,
  useDeleteBookingAdminMutation,
} = bookingsApi;
