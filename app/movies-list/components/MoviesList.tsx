"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useEffect, useId, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Title from "@/app/components/Title";
import {
  IMovies,
  MovieFormOptions,
  useGetMovieFormOptionsQuery,
  useGetMoviesQuery,
} from "@/store/moviesApi";
import { IWatchVideo, useGetWatchVideosQuery } from "@/store/watchVideosApi";
import { useGetWatchVideoFormOptionsQuery } from "@/store/homeRefsApi";
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import {
  idOf,
  labelOf,
  toCard,
  toSlug,
} from "@app/movies-list/components/movieCard";
import { isVisibleVideo, toVideoCard } from "./watchVideoCard";

const VerticalCard = dynamic(() => import("@app/components/VerticalCard"));
// Watch videos card (single -> /watch-movies/..., series -> /series-details/...)
const WatchMovies = dynamic(() => import("@app/components/WatchMovies"));

type Option = { value: string; label: string };
type Ref = Parameters<typeof idOf>[0];
type ListProps = Pick<NewOnMoviemartProps, "onItemClick">;

const GRID_CLASSES =
  "grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Ref label: from form-options, else from the populated object
const lab = (list: Option[] | undefined, ref: unknown) =>
  list?.find((o) => o.value === idOf(ref as Ref))?.label || labelOf(ref as Ref);

// Merge options of two APIs into one list (deduped by value)
const mergeOptions = (...lists: (Option[] | undefined)[]) => {
  const map = new Map<string, Option>();
  lists.forEach((l) =>
    l?.forEach((o) => {
      if (!map.has(String(o.value))) map.set(String(o.value), o);
    }),
  );
  return Array.from(map.values());
};

// URL filter keys (value = title)
const KEYS = ["section", "language", "genre", "category"] as const;
type NameMap = Record<(typeof KEYS)[number], string[]>;

// All names a movie can be matched by, per filter
const movieNames = (m: IMovies, o?: MovieFormOptions): NameMap => ({
  section: [
    lab(o?.homeSectionTitle, m.homeSectionTitle),
    lab(o?.homeSection, m.homeSection),
  ],
  language: [
    ...(m.languages ?? []),
    m.originalLanguage,
    ...(m.PopularLanguages ?? []).map((r) => lab(o?.PopularLanguages, r)),
  ],
  genre: [
    ...(m.genres ?? []),
    ...(m.PopularGenres ?? []).map((r) => lab(o?.PopularGenres, r)),
  ],
  category: [lab(o?.category, m.category)],
});

// All names a watch video can be matched by (category is a plain string)
const videoNames = (
  v: IWatchVideo,
  o: {
    section: Option[];
    title: Option[];
    genres: Option[];
    languages: Option[];
  },
): NameMap => ({
  section: [lab(o.title, v.homeSectionTitle), lab(o.section, v.homeSection)],
  language: [
    ...(v.languages ?? []),
    ...(v.PopularLanguages ?? []).map((r) => lab(o.languages, r)),
  ],
  genre: [
    ...(v.genres ?? []),
    ...(v.PopularGenres ?? []).map((r) => lab(o.genres, r)),
  ],
  category: [v.category],
});

interface Entry {
  key: string;
  order: number;
  kind: "movie" | "video";
  item: Movie;
  names: NameMap;
}

/* -------------------------------------------------------------------------- */
/*  Empty state (vector illustration)                                         */
/* -------------------------------------------------------------------------- */

const EmptyIllustration = () => {
  // useId keeps the gradient id unique and SSR-safe; strip ":" for url(#id)
  const gid = useId().replace(/:/g, "");

  return (
    <svg
      viewBox="0 0 240 200"
      fill="none"
      role="img"
      aria-label="No movies found"
      className="h-44 w-auto md:h-56"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6b2d5c" />
          <stop offset="1" stopColor="#f0983e" />
        </linearGradient>
      </defs>

      {/* Glow + ground shadow */}
      <circle cx="120" cy="96" r="80" fill={`url(#${gid})`} opacity="0.14" />
      <ellipse cx="120" cy="184" rx="72" ry="7" fill="#fff" opacity="0.06" />

      {/* Clapperboard body */}
      <rect
        x="56"
        y="86"
        width="128"
        height="82"
        rx="9"
        fill="#12131a"
        stroke="#fff"
        strokeOpacity="0.25"
        strokeWidth="2"
      />

      {/* Clapperboard top bar (tilted open) */}
      <g transform="rotate(-9 56 84)">
        <rect
          x="56"
          y="62"
          width="128"
          height="22"
          rx="5"
          fill={`url(#${gid})`}
        />
        <path
          d="M78 62l-14 22h14l14-22zM108 62l-14 22h14l14-22zM138 62l-14 22h14l14-22zM168 62l-14 22h14l14-22z"
          fill="#08090d"
          opacity="0.55"
        />
      </g>

      {/* Play icon */}
      <circle
        cx="120"
        cy="127"
        r="22"
        stroke="#fff"
        strokeOpacity="0.3"
        strokeWidth="2"
      />
      <path
        d="M114 116l16 11-16 11z"
        fill="#fff"
        fillOpacity="0.35"
        stroke="#fff"
        strokeOpacity="0.5"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Magnifier with "x" = nothing found */}
      <circle
        cx="176"
        cy="140"
        r="22"
        fill="#08090d"
        stroke={`url(#${gid})`}
        strokeWidth="5"
      />
      <path
        d="M168 132l16 16M184 132l-16 16"
        stroke="#fff"
        strokeOpacity="0.7"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M192 156l16 16"
        stroke={`url(#${gid})`}
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Sparkles */}
      <path
        d="M36 60v10M31 65h10M206 48v8M202 52h8"
        stroke="#fff"
        strokeOpacity="0.4"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

