"use client";

import { useAuth } from "@/context/AuthContext";
import {
  useCreatePaymentOrderMutation,
  useGetEventsByIdQuery,
  type IEvents,
} from "@/store/eventsApi";
import {
  bookingConfirmed,
  paymentFailed,
  paymentStarted,
  resetBooking,
  selectBooking,
  selectPayment,
} from "@/store/eventBookingSlice"; // adjust path (file with the slice)
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import toast from "react-hot-toast";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCalendarDays,
  HiEnvelope,
  HiLockClosed,
  HiMapPin,
  HiPhone,
  HiShieldCheck,
  HiTicket,
  HiUser,
  HiUserGroup,
} from "react-icons/hi2";
import { useDispatch, useSelector } from "react-redux";
import PaymentSuccessModal, { type BookingData } from "./PaymentSuccessModal";

/* -------------------------------------------------------------------------- */
/*  Razorpay typings                                                          */
/* -------------------------------------------------------------------------- */

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: { description?: string };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpaySuccess) => void | Promise<void>;
  modal: { ondismiss: () => void };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (response: RazorpayFailure) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

/** Shape returned by POST /events/payment/verify. */
interface VerifyResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
}

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

/** Loads the Razorpay script. Resolves true when window.Razorpay exists. */
const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);

    // Remove a stale tag that never produced window.Razorpay.
    document.querySelector(`script[src="${RAZORPAY_SRC}"]`)?.remove();

    const timer = window.setTimeout(() => resolve(false), 10000);
    const script = document.createElement("script");
    script.src = RAZORPAY_SRC;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      resolve(!!window.Razorpay);
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    document.body.appendChild(script);
  });

const getErrorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || fallback;
};

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface CheckoutContact {
  name: string;
  email: string;
  phone: string;
}

