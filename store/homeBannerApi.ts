import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

export type BannerType = "home" | "film_mart" | "events" | "watch_movies";
export type BannerPlatform = "web" | "mobile" | "both";

export const BANNER_TYPE_LABELS: Record<BannerType, string> = {
  home: "Home",
  film_mart: "Film Trade",
  events: "Events",
  watch_movies: "Watch Movies",
};

export const BANNER_TYPE_IMAGE_SIZES: Record<
  BannerType,
  { web: string; mobile: string }
> = {
  home: { web: "1920 × 600 px", mobile: "1080 × 400 px" },
  film_mart: { web: "1920 × 400 px", mobile: "1080 × 360 px" },
  events: { web: "1920 × 400 px", mobile: "1080 × 360 px" },
  watch_movies: { web: "1920 × 400 px", mobile: "1080 × 360 px" },
};

export interface IHomeBanner {
  _id: string;
  movieNameImg: string;
  movieName: string;
  MovieBanner: string;
  duration: string;
  releaseYr: string;
  Language: string;
  certidied: string;
  shortDesc: string;
  tags: string;
  bannerType: BannerType;
  platform: BannerPlatform;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface HomeBannerResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IHomeBanner | IHomeBanner[];
}

export const homeBannerApi = createApi({
  reducerPath: "homeBannerApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["homeBanner"],
  endpoints: (builder) => ({
    getHomeBanner: builder.query<IHomeBanner[], void>({
      query: () => "/banners",
      transformResponse: (response: HomeBannerResponse) =>
        Array.isArray(response.data) ? response.data : [response.data],
      providesTags: ["homeBanner"],
    }),

    getHomeBannerById: builder.query<IHomeBanner, string>({
      query: (id) => `/banners/${id}`,
      transformResponse: (response: HomeBannerResponse) =>
        response.data as IHomeBanner,
      providesTags: (result, error, id) => [{ type: "homeBanner", id }],
    }),
  }),
});

export const { useGetHomeBannerQuery, useGetHomeBannerByIdQuery } =
  homeBannerApi;