const EmptyState = ({ filtered }: { filtered: boolean }) => (
  <div className="flex flex-col items-center justify-center px-4 py-14 text-center md:py-20">
    <EmptyIllustration />
    <h3 className="mt-6 text-xl font-bold text-white md:text-2xl">
      No movies found
    </h3>
    <p className="mt-2 max-w-sm text-sm text-white/60 md:text-base">
      {filtered
        ? "Nothing matches this filter right now. Try another one or view everything."
        : "There is nothing to watch here yet. Please check back soon."}
    </p>
    {filtered && (
      <Link
        href="/movies-list"
        className="mt-6 rounded-full bg-linear-to-r from-[#6b2d5c] to-[#f0983e] px-6 py-2.5 text-sm font-semibold text-white outline-hidden transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-red-500"
      >
        View all movies
      </Link>
    )}
  </div>
);

const ErrorState = () => (
  <p className="py-20 text-center text-white/70">
    Failed to load movies. Please try again later.
  </p>
);

const LoadingGrid = () => (
  <div className={GRID_CLASSES}>
    {Array.from({ length: 14 }).map((_, i) => (
      <div
        key={i}
        className="aspect-2/3 animate-pulse rounded-xl border border-white/10 bg-zinc-900"
      />
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  List                                                                      */
/* -------------------------------------------------------------------------- */

const MoviesListContent = ({ onItemClick }: ListProps) => {
  const sp = useSearchParams();
  const { data: options } = useGetMovieFormOptionsQuery();
  const { data: videoOptions } = useGetWatchVideoFormOptionsQuery();
  const { data, isLoading, error } = useGetMoviesQuery({ limit: 50 });
  const { data: videosData, isLoading: videosLoading } = useGetWatchVideosQuery(
    { limit: 50, status: "published" },
  );

  useEffect(() => {
    if (error) console.error("Movies API error:", error);
  }, [error]);

  // URL filters (title) -> movies + watch videos + page title
  const { items, title } = useMemo(() => {
    let label = "";

    const vo = {
      section: mergeOptions(
        options?.homeSection as Option[] | undefined,
        videoOptions?.homeSection as Option[] | undefined,
      ),
      title: mergeOptions(
        options?.homeSectionTitle as Option[] | undefined,
        videoOptions?.homeSectionTitle as Option[] | undefined,
      ),
      genres: mergeOptions(
        options?.PopularGenres as Option[] | undefined,
        videoOptions?.PopularGenres as Option[] | undefined,
      ),
      languages: mergeOptions(
        options?.PopularLanguages as Option[] | undefined,
        videoOptions?.PopularLanguages as Option[] | undefined,
      ),
    };

    const entries: Entry[] = [
      ...(data?.data ?? []).map(
        (m): Entry => ({
          key: `m-${m._id}`,
          order: m.order ?? 0,
          kind: "movie",
          item: toCard(m),
          names: movieNames(m, options),
        }),
      ),
      ...(videosData?.data ?? []).filter(isVisibleVideo).map(
        (v): Entry => ({
          key: `v-${v._id}`,
          order: v.order ?? 0,
          kind: "video",
          item: toVideoCard(v),
          names: videoNames(v, vo),
        }),
      ),
    ];

    const filtered = entries.filter((e) =>
      KEYS.every((key) => {
        const value = sp.get(key);
        if (!value) return true;

        // "Hindi", "hindi", "New on Moviemart", "new_on_moviemart" all match
        const match = e.names[key].find(
          (n) => n && toSlug(n) === toSlug(value),
        );
        if (match) label ||= match;
        return !!match;
      }),
    );

    filtered.sort((a, b) => a.order - b.order);

    return { items: filtered, title: label || "Movies List" };
  }, [data, videosData, options, videoOptions, sp]);

  const loading = isLoading || videosLoading;
  const hasFilter = KEYS.some((key) => sp.get(key));

  const renderContent = () => {
    if (items.length) {
      return (
        <div className={GRID_CLASSES}>
          {items.map((e) => (
            // min-w-0 lets a card shrink with its column instead of overflowing
            <div key={e.key} className="min-w-0">
              {e.kind === "video" ? (
                <WatchMovies item={e.item} />
              ) : (
                <VerticalCard item={e.item} onClick={onItemClick} />
              )}
            </div>
          ))}
        </div>
      );
    }
    if (loading) return <LoadingGrid />;
    if (error) return <ErrorState />;
    return <EmptyState filtered={hasFilter} />;
  };

  return (
    <section className="theme-color min-h-screen py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-14 lg:pl-25">
        <Title
          title={title}
          subtitle="Discover the latest movies and shows"
          watermark=" Movies"
          href=""
        />
        {renderContent()}
      </div>
    </section>
  );
};

// useSearchParams needs Suspense, otherwise the Next.js build fails
const MoviesList = (props: ListProps) => (
  <Suspense fallback={null}>
    <MoviesListContent {...props} />
  </Suspense>
);

export default MoviesList;