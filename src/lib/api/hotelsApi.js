import { baseApi } from "./baseApi";

export const hotelsApi = baseApi.injectEndpoints({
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
    reviewHotelRoomChangesAdmin: builder.mutation({
      query: ({ id, decision, rejectionReason }) => ({
        url: `hotels/${id}/room-changes/review`,
        method: "PATCH",
        body: { decision, rejectionReason },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "Hotels",
        { type: "Hotel", id },
        { type: "Availability", id },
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
        "AdminStats",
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
    getHotelLocations: builder.query({
      query: () => "hotels/locations",
      providesTags: ["Hotels"],
    }),
    getHotelFilters: builder.query({
      query: () => "hotels/filters",
      providesTags: ["Hotels", "Offers", "Destinations"],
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
        "AdminStats",
        "Hotels",
        { type: "Hotel", id },
        { type: "Availability", id },
      ],
    }),
    submitPartnerRoomChanges: builder.mutation({
      query: ({ id, roomOrganizationMode, roomTypes, note }) => ({
        url: `hotels/partner/${id}/room-changes`,
        method: "POST",
        body: { roomOrganizationMode, roomTypes, note },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "PartnerHotels",
        "Hotels",
        "AdminStats",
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
  }),
});

export const {
  useGetHotelsQuery,
  useGetAdminAllHotelsQuery,
  useUpdateHotelApprovalMutation,
  useReviewHotelRoomChangesAdminMutation,
  useGetPartnerHotelsQuery,
  useGetPartnerStatsQuery,
  useCreatePartnerHotelMutation,
  useUpdatePartnerHotelMutation,
  useDeletePartnerHotelMutation,
  useTogglePartnerHotelListingMutation,
  useGetHotelLocationsQuery,
  useGetHotelFiltersQuery,
  useGetHotelsForSearchQueryQuery,
  useGetHotelByIdQuery,
  useGetHotelAvailabilityQuery,
  useGetPartnerHotelInventoryQuery,
  useUpdatePartnerRoomInventoryMutation,
  useSubmitPartnerRoomChangesMutation,
  useCreateRoomBlockMutation,
  useDeleteRoomBlockMutation,
  useCreateHotelMutation,
  useUpdateHotelMutation,
  useDeleteHotelMutation,
  useSyncEmbeddingsMutation,
  useGetAdminStatsQuery,
  useSendConciergeMessageMutation,
} = hotelsApi;
