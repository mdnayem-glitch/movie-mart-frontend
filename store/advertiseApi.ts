import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

// ---------- Interfaces ----------
export type AdvertiseStatus = "active" | "inactive";

export interface IAdvertise {
  _id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string; // Cloudinary URL
  btntext: string;
  status: AdvertiseStatus;
  link?: string;
  createdAt: string;
  updatedAt: string;
}

interface AdvertiseListResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IAdvertise[];
}

interface AdvertiseResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IAdvertise;
}

// ---------- API Slice ----------
export const advertiseApi = createApi({
  reducerPath: "advertiseApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["advertise"],
  endpoints: (builder) => ({
    getAdvertise: builder.query<IAdvertise[], void>({
      query: () => "/advertisements",
      transformResponse: (response: AdvertiseListResponse) => response.data,
      providesTags: ["advertise"],
    }),

    getAdvertiseById: builder.query<IAdvertise, string>({
      query: (id) => `/advertisements/${id}`,
      transformResponse: (response: AdvertiseResponse) => response.data,
      providesTags: (_result, _error, id) => [{ type: "advertise", id }],
    }),
  }),
});

export const { useGetAdvertiseQuery, useGetAdvertiseByIdQuery } = advertiseApi;
