/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import Title from "../components/Title";

import type { Movie } from "@app/types/NewOnMoviemart";
import type { IMovies } from "@/store/moviesApi";
import type { IEvents } from "@/store/eventsApi";
import type { IWatchVideo } from "@/store/watchVideosApi";
import type { EventItem } from "@app/components/EventsCard";
import { toCard, toSlug } from "../movies-list/components/movieCard";

const VerticalCard = dynamic(() => import("@app/components/VerticalCard"));
const HorizontalCard = dynamic(() => import("@app/components/HorizontalCard"));
const EventsCard = dynamic(() => import("@app/components/EventsCard"));
// Watch videos (vertical) card: has a Link, hover preview, FREE/PAID badge
const WatchMovies = dynamic(() => import("@app/components/WatchMovies"));

const PLACEHOLDER = "/img/banner/bg.avif";

// theme color: image ke top / bottom / left edge isi me fade honge
const THEME_BG = "#08090d";
const THEME_CLEAR = "rgba(8, 9, 13, 0)";

/* -------------------------------------------------------------------------- */
/*  Section backgrounds (static image, different for each)                    */
/* -------------------------------------------------------------------------- */

export type BgType = "events" | "videos";

const SECTION_BG: Record<BgType, { image: string }> = {
  // first EVENTS slider
  events: { image: "/img/banner/event-bg.png" },
  // first WATCH MOVIES slider that comes after the events slider
  videos: { image: "/img/banner/watch-bg.avif" },
};

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

interface Props {
  movies?: IMovies[];
  events?: IEvents[];
  videos?: IWatchVideo[];
  title: string; // Home page section title (dynamic)
  sectionName?: string; // Section name -> watermark (dynamic)
  bgType?: BgType; // "events" | "videos" -> background; undefined -> no background
  subtitle?: string; // Custom subtitle (the old default text is ignored)
  viewAllHref?: string;
  onItemClick?: (item: Movie) => void;
}

type SliderEntry =
  | { kind: "movie"; key: string; order: number; data: IMovies }
  | { kind: "event"; key: string; order: number; data: IEvents }
  | { kind: "video"; key: string; order: number; data: IWatchVideo };

/* -------------------------------------------------------------------------- */
/*  Subtitles                                                                 */
/* -------------------------------------------------------------------------- */

const DEFAULT_SUBTITLE = "Discover the latest movies and shows";

// Static array: har refresh par inme se random + unique lines aayengi
const SUBTITLES = [
  "Handpicked stories you'll love",
  "Fresh arrivals, just for you",
  "Trending right now",
  "Don't miss these picks",
  "Your next watch is here",
  "Binge-worthy favourites",
  "Top picks this week",
  "Pure entertainment, all in one place",
  "Lights, camera, action",
  "Stories that keep you hooked",
  "Grab the popcorn, it's showtime",
  "What everyone is watching",
  "Fresh off the screen",
  "Made for movie nights",
  "Press play on something new",
  "Your weekend watchlist starts here",
  "Crowd favourites, all in one row",
  "Big screen vibes, right at home",
  "Straight from the spotlight",
  "Find your next obsession",
  "Cinema magic, one click away",
  "Hot picks, just added",
  "Stories worth your time",
  "Watch what's making noise",
  "Never miss a good one",
  "Pick a mood, press play",
  "The best of what's new",
  "Where great stories begin",
  "Curated for you",
  "Premiere picks you'll enjoy",
  "Edge-of-the-seat entertainment",
  "Laugh, cry, repeat",
  "Blockbusters and hidden gems",
  "Tonight's lineup is here",
  "Fan-favourite picks",
  "Live the experience",
  "Unmissable shows and moments",
  "Fresh stories every day",
  "Your entertainment, sorted",
  "The spotlight is on these",
];

// SSR-safe starting value (same on server and client, so no hydration mismatch)
const initialSubtitle = (title: string) => {
  let h = 0;
  for (let i = 0; i < title.length; i++) {
    h = (h * 31 + title.charCodeAt(i)) >>> 0;
  }
  return SUBTITLES[h % SUBTITLES.length];
};

// Lines currently used by sections on this page, shared across all sections
// so that two sections don't show the same line
const inUse = new Set<string>();

const pickRandomUnused = () => {
  let pool = SUBTITLES.filter((s) => !inUse.has(s));
  if (!pool.length) pool = SUBTITLES; // more sections than lines -> allow repeats
  return pool[Math.floor(Math.random() * pool.length)];
};

// subtitle coming from the section data itself (if the API sends one)
const subtitleFromEntries = (entries: SliderEntry[]) => {
  for (const entry of entries) {
    const ref = (entry.data as { homeSection?: unknown }).homeSection as
      | { subtitle?: string; description?: string }
      | string
      | undefined;
    if (!ref || typeof ref === "string") continue;
    const text = ref.subtitle || ref.description;
    if (text?.trim()) return text.trim();
  }
  return "";
};

