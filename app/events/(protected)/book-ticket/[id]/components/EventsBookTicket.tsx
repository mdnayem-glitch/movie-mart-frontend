"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import { useGetEventsByIdQuery, type IEvents } from "@/store/eventsApi"; // adjust path
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCalendarDays,
  HiCheck,
  HiChevronLeft,
  HiChevronRight,
  HiClock,
  HiPause,
  HiPlay,
  HiSpeakerWave,
  HiSpeakerXMark,
} from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface SponsorType {
  id: string;
  name: string;
  kind: "ticket" | "pass";
  price: number; // rupees, per sponsor
  totalSeats: number;
  availableSeats: number;
  maxPerPerson?: number;
}

/** file = mp4/webm, hls = .m3u8 stream, youtube = embed (url holds the id). */
export interface VideoSource {
  kind: "file" | "hls" | "youtube";
  url: string;
}

export interface BookingEvent {
  id: string;
  title: string;
  video: VideoSource;
  videoPoster?: string;
  backHref?: string;
  /** Days the event runs, as "YYYY-MM-DD". */
  dates: string[];
  timeText?: string;
  location?: string;
  tags: string[];
  sponsorTypes: SponsorType[];
  participationTypes: string[];
  maxPerPerson: number;
  closedReason?: string;
}

export interface BookingOrder {
  eventId: string;
  date: string; // "YYYY-MM-DD" for single day, "all" for an event pass
  sponsors: number;
  sponsorTypeId: string;
  bookingType: "ticket" | "pass";
  participationType: string;
  total: number;
}

type Mode = "day" | "pass";

const MODES: { id: Mode; kind: SponsorType["kind"]; label: string }[] = [
  { id: "day", kind: "ticket", label: "Single Day Ticket" },
  { id: "pass", kind: "pass", label: "Event Pass" },
];

/* -------------------------------------------------------------------------- */
/*  Constants + helpers                                                       */
/* -------------------------------------------------------------------------- */

const DEFAULT_VIDEO = "/img/events/1.mp4";
const DEFAULT_POSTER = "/img/events/banner-frame.jpg";
const DEFAULT_PARTICIPATION = ["Individual", "Company / Brand", "Group"];
const UI_MAX = 10;
const MAX_EVENT_DAYS = 366;
const HLS_SCRIPT = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
const CHECKOUT_PATH = "/events/book-ticket/checkout";

const ASSET_BASE = (
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

/** Makes a backend file path loadable. Empty for blank or blob: values. */
const resolveAsset = (url?: string) => {
  if (!url) return "";
  const raw = url.trim().replace(/\\/g, "/");
  if (!raw || raw.startsWith("blob:")) return "";
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${ASSET_BASE}/${raw.replace(/^\/+/, "")}`;
};

/** Works out how to play the event's background video. */
const toVideoSource = (e: IEvents): VideoSource => {
  const raw = e.videoUrl?.trim();

  if (raw) {
    const yt = raw.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
    );
    if (yt) return { kind: "youtube", url: yt[1] };

    const url = resolveAsset(raw);
    if (url) {
      return { kind: /\.m3u8(\?|#|$)/i.test(url) ? "hls" : "file", url };
    }
  }

  if (e.cloudflareVideoUid) {
    return {
      kind: "hls",
      url: `https://videodelivery.net/${e.cloudflareVideoUid}/manifest/video.m3u8`,
    };
  }

  return { kind: "file", url: DEFAULT_VIDEO };
};

/** Accepts ["A","B"], "A, B" or [{ name: "A" }] and returns clean labels. */
const toLabels = (value: unknown): string[] => {
  const list: unknown[] = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const labels = list
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "name" in item) {
        return String((item as { name: unknown }).name ?? "");
      }
      return "";
    })
    .map((s) => s.trim())
    .filter(Boolean);

  return [...new Set(labels)];
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

const parseIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
};

