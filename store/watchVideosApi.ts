/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

// Interfaces
export interface ICountryPricing {
  countryCode: string;
  countryName: string;
  currency: string;
  price: number;
  isActive: boolean;
}

export interface IEpisode {
  episodeNumber: number;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  releaseDate: string;
  isActive: boolean;
}

export interface ISeason {
  seasonNumber: number;
  title: string;
  description: string;
  episodes: IEpisode[];
  releaseDate: string;
  isActive: boolean;
}

export interface ICast {
  name: string;
  role: string;
  image: string;
}

export interface ICrew {
  name: string;
  designation: string;
  image: string;
}

export interface IChannel {
  _id: string;
  name: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  ownerId: string;
  ownerType: "admin" | "vendor";
  subscriberCount: number;
  totalViews: number;
  isVerified: boolean;
  isActive: boolean;
  socialLinks: {
    website?: string;
    youtube?: string;
    instagram?: string;
    twitter?: string;
    facebook?: string;
  };
  createdAt: string;
  updatedAt: string;
}

// Home page / listing reference (populated object returned by API)
export interface IRef {
  _id: string;
  name?: string;
  title?: string;
  [key: string]: any;
}

export type ISectionType = "vertical" | "horizontal";

export interface IWatchVideo {
  _id: string;
  title: string;
  description: string;
  channelId: IChannel | string;
  videoType: "single" | "series";
  category: string;
  categoryId?: string;
  genres: string[];
  languages: string[];
  tags: string[];

  // Home page / listing references
  homeSection?: IRef | string | null;
  homeSectionTitle?: IRef | string | null;
  PopularGenres?: (IRef | string)[];
  PopularLanguages?: (IRef | string)[];
  sectionType?: ISectionType;
  order?: number;
  homeBanner?: boolean;

  // Visibility schedule
  isScheduled?: boolean;
  visibleFrom?: string | null;
  visibleUntil?: string | null;
  autoDeleteOnExpiry?: boolean;

  videoUrl: string;
  trailerUrl: string;
  seasons: ISeason[];
  totalEpisodes: number;
  thumbnailUrl: string; // horizontal poster
  posterUrl: string; // vertical poster
  backdropUrl: string;
  galleryImages: string[];
  duration: number;
  releaseDate: string;
  isFree: boolean;
  defaultPrice: number;
  countryPricing: ICountryPricing[];
  averageRating: number;
  totalRatings: number;
  viewCount: number;
  likeCount: number;
  ageRating: string;
  certification: string;
  director: string;
  producer: string;
  cast: ICast[];
  crew: ICrew[];
  status: "draft" | "published" | "archived";
  isActive: boolean;
  isFeatured: boolean;
  uploadedBy: string;
  uploadedByType: "admin" | "vendor";
  createdAt: string;
  updatedAt: string;
}

