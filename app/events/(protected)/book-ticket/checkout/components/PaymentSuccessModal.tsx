"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  HiCalendarDays,
  HiCheck,
  HiHome,
  HiTicket,
  HiXMark,
} from "react-icons/hi2";

interface BookingDetails {
  _id?: string;
  bookingReference?: string;
  quantity?: number;
  seatType?: string;
  eventPass?: string | null;
  bookingType?: string;
  attendanceDate?: string | null;
  finalAmount?: number;
  totalAmount?: number;
  eventName?: string;
  event?: { title?: string } | string | null;
  eventId?: { title?: string } | string | null;
}

/** Accepts both `{ booking, event, eTickets }` and a plain booking object. */
export interface BookingData extends BookingDetails {
  booking?: BookingDetails;
  eTickets?: unknown[];
}

interface PaymentSuccessModalProps {
  isOpen: boolean;
  bookingData?: BookingData | null;
  onClose?: () => void;
}

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const titleOf = (v: unknown) =>
  v && typeof v === "object" ? (v as { title?: string }).title : undefined;

const formatDay = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/** Small confetti dots (pure CSS, fixed positions so SSR matches). */
const DOTS = [
  { l: "8%", d: "0s", c: "#F0983E" },
  { l: "18%", d: "0.3s", c: "#6B2D5C" },
  { l: "28%", d: "0.1s", c: "#ffd08a" },
  { l: "40%", d: "0.5s", c: "#F0983E" },
  { l: "52%", d: "0.2s", c: "#ffffff" },
  { l: "63%", d: "0.6s", c: "#6B2D5C" },
  { l: "74%", d: "0.15s", c: "#F0983E" },
  { l: "85%", d: "0.4s", c: "#ffd08a" },
  { l: "93%", d: "0.25s", c: "#ffffff" },
];

