/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/static-components */
"use client";

import { useAuth } from "@/context/AuthContext";
import { useGetEventBookingsQuery } from "@/store/eventsApi";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  HiArrowDownTray,
  HiArrowLeft,
  HiCalendarDays,
  HiMapPin,
  HiTicket,
  HiUser,
} from "react-icons/hi2";

/* ------------------------------- Types & data ------------------------------ */

export type TicketStatus = "confirmed" | "pending" | "cancelled";

export interface EventTicket {
  id: string;
  bookingId: string;
  eventTitle: string;
  poster?: string;
  date: string; // ISO date-time
  venue: string;
  ticketType: string;
  quantity: number;
  price: number; // per ticket, INR
  total: number; // amount paid, INR
  status: TicketStatus;
  passLabel?: string;
  attendee: { name: string; email: string };
}

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

const STATUS: Record<TicketStatus, { label: string; tone: string }> = {
  confirmed: {
    label: "Confirmed",
    tone: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  },
  pending: {
    label: "Payment pending",
    tone: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  },
  cancelled: {
    label: "Cancelled",
    tone: "border-red-400/30 bg-red-400/10 text-red-300",
  },
};

/* ----------------------- Map API bookings -> tickets ----------------------- */

const ASSET_BASE = (
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const resolveAsset = (url?: string) => {
  if (!url) return undefined;
  const raw = url.trim().replace(/\\/g, "/");
  if (!raw || raw.startsWith("blob:")) return undefined;
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${ASSET_BASE}/${raw.replace(/^\/+/, "")}`;
};

const toDay = (value?: string | null) => {
  const day = value?.slice(0, 10) ?? "";
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : "";
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const toTicket = (b: any): EventTicket | null => {
  const ev = b?.eventId && typeof b.eventId === "object" ? b.eventId : null;

  const day = toDay(b?.attendanceDate) || toDay(ev?.startDate);
  const time = /^\d{1,2}:\d{2}$/.test(ev?.startTime ?? "")
    ? String(ev.startTime).padStart(5, "0")
    : "00:00";
  const date = day ? `${day}T${time}:00+05:30` : (b?.createdAt ?? "");
  if (!date) return null;

  const loc = ev?.location;
  const venue =
    [loc?.venueName, loc?.city].filter(Boolean).join(", ") ||
    (typeof loc === "string" ? loc : "") ||
    "Venue to be announced";

  const isPass = b?.bookingType === "pass" || !!b?.eventPass;
  const name: string =
    (isPass ? b?.eventPass || b?.seatType : b?.seatType) || "";
  const quantity = Number(b?.quantity) || 1;
  const price = Number(b?.unitPrice) || 0;

  let status: TicketStatus = "pending";
  if (b?.bookingStatus === "cancelled" || b?.bookingStatus === "expired") {
    status = "cancelled";
  } else if (b?.paymentStatus === "completed") {
    status = "confirmed";
  }

  return {
    id: String(b?._id),
    bookingId: b?.bookingReference || String(b?._id),
    eventTitle: ev?.title || "Event",
    poster: resolveAsset(ev?.posterImage),
    date,
    venue,
    ticketType: `${name || "Normal"} ${isPass ? "Pass" : "Ticket"}`,
    quantity,
    price,
    total: Number(b?.finalAmount ?? b?.totalAmount) || price * quantity,
    status,
    attendee: {
      name: b?.customerDetails?.name ?? "",
      email: b?.customerDetails?.email ?? "",
    },
  };
};
/* eslint-enable @typescript-eslint/no-explicit-any */

/* --------------------------------- Helpers -------------------------------- */

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const formatDate = (iso: string) =>
  dateFormat.format(new Date(iso)).replace(/\u202f/g, " ");

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
});
const monthFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  month: "short",
});

/** Short date for the poster badge, e.g. { day: "28", month: "DEC" }. */
const badgeDate = (iso: string) => {
  const d = new Date(iso);
  return {
    day: dayFormat.format(d),
    month: monthFormat.format(d).toUpperCase(),
  };
};

/** Deterministic generator so each booking gets its own pattern. */
const seeded = (seed: string) => {
  let h = 1779033703;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
};

/** Decorative QR-style grid (NOT scannable). Swap for a real QR before launch. */
const QR_N = 21;
const qrModules = (value: string): boolean[][] => {
  const rand = seeded(value);
  const inFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= QR_N - 7 && y < 7) || (x < 7 && y >= QR_N - 7);
  return Array.from({ length: QR_N }, (_, y) =>
    Array.from({ length: QR_N }, (_, x) => !inFinder(x, y) && rand() > 0.52),
  );
};

const Finder = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="7" height="7" />
    <rect x="1" y="1" width="5" height="5" fill="#fff" />
    <rect x="2" y="2" width="3" height="3" />
  </g>
);

const QrPlaceholder = ({ value }: { value: string }) => {
  const modules = useMemo(() => qrModules(value), [value]);
  return (
    <div className="rounded-lg bg-white p-1">
      <svg
        viewBox={`0 0 ${QR_N} ${QR_N}`}
        fill="#12131a"
        shapeRendering="crispEdges"
        role="img"
        aria-label="Ticket code"
        className="size-full"
      >
        {modules.flatMap((row, y) =>
          row.map((on, x) =>
            on ? (
              <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
            ) : null,
          ),
        )}
        <Finder x={0} y={0} />
        <Finder x={QR_N - 7} y={0} />
        <Finder x={0} y={QR_N - 7} />
      </svg>
    </div>
  );
};

/** Download a PNG of the ticket (poster left, details middle, QR stub right). */
const downloadTicketImage = async (t: EventTicket) => {
  const W = 900;
  const H = 280;
  const P = 220; // poster width
  const STUB = 180;
  const SX = W - STUB;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2, 2);

  ctx.fillStyle = "#171826";
  ctx.fillRect(0, 0, W, H);

  const img = t.poster
    ? await new Promise<HTMLImageElement | null>((res) => {
        const i = new Image();
        i.crossOrigin = "anonymous";
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = t.poster!;
      })
    : null;

  if (img) {
    const s = Math.max(P / img.width, H / img.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, P, H);
    ctx.clip();
    ctx.drawImage(
      img,
      (P - img.width * s) / 2,
      (H - img.height * s) / 2,
      img.width * s,
      img.height * s,
    );
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, 0, P, H);
    g.addColorStop(0, "#6B2D5C");
    g.addColorStop(1, "#F0983E");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, P, H);
  }

  // Date badge on the poster
  const { day, month } = badgeDate(t.date);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(14, 14, 52, 56, 10);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#12131a";
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillText(day, 40, 43);
  ctx.fillStyle = "#6B2D5C";
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText(month, 40, 60);
  ctx.textAlign = "left";

  const sans = "system-ui, sans-serif";
  const x = P + 28;
  const rows: [string, string][] = [
    ["DATE & TIME", formatDate(t.date)],
    ["VENUE", t.venue],
    [
      "TICKET",
      `${t.quantity} x ${t.ticketType}${t.passLabel ? ` · ${t.passLabel}` : ""}`,
    ],
    ["ATTENDEE", t.attendee.name],
  ];

  ctx.fillStyle = "#fff";
  ctx.font = `800 24px ${sans}`;
  ctx.fillText(t.eventTitle, x, 50);

  rows.forEach(([label, value], i) => {
    const y = 90 + i * 40;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = `600 10px ${sans}`;
    ctx.fillText(label, x, y);
    ctx.fillStyle = "#fff";
    ctx.font = `600 14px ${sans}`;
    ctx.fillText(value, x, y + 17);
  });

  ctx.fillStyle = "#F0983E";
  ctx.font = `800 20px ${sans}`;
  ctx.fillText(inr.format(t.total), x, H - 24);

  // Stub: tinted background, dashed tear line, QR tile, booking id
  const bg = ctx.createLinearGradient(SX, 0, W, H);
  bg.addColorStop(0, "rgba(107,45,92,0.35)");
  bg.addColorStop(1, "rgba(240,152,62,0.10)");
  ctx.fillStyle = bg;
  ctx.fillRect(SX, 0, STUB, H);

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(SX, 20);
  ctx.lineTo(SX, H - 20);
  ctx.stroke();
  ctx.setLineDash([]);

  const QS = 108;
  const qx = SX + (STUB - QS) / 2;
  const qy = 40;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(qx, qy, QS, QS, 12);
  ctx.fill();

  const pad = 7;
  const c = (QS - pad * 2) / QR_N;
  const ox = qx + pad;
  const oy = qy + pad;
  ctx.fillStyle = "#12131a";
  qrModules(t.bookingId).forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) ctx.fillRect(ox + x * c, oy + y * c, c + 0.5, c + 0.5);
    }),
  );
  [
    [0, 0],
    [QR_N - 7, 0],
    [0, QR_N - 7],
  ].forEach(([fx, fy]) => {
    const px = ox + fx * c;
    const py = oy + fy * c;
    ctx.fillStyle = "#12131a";
    ctx.fillRect(px, py, c * 7, c * 7);
    ctx.fillStyle = "#fff";
    ctx.fillRect(px + c, py + c, c * 5, c * 5);
    ctx.fillStyle = "#12131a";
    ctx.fillRect(px + c * 2, py + c * 2, c * 3, c * 3);
  });

  const cx = SX + STUB / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `600 10px ${sans}`;
  ctx.fillText("BOOKING ID", cx, 182);
  ctx.fillStyle = "#fff";
  ctx.font = `600 12px ui-monospace, monospace`;
  ctx.fillText(t.bookingId, cx, 202);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `500 10px ${sans}`;
  ctx.fillText("Show at entry", cx, 228);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `ticket-${t.bookingId}.png`;
  a.click();
};

/* -------------------------------- Components ------------------------------- */

const Detail = ({
  icon: Icon,
  children,
}: {
  icon: typeof HiTicket;
  children: React.ReactNode;
}) => (
  <li className="flex items-start gap-2.5 text-[13px] text-white/80">
    <Icon size={16} className="mt-0.5 shrink-0 text-[#F0983E]" />
    <span className="min-w-0 wrap-break-word">{children}</span>
  </li>
);

const TicketCard = ({
  ticket,
  onDownload,
}: {
  ticket: EventTicket;
  onDownload: (t: EventTicket) => void | Promise<void>;
}) => {
  const status = STATUS[ticket.status];

  return (
    <article className="drop-shadow-[0_16px_32px_rgba(0,0,0,0.45)]">
      {/* Border layer, then the card inset by 1px; both carry the stub notches */}
      <div
        className={`ticket-outline rounded-2xl bg-white/15 p-px ${
          ticket.status === "cancelled" ? "opacity-60" : ""
        }`}
      >
        <div className="ticket-face flex flex-col overflow-hidden rounded-[calc(1rem-1px)] bg-[#171826] md:flex-row">
          <div className="flex min-w-0 flex-1 flex-col md:flex-row">
            {/* Left: poster */}
            <div className="relative h-40 shrink-0 md:h-auto md:w-44">
              {ticket.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ticket.poster}
                  alt={ticket.eventTitle}
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <div
                  className={`absolute inset-0 grid place-items-center text-white/80 ${GRADIENT}`}
                >
                  <HiTicket size={40} />
                </div>
              )}

              {/* Date badge */}
              <div className="absolute left-3 top-3 grid w-12 place-items-center rounded-lg bg-white py-1.5 text-center leading-none shadow-md">
                <span className="text-lg font-extrabold text-[#12131a]">
                  {badgeDate(ticket.date).day}
                </span>
                <span className="mt-0.5 text-[10px] font-bold tracking-wide text-[#6B2D5C]">
                  {badgeDate(ticket.date).month}
                </span>
              </div>

              {ticket.status === "confirmed" && (
                <button
                  type="button"
                  onClick={() => void onDownload(ticket)}
                  className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-black/50 py-2 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-black/70"
                >
                  <HiArrowDownTray size={14} /> Download ticket
                </button>
              )}
            </div>

            {/* Right: details */}
            <div className="min-w-0 flex-1 space-y-3 p-4 md:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-base font-extrabold text-white">
                  {ticket.eventTitle}
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${status.tone}`}
                >
                  {status.label}
                </span>
              </div>

              <ul className="space-y-1.5">
                <Detail icon={HiCalendarDays}>{formatDate(ticket.date)}</Detail>
                <Detail icon={HiMapPin}>{ticket.venue}</Detail>
                <Detail icon={HiTicket}>
                  <span className="capitalize">
                    {ticket.quantity} x {ticket.ticketType}
                  </span>
                  {ticket.passLabel && (
                    <span className="text-white/45"> · {ticket.passLabel}</span>
                  )}
                </Detail>
                {(ticket.attendee.name || ticket.attendee.email) && (
                  <Detail icon={HiUser}>
                    {ticket.attendee.name}
                    {ticket.attendee.email && (
                      <span className="text-white/45">
                        {" "}
                        · {ticket.attendee.email}
                      </span>
                    )}
                  </Detail>
                )}
              </ul>

              <div className="space-y-1 border-t border-white/10 pt-3 text-xs">
                <div className="flex justify-between text-white/50">
                  <span>
                    Tickets ({ticket.quantity} x {inr.format(ticket.price)})
                  </span>
                  <span>{inr.format(ticket.price * ticket.quantity)}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-white">Total</span>
                  <span className="text-lg font-extrabold text-[#F0983E]">
                    {inr.format(ticket.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: tear-off stub with QR */}
          <div className="flex h-24 shrink-0 flex-row items-center justify-between gap-4 border-t border-dashed border-white/20 bg-linear-to-br from-[#6B2D5C]/35 to-[#F0983E]/10 px-4 md:h-auto md:w-36 md:flex-col md:justify-center md:gap-3 md:border-l md:border-t-0 md:py-4">
            <div className="size-16 shrink-0 md:size-20">
              <QrPlaceholder value={ticket.bookingId} />
            </div>
            <div className="min-w-0 text-right md:text-center">
              <p className="text-[10px] font-semibold text-white/45">
                Booking ID
              </p>
              <p className="break-all font-mono text-[11px] font-semibold text-white">
                {ticket.bookingId}
              </p>
              <p className="mt-1 text-[10px] text-white/45">Show at entry</p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

/* ----------------------------------- Page ---------------------------------- */

type Tab = "upcoming" | "past";

const onDownload = downloadTicketImage;

const time = (t: EventTicket) => new Date(t.date).getTime();

const EventTickets = () => {
  const { user } = useAuth();
  const userId = (user as { _id?: string } | null)?._id;

  const { data, isLoading, isError, refetch } = useGetEventBookingsQuery(
    { userId, limit: 100, sortBy: "createdAt", sortOrder: "desc" },
    { skip: !userId, refetchOnMountOrArgChange: true },
  );

  const tickets = useMemo<EventTicket[]>(
    () =>
      (data?.bookings ?? [])
        .filter((b) => b && b.paymentStatus !== "failed")
        .map(toTicket)
        .filter((t): t is EventTicket => t !== null),
    [data],
  );

  // `Date.now()` is unstable, so it must not run during render/prerender.
  // Read it once after mount; until then every ticket counts as upcoming,
  // which keeps the server HTML and the first client render identical.
  const [now, setNow] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const pickedTab = useRef(false);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  // Once tickets load, open on whichever tab actually has tickets (once).
  useEffect(() => {
    if (now === null || pickedTab.current || tickets.length === 0) return;
    pickedTab.current = true;
    if (!tickets.some((t) => time(t) >= now)) setTab("past");
  }, [now, tickets]);

  const { upcoming, past } = useMemo(() => {
    const cutoff = now ?? -Infinity;
    return {
      upcoming: tickets
        .filter((t) => time(t) >= cutoff)
        .sort((a, b) => time(a) - time(b)),
      past: tickets
        .filter((t) => time(t) < cutoff)
        .sort((a, b) => time(b) - time(a)),
    };
  }, [now, tickets]);

  const list = tab === "upcoming" ? upcoming : past;

  const tabs = [
    { id: "upcoming", label: "Upcoming", count: upcoming.length },
    { id: "past", label: "Past", count: past.length },
  ] as const;

  // Decorative concentric rings, coloured through `currentColor`.
  const Rings = ({ className = "" }: { className?: string }) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      className={`pointer-events-none absolute ${className}`}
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

  const loading = isLoading || (!userId && !isError && !data && !user);

  return (
    <section className="theme-color relative overflow-x-clip py-26 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />
      {/* Stub notches: .ticket-outline is the border layer, .ticket-face is inset by --b */}
      <style>{`
        .ticket-outline, .ticket-face { --r: 0.6rem; --b: 1px; --stub: 6rem; }
        .ticket-outline {
          -webkit-mask:
            radial-gradient(circle var(--r) at 0 calc(100% - var(--stub)), #0000 98%, #000),
            radial-gradient(circle var(--r) at 100% calc(100% - var(--stub)), #0000 98%, #000);
          -webkit-mask-composite: source-in;
          mask:
            radial-gradient(circle var(--r) at 0 calc(100% - var(--stub)), #0000 98%, #000),
            radial-gradient(circle var(--r) at 100% calc(100% - var(--stub)), #0000 98%, #000);
          mask-composite: intersect;
        }
        .ticket-face {
          --rb: calc(var(--r) + var(--b));
          -webkit-mask:
            radial-gradient(circle var(--rb) at calc(0px - var(--b)) calc(100% - var(--stub) + var(--b)), #0000 98%, #000),
            radial-gradient(circle var(--rb) at calc(100% + var(--b)) calc(100% - var(--stub) + var(--b)), #0000 98%, #000);
          -webkit-mask-composite: source-in;
          mask:
            radial-gradient(circle var(--rb) at calc(0px - var(--b)) calc(100% - var(--stub) + var(--b)), #0000 98%, #000),
            radial-gradient(circle var(--rb) at calc(100% + var(--b)) calc(100% - var(--stub) + var(--b)), #0000 98%, #000);
          mask-composite: intersect;
        }
        @media (min-width: 768px) {
          .ticket-outline, .ticket-face { --stub: 9rem; }
          .ticket-outline {
            -webkit-mask:
              radial-gradient(circle var(--r) at calc(100% - var(--stub)) 0, #0000 98%, #000),
              radial-gradient(circle var(--r) at calc(100% - var(--stub)) 100%, #0000 98%, #000);
            -webkit-mask-composite: source-in;
            mask:
              radial-gradient(circle var(--r) at calc(100% - var(--stub)) 0, #0000 98%, #000),
              radial-gradient(circle var(--r) at calc(100% - var(--stub)) 100%, #0000 98%, #000);
            mask-composite: intersect;
          }
          .ticket-face {
            -webkit-mask:
              radial-gradient(circle var(--rb) at calc(100% - var(--stub) + var(--b)) calc(0px - var(--b)), #0000 98%, #000),
              radial-gradient(circle var(--rb) at calc(100% - var(--stub) + var(--b)) calc(100% + var(--b)), #0000 98%, #000);
            -webkit-mask-composite: source-in;
            mask:
              radial-gradient(circle var(--rb) at calc(100% - var(--stub) + var(--b)) calc(0px - var(--b)), #0000 98%, #000),
              radial-gradient(circle var(--rb) at calc(100% - var(--stub) + var(--b)) calc(100% + var(--b)), #0000 98%, #000);
            mask-composite: intersect;
          }
        }
      `}</style>

      <div className="relative mx-auto w-full max-w-3xl px-3 sm:px-6">
        <Link
          href="/account-settings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-white"
        >
          <HiArrowLeft size={14} /> Back
        </Link>

        <div className="mt-3 flex items-center gap-3">
          <span className={`rounded-xl p-0.5 ${GRADIENT}`}>
            <span className="grid size-11 place-items-center rounded-[10px] bg-[#12131a] text-[#F0983E]">
              <HiTicket size={22} />
            </span>
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-white">Event Tickets</h1>
            <p className="text-xs text-white/50">View your event bookings</p>
          </div>
        </div>

        <div
          role="tablist"
          className="mt-5 inline-flex rounded-xl border border-white/10 bg-white/5 p-1"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                tab === t.id
                  ? `${GRADIENT} text-white`
                  : "text-white/60 hover:text-white"
              }`}
            >
              {t.label}
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {loading ? (
            <div className="grid place-items-center rounded-2xl border border-white/10 bg-white/5 py-16">
              <div
                role="status"
                aria-label="Loading tickets"
                className="size-9 animate-spin rounded-full border-2 border-white/20 border-t-[#F0983E]"
              />
              <p className="mt-3 text-sm text-white/55">
                Loading your tickets...
              </p>
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-6 py-12 text-center">
              <h2 className="font-bold text-white">Could not load tickets</h2>
              <p className="mt-1 text-sm text-white/50">
                Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className={`mt-5 inline-block cursor-pointer rounded-xl px-6 py-2.5 text-sm font-semibold text-white ${GRADIENT}`}
              >
                Try again
              </button>
            </div>
          ) : list.length > 0 ? (
            list.map((t) => (
              <TicketCard key={t.id} ticket={t} onDownload={onDownload} />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-6 py-12 text-center">
              <h2 className="font-bold text-white">
                {tab === "upcoming" ? "No upcoming tickets" : "No past tickets"}
              </h2>
              <p className="mt-1 text-sm text-white/50">
                {tab === "upcoming"
                  ? "Book an event and your tickets will show up here."
                  : "Tickets for events you've attended will show up here."}
              </p>
              {tab === "upcoming" && (
                <Link
                  href="/events"
                  className={`mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-semibold text-white ${GRADIENT}`}
                >
                  Browse events
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default EventTickets;
