import { baseApi } from "./baseApi";

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
      invalidatesTags: [
        "AdminFinance",
        "PartnerFinance",
        "Bookings",
        "PartnerStats",
      ],
    }),
    settleHotelDueCommissions: builder.mutation({
      query: ({ hotelId, settlementReference }) => ({
        url: `finance/admin/hotels/${hotelId}/settle-due`,
        method: "POST",
        body: { settlementReference },
      }),
      invalidatesTags: [
        "AdminFinance",
        "PartnerFinance",
        "Bookings",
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
  useGetPartnerFinanceSummaryQuery,
  useGetAdminFinanceSummaryQuery,
  useUpdatePlatformCommissionSettingsMutation,
  useUpdateHotelCommissionRateMutation,
  useSettleSingleBookingCommissionMutation,
  useSettleHotelDueCommissionsMutation,
  useGetAdminAiSettingsQuery,
  useUpdateAdminAiSettingsMutation,
} = financeApi;
