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
  }),
});

export const {
  useGetBookingsbyUserIdQuery,
  useGetBookingsbyHotelIdQuery,
  useGetAllBookingsQuery,
  useGetPartnerBookingsQuery,
  useUpdateBookingStatusPartnerMutation,
  useValidatePromoMutation,
  useCreateBookingMutation,
  useCancelBookingMutation,
  useUpdateBookingStatusAdminMutation,
} = bookingsApi;
