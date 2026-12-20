import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { IEventBooking } from "./eventsBookings";

export interface EventBookingState {
  payment: {
    status: "idle" | "pending" | "success" | "failed";
    error: string | null;
  };
  booking: IEventBooking | null;
}

const initialState: EventBookingState = {
  payment: { status: "idle", error: null },
  booking: null,
};

const eventBookingSlice = createSlice({
  name: "eventBooking",
  initialState,
  reducers: {
    paymentStarted: (state) => {
      state.payment = { status: "pending", error: null };
    },
    paymentFailed: (state, action: PayloadAction<string>) => {
      state.payment = { status: "failed", error: action.payload };
    },
    bookingConfirmed: (state, action: PayloadAction<IEventBooking>) => {
      state.payment = { status: "success", error: null };
      state.booking = action.payload;
    },
    resetBooking: () => initialState,
  },
});

export const { paymentStarted, paymentFailed, bookingConfirmed, resetBooking } =
  eventBookingSlice.actions;

type Root = { eventBooking: EventBookingState };
export const selectPayment = (state: Root) => state.eventBooking.payment;
export const selectBooking = (state: Root) => state.eventBooking.booking;

export default eventBookingSlice.reducer;
