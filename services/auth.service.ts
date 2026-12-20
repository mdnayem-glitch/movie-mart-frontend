import { api } from "@/lib/api";

export type UserRole = "admin" | "vendor" | "user";

export interface AuthUser {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
  img?: string;
  role: UserRole;
  authProvider: "local" | "google" | "phone" | "apple";
  vendorServices?: string[];
  vendorActiveServices?: string[];
}

interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  data: AuthUser;
}

interface MessageResponse {
  success: boolean;
  message: string;
}

interface UserResponse {
  success: boolean;
  message: string;
  data: AuthUser;
}

// "+91 98765 43210" -> "919876543210" (same format for register, OTP request and verify)
export const normalizePhone = (value: string) => value.replace(/\D/g, "");

export const authService = {
  signin: (email: string, password: string) =>
    api<AuthResponse>("/auth/signin", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),

  signup: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) =>
    api<MessageResponse>("/auth/signup", {
      method: "POST",
      body: { ...payload, phone: normalizePhone(payload.phone), role: "user" },
      auth: false,
    }),

  google: (idToken: string) =>
    api<AuthResponse>("/auth/google", {
      method: "POST",
      body: { idToken },
      auth: false,
    }),

  requestOtp: (phone: string) =>
    api<MessageResponse>("/auth/request-otp", {
      method: "POST",
      body: { phone: normalizePhone(phone) },
      auth: false,
    }),

  verifyOtp: (phone: string, otp: string) =>
    api<AuthResponse>("/auth/verify-otp", {
      method: "POST",
      body: { phone: normalizePhone(phone), otp },
      auth: false,
    }),

  // multipart: name, phone, email, img (file)
  updateProfile: (id: string, form: FormData) =>
    api<UserResponse>(`/auth/profile/${id}`, {
      method: "PUT",
      body: form,
    }),

  // email/password (local) accounts only
  changePassword: (
    id: string,
    payload: { currentPassword: string; newPassword: string },
  ) =>
    api<MessageResponse>(`/auth/change-password/${id}`, {
      method: "POST",
      body: payload,
    }),
};
