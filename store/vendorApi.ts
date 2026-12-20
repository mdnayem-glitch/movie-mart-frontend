import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { createApi } from "@reduxjs/toolkit/query/react";

/* ---------- Packages & Settings ---------- */

export interface IVendorPackage {
  _id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  durationType: "days" | "months" | "years";
  features: string[];
  serviceType: "film_trade";
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface IPlatformSetting {
  _id: string;
  key: string;
  value: number;
  label: string;
  description: string;
  updatedAt: string;
}

/* ---------- Applications ---------- */

export interface ISelectedService {
  serviceType: "film_trade" | "events" | "movie_watch";
  packageId?: string;
  packageName?: string;
  packagePrice?: number;
  platformFee?: number;
}

export interface IPaymentInfo {
  transactionId?: string;
  amount: number;
  status: "pending" | "completed" | "failed";
  paymentMethod?: string;
  paidAt?: string;
}

export interface IVendorUserPopulated {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  isBlocked?: boolean;
  blockedAt?: string;
  blockedReason?: string;
}

export interface IVendorApplication {
  _id: string;
  userId?: string;
  vendorName: string;
  businessType: string;
  gstNumber?: string;
  country: string;
  address: string;
  email: string;
  phone: string;
  // India KYC
  aadharFrontUrl?: string;
  aadharBackUrl?: string;
  panImageUrl?: string;
  // International KYC
  nationalIdUrl?: string;
  passportUrl?: string;
  selectedServices: ISelectedService[];
  paymentInfo?: IPaymentInfo;
  requiresPayment: boolean;
  totalAmount: number;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  vendorUserId?: string | IVendorUserPopulated;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type CreateVendorApplicationPayload = Pick<
  IVendorApplication,
  | "vendorName"
  | "businessType"
  | "gstNumber"
  | "country"
  | "address"
  | "email"
  | "phone"
  | "selectedServices"
  | "requiresPayment"
  | "totalAmount"
> & { password: string; confirm?: string; paymentInfo?: IPaymentInfo };

export interface IVendorPaymentOrderBody {
  customerDetails: {
    name: string;
    email: string;
    phone: string;
  };
  packageId: string;
  packageName?: string;
  amount: number; // rupees
}

export interface IVerifyVendorPaymentArgs {
  orderId: string; // razorpay order id
  paymentDetails: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
}

interface IBlockResponse {
  application: IVendorApplication;
  vendorUser: IVendorUserPopulated;
}

/* ---------- Subscription ---------- */

export interface ISubscriptionPaymentEntry extends IPaymentInfo {
  type: "initial" | "renewal";
  packageId?: string;
  packageName?: string;
  durationDays?: number;
  periodStart?: string;
  periodEnd?: string;
}

export interface IMySubscription {
  packageId?: string | IVendorPackage;
  packageName?: string;
  subscriptionStart?: string;
  subscriptionEnd?: string;
  status: "active" | "expired" | "pending_payment";
  daysRemaining: number | null;
  daysOverdue: number | null;
  lastRenewedAt?: string;
  paymentHistory: ISubscriptionPaymentEntry[];
}

export interface IMySubscriptionResponse {
  hasFilmTrade: boolean;
  subscription: IMySubscription | null;
  packages: IVendorPackage[];
}

export interface IRenewalOrderResponse {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  packageId: string;
  packageName: string;
  keyId: string;
}

export interface IVerifyRenewalPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  packageId: string;
}

export interface IVerifyRenewalResponse {
  subscriptionEnd: string;
  lastRenewedAt: string;
  packageName: string;
  amount: number;
}

/* ---------- Helpers ---------- */

interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

const unwrap = <T>(response: ApiResponse<T>) => response.data;

/* ---------- API ---------- */

export const vendorApi = createApi({
  reducerPath: "vendorApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    // Same token setup as your auth: change the key if yours is different
    prepareHeaders: (headers) => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("token");
        if (token) headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [
    "VendorPackage",
    "PlatformSetting",
    "VendorApplication",
    "MySubscription",
  ],
  endpoints: (builder) => ({
    /* Packages */
    getVendorPackages: builder.query<
      IVendorPackage[],
      { activeOnly?: boolean } | void
    >({
      query: (params) => ({ url: "/vendors/packages", params: params || {} }),
      transformResponse: (res: ApiResponse<IVendorPackage[]>) => unwrap(res),
      providesTags: ["VendorPackage"],
    }),
    getVendorPackageById: builder.query<IVendorPackage, string>({
      query: (id) => `/vendors/packages/${id}`,
      transformResponse: (res: ApiResponse<IVendorPackage>) => unwrap(res),
      providesTags: (_r, _e, id) => [{ type: "VendorPackage", id }],
    }),
    createVendorPackage: builder.mutation<
      IVendorPackage,
      Partial<IVendorPackage>
    >({
      query: (body) => ({ url: "/vendors/packages", method: "POST", body }),
      transformResponse: (res: ApiResponse<IVendorPackage>) => unwrap(res),
      invalidatesTags: ["VendorPackage"],
    }),
    updateVendorPackage: builder.mutation<
      IVendorPackage,
      { id: string; data: Partial<IVendorPackage> }
    >({
      query: ({ id, data }) => ({
        url: `/vendors/packages/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (res: ApiResponse<IVendorPackage>) => unwrap(res),
      invalidatesTags: ["VendorPackage"],
    }),
    deleteVendorPackage: builder.mutation<void, string>({
      query: (id) => ({ url: `/vendors/packages/${id}`, method: "DELETE" }),
      invalidatesTags: ["VendorPackage"],
    }),

    /* Platform settings */
    getPlatformSettings: builder.query<IPlatformSetting[], void>({
      query: () => "/vendors/settings",
      transformResponse: (res: ApiResponse<IPlatformSetting[]>) => unwrap(res),
      providesTags: ["PlatformSetting"],
    }),
    updatePlatformSetting: builder.mutation<
      IPlatformSetting,
      { key: string; value: number }
    >({
      query: (body) => ({ url: "/vendors/settings", method: "PUT", body }),
      transformResponse: (res: ApiResponse<IPlatformSetting>) => unwrap(res),
      invalidatesTags: ["PlatformSetting"],
    }),

    /* Applications */
    createVendorApplication: builder.mutation<
      IVendorApplication,
      CreateVendorApplicationPayload
    >({
      query: (body) => ({ url: "/vendors/applications", method: "POST", body }),
      transformResponse: (res: ApiResponse<IVendorApplication>) => unwrap(res),
      invalidatesTags: ["VendorApplication"],
    }),
    validateVendorApplication: builder.mutation<
      unknown,
      CreateVendorApplicationPayload
    >({
      query: (body) => ({
        url: "/vendors/applications/validate",
        method: "POST",
        body,
      }),
    }),
    createVendorPaymentOrder: builder.mutation<
      unknown,
      IVendorPaymentOrderBody
    >({
      query: (body) => ({
        url: "/vendors/payment/create-order",
        method: "POST",
        body,
      }),
    }),
    verifyVendorPayment: builder.mutation<unknown, IVerifyVendorPaymentArgs>({
      query: ({ orderId, paymentDetails }) => ({
        url: `/vendors/payment/verify/${orderId}`,
        method: "POST",
        body: paymentDetails,
      }),
    }),

    getVendorApplications: builder.query<
      IVendorApplication[],
      { status?: string; search?: string } | void
    >({
      query: (params) => ({
        url: "/vendors/applications",
        params: params || {},
      }),
      transformResponse: (res: ApiResponse<IVendorApplication[]>) =>
        unwrap(res),
      providesTags: ["VendorApplication"],
    }),
    getVendorApplicationById: builder.query<IVendorApplication, string>({
      query: (id) => `/vendors/applications/${id}`,
      transformResponse: (res: ApiResponse<IVendorApplication>) => unwrap(res),
      providesTags: (_r, _e, id) => [{ type: "VendorApplication", id }],
    }),
    approveVendorApplication: builder.mutation<IVendorApplication, string>({
      query: (id) => ({
        url: `/vendors/applications/${id}/decision`,
        method: "PATCH",
        body: { decision: "approve" },
      }),
      transformResponse: (res: ApiResponse<IVendorApplication>) => unwrap(res),
      invalidatesTags: ["VendorApplication"],
    }),
    rejectVendorApplication: builder.mutation<
      IVendorApplication,
      { id: string; rejectionReason: string }
    >({
      query: ({ id, rejectionReason }) => ({
        url: `/vendors/applications/${id}/decision`,
        method: "PATCH",
        body: { decision: "reject", rejectionReason },
      }),
      transformResponse: (res: ApiResponse<IVendorApplication>) => unwrap(res),
      invalidatesTags: ["VendorApplication"],
    }),
    deleteVendorApplication: builder.mutation<void, string>({
      query: (id) => ({ url: `/vendors/applications/${id}`, method: "DELETE" }),
      invalidatesTags: ["VendorApplication"],
    }),
    blockVendorApplication: builder.mutation<
      IBlockResponse,
      { id: string; reason?: string }
    >({
      query: ({ id, reason = "" }) => ({
        url: `/vendors/applications/${id}/block`,
        method: "PATCH",
        body: { reason },
      }),
      transformResponse: (res: ApiResponse<IBlockResponse>) => unwrap(res),
      invalidatesTags: ["VendorApplication"],
    }),
    unblockVendorApplication: builder.mutation<IBlockResponse, string>({
      query: (id) => ({
        url: `/vendors/applications/${id}/unblock`,
        method: "PATCH",
      }),
      transformResponse: (res: ApiResponse<IBlockResponse>) => unwrap(res),
      invalidatesTags: ["VendorApplication"],
    }),

    /* My subscription (Film Trade) */
    getMySubscription: builder.query<IMySubscriptionResponse, void>({
      query: () => "/vendors/my-subscription",
      transformResponse: (res: ApiResponse<IMySubscriptionResponse>) =>
        unwrap(res),
      providesTags: ["MySubscription"],
    }),
    createRenewalOrder: builder.mutation<
      IRenewalOrderResponse,
      { packageId: string }
    >({
      query: (body) => ({
        url: "/vendors/my-subscription/renew/create-order",
        method: "POST",
        body,
      }),
      transformResponse: (res: ApiResponse<IRenewalOrderResponse>) =>
        unwrap(res),
    }),
    verifyRenewal: builder.mutation<
      IVerifyRenewalResponse,
      IVerifyRenewalPayload
    >({
      query: (body) => ({
        url: "/vendors/my-subscription/renew/verify",
        method: "POST",
        body,
      }),
      transformResponse: (res: ApiResponse<IVerifyRenewalResponse>) =>
        unwrap(res),
      invalidatesTags: ["MySubscription"],
    }),
  }),
});

export const {
  useGetVendorPackagesQuery,
  useGetVendorPackageByIdQuery,
  useCreateVendorPackageMutation,
  useUpdateVendorPackageMutation,
  useDeleteVendorPackageMutation,
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingMutation,
  useCreateVendorApplicationMutation,
  useGetVendorApplicationsQuery,
  useGetVendorApplicationByIdQuery,
  useApproveVendorApplicationMutation,
  useRejectVendorApplicationMutation,
  useDeleteVendorApplicationMutation,
  useBlockVendorApplicationMutation,
  useUnblockVendorApplicationMutation,
  useGetMySubscriptionQuery,
  useCreateRenewalOrderMutation,
  useVerifyRenewalMutation,
  useValidateVendorApplicationMutation,
  useCreateVendorPaymentOrderMutation,
  useVerifyVendorPaymentMutation,
} = vendorApi;