const PaymentSuccessModal = ({
  isOpen,
  bookingData,
  onClose,
}: PaymentSuccessModalProps) => {
  const router = useRouter();

  // Lock page scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Close on Escape.
  useEffect(() => {
    if (!isOpen || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const b: BookingDetails = bookingData?.booking ?? bookingData ?? {};
  const eventTitle =
    titleOf(bookingData?.event) ||
    titleOf(b.event) ||
    titleOf(b.eventId) ||
    (typeof bookingData?.event === "string" ? bookingData.event : "") ||
    b.eventName ||
    "Your event";

  const isPass = b.bookingType === "pass" || !!b.eventPass;
  const ticketLabel = `${isPass ? b.eventPass || b.seatType : b.seatType || "Normal"} ${
    isPass ? "pass" : "ticket"
  }`;
  const reference = b.bookingReference || b._id;
  const amount = b.finalAmount ?? b.totalAmount;
  const day = formatDay(b.attendanceDate);
  const hasETickets = (bookingData?.eTickets?.length ?? 0) > 0;

  // Navigate directly. (No onClose here: it would push another route.)
  const goTickets = () => router.push("/account-settings/events-tickets");
  const goHome = () => router.push("/");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
      className="psm-fade fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0b0b10]/85 p-4 backdrop-blur-md"
    >
      {/* Background glow + rings, same language as the rest of the site */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_24rem_at_15%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(40rem_24rem_at_85%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        className="pointer-events-none absolute left-1/2 top-1/2 size-176 -translate-x-1/2 -translate-y-1/2 text-white/5"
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

      <div className="psm-pop relative w-full max-w-sm">
        {/* Gradient border layer */}
        <div className="rounded-3xl bg-linear-to-br from-[#6B2D5C] via-white/15 to-[#F0983E] p-px shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
          <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-[#12131a]">
            {/* Close */}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="absolute right-3 top-3 z-20 grid size-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <HiXMark size={16} />
              </button>
            )}

            {/* Top: success header */}
            <div className="relative px-6 pb-7 pt-9 text-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(18rem_10rem_at_50%_0%,rgba(240,152,62,0.22),transparent)]"
              />
              {/* Confetti */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden"
              >
                {DOTS.map((d, i) => (
                  <span
                    key={i}
                    className="psm-fall absolute top-0 size-1.5 rounded-full"
                    style={{
                      left: d.l,
                      background: d.c,
                      animationDelay: d.d,
                    }}
                  />
                ))}
              </div>

              <div className="relative mx-auto grid size-20 place-items-center">
                <span
                  className={`psm-ring absolute inset-0 rounded-full ${GRADIENT} opacity-40`}
                />
                <span
                  className={`relative grid size-20 place-items-center rounded-full ${GRADIENT} shadow-[0_10px_40px_rgba(240,152,62,0.45)]`}
                >
                  <HiCheck size={40} strokeWidth={1} className="text-white" />
                </span>
              </div>

              <h2
                id="payment-success-title"
                className="relative mt-5 text-2xl font-extrabold text-white"
              >
                Payment successful
              </h2>
              <p className="relative mt-1 text-sm text-white/55">
                Your booking is confirmed. See you at the event!
              </p>
            </div>

            {/* Tear line with notches */}
            <div className="relative">
              <span className="absolute -left-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-[#0b0b10]" />
              <span className="absolute -right-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-[#0b0b10]" />
              <div className="mx-6 border-t border-dashed border-white/20" />
            </div>

            {/* Booking details */}
            <div className="space-y-4 px-6 pb-2 pt-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                  Event
                </p>
                <p className="mt-0.5 text-base font-bold text-white">
                  {eventTitle}
                </p>
              </div>

              <ul className="space-y-2.5 text-[13px] text-white/80">
                <li className="flex items-start gap-2.5">
                  <HiTicket
                    size={16}
                    className="mt-0.5 shrink-0 text-[#F0983E]"
                  />
                  <span className="capitalize">
                    {b.quantity ?? 1} × {ticketLabel}
                  </span>
                </li>
                {day && (
                  <li className="flex items-start gap-2.5">
                    <HiCalendarDays
                      size={16}
                      className="mt-0.5 shrink-0 text-[#F0983E]"
                    />
                    <span>{day}</span>
                  </li>
                )}
              </ul>

              <div className="flex items-end justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                    Booking ID
                  </p>
                  <p className="mt-0.5 break-all font-mono text-xs font-semibold text-white">
                    {reference ?? "-"}
                  </p>
                </div>
                {typeof amount === "number" && (
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                      Paid
                    </p>
                    <p className="bg-linear-to-r from-[#F0983E] to-[#ffd08a] bg-clip-text text-lg font-extrabold text-transparent">
                      {inr(amount)}
                    </p>
                  </div>
                )}
              </div>

              {hasETickets && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                  <HiCheck size={14} /> E-tickets generated
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-2.5 px-6 pb-6 pt-5">
              <button
                type="button"
                onClick={goTickets}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#F0983E]/40 ${GRADIENT} px-4 py-3.5 text-sm font-semibold text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] transition hover:brightness-110`}
              >
                <HiTicket size={18} /> View my tickets
              </button>
              <button
                type="button"
                onClick={goHome}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white/85 transition hover:border-[#F0983E]/60 hover:text-white"
              >
                <HiHome size={17} /> Back to home
              </button>
              <p className="pt-1 text-center text-[11px] text-white/40">
                A confirmation email is on its way to you.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes psm-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes psm-pop {
          from { opacity: 0; transform: translateY(16px) scale(0.95) }
          to { opacity: 1; transform: translateY(0) scale(1) }
        }
        @keyframes psm-ring {
          0% { transform: scale(1); opacity: 0.45 }
          100% { transform: scale(1.7); opacity: 0 }
        }
        @keyframes psm-fall {
          0% { transform: translateY(-10px); opacity: 0 }
          20% { opacity: 1 }
          100% { transform: translateY(120px); opacity: 0 }
        }
        .psm-fade { animation: psm-fade 0.25s ease-out }
        .psm-pop { animation: psm-pop 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) }
        .psm-ring { animation: psm-ring 1.8s ease-out infinite }
        .psm-fall { animation: psm-fall 2.2s ease-in infinite }
      `}</style>
    </div>
  );
};

export default PaymentSuccessModal;
