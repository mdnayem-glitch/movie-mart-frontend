"use client";

import { useId, useMemo, useState } from "react";
import EventsCard, { type EventItem } from "@/app/components/EventsCard";
import { useGetEventsQuery, type IEvents } from "@/store/eventsApi"; // adjust path
import TopFilter, {
  initialFilters,
  type DateValue,
  type EventFilters,
  type PriceValue,
} from "./TopFilter";

const GRID = "grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-3 xl:grid-cols-7";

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

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

const GridSkeleton = () => (
  <div className={GRID} role="status" aria-label="Loading events">
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} className="animate-pulse motion-reduce:animate-none">
        <div className="aspect-2/3 w-full rounded-xl bg-white/10" />
        <div className="mt-2 h-3 w-3/4 rounded bg-white/10" />
        <div className="mt-1.5 h-2.5 w-1/2 rounded bg-white/5" />
      </div>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Empty state (modern vector illustration)                                  */
/* -------------------------------------------------------------------------- */

const EmptyIllustration = ({ error = false }: { error?: boolean }) => {
  // useId has ":" in it, which is not safe inside url(#...)
  const uid = useId().replace(/:/g, "");
  const grad = `g-${uid}`;
  const glow = `b-${uid}`;

  return (
    <svg
      viewBox="0 0 260 210"
      role="img"
      aria-label={error ? "Something went wrong" : "No events found"}
      className="mx-auto h-44 w-auto sm:h-52"
    >
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6B2D5C" />
          <stop offset="100%" stopColor="#F0983E" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F0983E" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#6B2D5C" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#6B2D5C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft glow behind everything */}
      <circle cx="130" cy="108" r="98" fill={`url(#${glow})`} />

      {/* floating sparkles */}
      <g fill={`url(#${grad})`}>
        <path d="M38 52 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" opacity="0.9" />
        <path d="M222 34 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" />
        <circle cx="26" cy="128" r="4" opacity="0.6" />
        <circle cx="236" cy="104" r="3" opacity="0.7" />
        <circle cx="64" cy="26" r="2.5" opacity="0.5" />
        <circle cx="206" cy="184" r="3.5" opacity="0.45" />
      </g>

      {/* ticket body (with side notches) */}
      <path
        d="M52 78 h126 a12 12 0 0 1 12 12 v14 a10 10 0 0 1 0 20 v14 a12 12 0 0 1 -12 12 h-126 a12 12 0 0 1 -12 -12 v-14 a10 10 0 0 1 0 -20 v-14 a12 12 0 0 1 12 -12z"
        fill="#1a1a26"
        stroke={`url(#${grad})`}
        strokeWidth="2.5"
      />

      {/* tear-off divider */}
      <line
        x1="146"
        y1="86"
        x2="146"
        y2="142"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="2"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />

      {/* mini calendar */}
      <rect
        x="56"
        y="94"
        width="42"
        height="40"
        rx="7"
        fill="#2a2a3a"
        stroke="#ffffff"
        strokeOpacity="0.15"
      />
      <path d="M56 101 a7 7 0 0 1 7 -7 h28 a7 7 0 0 1 7 7 v5 h-42z" fill={`url(#${grad})`} />
      <rect x="66" y="88" width="4" height="10" rx="2" fill="#ffffff" opacity="0.9" />
      <rect x="84" y="88" width="4" height="10" rx="2" fill="#ffffff" opacity="0.9" />
      <g fill="#ffffff" opacity="0.5">
        <circle cx="66" cy="116" r="2.2" />
        <circle cx="77" cy="116" r="2.2" />
        <circle cx="88" cy="116" r="2.2" />
        <circle cx="66" cy="126" r="2.2" />
        <circle cx="77" cy="126" r="2.2" />
      </g>
      <circle cx="88" cy="126" r="3" fill={`url(#${grad})`} />

      {/* text lines */}
      <rect x="106" y="102" width="30" height="5" rx="2.5" fill="#ffffff" opacity="0.28" />
      <rect x="106" y="114" width="22" height="5" rx="2.5" fill="#ffffff" opacity="0.16" />
      <rect x="106" y="126" width="26" height="5" rx="2.5" fill="#ffffff" opacity="0.16" />

      {/* star on the stub */}
      <path
        d="M168 100 l4.2 8.6 9.5 1.4 -6.9 6.7 1.6 9.4 -8.4 -4.5 -8.4 4.5 1.6 -9.4 -6.9 -6.7 9.5 -1.4z"
        fill={`url(#${grad})`}
      />

      {/* magnifying glass */}
      <g>
        <circle
          cx="184"
          cy="140"
          r="28"
          fill="#0f0f18"
          fillOpacity="0.75"
          stroke={`url(#${grad})`}
          strokeWidth="7"
        />
        <line
          x1="204"
          y1="161"
          x2="226"
          y2="184"
          stroke={`url(#${grad})`}
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* glass shine */}
        <path
          d="M168 128 a18 18 0 0 1 12 -9"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.5"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {error ? (
          <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round">
            <line x1="184" y1="126" x2="184" y2="142" />
            <circle cx="184" cy="152" r="0.5" />
          </g>
        ) : (
          <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.9">
            <line x1="175" y1="131" x2="193" y2="149" />
            <line x1="193" y1="131" x2="175" y2="149" />
          </g>
        )}
      </g>
    </svg>
  );
};

interface EmptyStateProps {
  title: string;
  text: string;
  error?: boolean;
  children?: React.ReactNode;
}

