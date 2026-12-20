import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

export interface IOption {
  value: string;
  label: string;
}

export interface IWatchVideoFormOptions {
  homeSection: IOption[];
  homeSectionTitle: IOption[];
  PopularGenres: IOption[];
  PopularLanguages: IOption[];
  sectionType: IOption[];
}

const EMPTY: IWatchVideoFormOptions = {
  homeSection: [],
  homeSectionTitle: [],
  PopularGenres: [],
  PopularLanguages: [],
  sectionType: [],
};

export const homeRefsApi = createApi({
  reducerPath: "homeRefsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  endpoints: (builder) => ({
    getWatchVideoFormOptions: builder.query<IWatchVideoFormOptions, void>({
      query: () => "/watch-videos/form-options",
      transformResponse: (r: any) => ({ ...EMPTY, ...(r?.data || {}) }),
    }),
  }),
});

export const { useGetWatchVideoFormOptionsQuery } = homeRefsApi;