const formatDate = (iso: string) => {
  const { y, m, d } = parseIso(iso);
  return `${d} ${MONTHS[m].slice(0, 3)} ${y}`;
};

/** "24 Dec 2026", "24 – 26 Dec 2026" or "30 Dec 2026 – 2 Jan 2027" */
const formatRange = (dates: string[]) => {
  const sorted = [...dates].sort();
  const a = parseIso(sorted[0]);
  const b = parseIso(sorted[sorted.length - 1]);
  if (sorted.length === 1 || (a.y === b.y && a.m === b.m && a.d === b.d))
    return formatDate(sorted[0]);
  if (a.y === b.y && a.m === b.m)
    return `${a.d} – ${b.d} ${MONTHS[a.m].slice(0, 3)} ${a.y}`;
  return `${formatDate(sorted[0])} – ${formatDate(sorted[sorted.length - 1])}`;
};

/** Indian digit grouping: 1234567 -> ₹12,34,567 */
const inr = (n: number) => {
  const s = Math.round(n).toString();
  if (s.length <= 3) return `₹${s}`;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `₹${rest},${last3}`;
};

/** "19:00" -> "7:00 PM". Other text is returned as is. */
const fmtTime = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return t ?? "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

/** "2026-12-24T00:00:00.000Z" -> "2026-12-24" (empty if not a date) */
const toDay = (value?: string) => {
  const day = value?.slice(0, 10) ?? "";
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : "";
};

/** Every day from start to end, inclusive, as "YYYY-MM-DD". */
const dayRange = (startIso: string, endIso: string) => {
  const days: string[] = [];
  const cur = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  while (cur <= end && days.length < MAX_EVENT_DAYS) {
    days.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
};

const todayIso = () => {
  const n = new Date();
  return toIso(n.getFullYear(), n.getMonth(), n.getDate());
};

/** Turns the API event into what the booking form needs. */
const toBookingEvent = (e: IEvents): BookingEvent => {
  const start = toDay(e.startDate);
  const rawEnd = toDay(e.endDate) || start;
  const end = rawEnd < start ? start : rawEnd;
  const dates = start ? dayRange(start, end) : [];

  const status = e.status?.toLowerCase();
  let closedReason: string | undefined;
  if (!e.isActive || status === "cancelled") {
    closedReason = "Booking is not available for this event.";
  } else if (status === "completed" || (end && end < todayIso())) {
    closedReason = "This event has already taken place.";
  }

  const seatTypes: SponsorType[] = (e.seatTypes ?? []).map((s) => ({
    id: s.name,
    name: s.name,
    kind: "ticket",
    price: s.price,
    totalSeats: s.totalSeats,
    availableSeats: s.availableSeats,
  }));

  const passes: SponsorType[] = (e.eventPasses ?? []).map((p) => ({
    id: `pass:${p.name}`,
    name: `${p.name} pass`,
    kind: "pass",
    price: p.price,
    totalSeats: p.totalPasses,
    availableSeats: p.availablePasses,
    maxPerPerson: p.maxPassesPerPerson,
  }));

  // Read through a cast so this compiles even before the fields are typed.
  const extra = e as unknown as {
    participationTypes?: unknown;
    tags?: unknown;
    eventCategories?: unknown;
    location?: unknown;
    venue?: unknown;
    city?: unknown;
  };

  const participation = toLabels(extra.participationTypes);
  const tags = [
    ...new Set([...toLabels(extra.tags), ...toLabels(extra.eventCategories)]),
  ];
  const location = [extra.location, extra.venue, extra.city].find(
    (v): v is string => typeof v === "string" && v.trim() !== "",
  );

  return {
    id: e._id,
    title: e.title,
    video: toVideoSource(e),
    videoPoster: resolveAsset(e.posterImage) || DEFAULT_POSTER,
    backHref: "/events",
    dates,
    timeText: [fmtTime(e.startTime), fmtTime(e.endTime)]
      .filter(Boolean)
      .join(" - "),
    location: location?.trim(),
    tags,
    sponsorTypes: [...seatTypes, ...passes],
    participationTypes: participation.length
      ? participation
      : DEFAULT_PARTICIPATION,
    maxPerPerson:
      e.maxTicketsPerPerson > 0
        ? Math.min(e.maxTicketsPerPerson, UI_MAX)
        : UI_MAX,
    closedReason,
  };
};

/* -------------------------------------------------------------------------- */
/*  Background video (file / HLS)                                             */
/* -------------------------------------------------------------------------- */

interface HlsInstance {
  loadSource: (url: string) => void;
  attachMedia: (video: HTMLVideoElement) => void;
  on: (
    event: string,
    cb: (event: string, data: { fatal?: boolean }) => void,
  ) => void;
  destroy: () => void;
}

interface HlsStatic {
  new (): HlsInstance;
  isSupported: () => boolean;
  Events: { MANIFEST_PARSED: string; ERROR: string };
}

let hlsLoader: Promise<HlsStatic> | null = null;

/** Loads hls.js once, only when a stream needs it. */
const loadHls = (): Promise<HlsStatic> => {
  const existing = (window as unknown as { Hls?: HlsStatic }).Hls;
  if (existing) return Promise.resolve(existing);

  hlsLoader ??= new Promise<HlsStatic>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = HLS_SCRIPT;
    script.async = true;
    script.onload = () => {
      const Hls = (window as unknown as { Hls?: HlsStatic }).Hls;
      if (Hls) resolve(Hls);
      else reject(new Error("hls.js did not load"));
    };
    script.onerror = () => reject(new Error("hls.js failed to load"));
    document.head.appendChild(script);
  });

  hlsLoader.catch(() => {
    hlsLoader = null; // allow a retry next time
  });
  return hlsLoader;
};

