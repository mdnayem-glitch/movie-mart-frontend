import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

// ---------- Interfaces ----------
export interface IGeneralSettings {
  _id: string;
  number: string;
  email: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  twitter: string;
  youtube: string;
  favicon: string; // image URL from API ('' when not uploaded)
  logo: string;
  address: string;
  footercopyright: string;
  googlePlayImg: string;
  googlePlayUrl: string;
  applePlayImg: string;
  applePlayUrl: string;
  createdAt: string;
  updatedAt: string;
}

interface GeneralSettingsResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IGeneralSettings;
}

// ---------- API Slice (public site: read only) ----------
export const settingApi = createApi({
  reducerPath: "settingApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["generalSettings"],
  endpoints: (builder) => ({
    getGeneralSettings: builder.query<IGeneralSettings, void>({
      query: () => "/general-settings",
      transformResponse: (response: GeneralSettingsResponse) => response.data,
      providesTags: ["generalSettings"],
    }),
  }),
});

export const { useGetGeneralSettingsQuery } = settingApi;

// Alias, so existing components that import useGetSettingsQuery keep working
export const useGetSettingsQuery = useGetGeneralSettingsQuery;
