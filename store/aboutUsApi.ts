import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface ILink {
  label: string;
  url: string;
}

export interface ICard {
  icon: string;
  title: string;
  description: string;
}

export interface IAboutUs {
  _id: string;
  hero?: {
    badge: string;
    title: string;
    highlight: string;
    description: string;
    primaryButton: ILink;
    secondaryButton: ILink;
  };
  stats?: { value: string; label: string }[];
  services?: { badge: string; title: string; subtitle: string; items: ICard[] };
  mission?: {
    badge: string;
    title: string;
    description: string;
    note: string;
    values: ICard[];
  };
  cta?: { title: string; subtitle: string; button: ILink };
  createdAt: string;
  updatedAt: string;
}

interface IAboutUsResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IAboutUs;
}

export const aboutUsApi = createApi({
  reducerPath: "aboutUsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["AboutUs"],
  endpoints: (builder) => ({
    getAboutUs: builder.query<IAboutUs, void>({
      query: () => "/about-us",
      transformResponse: (response: IAboutUsResponse) => response.data,
      providesTags: ["AboutUs"],
    }),
  }),
});

export const { useGetAboutUsQuery } = aboutUsApi;
