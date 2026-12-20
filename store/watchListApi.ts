import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getToken } from "@/lib/auth";

export type ItemType = "watch-video" | "movie" | "event";

export interface WatchlistArg {
  itemType: ItemType;
  itemId: string;
}

export interface WatchlistContent {
  _id: string;
  title: string;
  // movie
  posterUrl?: string;
  backdropUrl?: string;
  shortDesc?: string;
  description?: string;
  releaseDate?: string;
  duration?: number;
  uaCertification?: string;
  rating?: string;
  languages?: string[];
  genres?: string[];
  // watch-video
  thumbnailUrl?: string;
  // event
  posterImage?: string;
  bannerImage?: string;
  shortDescription?: string;
  eventDate?: string;
}

export interface WatchlistEntry {
  _id: string;
  itemType: ItemType;
  addedAt: string;
  item: WatchlistContent;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const watchlistApi = createApi({
  reducerPath: "watchlistApi",

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    prepareHeaders: (headers) => {
      const token = getToken();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),

  tagTypes: ["Watchlist"],

  endpoints: (builder) => ({
    getWatchlist: builder.query<WatchlistEntry[], void>({
      query: () => "/watchlist?limit=100",
      transformResponse: (res: ApiResponse<WatchlistEntry[]>) => res.data ?? [],
      providesTags: ["Watchlist"],
    }),

    checkWatchlist: builder.query<boolean, WatchlistArg>({
      query: ({ itemType, itemId }) => `/watchlist/check/${itemType}/${itemId}`,
      transformResponse: (res: ApiResponse<{ inWatchlist: boolean }>) =>
        res.data.inWatchlist,
      providesTags: ["Watchlist"],
    }),

    addToWatchlist: builder.mutation<unknown, WatchlistArg>({
      query: (body) => ({ url: "/watchlist", method: "POST", body }),
      invalidatesTags: ["Watchlist"],
    }),

    removeFromWatchlist: builder.mutation<unknown, WatchlistArg>({
      query: (body) => ({ url: "/watchlist", method: "DELETE", body }),
      invalidatesTags: ["Watchlist"],
    }),
  }),
});

export const {
  useGetWatchlistQuery,
  useCheckWatchlistQuery,
  useAddToWatchlistMutation,
  useRemoveFromWatchlistMutation,
} = watchlistApi;
