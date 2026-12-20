import { configureStore } from "@reduxjs/toolkit";

import { faqApi } from "./faqApi";
import { privacyApi } from "./privacyPolicyApi";
import { termsApi } from "./termsApi";
import { contactApi } from "./contactApi";
import { settingApi } from "./settingApi";
import { CancellationApi } from "./CancellationApi";
import { VendorPolicyApi } from "./VendorPolicyApi";
import { HelpApi } from "./helpApi";
import { aboutUsApi } from "./aboutUsApi";
import { feedbackApi } from "./feedbackApi";
import { popularLanguagesApi } from "./popularLanguagesApi";
import { popularGenersApi } from "./popularGenersApi";
import { eventCategoryApi } from "./eventCategoryApi";
import { homeBannerApi } from "./homeBannerApi";
import { vendorApi } from "./vendorApi";
import { watchVideosApi } from "./watchVideosApi";
import { eventsApi } from "./eventsApi";
import { eventesTicketBookingsAPI } from "./eventsBookings";
import { movieCategoryApi } from "./movieCategory";
import { advertiseApi } from "./advertiseApi";
import { moviesApi } from "./moviesApi";
import { homeRefsApi } from "./homeRefsApi";
import { enquiryApi } from "./enquiryApi";
import { watchlistApi } from "./watchListApi";
import eventBookingReducer from "./eventBookingSlice";

export const store = configureStore({
  reducer: {
    eventBooking: eventBookingReducer, // <-- was missing
    homeBannerApi: homeBannerApi.reducer,
    faqApi: faqApi.reducer,
    privacyApi: privacyApi.reducer,
    termsApi: termsApi.reducer,
    CancellationApi: CancellationApi.reducer,
    VendorPolicyApi: VendorPolicyApi.reducer,
    HelpApi: HelpApi.reducer,
    contactApi: contactApi.reducer,
    aboutUsApi: aboutUsApi.reducer,
    feedbackApi: feedbackApi.reducer,
    settingApi: settingApi.reducer,
    popularLanguagesApi: popularLanguagesApi.reducer,
    popularGenersApi: popularGenersApi.reducer,
    eventCategoryApi: eventCategoryApi.reducer,
    vendorApi: vendorApi.reducer,
    watchVideosApi: watchVideosApi.reducer,
    eventsApi: eventsApi.reducer,
    eventesTicketBookingsAPI: eventesTicketBookingsAPI.reducer,
    movieCategoryApi: movieCategoryApi.reducer,
    advertiseApi: advertiseApi.reducer,
    moviesApi: moviesApi.reducer,
    homeRefsApi: homeRefsApi.reducer,
    enquiryApi: enquiryApi.reducer,
    watchlistApi: watchlistApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }).concat(
      homeBannerApi.middleware,
      faqApi.middleware,
      privacyApi.middleware,
      termsApi.middleware,
      CancellationApi.middleware,
      VendorPolicyApi.middleware,
      HelpApi.middleware,
      contactApi.middleware,
      aboutUsApi.middleware,
      feedbackApi.middleware,
      settingApi.middleware,
      popularLanguagesApi.middleware,
      popularGenersApi.middleware,
      eventCategoryApi.middleware,
      vendorApi.middleware,
      watchVideosApi.middleware,
      eventsApi.middleware,
      eventesTicketBookingsAPI.middleware,
      movieCategoryApi.middleware,
      advertiseApi.middleware,
      moviesApi.middleware,
      homeRefsApi.middleware,
      enquiryApi.middleware,
      watchlistApi.middleware,
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
