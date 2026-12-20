import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface IVendorPolicy {
  _id: string;
  content: string; // HTML from a rich-text editor
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VendorPolicyPayload = Pick<IVendorPolicy, "content">;

interface IVendorPolicyResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: IVendorPolicy | IVendorPolicy[];
}

export const VendorPolicyApi = createApi({
  reducerPath: "VendorPolicyApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),
  tagTypes: ["VendorPolicy"],
  endpoints: (builder) => ({
    getVendorPolicy: builder.query<IVendorPolicy[], void>({
      query: () => "/partner-terms",
      transformResponse: (response: IVendorPolicyResponse) => {
        if (Array.isArray(response.data)) return response.data;
        return response.data ? [response.data] : [];
      },
      providesTags: ["VendorPolicy"],
    }),
  }),
});

export const { useGetVendorPolicyQuery } = VendorPolicyApi;
