"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  clearSession,
  getStoredUser,
  getToken,
  saveSession,
  saveUser,
} from "@/lib/auth-storage";
import { authService, type AuthUser } from "@/services/auth.service";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean; // true while restoring session on first load
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthUser>;
  googleLogin: () => Promise<AuthUser>;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, otp: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on first load
  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser<AuthUser>();

    if (token && stored) {
      setUser(stored);
    } else if (token || stored) {
      clearSession(); // half-broken session, clean it up
    }
    setLoading(false);
  }, []);

  const startSession = useCallback((token: string, data: AuthUser) => {
    saveSession(token, data);
    setUser(data);
    return data;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.signin(email.trim(), password);
      return startSession(res.token, res.data);
    },
    [startSession],
  );

  // Signup API returns no token, so log in right after registering
  const register = useCallback<AuthContextValue["register"]>(
    async ({ name, email, phone, password }) => {
      await authService.signup({
        name: name.trim(),
        email: email.trim(),
        phone,
        password,
      });
      const res = await authService.signin(email.trim(), password);
      return startSession(res.token, res.data);
    },
    [startSession],
  );

  const googleLogin = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const idToken = await result.user.getIdToken();
      const res = await authService.google(idToken);
      return startSession(res.token, res.data);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        throw new Error("Google sign-in was cancelled.");
      }
      throw err;
    } finally {
      // Our own JWT is the session; don't keep a second Firebase session around
      await signOut(auth).catch(() => {});
    }
  }, [startSession]);

  const sendOtp = useCallback(async (phone: string) => {
    await authService.requestOtp(phone);
  }, []);

  const verifyOtp = useCallback(
    async (phone: string, otp: string) => {
      const res = await authService.verifyOtp(phone, otp);
      return startSession(res.token, res.data);
    },
    [startSession],
  );

  const updateUser = useCallback((next: AuthUser) => {
    saveUser(next);
    setUser(next);
  }, []);

  const logout = useCallback(async () => {
    clearSession();
    setUser(null);
    await signOut(auth).catch(() => {});
    router.replace("/login");
  }, [router]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      googleLogin,
      sendOtp,
      verifyOtp,
      logout,
      updateUser,
    }),
    [
      user,
      loading,
      login,
      register,
      googleLogin,
      sendOtp,
      verifyOtp,
      logout,
      updateUser,
    ],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
