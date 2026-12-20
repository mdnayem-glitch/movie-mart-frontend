"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import Login from "./components/Login";

// ?redirect=/bookings -> only allow internal paths
const getRedirect = () => {
  const r = new URLSearchParams(window.location.search).get("redirect");
  return r && r.startsWith("/") && !r.startsWith("//") ? r : "/";
};

export default function LoginPage() {
  const router = useRouter();
  const {
    user,
    loading: booting,
    login,
    register,
    googleLogin,
    sendOtp,
    verifyOtp,
  } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Already logged in (or just logged in) -> go where they wanted to go
  useEffect(() => {
    if (!booting && user) router.replace(getRedirect());
  }, [booting, user, router]);

  const run = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setLoading(true);
    setError("");
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return (
    <Login
      loading={loading}
      serverError={error}
      onGoogle={() => run(googleLogin)}
      onEmail={({ email, password }) => run(() => login(email, password))}
      onRegister={({ name, email, mobile, password }) =>
        run(() => register({ name, email, phone: mobile, password }))
      }
      onSendOtp={({ phone }) => run(() => sendOtp(phone))}
      onVerifyOtp={({ phone, otp }) => run(() => verifyOtp(phone, otp))}
    />
  );
}
