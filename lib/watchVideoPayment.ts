"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { getToken } from "@/lib/auth-storage";
import {
  useCheckVideoAccessQuery,
  useCreateVideoPaymentOrderMutation,
  useVerifyVideoPaymentMutation,
  type IWatchVideo,
} from "@/store/watchVideosApi";

/* -------------------------------------------------------------------------- */
/*  Razorpay client helper (no global interface clash with other pages)       */
/* -------------------------------------------------------------------------- */

interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailurePayload {
  error?: { description?: string; reason?: string };
}

interface RazorpayPopupOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpaySuccessPayload) => void | Promise<void>;
  modal: { ondismiss: () => void };
}

interface RazorpayPopupInstance {
  open: () => void;
  on: (
    event: string,
    cb: (response: RazorpayFailurePayload) => void,
  ) => void;
}

type RazorpayConstructor = new (
  options: RazorpayPopupOptions,
) => RazorpayPopupInstance;

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

const getWindowRazorpay = (): RazorpayConstructor | undefined => {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
};

export const loadRazorpayCheckout = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (getWindowRazorpay()) return resolve(true);

    document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`)?.remove();

    const timer = window.setTimeout(() => resolve(false), 10_000);
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      resolve(Boolean(getWindowRazorpay()));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    document.body.appendChild(script);
  });

/* -------------------------------------------------------------------------- */
/*  Formatting & URL helpers (mirrors Flutter WatchVideoAccessHelper)         */
/* -------------------------------------------------------------------------- */

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AED: "AED ",
  AUD: "A$",
  CAD: "C$",
  SGD: "S$",
};

export const formatVideoPrice = (
  amount?: number,
  currency = "INR",
): string => {
  const num = Number(amount) || 0;
  if (num <= 0) return "Free";
  const code = (currency || "INR").toUpperCase();
  const symbol = CURRENCY_SYMBOLS[code] ?? `${code} `;
  return `${symbol}${num}`;
};

/**
 * Handles watch-video durations stored in seconds (e.g. 5400 -> "1h 30m")
 * or minutes (e.g. 120 -> "2h"), matching Flutter VideoModel.formattedDuration.
 */
export const formatVideoDuration = (raw?: number): string => {
  const value = Number(raw) || 0;
  if (value <= 0) return "";
  const minutes = value > 600 ? Math.floor(value / 60) : Math.floor(value);
  if (minutes <= 0) return "1 min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h ${m} min` : `${h}h`;
};

export const isCloudflareStreamUrl = (url: string): boolean => {
  const lower = url.toLowerCase();
  return (
    lower.includes("cloudflarestream.com") ||
    lower.includes("videodelivery.net")
  );
};

/**
 * Converts Cloudflare Stream /iframe or /watch URLs into HLS manifest URLs.
 * Never appends our internal JWT `?token=` query param to Cloudflare Stream URLs.
 */
export const toPlayableVideoUrl = (
  rawUrl?: string | null,
  streamToken?: string,
): string => {
  if (!rawUrl) return "";
  const clean = rawUrl.trim();
  if (!clean) return "";

  const cf = clean.match(
    /^(https:\/\/[^/]+\.cloudflarestream\.com)\/([^/?#]+)\/(?:iframe|watch)/i,
  );
  const normalized = cf ? `${cf[1]}/${cf[2]}/manifest/video.m3u8` : clean;

  if (isCloudflareStreamUrl(normalized)) {
    return normalized;
  }

  if (streamToken && streamToken.trim()) {
    const sep = normalized.includes("?") ? "&" : "?";
    return `${normalized}${sep}token=${encodeURIComponent(streamToken.trim())}`;
  }

  return normalized;
};

export const getWatchVideoDetailsHref = (video: {
  _id: string;
  title: string;
  videoType?: string;
}): string => {
  const title = encodeURIComponent(video.title || "video");
  return video.videoType === "series"
    ? `/series-details/${title}/${video._id}`
    : `/watch-movies/${title}/${video._id}`;
};

export const getUserCountryCode = (): string => {
  if (typeof window === "undefined") return "IN";
  return localStorage.getItem("userCountry") || "IN";
};

const isAlreadyPurchasedError = (err: unknown): boolean => {
  const e = err as {
    status?: number;
    data?: { message?: string };
    message?: string;
  };
  const msg = (e?.data?.message || e?.message || "").toLowerCase();
  return msg.includes("already purchased");
};

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || fallback;
};

/**
 * Polls `/watch-videos/payment/status/:orderId` briefly when Razorpay verify
 * returns pending/processing right before webhook settlement.
 */
const pollVideoOrderUnlocked = async (
  orderId: string,
  maxAttempts = 5,
  intervalMs = 800,
): Promise<boolean> => {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base || !orderId.trim()) return false;

  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(
        `${base}/watch-videos/payment/status/${encodeURIComponent(orderId)}`,
        { headers },
      );
      if (res.ok) {
        const body = (await res.json().catch(() => null)) as {
          data?: {
            canWatch?: boolean;
            purchase?: { paymentStatus?: string };
          };
        } | null;
        const canWatch = body?.data?.canWatch === true;
        const status = body?.data?.purchase?.paymentStatus;
        if (canWatch || status === "completed") return true;
      }
    } catch {
      // retry on transient network error
    }

    if (i < maxAttempts - 1) {
      await new Promise((r) => window.setTimeout(r, intervalMs));
    }
  }
  return false;
};