/** Attaches the source, forces muted autoplay, reports ready / blocked / failed. */
const useBackgroundVideo = (
  ref: RefObject<HTMLVideoElement | null>,
  source: VideoSource,
  setters: {
    setReady: Dispatch<SetStateAction<boolean>>;
    setFailed: Dispatch<SetStateAction<boolean>>;
    setPlaying: Dispatch<SetStateAction<boolean>>;
  },
) => {
  const { setReady, setFailed, setPlaying } = setters;

  useEffect(() => {
    const v = ref.current;
    if (!v || source.kind === "youtube") return;

    let hls: HlsInstance | null = null;
    let cancelled = false;

    v.muted = true;
    v.defaultMuted = true;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const start = () => {
      if (cancelled) return;
      if (reduceMotion) {
        setPlaying(false); // poster only
        return;
      }
      v.play().catch(() => setPlaying(false)); // autoplay blocked
    };

    if (v.readyState >= 3) setReady(true); // cached before hydration

    if (source.kind === "hls") {
      if (v.canPlayType("application/vnd.apple.mpegurl")) {
        v.src = source.url; // Safari plays HLS natively
        start();
      } else {
        loadHls()
          .then((Hls) => {
            if (cancelled) return;
            if (!Hls.isSupported()) {
              setFailed(true);
              return;
            }
            hls = new Hls();
            hls.loadSource(source.url);
            hls.attachMedia(v);
            hls.on(Hls.Events.MANIFEST_PARSED, start);
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal) setFailed(true);
            });
          })
          .catch(() => {
            if (!cancelled) setFailed(true);
          });
      }
    } else {
      start();
    }

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [ref, source.kind, source.url, setReady, setFailed, setPlaying]);
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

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

const TagChips = ({ tags }: { tags: string[] }) => {
  if (tags.length === 0) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Event tags">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded-full border border-white/20 bg-black/50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white/85 backdrop-blur-sm"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
};