export interface IWatchVideoCategory {
  _id: string;
  name: string;
  description: string;
  imageUrl: string;
  iconUrl: string;
  parentId?: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IVideoReview {
  _id?: string;
  userId: string | { _id: string; name?: string };
  userName?: string;
  userImage?: string;
  rating: number;
  reviewText?: string;
  review?: string;
  comment?: string;
  createdAt: string;
}

export interface IVideoReviewPayload {
  userId: string;
  userName: string;
  userImage?: string;
  rating: number;
  reviewText: string;
}

interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/* ---------- Auth token ---------- */

const JWT = /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/;

/** Finds a JWT in a raw string, "Bearer x", or nested JSON (redux-persist etc.). */
const findJwt = (value: unknown, depth = 0): string => {
  if (depth > 4 || !value) return "";
  if (typeof value === "string") {
    const text = value.replace(/^Bearer\s+/i, "").trim();
    if (JWT.test(text)) return text;
    if (!/^[{["]/.test(text)) return "";
    try {
      return findJwt(JSON.parse(text), depth + 1);
    } catch {
      return "";
    }
  }
  if (typeof value === "object") {
    for (const child of Object.values(value)) {
      const found = findJwt(child, depth + 1);
      if (found) return found;
    }
  }
  return "";
};

const TOKEN_KEYS = [
  "token",
  "accessToken",
  "authToken",
  "access_token",
  "userToken",
  "jwt",
];

/** Looks in localStorage, sessionStorage, then readable cookies. */
const getAuthToken = () => {
  if (typeof window === "undefined") return "";

  for (const store of [localStorage, sessionStorage]) {
    for (const key of TOKEN_KEYS) {
      const value = store.getItem(key);
      // A known key is used even if the token is not a JWT.
      if (value) return findJwt(value) || value.replace(/^"|"$/g, "");
    }
  }

  const cookies = document.cookie.split("; ").map((c) => {
    const [name, ...rest] = c.split("=");
    return [name, decodeURIComponent(rest.join("="))];
  });
  const named = cookies.find(([name]) => TOKEN_KEYS.includes(name));
  if (named?.[1]) return named[1];

  // Last resort: any stored value that contains a JWT.
  for (const value of [
    ...Object.values({ ...localStorage }),
    ...Object.values({ ...sessionStorage }),
    ...cookies.map(([, v]) => v),
  ]) {
    const found = findJwt(value);
    if (found) return found;
  }
  return "";
};

export const watchVideosApi = createApi({
  reducerPath: "watchVideosApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    // Without this the backend cannot tell that the user is logged in.
    prepareHeaders: (headers) => {
      const token = getAuthToken();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: [
    "WatchVideos",
    "Channels",
    "WatchVideoCategories",
    "VideoPurchases",
    "VideoReviews",
    "Subscriptions",
  ],
  endpoints: (builder) => ({
    // ==================== CHANNELS ====================

    getChannels: builder.query<{ data: IChannel[]; meta: any }, any>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append("page", String(params.page));
        if (params?.limit) queryParams.append("limit", String(params.limit));
        if (params?.search) queryParams.append("search", params.search);
        return `/watch-videos/channels?${queryParams.toString()}`;
      },
      transformResponse: (response: ApiResponse<IChannel[]>) => ({
        data: Array.isArray(response.data) ? response.data : [response.data],
        meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
      providesTags: ["Channels"],
    }),

    getChannelById: builder.query<IChannel, string>({
      query: (id) => `/watch-videos/channels/${id}`,
      transformResponse: (response: ApiResponse<IChannel>) => response.data,
      providesTags: (result, error, id) => [{ type: "Channels", id }],
    }),

    createChannel: builder.mutation<IChannel, Partial<IChannel>>({
      query: (channel) => ({
        url: "/watch-videos/channels",
        method: "POST",
        body: channel,
      }),
      transformResponse: (response: ApiResponse<IChannel>) => response.data,
      invalidatesTags: ["Channels"],
    }),

    updateChannel: builder.mutation<
      IChannel,
      { id: string; data: Partial<IChannel> }
    >({
      query: ({ id, data }) => ({
        url: `/watch-videos/channels/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: ApiResponse<IChannel>) => response.data,
      invalidatesTags: ["Channels"],
    }),

    deleteChannel: builder.mutation<void, string>({
      query: (id) => ({
        url: `/watch-videos/channels/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Channels"],
    }),

    // ==================== SUBSCRIPTIONS ====================

    subscribeToChannel: builder.mutation<
      unknown,
      { channelId: string; userId: string }
    >({
      query: ({ channelId, userId }) => ({
        url: `/watch-videos/channels/${channelId}/subscribe`,
        method: "POST",
        body: { userId },
      }),
      invalidatesTags: ["Channels", "Subscriptions"],
    }),

    unsubscribeFromChannel: builder.mutation<
      unknown,
      { channelId: string; userId: string }
    >({
      query: ({ channelId, userId }) => ({
        url: `/watch-videos/channels/${channelId}/unsubscribe`,
        method: "POST",
        body: { userId },
      }),
      invalidatesTags: ["Channels", "Subscriptions"],
    }),

    checkSubscription: builder.query<
      boolean,
      { channelId: string; userId: string }
    >({
      query: ({ channelId, userId }) => ({
        url: `/watch-videos/channels/${channelId}/subscription`,
        params: { userId },
      }),
      transformResponse: (response: ApiResponse<any>) =>
        typeof response.data === "boolean"
          ? response.data
          : Boolean(response.data?.isSubscribed ?? response.data?.subscribed),
      providesTags: (result, error, { channelId }) => [
        { type: "Subscriptions", id: channelId },
      ],
    }),

    getUserSubscriptions: builder.query<IChannel[], string>({
      query: (userId) => `/watch-videos/user/${userId}/subscriptions`,
      transformResponse: (response: ApiResponse<IChannel[]>) => response.data,
      providesTags: ["Subscriptions"],
    }),

    // ==================== REVIEWS ====================

    addVideoReview: builder.mutation<
      unknown,
      { videoId: string; reviewData: IVideoReviewPayload }
    >({
      query: ({ videoId, reviewData }) => ({
        url: `/watch-videos/${videoId}/reviews`,
        method: "POST",
        body: reviewData,
      }),
      invalidatesTags: ["VideoReviews", "WatchVideos"],
    }),

    getVideoReviews: builder.query<
      { reviews: IVideoReview[]; total: number },
      { videoId: string; page?: number; limit?: number }
    >({
      query: ({ videoId, page = 1, limit = 10 }) => ({
        url: `/watch-videos/${videoId}/reviews`,
        params: { page, limit },
      }),
      transformResponse: (response: ApiResponse<any>) => {
        const reviews: IVideoReview[] = Array.isArray(response.data)
          ? response.data
          : (response.data?.reviews ??
            response.data?.data ??
            response.data?.docs ??
            []);
        return { reviews, total: response.meta?.total ?? reviews.length };
      },
      providesTags: ["VideoReviews"],
    }),

    // ==================== CATEGORIES ====================

    getWatchVideoCategories: builder.query<IWatchVideoCategory[], void>({
      query: () => "/watch-videos/categories",
      transformResponse: (response: ApiResponse<IWatchVideoCategory[]>) =>
        Array.isArray(response.data) ? response.data : [response.data],
      providesTags: ["WatchVideoCategories"],
    }),

    createWatchVideoCategory: builder.mutation<
      IWatchVideoCategory,
      Partial<IWatchVideoCategory>
    >({
      query: (category) => ({
        url: "/watch-videos/categories",
        method: "POST",
        body: category,
      }),
      transformResponse: (response: ApiResponse<IWatchVideoCategory>) =>
        response.data,
      invalidatesTags: ["WatchVideoCategories"],
    }),

    updateWatchVideoCategory: builder.mutation<
      IWatchVideoCategory,
      { id: string; data: Partial<IWatchVideoCategory> }
    >({
      query: ({ id, data }) => ({
        url: `/watch-videos/categories/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: ApiResponse<IWatchVideoCategory>) =>
        response.data,
      invalidatesTags: ["WatchVideoCategories"],
    }),

    deleteWatchVideoCategory: builder.mutation<void, string>({
      query: (id) => ({
        url: `/watch-videos/categories/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WatchVideoCategories"],
    }),

    // ==================== WATCH VIDEOS ====================

    getWatchVideos: builder.query<{ data: IWatchVideo[]; meta: any }, any>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append("page", String(params.page));
        if (params?.limit) queryParams.append("limit", String(params.limit));
        if (params?.search) queryParams.append("search", params.search);
        if (params?.status) queryParams.append("status", params.status);
        if (params?.videoType)
          queryParams.append("videoType", params.videoType);
        if (params?.category) queryParams.append("category", params.category);
        if (params?.channelId)
          queryParams.append("channelId", params.channelId);
        if (params?.uploadedBy)
          queryParams.append("uploadedBy", params.uploadedBy);
        if (params?.isFree !== undefined)
          queryParams.append("isFree", String(params.isFree));
        if (params?.isFeatured !== undefined)
          queryParams.append("isFeatured", String(params.isFeatured));
        if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
        if (params?.sortOrder)
          queryParams.append("sortOrder", params.sortOrder);

        // Home page / listing filters
        if (params?.homeSection)
          queryParams.append("homeSection", params.homeSection);
        if (params?.homeSectionTitle)
          queryParams.append("homeSectionTitle", params.homeSectionTitle);
        if (params?.popularGenre)
          queryParams.append("popularGenre", params.popularGenre);
        if (params?.popularLanguage)
          queryParams.append("popularLanguage", params.popularLanguage);
        if (params?.sectionType)
          queryParams.append("sectionType", params.sectionType);
        if (params?.homeBanner !== undefined)
          queryParams.append("homeBanner", String(params.homeBanner));

        return `/watch-videos?${queryParams.toString()}`;
      },
      transformResponse: (response: ApiResponse<IWatchVideo[]>) => ({
        data: Array.isArray(response.data) ? response.data : [response.data],
        meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
      providesTags: ["WatchVideos"],
    }),

    getWatchVideoById: builder.query<IWatchVideo, string>({
      query: (id) => `/watch-videos/${id}`,
      transformResponse: (response: ApiResponse<IWatchVideo>) => response.data,
      providesTags: (result, error, id) => [{ type: "WatchVideos", id }],
    }),

    createWatchVideo: builder.mutation<IWatchVideo, Partial<IWatchVideo>>({
      query: (video) => ({
        url: "/watch-videos",
        method: "POST",
        body: video,
      }),
      transformResponse: (response: ApiResponse<IWatchVideo>) => response.data,
      invalidatesTags: ["WatchVideos"],
    }),

    updateWatchVideo: builder.mutation<
      IWatchVideo,
      { id: string; data: Partial<IWatchVideo> }
    >({
      query: ({ id, data }) => ({
        url: `/watch-videos/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: ApiResponse<IWatchVideo>) => response.data,
      invalidatesTags: ["WatchVideos"],
    }),

    deleteWatchVideo: builder.mutation<void, string>({
      query: (id) => ({
        url: `/watch-videos/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WatchVideos"],
    }),

    // Add Season
    addSeason: builder.mutation<
      IWatchVideo,
      { videoId: string; seasonData: Partial<ISeason> }
    >({
      query: ({ videoId, seasonData }) => ({
        url: `/watch-videos/${videoId}/seasons`,
        method: "POST",
        body: seasonData,
      }),
      transformResponse: (response: ApiResponse<IWatchVideo>) => response.data,
      invalidatesTags: ["WatchVideos"],
    }),

    // Add Episode
    addEpisode: builder.mutation<
      IWatchVideo,
      { videoId: string; seasonNumber: number; episodeData: Partial<IEpisode> }
    >({
      query: ({ videoId, seasonNumber, episodeData }) => ({
        url: `/watch-videos/${videoId}/seasons/${seasonNumber}/episodes`,
        method: "POST",
        body: episodeData,
      }),
      transformResponse: (response: ApiResponse<IWatchVideo>) => response.data,
      invalidatesTags: ["WatchVideos"],
    }),

    // ==================== SECURE STREAM ====================

    getSecureVideoStream: builder.query<
      string,
      { videoId: string; userId?: string }
    >({
      query: ({ videoId, userId }) => ({
        url: `/watch-videos/${videoId}/stream`,
        params: userId ? { userId } : {},
      }),
      transformResponse: (response: ApiResponse<any>) => {
        const d = response.data;
        return typeof d === "string"
          ? d
          : (d?.videoUrl ?? d?.streamUrl ?? d?.url ?? "");
      },
    }),

    // ==================== PURCHASES ====================

    getVideoPurchases: builder.query<{ data: any[]; meta: any }, any>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append("page", String(params.page));
        if (params?.limit) queryParams.append("limit", String(params.limit));
        if (params?.videoId) queryParams.append("videoId", params.videoId);
        if (params?.userId) queryParams.append("userId", params.userId);
        if (params?.paymentStatus)
          queryParams.append("paymentStatus", params.paymentStatus);
        return `/watch-videos/purchases?${queryParams.toString()}`;
      },
      transformResponse: (response: any) => ({
        data: Array.isArray(response.data) ? response.data : [response.data],
        meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
      providesTags: ["VideoPurchases"],
    }),
  }),
});

export const {
  // Channels
  useGetChannelsQuery,
  useGetChannelByIdQuery,
  useCreateChannelMutation,
  useUpdateChannelMutation,
  useDeleteChannelMutation,

  // Subscriptions
  useSubscribeToChannelMutation,
  useUnsubscribeFromChannelMutation,
  useCheckSubscriptionQuery,
  useGetUserSubscriptionsQuery,

  // Reviews
  useAddVideoReviewMutation,
  useGetVideoReviewsQuery,

  // Categories
  useGetWatchVideoCategoriesQuery,
  useCreateWatchVideoCategoryMutation,
  useUpdateWatchVideoCategoryMutation,
  useDeleteWatchVideoCategoryMutation,

  // Watch Videos
  useGetWatchVideosQuery,
  useGetWatchVideoByIdQuery,
  useCreateWatchVideoMutation,
  useUpdateWatchVideoMutation,
  useDeleteWatchVideoMutation,
  useAddSeasonMutation,
  useAddEpisodeMutation,

  // Secure stream
  useLazyGetSecureVideoStreamQuery,

  // Purchases
  useGetVideoPurchasesQuery,
} = watchVideosApi;