interface CheckoutOrder {
  eventId: string;
  eventName: string;
  image: string;
  date: string; // "YYYY-MM-DD" for a single day, "all" for an event pass
  dateText: string;
  timeText: string;
  location: string;
  bookingType: "ticket" | "pass";
  typeKey: string; // raw seat / pass name sent to the API
  typeName: string; // label shown in the UI
  participationType: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface EventsCheckoutProps {
  /** Where Back goes. If omitted, Back returns to the previous page. */
  backHref?: string;
}

/* -------------------------------------------------------------------------- */
/*  Constants + helpers                                                       */
/* -------------------------------------------------------------------------- */

const DEFAULT_POSTER = "/img/events/banner-frame.jpg";
const UI_MAX = 10;
const PHONE_LENGTH = 10;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const ASSET_BASE = (
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const resolveAsset = (url?: string) => {
  if (!url) return "";
  const raw = url.trim().replace(/\\/g, "/");
  if (!raw || raw.startsWith("blob:")) return "";
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${ASSET_BASE}/${raw.replace(/^\/+/, "")}`;
};

/** Indian digit grouping: 1234567 -> ₹12,34,567 */
const inr = (n: number) => {
  const s = Math.round(n).toString();
  if (s.length <= 3) return `₹${s}`;
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `₹${rest},${s.slice(-3)}`;
};

const toDay = (value?: string) => {
  const day = value?.slice(0, 10) ?? "";
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : "";
};

const todayIso = () => {
  const n = new Date();
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const fmtTime = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return t ?? "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

/**
 * Builds the order from the live event. Only the user's selection comes from
 * the URL. Price, name, image and availability come from the API.
 * (The server recalculates the real amount again when the order is created.)
 */
const buildOrder = (
  event: IEvents,
  params: { get: (key: string) => string | null },
): { order: CheckoutOrder } | { problem: string } => {
  const status = event.status?.toLowerCase();
  const start = toDay(event.startDate);
  const rawEnd = toDay(event.endDate) || start;
  const end = rawEnd < start ? start : rawEnd;

  if (!event.isActive || status === "cancelled") {
    return { problem: "Booking is not available for this event." };
  }
  if (!start) return { problem: "This event has no valid date yet." };
  if (status === "completed" || end < todayIso()) {
    return { problem: "This event has already taken place." };
  }

  const bookingType = params.get("bookingType");
  if (bookingType !== "ticket" && bookingType !== "pass") {
    return { problem: "Please select your ticket again." };
  }

  const wanted = params.get("ticketType") ?? "";
  const types =
    bookingType === "ticket"
      ? (event.seatTypes ?? []).map((s) => ({
          key: s.name,
          name: s.name,
          price: s.price,
          available: s.availableSeats,
          max: undefined as number | undefined,
        }))
      : (event.eventPasses ?? []).map((p) => ({
          key: p.name,
          name: `${p.name} pass`,
          price: p.price,
          available: p.availablePasses,
          max: p.maxPassesPerPerson as number | undefined,
        }));

  const type = types.find((t) => t.key === wanted);
  if (!type) return { problem: "That ticket type is no longer available." };
  if (type.available <= 0) return { problem: `${type.name} is sold out.` };

  const perPerson = event.maxTicketsPerPerson ?? 0;
  const eventLimit = perPerson > 0 ? Math.min(perPerson, UI_MAX) : UI_MAX;
  const maxQty = Math.min(eventLimit, type.max || eventLimit, type.available);
  const quantity = Number(params.get("quantity"));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxQty) {
    return { problem: `You can book 1 to ${maxQty} for ${type.name}.` };
  }

  const date = bookingType === "pass" ? "all" : (params.get("date") ?? "");
  if (
    bookingType === "ticket" &&
    (toDay(date) !== date || !date || date < start || date > end)
  ) {
    return { problem: "Please choose a valid event day." };
  }
  if (bookingType === "ticket" && date < todayIso()) {
    return { problem: "The selected day has already passed." };
  }

  const participationType = params.get("participation")?.trim() ?? "";
  if (!participationType) {
    return { problem: "Please select a participation type." };
  }

  // Read through a cast so this compiles even before the fields are typed.
  const extra = event as unknown as {
    location?: unknown;
    venue?: unknown;
    city?: unknown;
  };
  const location = [extra.location, extra.venue, extra.city].find(
    (v): v is string => typeof v === "string" && v.trim() !== "",
  );

  const range =
    start === end
      ? formatDate(start)
      : `${formatDate(start)} – ${formatDate(end)}`;

  return {
    order: {
      eventId: event._id,
      eventName: event.title,
      image: resolveAsset(event.posterImage) || DEFAULT_POSTER,
      date,
      dateText: date === "all" ? range : formatDate(date),
      timeText: [fmtTime(event.startTime), fmtTime(event.endTime)]
        .filter(Boolean)
        .join(" - "),
      location: location?.trim() ?? "",
      bookingType,
      typeKey: type.key,
      typeName: type.name,
      participationType,
      quantity,
      unitPrice: type.price,
      total: type.price * quantity,
    },
  };
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

const INPUT =
  "w-full bg-transparent py-3.5 pr-4 text-sm text-white placeholder:text-white/30 outline-none disabled:cursor-not-allowed disabled:opacity-60";

const BACK_CLASS =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-semibold text-white/85 backdrop-blur-sm transition hover:border-[#F0983E]/60 hover:text-white";

const Background = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      className="pointer-events-none absolute left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176"
    >
      {[20, 40, 60, 80, 98].map((r) => (
        <circle
          key={r}
          cx="100"
          cy="100"
          r={r}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  </>
);

const Shell = ({ children }: { children?: ReactNode }) => (
  <section className="relative grid min-h-[70vh] place-items-center overflow-x-clip bg-[#0b0b10] px-4 py-26">
    <Background />
    <div className="relative z-10 w-full max-w-md text-center">{children}</div>
  </section>
);

const Loader = () => (
  <Shell>
    <div
      role="status"
      aria-label="Loading checkout"
      className="mx-auto size-10 animate-spin rounded-full border-2 border-white/20 border-t-[#F0983E]"
    />
    <p className="mt-4 text-sm text-white/60">Loading checkout...</p>
  </Shell>
);

const Message = ({
  title,
  text,
  href,
  onRetry,
}: {
  title: string;
  text: string;
  href: string;
  onRetry?: () => void;
}) => (
  <Shell>
    <h1 className="text-xl font-bold text-white">{title}</h1>
    <p className="mt-2 text-sm text-white/60">{text}</p>
    <div className="mt-5 flex justify-center gap-3">
      {onRetry && (
        <button type="button" onClick={onRetry} className={BACK_CLASS}>
          Try again
        </button>
      )}
      <Link href={href} className={BACK_CLASS}>
        <HiArrowLeft size={14} /> Go back
      </Link>
    </div>
  </Shell>
);

const Field = ({
  label,
  required,
  icon,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  icon: ReactNode;
  error?: string;
  hint?: string;
  children: ReactNode;
}) => (
  <label className="block">
    <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/65">
      {label}
      {required ? (
        <span className="text-[#F0983E]">*</span>
      ) : (
        <span className="font-medium text-white/35">(optional)</span>
      )}
    </span>
    <span
      className={`flex items-center gap-3 rounded-2xl border bg-white/5 pl-4 transition focus-within:border-[#F0983E]/70 focus-within:bg-white/8 ${
        error ? "border-red-400/60" : "border-white/10"
      }`}
    >
      <span className="text-white/40">{icon}</span>
      {children}
    </span>
    {error ? (
      <span role="alert" className="mt-1.5 block text-[11px] text-red-400">
        {error}
      </span>
    ) : (
      hint && (
        <span className="mt-1.5 block text-[11px] text-white/40">{hint}</span>
      )
    )}
  </label>
);

const SummaryRow = ({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) => (
  <li className="flex items-start gap-3 text-sm text-white/80">
    <span className="mt-0.5 text-[#F0983E]">{icon}</span>
    <span className="min-w-0">{children}</span>
  </li>
);

const OrderSummary = ({ order }: { order: CheckoutOrder }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const unit = order.bookingType === "pass" ? "" : " ticket";

  return (
    <aside className="order-first lg:order-last">
      <div className="overflow-hidden rounded-3xl bg-white/4 ring-1 ring-white/10 backdrop-blur-xl lg:sticky lg:top-24">
        <div className="relative bg-[#12131a]">
          {imgFailed ? (
            <div className="grid aspect-video w-full place-items-center bg-linear-to-br from-[#6B2D5C] via-[#2a1626] to-[#F0983E]/60">
              <HiTicket aria-hidden size={44} className="text-white/40" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={order.image}
              alt={`${order.eventName} poster`}
              className="block h-auto w-full"
              onError={() => setImgFailed(true)}
            />
          )}
          <span className="absolute left-3 top-3 rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-lg">
            Order summary
          </span>
        </div>

        <div className="p-5">
          <h2 className="text-lg font-bold text-white">{order.eventName}</h2>

          <ul className="mt-4 space-y-3">
            <SummaryRow icon={<HiCalendarDays size={18} />}>
              {order.dateText}
              {order.timeText && ` · ${order.timeText}`}
            </SummaryRow>
            {order.location && (
              <SummaryRow icon={<HiMapPin size={18} />}>
                {order.location}
              </SummaryRow>
            )}
            <SummaryRow icon={<HiTicket size={18} />}>
              <span className="capitalize">
                {order.quantity} × {order.typeName}
                {unit}
              </span>
            </SummaryRow>
            <SummaryRow icon={<HiUserGroup size={18} />}>
              <span className="capitalize">{order.participationType}</span>
            </SummaryRow>
          </ul>

          <div className="my-5 border-t border-dashed border-white/20" />

          <div className="flex items-center justify-between text-sm text-white/60">
            <span>
              {inr(order.unitPrice)} × {order.quantity}
            </span>
            <span className="font-semibold text-white/85">
              {inr(order.total)}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <span className="text-sm font-semibold text-white/70">Total</span>
            <span className="bg-linear-to-r from-[#F0983E] to-[#ffd08a] bg-clip-text text-3xl font-extrabold text-transparent">
              {inr(order.total)}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};

/* -------------------------------------------------------------------------- */
/*  Checkout view                                                             */
/* -------------------------------------------------------------------------- */

type ConfirmedPayload = Parameters<typeof bookingConfirmed>[0];

const CheckoutView = ({
  order,
  backHref,
}: EventsCheckoutProps & { order: CheckoutOrder }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useAuth();

  const payment = useSelector(selectPayment);

  const [createPaymentOrder] = useCreatePaymentOrderMutation();

  // Set once a payment has succeeded, so a late "ondismiss" from Razorpay
  // can never overwrite the success state with "Payment cancelled".
  const settledRef = useRef(false);

  const [contact, setContact] = useState<CheckoutContact>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: (user?.phone ?? "").replace(/\D/g, "").slice(-PHONE_LENGTH),
  });
  const [errors, setErrors] = useState<Partial<CheckoutContact>>({});

  const loading = payment.status === "pending";
  const payError = payment.status === "failed" ? payment.error : null;

  const payText =
    order.total === 0 ? "Confirm booking" : `Pay ${inr(order.total)}`;

  // Preload the Razorpay script as soon as checkout opens.
  useEffect(() => {
    void loadRazorpay();
  }, []);

  // Pre-fill once the logged-in user loads (never overwrite what was typed).
  useEffect(() => {
    if (!user) return;
    setContact((c) => ({
      name: c.name || user.name || "",
      email: c.email || user.email || "",
      phone:
        c.phone || (user.phone ?? "").replace(/\D/g, "").slice(-PHONE_LENGTH),
    }));
  }, [user]);

  const update = (key: keyof CheckoutContact, value: string) => {
    setContact((c) => ({ ...c, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const next: Partial<CheckoutContact> = {};
    if (!contact.name.trim()) next.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(contact.email.trim()))
      next.email = "Enter a valid email address.";
    if (contact.phone && contact.phone.length !== PHONE_LENGTH)
      next.phone = `Enter a ${PHONE_LENGTH}-digit number, or leave it empty.`;
    return next;
  };

  const fail = (message: string) => {
    if (settledRef.current) return;
    dispatch(paymentFailed(message));
    toast.error(message);
  };

  /** Verifies the payment. Tries several routes, then checks the booking itself. */
  const verifyOnServer = async (r: RazorpaySuccess) => {
    settledRef.current = true; // ignore late dismiss/failed events
    const base = process.env.NEXT_PUBLIC_API_URL;
    const bookingId = localStorage.getItem("pendingBookingId") ?? "";

    const payload = {
      orderId: r.razorpay_order_id,
      paymentId: r.razorpay_payment_id,
      signature: r.razorpay_signature,
      razorpay_order_id: r.razorpay_order_id,
      razorpay_payment_id: r.razorpay_payment_id,
      razorpay_signature: r.razorpay_signature,
      bookingId: bookingId || undefined,
    };

    const post = (path: string) => () =>
      fetch(`${base}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

    const attempts: { label: string; run: () => Promise<Response> }[] = [
      {
        label: "POST /events/payment/verify",
        run: post("/events/payment/verify"),
      },
      {
        label: "POST /events/payment/verify-payment",
        run: post("/events/payment/verify-payment"),
      },
      {
        label: "POST /events/payment/razorpay/verify",
        run: post("/events/payment/razorpay/verify"),
      },
      {
        label: "GET /events/payment/verify/:orderId",
        run: () =>
          fetch(
            `${base}/events/payment/verify/${r.razorpay_order_id}?paymentId=${r.razorpay_payment_id}&signature=${r.razorpay_signature}`,
          ),
      },
    ];

    let lastMessage = "";
    for (const attempt of attempts) {
      try {
        const res = await attempt.run();
        const result = (await res.json().catch(() => ({}))) as VerifyResponse;
        console.log(`[pay] verify ${attempt.label} ->`, res.status, result);

        if (res.status === 404) continue; // wrong route, try the next one

        if (result.success && result.data) {
          localStorage.removeItem("pendingEventBooking");
          localStorage.removeItem("pendingBookingId");
          dispatch(bookingConfirmed(result.data as ConfirmedPayload));
          toast.success("Payment successful!");
          return;
        }
        lastMessage = result.message || lastMessage;
      } catch (err) {
        console.error(`[pay] verify ${attempt.label} failed:`, err);
      }
    }

    // Last resort: the backend (or a webhook) may already have confirmed it.
    if (bookingId) {
      try {
        const res = await fetch(`${base}/events/bookings/${bookingId}`);
        const result = (await res.json().catch(() => ({}))) as {
          data?: { paymentStatus?: string };
        };
        console.log("[pay] booking status check ->", res.status, result);
        if (result.data?.paymentStatus === "completed") {
          localStorage.removeItem("pendingEventBooking");
          localStorage.removeItem("pendingBookingId");
          dispatch(bookingConfirmed(result.data as ConfirmedPayload));
          toast.success("Payment successful!");
          return;
        }
      } catch (err) {
        console.error("[pay] booking status check failed:", err);
      }
    }

    settledRef.current = false;
    fail(
      lastMessage ||
        "Payment received, but we could not confirm it yet. Please check My Tickets.",
    );
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    console.log("[pay] 1. clicked", { loading, isAuthenticated });
    if (loading) return;

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      console.log("[pay] validation failed", found);
      return;
    }

    // Treat the user as logged in if either the context says so or a user is loaded.
    const loggedIn = isAuthenticated || !!user;
    console.log("[pay] auth", { isAuthenticated, hasUser: !!user });

    if (!loggedIn) {
      toast.error("Please login to continue");
      router.push(
        `/login?redirect=${encodeURIComponent(
          window.location.pathname + window.location.search,
        )}`,
      );
      return;
    }

    settledRef.current = false;

    const loaded = await loadRazorpay();
    console.log("[pay] 2. razorpay script loaded:", loaded);
    if (!loaded) {
      fail("Payment system not ready. Please try again.");
      return;
    }

    dispatch(paymentStarted());

    try {
      const countryCode = localStorage.getItem("userCountry") || "IN";

      const orderData = {
        userId: user?._id,
        quantity: order.quantity,
        bookingType: order.bookingType,
        seatType: order.typeKey,
        eventPass: order.bookingType === "pass" ? order.typeKey : undefined,
        eventCategory: order.participationType || "Ticket Booking",
        attendanceDate: order.bookingType === "pass" ? undefined : order.date,
        countryCode,
        customerDetails: {
          name: contact.name.trim(),
          email: contact.email.trim(),
          phone: contact.phone,
        },
      };
      console.log("[pay] 3. sending orderData:", orderData);

      const response = await createPaymentOrder({
        eventId: order.eventId,
        orderData,
      }).unwrap();

      console.log("[pay] 4. createPaymentOrder response:", response);

      const rzp = response.data?.razorpayOrder;

      if (!response.success || !rzp) {
        fail(response.message || "Failed to create payment order");
        return;
      }

      const { orderId, amount, currency, keyId } = rzp;

      if (response.data?.booking?._id) {
        localStorage.setItem("pendingBookingId", response.data.booking._id);
      }

      if (!window.Razorpay) {
        fail("Payment system not ready. Please try again.");
        return;
      }

      console.log("[pay] 5. opening razorpay", { orderId, amount, keyId });

      const razorpay = new window.Razorpay({
        key: keyId,
        amount,
        currency: currency ?? "INR",
        name: order.eventName,
        description:
          order.bookingType === "pass"
            ? `${order.quantity} x ${order.typeKey} Event Pass`
            : `${order.quantity} x ${order.typeKey} Ticket`,
        order_id: orderId,
        prefill: {
          name: contact.name.trim(),
          email: contact.email.trim(),
          contact: contact.phone,
        },
        theme: { color: "#F0983E" },
        handler: (r: RazorpaySuccess) => verifyOnServer(r),
        modal: {
          ondismiss: () => fail("Payment cancelled"),
        },
      });

      razorpay.on("payment.failed", (r: RazorpayFailure) =>
        fail(r.error?.description || "Payment failed. Please try again."),
      );
      razorpay.open();
    } catch (err) {
      console.error("[pay] ERROR:", err);
      fail(getErrorMessage(err, "Payment failed. Please try again."));
    }
  };