const Step = ({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) => (
  <div>
    <div className="mb-3 flex items-center gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-xs font-bold text-white">
        {n}
      </span>
      <h2 className="text-sm font-bold text-white md:text-base">{title}</h2>
      {hint && <span className="text-xs text-white/40">{hint}</span>}
    </div>
    {children}
  </div>
);

const ControlBtn = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="grid size-10 cursor-pointer place-items-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:border-[#F0983E]/70 hover:bg-linear-to-r hover:from-[#6B2D5C] hover:to-[#F0983E] md:size-11"
  >
    {children}
  </button>
);

const BackLink = ({ children }: { children: ReactNode }) => (
  <Link
    href="/events"
    className="inline-block rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-4 py-2 text-sm font-semibold text-white"
  >
    {children}
  </Link>
);

/** Full-section wrapper used by the loading / error states. */
const Shell = ({ children }: { children: ReactNode }) => (
  <section className="relative grid min-h-[70vh] place-items-center overflow-x-clip bg-[#0b0b10] px-4 py-26">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
    />
    <div className="relative z-10 w-full max-w-md text-center">{children}</div>
  </section>
);

/** Shimmer placeholder shown while the background video loads. */
const VideoSkeleton = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 overflow-hidden bg-[#1a1b24]"
  >
    <div className="absolute inset-0 animate-pulse bg-linear-to-br from-[#6B2D5C]/30 via-[#1a1b24] to-[#F0983E]/20" />
    <div className="absolute inset-0 grid place-items-center">
      <div className="size-12 animate-spin rounded-full border-2 border-white/15 border-t-[#F0983E]" />
    </div>
  </div>
);

