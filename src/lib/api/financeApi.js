import { baseApi } from "./baseApi";

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicBankDetails: builder.query({
      query: () => "finance/bank-details",
      providesTags: ["AdminFinance"],
    }),
    getPartnerFinanceSummary: builder.query({
      query: () => "finance/partner/summary",
      providesTags: ["PartnerFinance", "PartnerBookings"],
    }),
    sendPartnerPayoutReminder: builder.mutation({
      query: ({ id, note }) => ({
        url: `finance/partner/bookings/${id}/payout-reminder`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["PartnerFinance", "AdminFinance"],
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
    updateAdminBankAndPayoutSettings: builder.mutation({
      query: (body) => ({
        url: "finance/admin/bank-settings",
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
      query: ({ id, payoutStatus, payoutReference, commissionStatus, settlementReference }) => ({
        url: `finance/admin/bookings/${id}/settle`,
        method: "PATCH",
        body: {
          payoutStatus,
          payoutReference,
          commissionStatus,
          settlementReference,
        },
      }),
      invalidatesTags: [
        "AdminFinance",
        "AdminStats",
        "PartnerFinance",
        "Bookings",
        "PartnerBookings",
        "PartnerStats",
      ],
    }),
    settleHotelDueCommissions: builder.mutation({
      query: ({ hotelId, payoutReference, settlementReference }) => ({
        url: `finance/admin/hotels/${hotelId}/settle-due`,
        method: "POST",
        body: { payoutReference, settlementReference },
      }),
      invalidatesTags: [
        "AdminFinance",
        "AdminStats",
        "PartnerFinance",
        "Bookings",
        "PartnerBookings",
        "PartnerStats",
      ],
    }),
    getAdminAiSettings: builder.query({
      query: () => "finance/admin/ai-settings",
      providesTags: ["AdminStats"],
    }),
    updateAdminAiSettings: builder.mutation({
      query: (body) => ({
        url: "finance/admin/ai-settings",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminStats"],
    }),
  }),
});

export const {
  useGetPublicBankDetailsQuery,
  useGetPartnerFinanceSummaryQuery,
  useSendPartnerPayoutReminderMutation,
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateAdminBankAndPayoutSettingsMutation,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
  useGetAdminAiSettingsQuery,
  useUpdateAdminAiSettingsMutation,
} = financeApi;
