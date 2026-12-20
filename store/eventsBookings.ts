import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
}

export interface CreateOrderBody {
  eventId: string;
  quantity: number;
  bookingType: "ticket" | "pass";
  seatType?: string;
  eventPass?: string | null;
  eventCategory: string;
  attendanceDate: string | null; // "YYYY-MM-DD", null for a pass
  customerDetails: CustomerDetails;
}

export interface IEventBooking {
  _id: string;
  bookingCode?: string;
  status?: string;
  paymentStatus?: string;
  eTicketUrl?: string;
}

export interface CreateOrderResponse {
  bookingId: string;
  free?: boolean;
  orderId?: string; // Razorpay order id
  amount?: number; // paise
  currency?: string;
  keyId?: string;
  booking?: IEventBooking;
}

export interface VerifyBody {
  bookingId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export const eventesTicketBookingsAPI = createApi({
  reducerPath: "eventesTicketBookingsAPI",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    credentials: "include",
    prepareHeaders: (headers) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    createEventOrder: builder.mutation<CreateOrderResponse, CreateOrderBody>({
      query: (body) => ({
        url: "/event-bookings/create-order",
        method: "POST",
        body,
      }),
    }),
    verifyEventPayment: builder.mutation<
      { booking: IEventBooking },
      VerifyBody
    >({
      query: (body) => ({
        url: "/event-bookings/verify-payment",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useCreateEventOrderMutation, useVerifyEventPaymentMutation } =
  eventesTicketBookingsAPI;
