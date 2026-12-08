import { baseApi } from "./baseApi";

export const offersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
      invalidatesTags: ["Offers", "PartnerOffers"],
    }),
    deleteOffer: builder.mutation({
      query: (id) => ({
        url: `offers/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Offers", "PartnerOffers"],
    }),
  }),
});

export const {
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
} = offersApi;