  return (
    <section className="relative overflow-x-clip bg-[#0b0b10] py-26 md:py-16">
      <Background />

      <div className="relative mx-auto w-full max-w-5xl px-3 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          {backHref ? (
            <Link href={backHref} className={BACK_CLASS}>
              <HiArrowLeft size={14} /> Back
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className={BACK_CLASS}
            >
              <HiArrowLeft size={14} /> Back
            </button>
          )}
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
            <HiLockClosed size={14} /> Secure checkout
          </span>
        </div>

        <h1 className="mb-6 mt-5 text-2xl font-extrabold text-white md:text-3xl">
          Checkout
        </h1>

        <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:gap-8">
          <OrderSummary order={order} />

          <form
            onSubmit={submit}
            noValidate
            className="self-start rounded-3xl border border-white/10 bg-[#12131a]/80 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.4)] backdrop-blur-xl md:p-8"
          >
            <h2 className="text-lg font-bold text-white">Contact details</h2>

            <div className="mt-6 space-y-5">
              <Field
                label="Full name"
                required
                icon={<HiUser size={18} />}
                error={errors.name}
              >
                <input
                  value={contact.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  disabled={loading}
                  className={INPUT}
                />
              </Field>

              <Field
                label="Email address"
                required
                icon={<HiEnvelope size={18} />}
                error={errors.email}
                hint="Your tickets will be sent to this email."
              >
                <input
                  type="email"
                  value={contact.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  disabled={loading}
                  className={INPUT}
                />
              </Field>

              <Field
                label="Phone number"
                icon={<HiPhone size={18} />}
                error={errors.phone}
              >
                <input
                  type="tel"
                  inputMode="numeric"
                  value={contact.phone}
                  onChange={(e) =>
                    update(
                      "phone",
                      e.target.value.replace(/\D/g, "").slice(0, PHONE_LENGTH),
                    )
                  }
                  placeholder="Mobile number"
                  autoComplete="tel-national"
                  aria-invalid={!!errors.phone}
                  disabled={loading}
                  className={INPUT}
                />
              </Field>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-400/8 p-4 ring-1 ring-emerald-400/20">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <HiShieldCheck size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  Secure payment
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                  Your payment information is encrypted and securely processed
                  by Razorpay.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {payError && (
                <p role="alert" className="text-xs text-red-400">
                  {payError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void submit()}
                disabled={loading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Please wait..." : payText}
                <HiArrowRight className="h-3.5 w-3.5" />
              </button>
              <p className="text-center text-[11px] leading-relaxed text-white/40">
                By continuing, you agree to our{" "}
                <Link
                  href="/terms"
                  className="underline underline-offset-2 hover:text-white/70"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="underline underline-offset-2 hover:text-white/70"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Page: reads the selection from the URL and loads that event               */
/* -------------------------------------------------------------------------- */

const CheckoutContent = (props: EventsCheckoutProps) => {
  const params = useSearchParams();
  const id = params.get("eventId") ?? "";
  const {
    currentData: event,
    isFetching,
    isError,
    refetch,
  } = useGetEventsByIdQuery(id, { skip: !id, refetchOnMountOrArgChange: true });

  if (!id) {
    return (
      <Message
        title="Nothing to check out"
        text="Choose an event and a ticket first."
        href="/events"
      />
    );
  }
  if (isFetching && !event) return <Loader />;
  if (isError || !event) {
    return (
      <Message
        title="Could not load the event"
        text="Check your connection and try again."
        href="/events"
        onRetry={() => void refetch()}
      />
    );
  }

  const result = buildOrder(event, params);
  if ("problem" in result) {
    return (
      <Message
        title="Please review your booking"
        text={result.problem}
        href="/events"
      />
    );
  }

  return <CheckoutView {...props} order={result.order} />;
};

/**
 * Owns the success modal. It lives here (not inside CheckoutView) so it
 * stays visible even if the event refetches after booking and the checkout
 * view is replaced (sold out, seats changed, etc.).
 */
const CheckoutLoader = (props: EventsCheckoutProps) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const payment = useSelector(selectPayment);
  const booking = useSelector(selectBooking);

  const showSuccess = payment.status === "success" && !!booking;

  // Start every checkout visit from a clean payment state (once).
  useEffect(() => {
    dispatch(resetBooking());
  }, [dispatch]);

  const closeSuccess = () => {
    dispatch(resetBooking());
    router.push("/events");
  };

  return (
    <>
      <PaymentSuccessModal
        isOpen={showSuccess}
        bookingData={booking as unknown as BookingData | null}
        onClose={closeSuccess}
      />
      {showSuccess ? <Shell /> : <CheckoutContent {...props} />}
    </>
  );
};

// useSearchParams needs a Suspense boundary in the App Router.
const EventsCheckout = (props: EventsCheckoutProps) => (
  <Suspense fallback={<Loader />}>
    <CheckoutLoader {...props} />
  </Suspense>
);

export default EventsCheckout;
