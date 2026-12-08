import { baseApi } from "./baseApi";

export const partnersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyPartnerStatus: builder.query({
      query: () => "partners/me",
      providesTags: ["PartnerApplications"],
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
  }),
});

export const {
  useGetMyPartnerStatusQuery,
  useClaimPartnerRoleMutation,
  useClaimUserRoleMutation,
  useSubmitPartnerApplicationMutation,
  useDeleteMyPartnerProfileMutation,
  useDeleteMyGuestAccountMutation,
  useGetAdminPartnerApplicationsQuery,
  useReviewPartnerApplicationMutation,
  useRevokePartnerAccessMutation,
} = partnersApi;