/* -------------------------------------------------------------------------- */
/*  Mappers                                                                   */
/* -------------------------------------------------------------------------- */

// Single video / movie -> /watch-movies/${title}/${id}
// Series / web series  -> /series-details/${title}/${id}
const videoHref = (v: IWatchVideo) => {
  const title = encodeURIComponent(v.title);
  return v.videoType === "series"
    ? `/series-details/${title}/${v._id}`
    : `/watch-movies/${title}/${v._id}`;
};

// Horizontal card: the card image and hover image are swapped
const forCard = (m: IMovies): { item: Movie; horizontal: boolean } => {
  const card = toCard(m);
  const horizontal = m.sectionType === "horizontal";

  return {
    horizontal,
    // @ts-ignore
    item: horizontal
      ? { ...card, poster: card.hoverPoster, hoverPoster: card.poster }
      : card,
  };
};

// seconds -> "1h 30m"
const fmtDuration = (sec?: number) => {
  const s = Number(sec) || 0;
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

// IWatchVideo -> WatchMovies / HorizontalCard item
// thumbnailUrl = horizontal poster, posterUrl = vertical poster
const forVideo = (v: IWatchVideo): { item: Movie; horizontal: boolean } => {
  const horizontal = v.sectionType === "horizontal";
  const vertical = v.posterUrl || v.thumbnailUrl || PLACEHOLDER;
  const wide = v.thumbnailUrl || v.posterUrl || PLACEHOLDER;
  const year = v.releaseDate ? new Date(v.releaseDate).getFullYear() : "";

  const item = {
    id: v._id,
    _id: v._id,
    title: v.title,
    poster: horizontal ? wide : vertical,
    hoverPoster: horizontal ? vertical : wide,
    badge: v.isFree ? "FREE" : "PAID", // WatchMovies: isFree = badge === "FREE"
    subscription: v.isFree ? "" : "Premium",
    rating: v.ageRating || "",
    year: year && !isNaN(Number(year)) ? String(year) : "",
    duration: fmtDuration(v.duration),
    language: (v.languages ?? []).join(", "),
    description: v.description ?? "",
    genres: v.genres ?? [],
    href: videoHref(v),
  } as unknown as Movie;

  return { horizontal, item };
};

// IEvents -> EventsCard item
const forEvent = (e: IEvents, horizontal: boolean): EventItem => {
  const d = new Date(e.startDate);
  const date = isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }); // "24 Nov"

  const seatPrices = (e.seatTypes ?? [])
    .map((s) => s.price)
    .filter((p) => p > 0);
  const minPrice =
    e.ticketPrice > 0
      ? e.ticketPrice
      : seatPrices.length
        ? Math.min(...seatPrices)
        : 0;

  return {
    id: e._id,
    title: e.title,
    poster: horizontal
      ? e.posterImage || e.verticalPoster || ""
      : e.verticalPoster || e.posterImage || "",
    date,
    location: [e.location?.venueName, e.location?.city]
      .filter(Boolean)
      .join(", "),
    sponsor: e.organizers?.[0]?.name ?? "",
    price: minPrice > 0 ? `₹${minPrice}` : "Free",
    eventCategories: e.eventCategories?.[0],
  };
};

/* -------------------------------------------------------------------------- */
/*  Arrow                                                                     */
/* -------------------------------------------------------------------------- */

interface ArrowProps {
  dir: "prev" | "next";
  className?: string;
  onClick?: () => void;
}