const EmptyState = ({
  title,
  text,
  error = false,
  children,
}: EmptyStateProps) => (
  <div className="flex flex-col items-center px-4 py-10 text-center md:py-16">
    <EmptyIllustration error={error} />
    <h3 className="mt-4 text-lg font-semibold text-white sm:text-xl">
      {title}
    </h3>
    <p
      className={`mt-1.5 max-w-md text-sm ${
        error ? "text-red-300/90" : "text-white/60"
      }`}
    >
      {text}
    </p>
    {children}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const day = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

/** [start, end) range for a date filter. */
const dateRange = (value: DateValue): [Date, Date] => {
  const today = day(new Date());
  switch (value) {
    case "today":
      return [today, addDays(today, 1)];
    case "tomorrow":
      return [addDays(today, 1), addDays(today, 2)];
    case "weekend": {
      const dow = today.getDay(); // 0 = Sunday
      const saturday = dow === 0 ? addDays(today, -1) : addDays(today, 6 - dow);
      return [saturday < today ? today : saturday, addDays(saturday, 2)];
    }
    case "week":
      return [today, addDays(today, 7)];
    case "month":
      return [today, new Date(today.getFullYear(), today.getMonth() + 1, 1)];
  }
};

/** Cheapest price across seat types, passes and the base ticket price. */
const minPrice = (e: IEvents) => {
  const prices = [
    ...(e.seatTypes ?? []).map((s) => s.price),
    ...(e.eventPasses ?? []).map((p) => p.price),
  ];
  return prices.length ? Math.min(...prices) : (e.ticketPrice ?? 0);
};

const inPriceRange = (price: number, range: PriceValue) => {
  switch (range) {
    case "free":
      return price === 0;
    case "under-500":
      return price < 500;
    case "500-1000":
      return price >= 500 && price <= 1000;
    case "1000-2000":
      return price > 1000 && price <= 2000;
    case "above-2000":
      return price > 2000;
  }
};

const time = (date: string) => new Date(date).getTime() || 0;

const sorters: Record<
  EventFilters["sort"],
  (a: IEvents, b: IEvents) => number
> = {
  popular: (a, b) => b.totalTicketsSold - a.totalTicketsSold,
  latest: (a, b) => time(b.createdAt) - time(a.createdAt),
  price: (a, b) => minPrice(a) - minPrice(b),
  az: (a, b) => a.title.localeCompare(b.title),
};

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort();

const filterEvents = (events: IEvents[], f: EventFilters) =>
  events
    .filter((e) => {
      if (f.languages.length && !f.languages.includes(e.eventLanguage)) {
        return false;
      }
      if (f.categories.length && !f.categories.includes(e.category)) {
        return false;
      }
      if (f.price && !inPriceRange(minPrice(e), f.price)) return false;
      if (f.date) {
        const [from, to] = dateRange(f.date);
        const start = day(new Date(e.startDate));
        const end = e.endDate ? day(new Date(e.endDate)) : start;
        if (!(start < to && end >= from)) return false;
      }
      return true;
    })
    .sort(sorters[f.sort]);

const toEventItem = (e: IEvents): EventItem => {
  const start = new Date(e.startDate);
  const price = minPrice(e);
  return {
    id: e._id,
    title: e.title,
    poster: e.posterImage || e.galleryImages?.[0] || "",
    date: Number.isNaN(start.getTime())
      ? ""
      : `${String(start.getDate()).padStart(2, "0")} ${MONTHS[start.getMonth()]}`,
    location: e.location?.city ?? "",
    sponsor: e.organizers?.[0]?.name ?? "",
    price: price === 0 ? "Free" : `₹${price}`,
    // First entry of eventCategories, e.g. ["Sponsor"] -> "Sponsor"
    eventCategories: e.eventCategories?.[0],
  };
};

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

const Events = () => {
  const [filters, setFilters] = useState<EventFilters>(initialFilters);
  const { data, isLoading, isError, refetch } = useGetEventsQuery();

  // Hide inactive, cancelled and finished events.
  const available = useMemo(
    () =>
      (data ?? []).filter(
        (e) =>
          e.isActive !== false &&
          e.status !== "cancelled" &&
          e.status !== "completed",
      ),
    [data],
  );

  const languages = useMemo(
    () => unique(available.map((e) => e.eventLanguage)),
    [available],
  );
  const categories = useMemo(
    () => unique(available.map((e) => e.category)),
    [available],
  );

  const items = useMemo(
    () => filterEvents(available, filters).map(toEventItem),
    [available, filters],
  );

  // Text for the empty state
  const empty = isError
    ? {
        title: "Something went wrong",
        text: "Could not load events. Please check your connection and try again.",
      }
    : available.length === 0
      ? {
          title: "No events available",
          text: "There are no upcoming events right now. Please check back soon.",
        }
      : {
          title: "No events match your filters",
          text: "Try changing or clearing the date, price, language or category filters.",
        };

  const showEmpty = isError || items.length === 0;

  return (
    <>
      <TopFilter
        languages={languages}
        categories={categories}
        onChange={setFilters}
      />

      <section className="theme-color py-2 md:py-1">
        <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-1 md:pb-14 md:pr-1 lg:pl-25">
          {isLoading ? (
            <GridSkeleton />
          ) : showEmpty ? (
            <EmptyState title={empty.title} text={empty.text} error={isError}>
              {isError && (
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-5 cursor-pointer rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Try again
                </button>
              )}
            </EmptyState>
          ) : (
            <div className={GRID}>
              {items.map((item) => (
                <EventsCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Events;