import { baseApi } from "./baseApi";

export const partnersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyPartnerStatus: builder.query({
      query: () => "partners/me",
      providesTags: ["PartnerApplications"],
    }),
    getMyPartnerProfile: builder.query({
      query: () => "partners/profile",
      providesTags: ["PartnerApplications", "PartnerHotels"],
    }),
    updateMyPartnerProfile: builder.mutation({
      query: (body) => ({
        url: "partners/profile",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["PartnerApplications", "PartnerHotels", "PartnerFinance"],
    }),
    claimPartnerRole: builder.mutation({
      query: () => ({
        url: "partners/claim-partner-role",
        method: "POST",
      }),
    }),
    claimUserRole: builder.mutation({
      query: () => ({
        url: "account/claim-user-role",
        method: "POST",
      }),
    }),
    submitPartnerApplication: builder.mutation({
      query: (body) => ({
        url: "partners/apply",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
    }),
    deleteMyPartnerProfile: builder.mutation({
      query: ({ mode }) => ({
        url: "partners/me",
        method: "DELETE",
        body: { mode },
      }),
      invalidatesTags: ["PartnerApplications", "PartnerHotels", "Hotels", "AdminStats"],
    }),
    deleteMyGuestAccount: builder.mutation({
      query: () => ({
        url: "account/me",
        method: "DELETE",
      }),
    }),
    getAdminPartnerApplications: builder.query({
      query: () => "partners/admin",
      providesTags: ["PartnerApplications"],
    }),
    getAdminPartnerUsers: builder.query({
      query: () => "partners/admin/users",
      providesTags: ["PartnerApplications"],
    }),
    createPartnerManuallyAdmin: builder.mutation({
      query: (body) => ({
        url: "partners/admin/create",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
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
      invalidatesTags: [
        "PartnerApplications",
        "Hotels",
        "PartnerHotels",
        "AdminStats",
      ],
    }),
    deletePartnerApplicationAdmin: builder.mutation({
      query: (id) => ({
        url: `partners/admin/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PartnerApplications", "AdminStats"],
    }),
  }),
});

export const {
  useGetMyPartnerStatusQuery,
  useGetMyPartnerProfileQuery,
  useUpdateMyPartnerProfileMutation,
  useClaimPartnerRoleMutation,
  useClaimUserRoleMutation,
  useSubmitPartnerApplicationMutation,
  useDeleteMyPartnerProfileMutation,
  useDeleteMyGuestAccountMutation,
  useGetAdminPartnerApplicationsQuery,
  useGetAdminPartnerUsersQuery,
  useCreatePartnerManuallyAdminMutation,
  useReviewPartnerApplicationMutation,
  useRevokePartnerAccessMutation,
  useDeletePartnerApplicationAdminMutation,
} = partnersApi;
