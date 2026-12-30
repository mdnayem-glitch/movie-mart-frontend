/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import Title from "@/app/components/Title";
import TopFilter, { initialFilters, type MovieFilters } from "./TopFilter";
import {
  useGetWatchVideosQuery,
  type IWatchVideo,
} from "../../../store/watchVideosApi";
import {
  formatVideoDuration,
  formatVideoPrice,
} from "@/lib/watchVideoPayment";

const WatchMovies = dynamic(() => import("@app/components/WatchMovies"), {
  loading: () => <CardSkeleton />,
});

// Cards per row: 3 -> 4 (sm) -> 5 (md) -> 6 (lg) -> 7 (xl)
const GRID =
  "grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

const CardSkeleton = () => (
  <div className="animate-pulse motion-reduce:animate-none">
    <div className="aspect-2/3 w-full rounded-xl bg-white/10" />
    <div className="mt-2 h-3 w-3/4 rounded bg-white/10" />
    <div className="mt-1.5 h-2.5 w-1/2 rounded bg-white/5" />
  </div>
);

const GridSkeleton = () => (
  <div className={GRID} role="status" aria-label="Loading movies">
    {Array.from({ length: 14 }, (_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Empty / Error state (vector)                                              */
/* -------------------------------------------------------------------------- */

const EmptyIllustration = () => (
  <svg
    viewBox="0 0 320 240"
    className="mx-auto h-auto w-64 sm:w-80"
    role="img"
    aria-label="No movies found"
  >
    <defs>
      <linearGradient id="mm-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6B2D5C" />
        <stop offset="100%" stopColor="#F0983E" />
      </linearGradient>
      <radialGradient id="mm-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F0983E" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#F0983E" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* glow */}
    <circle cx="160" cy="118" r="105" fill="url(#mm-glow)" />

    {/* sparkles */}
    <g fill="#F0983E">
      <path d="M52 62l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" opacity="0.9" />
      <path d="M268 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" opacity="0.7" />
      <circle cx="280" cy="150" r="3" opacity="0.6" />
      <circle cx="40" cy="156" r="2.5" opacity="0.5" />
    </g>

    {/* film reel */}
    <g transform="translate(112 112)">
      <circle r="62" fill="url(#mm-grad)" />
      <circle
        r="62"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.15"
        strokeWidth="2"
      />
      <circle r="12" fill="#14091a" />
      <g fill="#14091a">
        <circle cx="0" cy="-36" r="11" />
        <circle cx="34" cy="-11" r="11" />
        <circle cx="21" cy="29" r="11" />
        <circle cx="-21" cy="29" r="11" />
        <circle cx="-34" cy="-11" r="11" />
      </g>
      <circle r="4" fill="#F0983E" />
    </g>

    {/* clapperboard */}
    <g transform="translate(176 92) rotate(8)">
      <rect
        x="0"
        y="22"
        width="92"
        height="64"
        rx="8"
        fill="#1d0f26"
        stroke="url(#mm-grad)"
        strokeWidth="2.5"
      />
      <rect x="0" y="4" width="92" height="20" rx="5" fill="url(#mm-grad)" />
      <g fill="#14091a" opacity="0.55">
        <path d="M10 4l12 20h-12z" />
        <path d="M34 4l12 20h-12z" />
        <path d="M58 4l12 20h-12z" />
        <path d="M82 4l10 17v3h-4z" />
      </g>
      <rect
        x="12"
        y="38"
        width="48"
        height="6"
        rx="3"
        fill="#fff"
        opacity="0.35"
      />
      <rect
        x="12"
        y="52"
        width="68"
        height="6"
        rx="3"
        fill="#fff"
        opacity="0.2"
      />
      <rect
        x="12"
        y="66"
        width="36"
        height="6"
        rx="3"
        fill="#fff"
        opacity="0.2"
      />
    </g>

    {/* magnifier */}
    <g transform="translate(196 142)">
      <circle
        r="26"
        fill="#14091a"
        fillOpacity="0.75"
        stroke="#fff"
        strokeWidth="5"
      />
      <path
        d="M19 19l22 22"
        stroke="#F0983E"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M-9 -9l18 18M9 -9l-18 18"
        stroke="#F0983E"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>

    {/* ground shadow */}
    <ellipse cx="160" cy="214" rx="90" ry="8" fill="#000" opacity="0.25" />
  </svg>
);

const ErrorIllustration = () => (
  <svg
    viewBox="0 0 320 240"
    className="mx-auto h-auto w-64 sm:w-80"
    role="img"
    aria-label="Could not load movies"
  >
    <defs>
      <linearGradient id="mm-grad-err" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6B2D5C" />
        <stop offset="100%" stopColor="#F0983E" />
      </linearGradient>
      <radialGradient id="mm-glow-err" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F0983E" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#F0983E" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="160" cy="118" r="105" fill="url(#mm-glow-err)" />

    {/* cloud */}
    <path
      d="M110 150a34 34 0 0 1 4-67 46 46 0 0 1 88 8 30 30 0 0 1 2 59z"
      fill="url(#mm-grad-err)"
    />
    <path
      d="M110 150a34 34 0 0 1 4-67 46 46 0 0 1 88 8 30 30 0 0 1 2 59z"
      fill="none"
      stroke="#fff"
      strokeOpacity="0.15"
      strokeWidth="2"
    />

    {/* broken signal */}
    <g stroke="#14091a" strokeWidth="6" strokeLinecap="round" fill="none">
      <path d="M132 112a40 40 0 0 1 56 0" />
      <path d="M144 124a22 22 0 0 1 32 0" />
    </g>
    <circle cx="160" cy="138" r="5" fill="#14091a" />
    <path
      d="M128 168l64-64"
      stroke="#fff"
      strokeWidth="6"
      strokeLinecap="round"
    />

    <g fill="#F0983E">
      <circle cx="58" cy="70" r="3" opacity="0.7" />
      <circle cx="268" cy="64" r="4" opacity="0.6" />
      <path d="M262 156l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" opacity="0.8" />
    </g>
    <ellipse cx="160" cy="214" rx="90" ry="8" fill="#000" opacity="0.25" />
  </svg>
);

const StateMessage = ({
  isError,
  onRetry,
}: {
  isError: boolean;
  onRetry: () => void;
}) => (
  <div
    role="status"
    className="flex flex-col items-center px-4 py-12 text-center sm:py-16"
  >
    {isError ? <ErrorIllustration /> : <EmptyIllustration />}

    <h3 className="mt-6 text-lg font-bold text-white sm:text-xl">
      {isError ? "Something went wrong" : "No movies found"}
    </h3>
    <p className="mt-2 max-w-sm text-sm text-white/60">
      {isError
        ? "We couldn't load the movies right now. Please check your connection and try again."
        : "There's nothing to watch here yet. Try changing your filters or check back soon for new releases."}
    </p>

    {isError && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 cursor-pointer rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#F0983E]/20 transition hover:scale-105 hover:shadow-[#F0983E]/40 active:scale-95"
      >
        Retry
      </button>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// "Short Videos" and "short-video" both become "short-video".
const slug = (value = "") =>
  value.trim().toLowerCase().replace(/\s+/g, "-").replace(/s$/, "");

// An empty selection means "show everything".
const matches = (selected: string[], ...values: string[]) =>
  !selected.length || values.some((value) => selected.includes(value));

const time = (date: string) => new Date(date).getTime() || 0;

const sorters: Record<
  MovieFilters["sort"],
  (a: IWatchVideo, b: IWatchVideo) => number
> = {
  popular: (a, b) => b.viewCount - a.viewCount,
  latest: (a, b) => time(b.releaseDate) - time(a.releaseDate),
  rating: (a, b) => b.averageRating - a.averageRating,
  az: (a, b) => a.title.localeCompare(b.title),
};

const filterVideos = (videos: IWatchVideo[], f: MovieFilters) =>
  videos
    .filter(
      (v) =>
        matches(f.types, v.videoType === "series" ? "series" : "movie") &&
        matches(f.pricing, v.isFree ? "free" : "premium") &&
        matches(f.categories, slug(v.category)) &&
        matches(f.languages, ...(v.languages ?? [])),
    )
    .sort(sorters[f.sort]);

const toMovie = (v: IWatchVideo): Movie => ({
  // @ts-ignore
  id: v._id,
  title: v.title,
  href:
    v.videoType === "series"
      ? `/series-details/${encodeURIComponent(v.title)}/${v._id}`
      : `/watch-movies/${encodeURIComponent(v.title)}/${v._id}`,
  poster: v.posterUrl || v.thumbnailUrl,
  hoverPoster: v.backdropUrl || v.thumbnailUrl || v.posterUrl,
  badge: v.isFree ? "FREE" : "PAID",
  subscription: v.isFree
    ? ""
    : v.defaultPrice > 0
      ? `Premium • ${formatVideoPrice(v.defaultPrice)}`
      : "Premium",
  year: v.releaseDate ? String(new Date(v.releaseDate).getFullYear()) : "",
  rating: v.ageRating || v.certification,
  duration: formatVideoDuration(v.duration),
  language: v.languages?.[0] ?? "",
  description: v.description,
  genres: v.genres ?? [],
});

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

const MoviesList = ({
  onItemClick,
}: Pick<NewOnMoviemartProps, "onItemClick">) => {
  const [filters, setFilters] = useState<MovieFilters>(initialFilters);
  const { data, isLoading, isError, refetch } = useGetWatchVideosQuery({
    status: "published",
    limit: 100,
  });

  const items = useMemo(
    () => filterVideos(data?.data ?? [], filters).map(toMovie),
    [data, filters],
  );

  const showState = isError || !items.length;

  return (
    <>
      <TopFilter onChange={setFilters} />

      <section className="theme-color min-h-screen py-2 md:py-1">
        <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-14 lg:pl-25">
          <Title
            title="Watch Movies"
            subtitle="Discover the latest movies and shows"
            watermark="Watch Movies"
            href=""
          />

          {isLoading ? (
            <GridSkeleton />
          ) : showState ? (
            <StateMessage isError={isError} onRetry={() => refetch()} />
          ) : (
            <div className={GRID}>
              {items.map((item) => (
                <div key={item.id} className="min-w-0">
                  <WatchMovies item={item} onClick={onItemClick} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default MoviesList;
