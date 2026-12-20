import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface ICancellation {
  _id: string;
  content: string; // HTML from a rich-text editor
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CancellationPayload = Pick<ICancellation, "content">;

interface ICancellationResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: ICancellation | ICancellation[];
}

export const CancellationApi = createApi({
  reducerPath: "CancellationApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["Cancellation"],
  endpoints: (builder) => ({
    getCancellation: builder.query<ICancellation[], void>({
      query: () => "/cancellation-refund",
      transformResponse: (response: ICancellationResponse) => {
        if (Array.isArray(response.data)) return response.data;
        return response.data ? [response.data] : [];
      },
      providesTags: ["Cancellation"],
    }),
  }),
});

export const { useGetCancellationQuery } = CancellationApi;
