import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface IHelp {
  _id: string;
  content: string; // HTML from a rich-text editor
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type HelpPayload = Pick<IHelp, "content">;

interface IHelpResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IHelp | IHelp[];
}

export const HelpApi = createApi({
  reducerPath: "HelpApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["Help"],
  endpoints: (builder) => ({
    getHelp: builder.query<IHelp[], void>({
      query: () => "/help-center",
      transformResponse: (response: IHelpResponse) => {
        if (Array.isArray(response.data)) return response.data;
        return response.data ? [response.data] : [];
      },
      providesTags: ["Help"],
    }),
  }),
});

export const { useGetHelpQuery } = HelpApi;
