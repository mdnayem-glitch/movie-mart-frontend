"use client";

import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import { useGetEventsByIdQuery } from "@/store/eventsApi"; // adjust path
import {
  useAddToWatchlistMutation,
  useCheckWatchlistQuery,
  useRemoveFromWatchlistMutation,
} from "@/store/watchListApi";
import { useParams } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import {
  HiArrowTopRightOnSquare,
  HiCalendarDays,
  HiCheck,
  HiClock,
  HiEnvelope,
  HiLanguage,
  HiMapPin,
  HiMusicalNote,
  HiPhone,
  HiPlus,
  HiShare,
  HiTicket,
  HiUser,
  HiUsers,
} from "react-icons/hi2";

interface Person {
  name: string;
  role?: string;
  bio?: string;
  image?: string;
}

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

/**
 * Base url where uploaded files are served from (your backend origin).
 * e.g. NEXT_PUBLIC_IMAGE_BASE_URL=http://localhost:5000
 */
const IMG_BASE = (
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const price = (n: number) => (n === 0 ? "Free" : inr(n));

/**
 * Turns whatever the backend saved into a loadable url.
 * - ignores empty values and temporary blob: previews
 * - fixes Windows backslashes ("uploads\\a.jpg")
 * - keeps absolute http(s) / data urls as they are
 * - prefixes relative paths with the backend base url
 */
const resolveImg = (url?: string) => {
  if (!url) return "";
  const raw = url.trim().replace(/\\/g, "/");
  if (!raw || raw.startsWith("blob:")) return "";
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${IMG_BASE}/${raw.replace(/^\/+/, "")}`;
};

const fmtDate = (iso?: string) => {
  const d = new Date(iso ?? "");
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** "19:00" -> "7:00 PM". Other text is returned as is. */
const fmtTime = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return t ?? "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-5 text-xl font-bold tracking-tight text-white md:text-2xl">
    {children}
  </h2>
);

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

const Chip = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold capitalize text-white/90 ring-1 ring-white/10">
    {children}
  </span>
);

const Fact = ({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) => (
  <div className="rounded-2xl bg-white/4 p-4 ring-1 ring-white/10">
    <p className="flex items-center gap-1.5 text-xs text-white/50">
      <span className="text-[#F0983E]">{icon}</span>
      {label}
    </p>
    <p className="mt-1 text-sm font-bold capitalize text-white md:text-base">
      {value}
    </p>
  </div>
);

/**
 * Plain <img> that fills its (relative) parent.
 * Avoids next/image src parsing errors and hotlink/referrer blocks.
 */
const SafeImg = ({
  src,
  alt,
  className = "",
  onFail,
}: {
  src: string;
  alt: string;
  className?: string;
  onFail?: () => void;
}) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={src}
    alt={alt}
    loading="lazy"
    decoding="async"
    referrerPolicy="no-referrer"
    onError={onFail}
    className={`absolute inset-0 size-full object-cover ${className}`}
  />
);

/** Round photo with gradient ring; person icon if there is no photo. */
const Avatar = ({ person, size }: { person: Person; size: number }) => {
  const [failed, setFailed] = useState(false);
  const src = resolveImg(person.image);

  return (
    <span
      className="inline-flex shrink-0 rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] p-0.5"
      style={{ width: size, height: size }}
    >
      <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-[#1a1b24]">
        {src && !failed ? (
          <SafeImg src={src} alt={person.name} onFail={() => setFailed(true)} />
        ) : (
          <HiUser
            aria-label={`${person.name} (no photo)`}
            size={size * 0.55}
            className="mt-[12%] text-white/45"
          />
        )}
      </span>
    </span>
  );
};

/** Tall portrait card for performers. */
const PortraitCard = ({ person }: { person: Person }) => {
  const [failed, setFailed] = useState(false);
  const src = resolveImg(person.image);

  return (
    <li className="group relative aspect-3/4 w-40 shrink-0 snap-start overflow-hidden rounded-3xl bg-[#1a1b24] md:w-48">
      {src && !failed ? (
        <SafeImg
          src={src}
          alt={person.name}
          className="transition-transform duration-500 group-hover:scale-105"
          onFail={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-linear-to-br from-[#6B2D5C]/50 via-[#1a1b24] to-[#F0983E]/25">
          <HiUser
            aria-label={`${person.name} (no photo)`}
            className="mt-6 size-20 text-white/30"
          />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/60 to-transparent px-3 pb-3 pt-10">
        <p className="line-clamp-1 text-sm font-bold text-white">
          {person.name}
        </p>
        {person.role && (
          <p className="text-xs capitalize text-[#F0983E]">{person.role}</p>
        )}
        {person.bio && (
          <p className="mt-1 line-clamp-2 text-[11px] text-white/60">
            {person.bio}
          </p>
        )}
      </div>
    </li>
  );
};

/** Circular progress ring for seat availability. */
const SeatRing = ({ percent }: { percent: number }) => {
  const id = useId();
  const r = 42;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6B2D5C" />
            <stop offset="100%" stopColor="#F0983E" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * percent) / 100}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-xl font-extrabold leading-none text-white">
            {percent}%
          </p>
          <p className="mt-1 text-[10px] text-white/50">available</p>
        </div>
      </div>
    </div>
  );
};

/** One ticket tier (seat type or pass) with an availability bar. */
const TierCard = ({
  name,
  amount,
  available,
  total,
  notes = [],
  description,
}: {
  name: string;
  amount: number;
  available: number;
  total: number;
  notes?: string[];
  description?: string;
}) => {
  const percent =
    total > 0 ? Math.round((Math.min(available, total) / total) * 100) : 0;

  return (
    <li className="rounded-2xl bg-white/4 p-5 ring-1 ring-white/10">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-bold capitalize text-white">{name}</p>
        <p className="text-xl font-extrabold text-[#F0983E]">{price(amount)}</p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-white/50">
        {available === 0 ? "Sold out" : `${available} of ${total} available`}
      </p>

      {notes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {notes.map((n) => (
            <Chip key={n}>{n}</Chip>
          ))}
        </div>
      )}
      {description && (
        <p className="mt-3 text-sm text-white/65">{description}</p>
      )}
    </li>
  );
};

const ActionBtn = ({
  label,
  ariaLabel,
  icon,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
  ariaLabel: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={active}
    aria-label={ariaLabel}
    className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-300 disabled:opacity-60 md:text-sm ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "text-white/75 hover:bg-white/10 hover:text-white"
    }`}
  >
    {icon}
    {label}
  </button>
);

const EventDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { data: event } = useGetEventsByIdQuery(id, { skip: !id });
  const [shared, setShared] = useState(false);

  // Watchlist (hooks early return se pehle hone chahiye)
  const isLoggedIn = useIsLoggedIn();
  const [message, setMessage] = useState("");
  const item = { itemType: "event" as const, itemId: id };
  const { data: inWatchlist = false } = useCheckWatchlistQuery(item, {
    skip: !isLoggedIn || !id,
  });
  const [addToWatchlist, { isLoading: isAdding }] = useAddToWatchlistMutation();
  const [removeFromWatchlist, { isLoading: isRemoving }] =
    useRemoveFromWatchlistMutation();

  // TopBanner already shows loading / not-found states.
  if (!event) return null;

  const venue = event.location;
  const seatTypes = event.seatTypes ?? [];
  const passes = event.eventPasses ?? [];
  const prices = [
    ...seatTypes.map((s) => s.price),
    ...passes.map((p) => p.price),
  ];
  const fromPrice = prices.length
    ? Math.min(...prices)
    : (event.ticketPrice ?? 0);

  // Seats: use seat types when present, else the event totals.
  const totalSeats = seatTypes.length
    ? seatTypes.reduce((sum, s) => sum + s.totalSeats, 0)
    : event.totalSeats;
  const rawAvailable = seatTypes.length
    ? seatTypes.reduce((sum, s) => sum + s.availableSeats, 0)
    : event.availableSeats;
  const available = Math.max(0, Math.min(rawAvailable, totalSeats));
  const percent =
    totalSeats > 0 ? Math.round((available / totalSeats) * 100) : 0;

  const performers: Person[] = (event.performers ?? []).map((p) => ({
    name: p.name,
    role: p.type,
    bio: p.bio,
    image: p.image,
  }));

  const gallery = [
    ...new Set(
      (event.galleryImages ?? []).map((g) => resolveImg(g)).filter(Boolean),
    ),
  ];

  const start = fmtDate(event.startDate);
  const end = fmtDate(event.endDate);
  const dateText = end && end !== start ? `${start} - ${end}` : start;
  const timeText = [fmtTime(event.startTime), fmtTime(event.endTime)]
    .filter(Boolean)
    .join(" - ");

  const tags = [
    ...new Set(
      [...(event.tags ?? []), ...(event.eventCategories ?? [])].filter(Boolean),
    ),
  ];

  const fullAddress = [
    venue?.address,
    venue?.city,
    venue?.state,
    venue?.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  const mapsUrl =
    venue?.latitude && venue?.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  const toggleWatchlist = async () => {
    setMessage("");
    if (!isLoggedIn) return setMessage("Please login first");

    try {
      await (
        inWatchlist ? removeFromWatchlist(item) : addToWatchlist(item)
      ).unwrap();
    } catch (error) {
      const { status } = error as { status?: number };
      setMessage(
        status === 401 ? "Please login first" : "Something went wrong",
      );
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed: nothing to do.
    }
  };

  return (
    <section className="theme-color px-3 py-8 sm:px-6 lg:pl-25">
      <div className="mx-auto flex max-w-8xl flex-col gap-10 md:gap-14">
        {/* Actions */}
        <div className="flex w-fit items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
          <ActionBtn
            ariaLabel="Toggle watchlist"
            label={inWatchlist ? "In watchlist" : "Watchlist"}
            icon={inWatchlist ? <HiCheck size={18} /> : <HiPlus size={18} />}
            active={inWatchlist}
            disabled={isAdding || isRemoving}
            onClick={toggleWatchlist}
          />
          <ActionBtn
            ariaLabel="Share this event"
            label={shared ? "Link copied" : "Share"}
            icon={shared ? <HiCheck size={18} /> : <HiShare size={18} />}
            active={shared}
            onClick={handleShare}
          />
        </div>

        {message && (
          <p role="status" className="-mt-7 text-sm text-[#F0983E] md:-mt-11">
            {message}
            {message.includes("login") && (
              <a href={LOGIN_PATH} className="ml-2 font-bold underline">
                Login
              </a>
            )}
          </p>
        )}

        {/* About: full width */}
        {event.description && (
          <div className="w-full">
            <Heading>About this event</Heading>
            <p className="w-full whitespace-pre-line text-base leading-8 text-white/75 md:text-lg">
              {event.description}
            </p>
            {tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {tags.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick facts */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {dateText && (
            <Fact
              icon={<HiCalendarDays size={14} />}
              label="Date"
              value={dateText}
            />
          )}
          {timeText && (
            <Fact icon={<HiClock size={14} />} label="Time" value={timeText} />
          )}
          {event.eventLanguage && (
            <Fact
              icon={<HiLanguage size={14} />}
              label="Language"
              value={event.eventLanguage}
            />
          )}
          {(event.eventType || event.category) && (
            <Fact
              icon={<HiMusicalNote size={14} />}
              label="Type"
              value={[event.eventType, event.category]
                .filter(Boolean)
                .join(" · ")}
            />
          )}
          {event.maxTicketsPerPerson > 0 && (
            <Fact
              icon={<HiTicket size={14} />}
              label="Max per person"
              value={`${event.maxTicketsPerPerson} tickets`}
            />
          )}
          <Fact
            icon={<HiUsers size={14} />}
            label="Tickets sold"
            value={event.totalTicketsSold ?? 0}
          />
        </div>

        {/* Bento: venue + price + seats */}
        <div>
          <Heading>Venue and tickets</Heading>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-linear-to-br from-[#6B2D5C]/70 via-[#241426] to-[#12131a] p-6 ring-1 ring-white/10 md:p-8 lg:col-span-7">
              <Rings className="-right-24 -top-24 size-96 text-[#F0983E]/20" />
              <div
                aria-hidden
                className="absolute -bottom-16 -left-10 size-48 rounded-full bg-[#F0983E]/15 blur-3xl"
              />

              <div className="relative">
                <p className="flex items-center gap-1.5 text-xs font-medium text-white/60">
                  <HiMapPin size={14} className="text-[#F0983E]" />
                  Venue
                </p>
                <h3 className="mt-2 text-3xl font-extrabold leading-tight text-white md:text-5xl">
                  {venue?.venueName || venue?.city}
                </h3>
                {venue?.address && (
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70 md:text-base">
                    {venue.address}
                  </p>
                )}
              </div>

              <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {venue?.city && <Chip>{venue.city}</Chip>}
                  {venue?.state && <Chip>{venue.state}</Chip>}
                  {venue?.postalCode && <Chip>{venue.postalCode}</Chip>}
                </div>
                {fullAddress && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#12131a] transition hover:bg-white/90"
                  >
                    Open in Maps
                    <HiArrowTopRightOnSquare size={16} />
                  </a>
                )}
              </div>
            </div>

            <div className="grid gap-4 lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#6B2D5C] to-[#F0983E] p-6 md:p-7">
                <HiTicket
                  aria-hidden
                  className="absolute -right-4 -top-4 size-32 -rotate-12 text-white/15"
                />
                <p className="relative text-xs font-medium text-white/80">
                  {prices.length > 1 ? "Tickets from" : "Ticket price"}
                </p>
                <p className="relative mt-1 text-5xl font-extrabold tracking-tight text-white md:text-6xl">
                  {price(fromPrice)}
                </p>
              </div>

              {totalSeats > 0 && (
                <div className="flex items-center gap-5 rounded-3xl bg-white/4 p-5 ring-1 ring-white/10 md:p-6">
                  <SeatRing percent={percent} />
                  <div className="min-w-0">
                    <p className="text-xs text-white/50">Available seats</p>
                    <p className="mt-0.5 text-3xl font-extrabold text-white">
                      {available.toLocaleString("en-IN")}
                    </p>
                    <p className="text-sm text-white/50">
                      of {totalSeats.toLocaleString("en-IN")} total
                    </p>
                    {percent <= 20 && (
                      <span className="mt-2 inline-block rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300">
                        {available === 0 ? "Sold out" : "Filling fast"}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Seat types */}
        {seatTypes.length > 0 && (
          <div>
            <Heading>Seat types</Heading>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {seatTypes.map((s) => (
                <TierCard
                  key={s.name}
                  name={s.name}
                  amount={s.price}
                  available={s.availableSeats}
                  total={s.totalSeats}
                />
              ))}
            </ul>
          </div>
        )}

        {/* Passes */}
        {passes.length > 0 && (
          <div>
            <Heading>Passes</Heading>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {passes.map((p) => (
                <TierCard
                  key={p.name}
                  name={`${p.name} pass`}
                  amount={p.price}
                  available={p.availablePasses}
                  total={p.totalPasses}
                  description={p.description}
                  notes={[
                    p.foodIncluded ? "Food included" : "",
                    p.parkingAvailable ? "Parking available" : "",
                    p.maxPassesPerPerson
                      ? `Max ${p.maxPassesPerPerson} per person`
                      : "",
                  ].filter(Boolean)}
                />
              ))}
            </ul>
          </div>
        )}

        {/* Gallery */}
        {gallery.length > 0 && (
          <div>
            <Heading>Gallery</Heading>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {gallery.map((src) => (
                <li
                  key={src}
                  className="relative aspect-video overflow-hidden rounded-2xl bg-[#1a1b24]"
                >
                  <SafeImg src={src} alt={`${event.title} photo`} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Performers */}
        {performers.length > 0 && (
          <div>
            <Heading>Performers</Heading>
            <ul className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0 md:gap-4 scrollbar-none [&::-webkit-scrollbar]:hidden">
              {performers.map((p, i) => (
                <PortraitCard key={`${p.name}-${p.role}-${i}`} person={p} />
              ))}
            </ul>
          </div>
        )}

        {/* Organizers */}
        {(event.organizers ?? []).length > 0 && (
          <div>
            <Heading>Organizers</Heading>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {event.organizers.map((o, i) => (
                <li
                  key={`${o.name}-${o.email}-${i}`}
                  className="flex items-center gap-4 rounded-3xl bg-white/4 p-4 ring-1 ring-white/10 transition duration-300 hover:ring-[#F0983E]/50"
                >
                  <Avatar person={{ name: o.name, image: o.logo }} size={56} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white md:text-base">
                      {o.name}
                    </p>
                    {o.email && (
                      <a
                        href={`mailto:${o.email}`}
                        className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-white/60 hover:text-[#F0983E]"
                      >
                        <HiEnvelope size={13} />
                        {o.email}
                      </a>
                    )}
                    {o.phone && (
                      <a
                        href={`tel:${o.phone}`}
                        className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-white/60 hover:text-[#F0983E]"
                      >
                        <HiPhone size={13} />
                        {o.phone}
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

export default EventDetails;