/* -------------------------------------------------------------------------- */
/*  Shared hook: Access state + Razorpay purchase/verify flow                 */
/* -------------------------------------------------------------------------- */

export interface UseWatchVideoAccessResult {
  userId: string;
  isLoggedIn: boolean;
  authLoading: boolean;
  isFree: boolean;
  isPremium: boolean;
  hasAccess: boolean;
  isCheckingAccess: boolean;
  price: number;
  currency: string;
  formattedPrice: string;
  paymentLoading: boolean;
  paymentError: string;
  purchaseVideo: (options?: {
    purchaseType?: "buy" | "rent";
    onUnlocked?: () => void;
  }) => Promise<void>;
  markLocked: () => void;
}

export const useWatchVideoAccess = (
  movie: IWatchVideo | undefined,
  videoId: string,
): UseWatchVideoAccessResult => {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const userId =
    user?._id ?? (user as unknown as { id?: string } | null)?.id ?? "";
  const isLoggedIn = Boolean(userId);

  const [unlockedVideoId, setUnlockedVideoId] = useState<string>("");
  const [forceLockedVideoId, setForceLockedVideoId] = useState<string>("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentErrorState, setPaymentErrorState] = useState<{
    videoId: string;
    message: string;
  }>({ videoId: "", message: "" });
  const settledRef = useRef(false);

  const isFree = Boolean(movie?.isFree);
  const isPremium = Boolean(movie && !movie.isFree);
  const movieTitle = movie?.title || "Video Purchase";
  const paymentError =
    paymentErrorState.videoId === videoId ? paymentErrorState.message : "";

  const setPaymentError = useCallback(
    (message: string) => {
      setPaymentErrorState({ videoId, message });
    },
    [videoId],
  );

  const {
    data: accessData,
    isLoading: accessLoading,
    isFetching: accessFetching,
    refetch: refetchAccess,
  } = useCheckVideoAccessQuery(
    { videoId, userId },
    {
      skip: !videoId || !userId || isFree,
      refetchOnMountOrArgChange: true,
    },
  );

  const [createOrder] = useCreateVideoPaymentOrderMutation();
  const [verifyPayment] = useVerifyVideoPaymentMutation();

  const locallyUnlocked = unlockedVideoId === videoId;
  const forceLocked = forceLockedVideoId === videoId;

  const hasAccess = forceLocked
    ? false
    : Boolean(
        isFree ||
          movie?.canWatch ||
          movie?.hasPurchased ||
          accessData?.hasAccess ||
          locallyUnlocked,
      );

  const isCheckingAccess =
    authLoading ||
    (!isFree && isLoggedIn && (accessLoading || accessFetching) && !hasAccess);

  const price = Number(movie?.userPrice ?? movie?.defaultPrice ?? 0);
  const currency = movie?.userCurrency || "INR";
  const formattedPrice = formatVideoPrice(price, currency);

  const markLocked = useCallback(() => {
    setUnlockedVideoId("");
    setForceLockedVideoId(videoId);
  }, [videoId]);

  const purchaseVideo = useCallback(
    async (options?: {
      purchaseType?: "buy" | "rent";
      onUnlocked?: () => void;
    }) => {
      if (!videoId || paymentLoading) return;
      setPaymentError("");

      // 1. Require login before creating a Razorpay order
      if (!isLoggedIn || !user) {
        const redirect =
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/";
        toast("Please sign in to buy and watch this title.");
        router.push(`/login?redirect=${encodeURIComponent(redirect)}`);
        return;
      }

      // Already unlocked — skip straight to playback
      if (hasAccess) {
        options?.onUnlocked?.();
        return;
      }

      setPaymentLoading(true);
      settledRef.current = false;

      const scriptLoaded = await loadRazorpayCheckout();
      const RazorpayCtor = getWindowRazorpay();
      if (!scriptLoaded || !RazorpayCtor) {
        const msg = "Payment gateway failed to load. Please try again.";
        setPaymentLoading(false);
        setPaymentError(msg);
        toast.error(msg);
        return;
      }

      try {
        const orderRes = await createOrder({
          videoId,
          userId,
          purchaseType: options?.purchaseType ?? "buy",
          countryCode: getUserCountryCode(),
          customerDetails: {
            name: user.name?.trim() || "MovieMart User",
            email: user.email?.trim() || "user@moviemart.in",
            phone: user.phone?.trim() || "",
          },
        }).unwrap();

        const rzp = orderRes.data?.razorpayOrder;
        if (!orderRes.success || !rzp?.orderId || !rzp?.keyId) {
          const msg =
            orderRes.message ||
            "Payment gateway is not configured properly. Please try again.";
          setPaymentLoading(false);
          setPaymentError(msg);
          toast.error(msg);
          return;
        }

        const rzpPopup = new RazorpayCtor({
          key: rzp.keyId,
          amount: rzp.amount,
          currency: rzp.currency || currency,
          name: "MovieMart",
          description: movieTitle,
          order_id: rzp.orderId,
          prefill: {
            name: user.name || "",
            email: user.email || "",
            contact: user.phone || "",
          },
          theme: { color: "#F0983E" },
          handler: async (paymentResp) => {
            settledRef.current = true;
            try {
              const verifyRes = await verifyPayment({
                orderId: paymentResp.razorpay_order_id,
                paymentId: paymentResp.razorpay_payment_id,
                signature: paymentResp.razorpay_signature,
              }).unwrap();

              let unlocked =
                verifyRes.success &&
                (verifyRes.data?.canWatch === true ||
                  verifyRes.data?.paymentStatus === "completed");

              if (!unlocked && verifyRes.success) {
                unlocked = await pollVideoOrderUnlocked(
                  paymentResp.razorpay_order_id,
                );
              }

              if (unlocked) {
                setForceLockedVideoId("");
                setUnlockedVideoId(videoId);
                setPaymentLoading(false);
                void refetchAccess();
                toast.success("Payment successful! Starting playback...");
                options?.onUnlocked?.();
              } else {
                const msg =
                  "Your payment is still being confirmed. Please retry playback in a moment.";
                setPaymentLoading(false);
                setPaymentError(msg);
                toast.error(msg);
              }
            } catch (verifyErr) {
              const msg = extractErrorMessage(
                verifyErr,
                "Payment verification failed. Please check your purchases or retry.",
              );
              setPaymentLoading(false);
              setPaymentError(msg);
              toast.error(msg);
            }
          },
          modal: {
            ondismiss: () => {
              if (settledRef.current) return;
              setPaymentLoading(false);
            },
          },
        });

        rzpPopup.on("payment.failed", (failure) => {
          if (settledRef.current) return;
          settledRef.current = true;
          const msg =
            failure?.error?.description ||
            "Payment failed. Please try again.";
          setPaymentLoading(false);
          setPaymentError(msg);
          toast.error(msg);
        });

        rzpPopup.open();
      } catch (err) {
        if (isAlreadyPurchasedError(err)) {
          setForceLockedVideoId("");
          setUnlockedVideoId(videoId);
          setPaymentLoading(false);
          void refetchAccess();
          toast.success("Already purchased! Starting your video...");
          options?.onUnlocked?.();
          return;
        }

        const msg = extractErrorMessage(
          err,
          "Could not start payment. Please try again.",
        );
        setPaymentLoading(false);
        setPaymentError(msg);
        toast.error(msg);
      }
    },
    [
      createOrder,
      currency,
      hasAccess,
      isLoggedIn,
      movieTitle,
      paymentLoading,
      refetchAccess,
      router,
      setPaymentError,
      user,
      userId,
      verifyPayment,
      videoId,
    ],
  );

  return {
    userId,
    isLoggedIn,
    authLoading,
    isFree,
    isPremium,
    hasAccess,
    isCheckingAccess,
    price,
    currency,
    formattedPrice,
    paymentLoading,
    paymentError,
    purchaseVideo,
    markLocked,
  };
};
