/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCheck,
  HiFilm,
  HiPlayCircle,
  HiTicket,
} from "react-icons/hi2";
import {
  ISelectedService,
  useCreateVendorApplicationMutation,
  useCreateVendorPaymentOrderMutation,
  useGetVendorPackagesQuery,
  useValidateVendorApplicationMutation,
  useVerifyVendorPaymentMutation,
  type CreateVendorApplicationPayload,
} from "@/store/vendorApi";
import CountrySelect from "./CountrySelect";

/* ---------- Razorpay typings ---------- */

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
    // @ts-ignore
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

/** Loads the Razorpay script. Resolves true when window.Razorpay exists. */
const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);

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

interface PendingOrder {
  orderId: string; // razorpay order id (order_...)
  amount: number; // paise
  currency: string;
  keyId: string;
}

interface PaidInfo {
  orderId: string;
  paymentId: string;
  signature: string;
  verified: boolean;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Pulls the Razorpay order out of whatever shape the backend returns. */
const pickOrder = (res: any): PendingOrder | null => {
  const d = res?.data ?? res;
  const o = d?.razorpayOrder ?? d?.order ?? d?.payment ?? d;

  // Razorpay order ids start with "order_". This avoids picking your DB id.
  const orderId = [
    o?.razorpayOrderId,
    d?.razorpayOrderId,
    o?.id,
    o?.orderId,
    d?.orderId,
  ].find((v) => typeof v === "string" && v.startsWith("order_"));
  const amount = o?.amount ?? d?.amount;
  const keyId =
    o?.keyId ?? o?.key ?? d?.keyId ?? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

  if (!orderId || !amount || !keyId) return null;

  return {
    orderId,
    amount: Number(amount),
    currency: o?.currency ?? d?.currency ?? "INR",
    keyId: String(keyId),
  };
};
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------- Constants ---------- */

const STEPS = [
  { title: "Vendor Info", text: "Tell us about yourself and your business." },
  {
    title: "Select Services",
    text: "Choose one or more services to offer on MovieMart.",
  },
  { title: "Review", text: "Check your details before submitting." },
];

const SERVICES = [
  {
    id: "film_trade",
    title: "Film Trade",
    badge: "Premium Trading Access",
    icon: HiFilm,
    desc: "Sell, license and trade movies, web series or short films with verified buyers across India and abroad.",
    features: ["Secure deals", "Verified buyers", "Global reach"],
  },
  {
    id: "events",
    title: "Events",
    badge: "No Upfront Cost",
    icon: HiTicket,
    desc: "Host events, concerts, shows, plays and workshops. Fee is deducted only after a successful ticket sale.",
    features: ["Easy ticketing", "Post-event payouts", "Refund protection"],
  },
  {
    id: "movie_watch",
    title: "Movie Watch",
    badge: "No Upfront Cost",
    icon: HiPlayCircle,
    desc: "Upload and stream your movies or web series and let viewers rent or purchase directly on MovieMart.",
    features: [
      "You keep ownership",
      "Transparent earnings",
      "Secure streaming",
    ],
  },
] as const;

type ServiceId = ISelectedService["serviceType"];

const FIELDS = [
  {
    key: "vendorName",
    label: "Full Name",
    placeholder: "Your name",
    type: "text",
  },
  {
    key: "businessType",
    label: "Business Type",
    placeholder: "Production house, studio...",
    type: "text",
  },
  {
    key: "email",
    label: "Email Address",
    placeholder: "you@example.com",
    type: "email",
  },
  {
    key: "phone",
    label: "Phone Number",
    placeholder: "Phone number",
    type: "tel",
  },
  {
    key: "gstNumber",
    label: "GST Number",
    placeholder: "27ABCDE1234F1Z5",
    type: "text",
  },
] as const;

const initialForm = {
  vendorName: "",
  businessType: "",
  email: "",
  phone: "",
  gstNumber: "",
  country: "India",
  password: "",
  confirm: "",
  address: "",
};
type Form = typeof initialForm;

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";
const INPUT =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F0983E]/70";
const BOX = "space-y-2 rounded-2xl border border-white/10 bg-white/4 p-4";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const validateInfo = (f: Form) => {
  const required = [
    f.vendorName,
    f.businessType,
    f.email,
    f.phone,
    f.country,
    f.address,
  ];
  const phonePattern = f.country === "India" ? /^\d{10}$/ : /^\+?\d{6,15}$/;

  if (required.some((v) => !v.trim()))
    return "Please fill all required fields.";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return "Enter a valid email address.";
  if (!phonePattern.test(f.phone)) return "Enter a valid phone number.";
  if (f.password.length < 8) return "Password must be at least 8 characters.";
  if (f.password !== f.confirm) return "Passwords don't match.";
  return "";
};

const getErrorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || fallback;
};

/* ---------- Small components ---------- */

const Rings = ({ className }: { className: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 200"
    fill="none"
    stroke="currentColor"
    className={`pointer-events-none absolute size-72 md:size-176 ${className}`}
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
);

const Frame = ({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) => (
  <div
    className={`h-full rounded-2xl p-px transition-all ${active ? `${GRADIENT} shadow-[0_10px_40px_rgba(240,152,62,0.18)]` : "bg-white/10 hover:bg-white/20"}`}
  >
    <div className="h-full overflow-hidden rounded-[15px] bg-[#12131a]">
      {children}
    </div>
  </div>
);

const Label = ({ text, optional }: { text: string; optional?: boolean }) => (
  <span className="block text-xs font-semibold text-white/60">
    {text}
    {!optional && <span className="text-[#F0983E]"> *</span>}
  </span>
);

const Field = ({
  label,
  optional,
  className = "",
  children,
}: {
  label: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <label className={`block space-y-1.5 ${className}`}>
    <Label text={label} optional={optional} />
    {children}
  </label>
);

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4 text-sm">
    <span className="text-white/50">{label}</span>
    <span className="break-all text-right font-medium text-white">{value}</span>
  </div>
);

/* ---------- Main ---------- */

const BecomeAVendor = () => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [services, setServices] = useState<ServiceId[]>([]);
  const [planId, setPlanId] = useState("");
  const [government, setGovernment] = useState(false);
  const [error, setError] = useState("");

  // Payment state
  const [isPaying, setIsPaying] = useState(false);
  const [done, setDone] = useState(false);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentId, setPaymentId] = useState("");
  // Razorpay order created, payment not finished yet (retry reuses it).
  const [pending, setPending] = useState<PendingOrder | null>(null);
  // Money paid. Retry only verifies and/or saves, never charges again.
  const [paid, setPaid] = useState<PaidInfo | null>(null);
  // Ignores a late "ondismiss" once the payment has succeeded.
  const settledRef = useRef(false);
  // Last failure reason from Razorpay, shown when the popup closes.
  const failureRef = useRef("");

  const {
    data = [],
    isLoading,
    isError,
    refetch,
  } = useGetVendorPackagesQuery({ activeOnly: true });
  const [createApplication, { isLoading: isCreating }] =
    useCreateVendorApplicationMutation();
  const [validateApplication, { isLoading: isValidating }] =
    useValidateVendorApplicationMutation();
  const [createPaymentOrder, { isLoading: isOrdering }] =
    useCreateVendorPaymentOrderMutation();
  const [verifyPayment] = useVerifyVendorPaymentMutation();

  const isSubmitting = isCreating || isValidating || isOrdering || isPaying;
  const locked = !!paid; // form must not change once money is paid
  const isIndia = form.country === "India";
  const plans = data
    .filter((p) => p.serviceType === "film_trade" && p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const plan = plans.find((p) => p._id === planId);
  const eventFee = government ? 10 : 25;
  const selected = SERVICES.filter((s) => services.includes(s.id));
  const total = services.includes("film_trade") ? (plan?.price ?? 0) : 0;
  const fields = FIELDS.filter((f) => f.key !== "gstNumber" || isIndia);

  // Warn before closing the tab while a paid application is not saved.
  useEffect(() => {
    if (!paid) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [paid]);

  const priceOf = (id: ServiceId) =>
    id === "film_trade"
      ? inr(plan?.price ?? 0)
      : id === "events"
        ? `Free (${eventFee}% fee)`
        : "Free (50% share)";

  const statOf = (id: ServiceId) =>
    id === "film_trade"
      ? [
          "Starting at",
          plans.length ? inr(Math.min(...plans.map((p) => p.price))) : "—",
        ]
      : id === "events"
        ? ["Platform fee", `${eventFee}%`]
        : ["You earn", "50%"];

  const update = (key: keyof Form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const bind = (key: keyof Form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => update(key, e.target.value),
    className: INPUT,
  });

  const toggleService = (id: ServiceId) =>
    setServices((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );

  /* ----- Application payload ----- */

  const buildPayload = (): CreateVendorApplicationPayload => {
    const { gstNumber, ...details } = form;
    const selectedServices: ISelectedService[] = services.map((serviceType) =>
      serviceType === "film_trade"
        ? {
            serviceType,
            packageId: plan?._id,
            packageName: plan?.name,
            packagePrice: plan?.price,
          }
        : {
            serviceType,
            platformFee: serviceType === "events" ? eventFee : 50,
          },
    );

    return {
      ...details,
      gstNumber: isIndia ? gstNumber : "",
      selectedServices,
      totalAmount: total,
      requiresPayment: total > 0,
    };
  };

  /** Saves the application (last step, after payment when there is one). */
  const saveApplication = async (info: PaidInfo | null) => {
    try {
      const payload = buildPayload();
      await createApplication(
        info
          ? {
              ...payload,
              paymentInfo: {
                transactionId: info.paymentId,
                amount: total,
                status: "completed",
                paymentMethod: "razorpay",
                paidAt: new Date().toISOString(),
              },
            }
          : payload,
      ).unwrap();

      setPaidAmount(info ? total : 0);
      setPaymentId(info?.paymentId ?? "");
      setPending(null);
      setPaid(null);
      setDone(true);
    } catch (err) {
      console.error("[vendor-pay] save application failed:", err);
      setError(
        info
          ? `Payment received (ID: ${info.paymentId}) but the application could not be saved: ${getErrorMessage(err, "please try again")}. Click the button to retry. You will not be charged again.`
          : getErrorMessage(err, "Submission failed. Please try again."),
      );
    } finally {
      setIsPaying(false);
    }
  };

  /* ----- Payment ----- */

  /** Verifies the payment (if not done yet), then saves the application. */
  const verifyAndSave = async (info: PaidInfo) => {
    setIsPaying(true);
    setError("");

    if (!info.verified) {
      try {
        const result = (await verifyPayment({
          orderId: info.orderId,
          paymentDetails: {
            razorpay_order_id: info.orderId,
            razorpay_payment_id: info.paymentId,
            razorpay_signature: info.signature,
          },
        }).unwrap()) as { success?: boolean; message?: string };

        if (result?.success === false) {
          throw new Error(result.message || "Payment verification failed");
        }
      } catch (err) {
        console.error("[vendor-pay] verify failed:", err);
        setIsPaying(false);
        setError(
          `${getErrorMessage(err, "Payment verification failed.")} Payment ID: ${info.paymentId}. Do not pay again. Retry, or contact support.`,
        );
        return;
      }
    }

    const verified = { ...info, verified: true };
    setPaid(verified);
    await saveApplication(verified);
  };

  /** Called by Razorpay after a successful payment. */
  const onPaymentSuccess = async (r: RazorpaySuccess) => {
    settledRef.current = true; // ignore late dismiss/failed events
    const info: PaidInfo = {
      orderId: r.razorpay_order_id,
      paymentId: r.razorpay_payment_id,
      signature: r.razorpay_signature,
      verified: false,
    };
    setPaid(info); // remember it BEFORE verifying, so we never charge twice
    await verifyAndSave(info);
  };

  /** Opens the Razorpay popup for an order that already exists. */
  const openRazorpay = async (order: PendingOrder) => {
    try {
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) {
        throw new Error("Payment system not ready. Please try again.");
      }

      settledRef.current = false;
      failureRef.current = "";

      const razorpay = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Movie Mart",
        description: `Vendor application: ${plan?.name ?? "Film Trade"} package`,
        order_id: order.orderId,
        prefill: {
          name: form.vendorName.trim(),
          email: form.email.trim(),
          contact: form.phone.trim(),
        },
        theme: { color: "#F0983E" },
        handler: onPaymentSuccess,
        modal: {
          ondismiss: () => {
            if (settledRef.current) return;
            setIsPaying(false);
            setError(
              failureRef.current ||
                "Payment cancelled. Click Pay to try again.",
            );
          },
        },
      });

      // The popup stays open for a retry, so only record the reason here.
      razorpay.on("payment.failed", (r: RazorpayFailure) => {
        if (settledRef.current) return;
        failureRef.current =
          r.error?.description || "Payment failed. Please try again.";
        setError(failureRef.current);
      });

      razorpay.open();
    } catch (err) {
      console.error("[vendor-pay] could not open checkout:", err);
      setIsPaying(false);
      setError(getErrorMessage(err, "Could not open the payment window."));
    }
  };

  const submit = async () => {
    setError("");

    // Already paid: only verify and/or save.
    if (paid) {
      await verifyAndSave(paid);
      return;
    }

    // Order already created: reopen the same popup.
    if (pending) {
      setIsPaying(true);
      await openRazorpay(pending);
      return;
    }

    try {
      // 1. Validate before any money is involved.
      await validateApplication(buildPayload()).unwrap();

      // Nothing to pay (Events / Movie Watch only): save right away.
      if (total <= 0) {
        await saveApplication(null);
        return;
      }

      // 2. Create the Razorpay order.
      if (!plan) {
        setError("Choose a Film Trade package.");
        return;
      }
      const response = await createPaymentOrder({
        customerDetails: {
          name: form.vendorName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        packageId: plan._id,
        packageName: plan.name,
        amount: total,
      }).unwrap();

      const order = pickOrder(response);
      if (!order) {
        console.error("[vendor-pay] bad create-order response:", response);
        setError("Could not start the payment. Please try again.");
        return;
      }

      // 3. Open Razorpay.
      setPending(order);
      setIsPaying(true);
      await openRazorpay(order);
    } catch (err) {
      console.error("[vendor-pay] ERROR:", err);
      setIsPaying(false);
      setError(getErrorMessage(err, "Submission failed. Please try again."));
    }
  };

  const next = () => {
    const message =
      step === 0
        ? validateInfo(form)
        : !services.length
          ? "Select at least one service."
          : services.includes("film_trade") && !plan
            ? "Choose a Film Trade package."
            : "";
    // After payment, never block the retry button with form checks.
    if (!paid) {
      setError(message);
      if (message) return;
    }
    if (step < 2) setStep(step + 1);
    else void submit();
  };

  const back = () => {
    setError("");
    setPending(null); // details may change, so create a fresh order next time
    setStep(step - 1);
  };

  const submitLabel = isSubmitting
    ? isPaying
      ? "Please wait..."
      : "Submitting..."
    : paid
      ? paid.verified
        ? "Save application"
        : "Verify payment"
      : total > 0
        ? `Pay ${inr(total)}`
        : "Submit Application";

  const renderPlans = () => {
    if (isLoading)
      return (
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl bg-white/8"
            />
          ))}
        </div>
      );
    if (isError)
      return (
        <button
          type="button"
          onClick={refetch}
          className="cursor-pointer text-sm text-red-400 underline"
        >
          Could not load packages. Retry
        </button>
      );
    if (!plans.length)
      return <p className="text-sm text-white/40">No packages available.</p>;

    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {plans.map((p) => (
          <button
            key={p._id}
            type="button"
            onClick={() => setPlanId(p._id)}
            aria-pressed={planId === p._id}
            disabled={locked}
            className="cursor-pointer text-left disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Frame active={planId === p._id}>
              <div className="p-4">
                <div className="mb-2 h-5">
                  {p.isPopular && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${GRADIENT}`}
                    >
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/60">{p.name}</p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {inr(p.price)}
                </p>
                <p className="text-[11px] text-white/40">
                  for {p.duration} {p.durationType}
                </p>
              </div>
            </Frame>
          </button>
        ))}
      </div>
    );
  };

  return (
    <section className="theme-color relative overflow-x-clip py-20 md:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70" />
      <Rings className="right-0 top-1/2 -translate-y-1/2 translate-x-1/2 text-[#F0983E]/40" />

      <div className="relative mx-auto w-full max-w-3xl px-3 sm:px-6">
        <header className="mb-8 text-center md:mb-10">
          <span className="mb-5 inline-block rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-[#FFC8A2]">
            Start Earning on Movie Mart
          </span>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Become a
            <span className="block bg-linear-to-r from-[#F0983E] via-[#E8638B] to-[#FFC8A2] bg-clip-text pb-1 text-transparent">
              Movie Mart Vendor
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-base">
            Join creators, producers and event organisers who earn by trading
            films, selling tickets and streaming content.
          </p>
        </header>

        <div className="rounded-3xl border border-white/10 bg-white/4 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-8">
          {done ? (
            <div className="py-8 text-center">
              <span
                className={`mx-auto grid size-16 place-items-center rounded-full text-white shadow-[0_10px_40px_rgba(240,152,62,0.45)] ${GRADIENT}`}
              >
                <HiCheck size={32} />
              </span>
              <h2 className="mt-5 text-2xl font-extrabold text-white">
                {paidAmount > 0
                  ? "Payment successful"
                  : "Application submitted"}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-white/55">
                {paidAmount > 0
                  ? "Thank you! Your application is submitted. We'll review your details and get back to you."
                  : "We'll review your details and get back to you."}
              </p>

              {paidAmount > 0 && (
                <div className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-left">
                  <Row label="Amount paid" value={inr(paidAmount)} />
                  {paymentId && <Row label="Payment ID" value={paymentId} />}
                  <Row label="Email" value={form.email} />
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Stepper */}
              <ol className="mb-8 flex items-center">
                {STEPS.map(({ title }, i) => (
                  <li
                    key={title}
                    className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= step ? `${GRADIENT} text-white` : "border border-white/15 text-white/40"}`}
                    >
                      {i < step ? <HiCheck size={16} /> : i + 1}
                    </span>
                    <span
                      className={`ml-2 hidden text-sm font-semibold sm:block ${i <= step ? "text-white" : "text-white/40"}`}
                    >
                      {title}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        className={`mx-3 h-px flex-1 ${i < step ? "bg-[#F0983E]" : "bg-white/10"}`}
                      />
                    )}
                  </li>
                ))}
              </ol>

              <h2 className="text-lg font-bold text-white">
                {STEPS[step].title}
              </h2>
              <p className="mb-5 mt-1 text-sm text-white/50">
                {STEPS[step].text}
              </p>

              {/* Step 1: Info */}
              {step === 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  {fields.map((f) => (
                    <Field
                      key={f.key}
                      label={f.label}
                      optional={f.key === "gstNumber"}
                    >
                      <input
                        {...bind(f.key)}
                        type={f.type}
                        placeholder={f.placeholder}
                      />
                    </Field>
                  ))}

                  {/* div, not label: a label breaks dropdown clicks */}
                  <div className="space-y-1.5">
                    <Label text="Country" />
                    <CountrySelect
                      value={form.country}
                      onChange={(country) => update("country", country)}
                    />
                  </div>

                  <Field label="Panel Password">
                    <div className="relative">
                      <input
                        {...bind("password")}
                        type={showPassword ? "text" : "password"}
                        placeholder="Min. 8 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-xs text-white/50 hover:text-white"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </Field>
                  <Field label="Confirm Password">
                    <input
                      {...bind("confirm")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Repeat password"
                    />
                  </Field>
                  <Field label="Full Address" className="md:col-span-2">
                    <textarea
                      {...bind("address")}
                      rows={3}
                      placeholder="Street, city, state, postal code"
                    />
                  </Field>
                </div>
              )}

              {/* Step 2: Services */}
              {step === 1 && (
                <div className="space-y-4">
                  {SERVICES.map((s) => {
                    const on = services.includes(s.id);
                    const [statLabel, statValue] = statOf(s.id);

                    return (
                      <Frame key={s.id} active={on}>
                        <button
                          type="button"
                          onClick={() => toggleService(s.id)}
                          aria-pressed={on}
                          disabled={locked}
                          className="flex w-full cursor-pointer items-start gap-4 p-4 text-left disabled:cursor-not-allowed md:p-5"
                        >
                          <span
                            className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${on ? GRADIENT : "bg-white/8"}`}
                          >
                            <s.icon size={22} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">
                                {s.title}
                              </span>
                              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#F0983E]">
                                {s.badge}
                              </span>
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-white/50 md:text-sm">
                              {s.desc}
                            </span>
                            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                              {s.features.map((f) => (
                                <span
                                  key={f}
                                  className="flex items-center gap-1 text-[11px] text-white/60"
                                >
                                  <HiCheck
                                    size={12}
                                    className="text-[#F0983E]"
                                  />
                                  {f}
                                </span>
                              ))}
                            </span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            <span className="block text-[10px] uppercase tracking-wider text-white/40">
                              {statLabel}
                            </span>
                            <span className="block text-lg font-bold text-white">
                              {statValue}
                            </span>
                          </span>
                          <span
                            className={`grid size-6 shrink-0 place-items-center rounded-full border text-white ${on ? `${GRADIENT} border-transparent` : "border-white/25"}`}
                          >
                            {on && <HiCheck size={14} />}
                          </span>
                        </button>

                        {on && s.id === "film_trade" && (
                          <div className="border-t border-white/10 p-4 md:p-5">
                            {renderPlans()}
                          </div>
                        )}

                        {on && s.id === "events" && (
                          <label className="flex cursor-pointer items-start gap-3 border-t border-white/10 p-4 text-xs text-white/60 md:p-5">
                            <input
                              type="checkbox"
                              checked={government}
                              disabled={locked}
                              onChange={(e) => setGovernment(e.target.checked)}
                              className="mt-0.5 size-4 accent-[#F0983E]"
                            />
                            <span>
                              <b className="block text-sm text-white">
                                This is a Government Event
                              </b>
                              Qualifies for a fixed 10% platform fee.
                            </span>
                          </label>
                        )}
                      </Frame>
                    );
                  })}
                </div>
              )}

              {/* Step 3: Review */}
              {step === 2 && (
                <div className={BOX}>
                  <h3 className="text-sm font-bold text-white">
                    Vendor Information
                  </h3>
                  {fields.map((f) => (
                    <Row
                      key={f.key}
                      label={f.label}
                      value={form[f.key] || "N/A"}
                    />
                  ))}
                  <Row label="Country" value={form.country} />
                  <Row label="Address" value={form.address} />
                </div>
              )}

              {/* Summary */}
              {step > 0 && (
                <div className={`mt-4 ${BOX}`}>
                  <h3 className="text-sm font-bold text-white">
                    Selected Services
                  </h3>
                  {!selected.length && (
                    <p className="text-sm text-white/40">
                      No service selected yet.
                    </p>
                  )}
                  {selected.map((s) => (
                    <Row
                      key={s.id}
                      label={
                        s.id === "film_trade" && plan
                          ? `${s.title} (${plan.name})`
                          : s.title
                      }
                      value={priceOf(s.id)}
                    />
                  ))}
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-sm font-semibold text-white">
                      Total amount
                    </span>
                    <span className="text-2xl font-bold text-[#F0983E]">
                      {inr(total)}
                    </span>
                  </div>
                </div>
              )}

              {paid && !isSubmitting && (
                <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200">
                  {paid.verified
                    ? "Your payment is confirmed. Click Save application to finish."
                    : "Your payment is not verified yet. Click Verify payment."}{" "}
                  You will not be charged again.
                </p>
              )}

              {error && (
                <p role="alert" className="mt-4 text-sm text-red-400">
                  {error}
                </p>
              )}

              {/* Navigation */}
              <div className="mt-8 flex items-center justify-between">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={back}
                    disabled={isSubmitting || locked}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <HiArrowLeft size={16} /> Previous
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={next}
                  disabled={isSubmitting}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 ${GRADIENT}`}
                >
                  {step < 2 ? "Next" : submitLabel}
                  <HiArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default BecomeAVendor;