const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrev ? "Previous items" : "Next items"}
      className={`absolute top-1/2 z-10 hidden h-12 w-9 -translate-y-1/2 cursor-pointer place-items-center bg-black/70 text-white opacity-0 transition hover:bg-black md:grid md:group-hover:opacity-100 ${
        isPrev ? "left-0 rounded-r-lg" : "right-0 rounded-l-lg"
      } ${className.includes("slick-disabled") ? "md:hidden" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={12} /> : <FaAnglesRight size={12} />}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

const HomeMoviesList = ({
  movies: movieList = [],
  events: eventList = [],
  videos: videoList = [],
  title,
  sectionName,
  bgType,
  subtitle,
  viewAllHref,
  onItemClick,
}: Props) => {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState<boolean | null>(null);

  // movies + events + watch videos together, sorted by order (lowest first)
  const items = useMemo<SliderEntry[]>(() => {
    const all: SliderEntry[] = [
      ...movieList.map(
        (m): SliderEntry => ({
          kind: "movie",
          key: `m-${m._id}`,
          order: m.order ?? 0,
          data: m,
        }),
      ),
      ...eventList.map(
        (e): SliderEntry => ({
          kind: "event",
          key: `e-${e._id}`,
          order: e.order ?? 0,
          data: e,
        }),
      ),
      ...videoList.map(
        (v): SliderEntry => ({
          kind: "video",
          key: `v-${v._id}`,
          order: v.order ?? 0,
          data: v,
        }),
      ),
    ];
    return all.sort((a, b) => a.order - b.order);
  }, [movieList, eventList, videoList]);

  const first = items[0]?.data;
  const isVertical = (first?.sectionType ?? "vertical") === "vertical";

  // background only when Homepage says so (first events slider / first watch slider after it)
  const bg = bgType ? SECTION_BG[bgType] : null;

  // image on top, theme color behind it (image na mile to bhi theme color dikhega)
  const bgStyle = bg
    ? { backgroundImage: `url("${bg.image}")`, backgroundColor: THEME_BG }
    : undefined;

  // top, bottom aur left edge ko theme color me fade karta hai
  const fadeStyle = {
    backgroundImage: [
      `linear-gradient(to bottom, ${THEME_BG} 0%, ${THEME_CLEAR} 30%, ${THEME_CLEAR} 55%, ${THEME_BG} 100%)`,
      `linear-gradient(to right, ${THEME_BG} 0%, ${THEME_CLEAR} 40%)`,
    ].join(", "),
  };

  // A real custom subtitle (prop or API data) wins. The old default text is ignored.
  const custom =
    (subtitle && subtitle.trim() !== DEFAULT_SUBTITLE ? subtitle.trim() : "") ||
    subtitleFromEntries(items);

  const [randomSub, setRandomSub] = useState(() => initialSubtitle(title));

  // After mount (client only): pick a random line that no other section uses
  useEffect(() => {
    if (custom) return;
    const s = pickRandomUnused();
    inUse.add(s);
    setRandomSub(s);
    return () => {
      inUse.delete(s);
    };
  }, [custom]);

  const sectionSubtitle = custom || randomSub;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    setMobile(box.getBoundingClientRect().width < 768);
    const observer = new ResizeObserver(([entry]) =>
      setMobile(entry.contentRect.width < 768),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [items.length]);

  if (!items.length) return null;

  const isMobile = !!mobile;
  // vertical: 3 / 7 cards, horizontal: 2 / 4 cards
  const show = isVertical ? (isMobile ? 3 : 7) : isMobile ? 2 : 4;

  const settings = {
    dots: false,
    infinite: false,
    speed: isMobile ? 350 : 600,
    cssEase: isMobile ? "ease-out" : "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: show,
    slidesToScroll: isMobile ? 1 : Math.max(show - 4, 2),
    swipeToSlide: true,
    waitForAnimate: false,
    touchThreshold: 8,
    edgeFriction: 0.2,
    useTransform: true,
    arrows: !isMobile,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  const gap = isMobile ? "pr-2" : "pr-3";
  const pull = isMobile ? "-mr-2" : "-mr-3";

  return (
    <section
      className={`theme-color relative isolate overflow-hidden ${
        bg ? "pt-6 pb-4 md:pt-10 md:pb-6" : "pt-2 pb-0 md:pt-1"
      }`}
    >
      {bg && (
        <>
          {/* Static image, theme color behind it */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat"
            style={bgStyle}
          />
          {/* Top / bottom / left edges fade into the theme color */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={fadeStyle}
          />
        </>
      )}

      <div className="relative mx-auto max-w-8xl px-2 pb-0 sm:pl-6 md:pr-6 lg:pl-25">
        <Title
          title={title}
          subtitle={sectionSubtitle}
          watermark={sectionName || title}
          href={viewAllHref ?? `/movies-list?section=${toSlug(title)}`}
        />

        <div ref={boxRef} className="group relative">
          <div
            className={`${pull} touch-pan-y [&_.slick-track]:will-change-transform ${
              mobile === null ? "invisible" : ""
            }`}
          >
            <Slider {...settings}>
              {items.map((entry) => {
                if (entry.kind === "event") {
                  return (
                    <div key={entry.key} className={gap}>
                      <EventsCard
                        item={forEvent(entry.data, !isVertical)}
                        horizontal={!isVertical}
                      />
                    </div>
                  );
                }

                if (entry.kind === "video") {
                  const { item, horizontal } = forVideo(entry.data);
                  const Card = horizontal ? HorizontalCard : WatchMovies;
                  const href = videoHref(entry.data);
                  return (
                    <div key={entry.key} className={gap}>
                      {/* Capture-phase wrapper: ignores the card's own link and
                          always redirects by videoType (single -> watch, series -> details) */}
                      <div
                        onClickCapture={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          router.push(href);
                        }}
                      >
                        <Card item={item} />
                      </div>
                    </div>
                  );
                }

                const { item, horizontal } = forCard(entry.data);
                const Card = horizontal ? HorizontalCard : VerticalCard;
                return (
                  <div key={entry.key} className={gap}>
                    <Card item={item} onClick={onItemClick} />
                  </div>
                );
              })}
            </Slider>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeMoviesList;