/** Month calendar where only the event's days can be chosen. */
const EventCalendar = ({
  dates,
  value,
  onChange,
}: {
  dates: string[];
  value: string;
  onChange: (iso: string) => void;
}) => {
  const sorted = [...dates].sort();
  const first = parseIso(sorted[0]);
  const last = parseIso(sorted[sorted.length - 1]);
  const allowed = new Set(sorted);

  const [view, setView] = useState({ y: first.y, m: first.m });

  const firstIndex = first.y * 12 + first.m;
  const lastIndex = last.y * 12 + last.m;
  const viewIndex = view.y * 12 + view.m;

  const shift = (delta: number) => {
    const idx = viewIndex + delta;
    setView({ y: Math.floor(idx / 12), m: idx % 12 });
  };

  const startWeekday = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(startWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={viewIndex <= firstIndex}
          aria-label="Previous month"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-white/80 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <HiChevronLeft size={18} />
        </button>
        <p className="text-sm font-bold text-white">
          {MONTHS[view.m]} {view.y}
        </p>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={viewIndex >= lastIndex}
          aria-label="Next month"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-white/80 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <HiChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span
            key={w}
            className="pb-1 text-[11px] font-semibold text-white/40"
          >
            {w}
          </span>
        ))}

        {cells.map((day, i) => {
          if (day === null) return <span key={`e${i}`} />;
          const iso = toIso(view.y, view.m, day);
          const enabled = allowed.has(iso);
          const selected = value === iso;

          return (
            <button
              key={iso}
              type="button"
              disabled={!enabled}
              onClick={() => onChange(iso)}
              aria-pressed={selected}
              aria-label={formatDate(iso)}
              className={`aspect-square rounded-xl text-sm font-semibold transition ${
                selected
                  ? "bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-white shadow-[0_6px_18px_rgba(240,152,62,0.35)]"
                  : enabled
                    ? "cursor-pointer bg-white/10 text-white hover:bg-[#F0983E]/25"
                    : "cursor-not-allowed text-white/20"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Booking form (receives a ready event)                                     */
/* -------------------------------------------------------------------------- */

const BookingForm = ({
  event,
  onCheckout,
}: {
  event: BookingEvent;
  onCheckout?: (order: BookingOrder) => Promise<void> | void;
}) => {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true); // autoplay needs muted
  const [videoReady, setVideoReady] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const [mode, setMode] = useState<Mode>(
    event.sponsorTypes.some((t) => t.kind === "ticket") ? "day" : "pass",
  );
  const [sponsors, setSponsors] = useState(1);
  const [date, setDate] = useState(
    event.dates.length === 1 ? event.dates[0] : "",
  );
  const [typeId, setTypeId] = useState("");
  const participationOptions = event.tags.length
    ? event.tags
    : event.participationTypes;
  const [participation, setParticipation] = useState(
    participationOptions.length === 1 ? participationOptions[0] : "",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const limit = event.maxPerPerson;
  const closed = Boolean(event.closedReason);
  const isYoutube = event.video.kind === "youtube";
  const isDay = mode === "day";

  useBackgroundVideo(videoRef, event.video, {
    setReady: setVideoReady,
    setFailed: setVideoFailed,
    setPlaying,
  });

  const showSkeleton = !videoReady && playing && !videoFailed;
  const showVideo = (videoReady || !playing) && !videoFailed;

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setPlaying(false));
    else v.pause();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const qtyLimitFor = (t?: SponsorType) =>
    Math.min(limit, t?.maxPerPerson ?? limit, t?.availableSeats ?? limit);

  // Only the types for the chosen toggle are shown.
  const kind = isDay ? "ticket" : "pass";
  const visibleTypes = event.sponsorTypes.filter((t) => t.kind === kind);
  const selectedType = visibleTypes.find((t) => t.id === typeId);
  const maxQty = qtyLimitFor(selectedType);
  const total = selectedType ? selectedType.price * sponsors : 0;
  const dateText = isDay && date ? formatDate(date) : formatRange(event.dates);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setTypeId("");
    setSponsors(1);
  };

  const chooseType = (t: SponsorType) => {
    if (t.availableSeats <= 0) return;
    setTypeId(t.id);
    setSponsors((q) => Math.max(1, Math.min(q, qtyLimitFor(t))));
  };

  const missing = [
    isDay && !date && "a day",
    !typeId && (isDay ? "a ticket type" : "a pass type"),
    !participation && "a participation type",
  ].filter(Boolean) as string[];
  const ready = missing.length === 0 && !closed;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !selectedType) return;

    const order: BookingOrder = {
      eventId: event.id,
      date: isDay ? date : "all",
      sponsors,
      sponsorTypeId: selectedType.id,
      bookingType: selectedType.kind,
      participationType: participation,
      total,
    };

    setLoading(true);
    setError("");
    try {
      if (onCheckout) {
        await onCheckout(order);
      } else {
        // Only the user's selection travels in the URL. The checkout page
        // loads the event again and takes price, name and image from the API.
        const q = new URLSearchParams({
          eventId: event.id,
          bookingType: selectedType.kind,
          date: order.date,
          ticketType: selectedType.name,
          quantity: String(sponsors),
          participation,
        });
        router.push(`${CHECKOUT_PATH}?${q.toString()}`);
      }
    } catch {
      setError("Could not start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative overflow-x-clip bg-[#0b0b10] py-26 md:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-3 sm:px-6">
        <form
          onSubmit={submit}
          className="overflow-hidden rounded-3xl border border-white/10 bg-[#12131a]/80 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl"
        >
          {/* Top: event video with mute / play, event name and date */}
          <div className="relative h-52 w-full overflow-hidden bg-[#0b0b10] sm:h-64 md:h-80">
            {videoFailed && event.videoPoster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.videoPoster}
                alt=""
                className="absolute inset-0 size-full object-cover"
              />
            )}

            {!videoFailed && isYoutube && (
              <iframe
                title={`${event.title} video`}
                src={`https://www.youtube-nocookie.com/embed/${event.video.url}?autoplay=1&mute=1&loop=1&playlist=${event.video.url}&controls=0&playsinline=1&modestbranding=1&rel=0`}
                allow="autoplay; encrypted-media; picture-in-picture"
                tabIndex={-1}
                onLoad={() => setVideoReady(true)}
                onError={() => setVideoFailed(true)}
                className={`pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-700 ${
                  showVideo ? "opacity-100" : "opacity-0"
                }`}
              />
            )}

            {!videoFailed && !isYoutube && (
              <video
                ref={videoRef}
                src={event.video.kind === "file" ? event.video.url : undefined}
                poster={event.videoPoster}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onLoadedData={() => setVideoReady(true)}
                onCanPlay={() => {
                  setVideoReady(true);
                  setBuffering(false);
                }}
                onWaiting={() => setBuffering(true)}
                onPlaying={() => {
                  setVideoReady(true);
                  setBuffering(false);
                  setPlaying(true);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onError={() => setVideoFailed(true)}
                className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${
                  showVideo ? "opacity-100" : "opacity-0"
                }`}
              />
            )}

            {showSkeleton && <VideoSkeleton />}

            {videoReady && buffering && playing && (
              <div
                role="status"
                aria-label="Buffering video"
                className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-black/50 backdrop-blur-sm"
              >
                <div className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-[#F0983E]" />
              </div>
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-[#12131a] via-[#12131a]/35 to-black/30"
            />

            <Link
              href={event.backHref ?? "/events"}
              className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white/85 backdrop-blur-sm transition hover:text-white"
            >
              <HiArrowLeft size={14} /> Back
            </Link>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-6 pb-4 md:px-8 md:pb-5">
              <div className="min-w-0">
                <TagChips tags={event.tags} />
                <h1 className="text-2xl font-extrabold leading-tight text-white md:text-4xl">
                  {event.title}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-white/80 md:text-base">
                  <span className="flex items-center gap-1.5">
                    <HiCalendarDays size={18} className="text-[#F0983E]" />
                    {formatRange(event.dates)}
                  </span>
                  {event.timeText && (
                    <span className="flex items-center gap-1.5">
                      <HiClock size={18} className="text-[#F0983E]" />
                      {event.timeText}
                    </span>
                  )}
                </p>
              </div>

              {!videoFailed && !isYoutube && (
                <div className="flex shrink-0 gap-2">
                  <ControlBtn
                    label={playing ? "Pause video" : "Play video"}
                    onClick={togglePlay}
                  >
                    {playing ? <HiPause size={20} /> : <HiPlay size={20} />}
                  </ControlBtn>
                  <ControlBtn
                    label={muted ? "Unmute video" : "Mute video"}
                    onClick={toggleMute}
                  >
                    {muted ? (
                      <HiSpeakerXMark size={20} />
                    ) : (
                      <HiSpeakerWave size={20} />
                    )}
                  </ControlBtn>
                </div>
              )}
            </div>
          </div>

          <div className="border-y border-white/10 bg-linear-to-br from-[#6B2D5C]/35 via-transparent to-[#F0983E]/10 px-6 py-4 md:px-8">
            <h2 className="text-base font-bold text-white md:text-lg">
              Book sponsorship
            </h2>
            <p className="mt-0.5 text-sm text-white/60">
              Choose a single day or a pass for the whole event.
            </p>
          </div>

          <div className="space-y-8 p-6 md:p-8">
            {closed && (
              <p
                role="alert"
                className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300"
              >
                {event.closedReason}
              </p>
            )}

            {/* Toggle: Single Day Ticket / Event Pass */}
            <div>
              <div
                role="tablist"
                aria-label="Booking type"
                className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1"
              >
                {MODES.map((m) => {
                  const count = event.sponsorTypes.filter(
                    (t) => t.kind === m.kind,
                  ).length;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={count === 0}
                      onClick={() => switchMode(m.id)}
                      className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                        active
                          ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white shadow-[0_6px_18px_rgba(240,152,62,0.3)]"
                          : count === 0
                            ? "cursor-not-allowed text-white/25"
                            : "cursor-pointer text-white/70 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-white/50">
                {isDay
                  ? "Entry for one day. Pick the day below."
                  : `One pass, valid on all days: ${formatRange(event.dates)}.`}
              </p>
            </div>

            {/* 1. How many sponsors */}
            <Step n={1} title="How many sponsors?" hint={`1 to ${limit}`}>
              <div
                role="radiogroup"
                aria-label="Number of sponsors"
                className="grid grid-cols-5 gap-2 sm:grid-cols-10"
              >
                {Array.from({ length: limit }, (_, i) => i + 1).map((n) => {
                  const disabled = n > maxQty;
                  const active = sponsors === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabled}
                      onClick={() => setSponsors(n)}
                      className={`aspect-square rounded-xl text-sm font-bold transition ${
                        active
                          ? "bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-white"
                          : disabled
                            ? "cursor-not-allowed border border-white/5 text-white/20"
                            : "cursor-pointer border border-white/10 bg-white/5 text-white hover:border-[#F0983E]/60"
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
              {selectedType && maxQty < limit && (
                <p className="mt-2 text-xs capitalize text-[#F0983E]">
                  You can book up to {maxQty} for {selectedType.name}.
                </p>
              )}
            </Step>

            {/* 2. Day (single day only) */}
            {isDay && (
              <Step n={2} title="Which day are you attending?">
                <EventCalendar
                  dates={event.dates}
                  value={date}
                  onChange={setDate}
                />
                <p className="mt-2 text-xs text-white/50">
                  {date
                    ? `Selected: ${formatDate(date)}`
                    : "Pick one of the highlighted event days."}
                </p>
              </Step>
            )}

            {/* 3. Ticket / pass type */}
            <Step
              n={isDay ? 3 : 2}
              title={isDay ? "Select ticket type" : "Select pass type"}
            >
              <div
                role="radiogroup"
                aria-label={isDay ? "Ticket type" : "Pass type"}
                className="grid gap-3 sm:grid-cols-3"
              >
                {visibleTypes.map((t) => {
                  const soldOut = t.availableSeats <= 0;
                  const active = typeId === t.id;
                  const low =
                    !soldOut && t.availableSeats <= t.totalSeats * 0.2;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={soldOut}
                      onClick={() => chooseType(t)}
                      className={`relative rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-[#F0983E] bg-[#F0983E]/10 shadow-[0_8px_30px_rgba(240,152,62,0.2)]"
                          : soldOut
                            ? "cursor-not-allowed border-white/5 bg-white/3 opacity-50"
                            : "cursor-pointer border-white/10 bg-white/5 hover:border-[#F0983E]/50"
                      }`}
                    >
                      {active && (
                        <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white">
                          <HiCheck size={12} />
                        </span>
                      )}
                      <p className="text-sm font-bold capitalize text-white">
                        {t.name}
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-white">
                        {t.price === 0 ? "Free" : inr(t.price)}
                      </p>
                      <dl className="mt-3 space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/50">Total seats</dt>
                          <dd className="font-semibold text-white/85">
                            {t.totalSeats}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/50">Available</dt>
                          <dd
                            className={`font-semibold ${
                              soldOut
                                ? "text-red-300"
                                : low
                                  ? "text-[#F0983E]"
                                  : "text-white/85"
                            }`}
                          >
                            {soldOut ? "Sold out" : t.availableSeats}
                          </dd>
                        </div>
                      </dl>
                    </button>
                  );
                })}
              </div>
              {visibleTypes.length === 0 && (
                <p className="text-xs text-white/50">
                  {isDay ? "No tickets" : "No passes"} are available for this
                  event yet.
                </p>
              )}
            </Step>

            {/* 4. Participation type */}
            <Step n={isDay ? 4 : 3} title="Participation type">
              <div
                role="radiogroup"
                aria-label="Participation type"
                className="flex flex-wrap gap-2"
              >
                {participationOptions.map((p) => {
                  const active = participation === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setParticipation(p)}
                      className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                        active
                          ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
                          : "border border-white/10 bg-white/5 text-white/80 hover:border-[#F0983E]/50 hover:text-white"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </Step>

            {/* Price summary */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-bold text-white md:text-base">
                Price summary
              </h2>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">Booking</dt>
                  <dd className="font-semibold text-white">
                    {isDay ? "Single day" : "Event pass"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">{isDay ? "Day" : "Valid"}</dt>
                  <dd className="text-right font-semibold text-white">
                    {isDay && !date ? "—" : dateText}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">
                    {isDay ? "Ticket type" : "Pass type"}
                  </dt>
                  <dd className="font-semibold capitalize text-white">
                    {selectedType ? selectedType.name : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">Participation</dt>
                  <dd className="font-semibold capitalize text-white">
                    {participation || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">
                    {selectedType
                      ? `${inr(selectedType.price)} × ${sponsors}`
                      : `Sponsors × ${sponsors}`}
                  </dt>
                  <dd className="font-semibold text-white">
                    {selectedType ? inr(total) : "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-4">
                <span className="text-sm font-semibold text-white/70">
                  Total
                </span>
                <span className="bg-linear-to-r from-[#F0983E] to-[#ffd08a] bg-clip-text text-3xl font-extrabold text-transparent">
                  {selectedType ? inr(total) : "₹0"}
                </span>
              </div>
            </div>

            {/* Checkout */}
            <div className="space-y-3">
              {error && (
                <p role="alert" className="text-xs text-red-400">
                  {error}
                </p>
              )}
              {!ready && !closed && (
                <p className="text-xs text-white/50">
                  Select {missing.join(", ")} to continue.
                </p>
              )}
              <ThemeBtn
                text={loading ? "Please wait..." : "Checkout"}
                type="submit"
                disabled={!ready || loading}
                icon={<HiArrowRight className="h-3.5 w-3.5" />}
                className="w-full min-w-0! cursor-pointer rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p className="text-center text-xs text-white/50">
                Secure payment via Razorpay
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Page: reads the id from the URL and loads that event                      */
/* -------------------------------------------------------------------------- */

interface EventsBookTicketProps {
  onCheckout?: (order: BookingOrder) => Promise<void> | void;
}

const EventsBookTicket = ({ onCheckout }: EventsBookTicketProps) => {
  const params = useParams<Record<string, string | string[] | undefined>>();
  const raw = params?.id ?? Object.values(params ?? {})[0];
  const id = Array.isArray(raw) ? raw[0] : raw;

  const {
    data: eventData,
    isLoading,
    isError,
    refetch,
  } = useGetEventsByIdQuery(id as string, { skip: !id });

  if (!id || isError || (!isLoading && !eventData)) {
    return (
      <Shell>
        <h1 className="text-xl font-bold text-white">Event not found</h1>
        <p className="mt-2 text-sm text-white/60">
          We could not load this event. It may have been removed.
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {id && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="cursor-pointer rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Try again
            </button>
          )}
          <BackLink>Back to events</BackLink>
        </div>
      </Shell>
    );
  }

  if (isLoading || !eventData) {
    return (
      <Shell>
        <div
          role="status"
          aria-label="Loading event"
          className="mx-auto size-10 animate-spin rounded-full border-2 border-white/20 border-t-[#F0983E]"
        />
        <p className="mt-4 text-sm text-white/60">Loading event...</p>
      </Shell>
    );
  }

  const event = toBookingEvent(eventData);

  if (event.dates.length === 0) {
    return (
      <Shell>
        <h1 className="text-xl font-bold text-white">{event.title}</h1>
        <p className="mb-5 mt-2 text-sm text-white/60">
          This event has no valid date yet, so booking is not available.
        </p>
        <BackLink>Back to events</BackLink>
      </Shell>
    );
  }

  // key resets the form (and the video) if the user opens a different event
  return <BookingForm key={event.id} event={event} onCheckout={onCheckout} />;
};

export default EventsBookTicket;
