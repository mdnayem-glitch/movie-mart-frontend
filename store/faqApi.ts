import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export type FaqStatus = "active" | "inactive";

export interface IFaq {
  order: any;
  _id: string;
  question: string;
  answer: string;
  status?: FaqStatus;
  createdAt?: string;
  updatedAt?: string;
}

// What the Add / Edit drawers send (status is only sent by Edit)
export type FaqPayload = Pick<IFaq, "question" | "answer"> & {
  status?: FaqStatus;
};

interface FaqResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

export const faqApi = createApi({
  reducerPath: "faqApi",

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
  }),

  tagTypes: ["Faq"],

  endpoints: (builder) => ({
    // list (client-side search + pagination in Faq.tsx, so no params)
    getFaqs: builder.query<IFaq[], void>({
      query: () => ({
        url: "/faqs",
        method: "GET",
      }),

      transformResponse: (response: FaqResponse<IFaq[]>) => response.data ?? [],

      providesTags: (result) =>
        result
          ? [
              ...result.map(({ _id }) => ({ type: "Faq" as const, id: _id })),
              { type: "Faq" as const, id: "LIST" },
            ]
          : [{ type: "Faq" as const, id: "LIST" }],
    }),
  }),
});

export const { useGetFaqsQuery } = faqApi;
