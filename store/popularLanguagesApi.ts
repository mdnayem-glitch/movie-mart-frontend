import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

// ---------- Interfaces ----------
export interface IPopularLanguage {
  _id: string;
  img: string; // Cloudinary URL
  createdAt: string;
  updatedAt: string;
}

interface PopularLanguageListResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IPopularLanguage[];
}

interface PopularLanguageResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IPopularLanguage;
}

// ---------- API Slice ----------
export const popularLanguagesApi = createApi({
  reducerPath: "popularLanguagesApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["popularLanguages"],
  endpoints: (builder) => ({
    // list (oldest first, same order as the cards on the site)
    getPopularLanguages: builder.query<IPopularLanguage[], void>({
      query: () => "/popular-languages",
      transformResponse: (response: PopularLanguageListResponse) =>
        response.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ _id }) => ({
                type: "popularLanguages" as const,
                id: _id,
              })),
              { type: "popularLanguages", id: "LIST" },
            ]
          : [{ type: "popularLanguages", id: "LIST" }],
    }),

    // single
    getPopularLanguageById: builder.query<IPopularLanguage, string>({
      query: (id) => `/popular-languages/${id}`,
      transformResponse: (response: PopularLanguageResponse) => response.data,
      providesTags: (_result, _error, id) => [{ type: "popularLanguages", id }],
    }),
  }),
});

export const { useGetPopularLanguagesQuery, useGetPopularLanguageByIdQuery } =
  popularLanguagesApi;
