import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

// ---------- Interfaces ----------
export interface IPopularGeners {
  _id: string;
  img: string; // Cloudinary URL
  createdAt: string;
  updatedAt: string;
}

interface PopularGenersListResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IPopularGeners[];
}

interface PopularGenersResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IPopularGeners;
}

// ---------- API Slice ----------
export const popularGenersApi = createApi({
  reducerPath: "popularGenersApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["popularGeners"],
  endpoints: (builder) => ({
    // list (oldest first, same order as the cards on the site)
    getPopularGeners: builder.query<IPopularGeners[], void>({
      query: () => "/popular-geners",
      transformResponse: (response: PopularGenersListResponse) => response.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ _id }) => ({
                type: "popularGeners" as const,
                id: _id,
              })),
              { type: "popularGeners", id: "LIST" },
            ]
          : [{ type: "popularGeners", id: "LIST" }],
    }),

    // single
    getPopularGenersById: builder.query<IPopularGeners, string>({
      query: (id) => `/popular-geners/${id}`,
      transformResponse: (response: PopularGenersResponse) => response.data,
      providesTags: (_result, _error, id) => [{ type: "popularGeners", id }],
    }),
  }),
});

export const { useGetPopularGenersQuery, useGetPopularGenersByIdQuery } =
  popularGenersApi;
