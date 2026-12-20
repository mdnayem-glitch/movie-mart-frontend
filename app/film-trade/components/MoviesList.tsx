"use client";

import { useEffect, useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import Title from "@/app/components/Title";

import {
  useGetMovieFormOptionsQuery,
  useGetMoviesQuery,
  type IMovies,
} from "@/store/moviesApi";
import { MovieFilters } from "./TopFilter";

const VerticalCard = dynamic(() => import("@app/components/VerticalCard"));

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE = 28; // movies per request (a whole number of rows at every breakpoint)
const SKELETON_COUNT = 14;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Reference fields come back as an id or a populated object
const refTitle = (ref: unknown): string => {
  if (ref && typeof ref === "object") {
    const o = ref as Record<string, unknown>;
    const key = ["title", "name", "label"].find(
      (k) => typeof o[k] === "string" && (o[k] as string).trim() !== "",
    );
    return key ? String(o[key]) : "";
  }
  return "";
};

const namesOf = (refs: unknown, fallback: string[] = []) => {
  const names = [refs].flat().map(refTitle).filter(Boolean);
  return names.length ? names : fallback;
};

// "Jailer 2: The Return!" -> "jailer-2-the-return"
const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// 152 -> "2h 32min"
const formatDuration = (minutes: number) => {
  if (!minutes || minutes <= 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}h` : "", m ? `${m}min` : ""].filter(Boolean).join(" ");
};

// API movie -> the shape VerticalCard expects
const toCardMovie = (m: IMovies): Movie => ({
  id: m._id,
  title: m.title,
  href: `/movies-details/${slugify(m.title) || "movie"}/${m._id}`,
  // Swapped: card shows the backdrop, hover popup shows the poster.
  poster: m.backdropUrl || m.posterUrl,
  hoverPoster: m.posterUrl || m.backdropUrl,
  badge: "",
  year: m.releaseDate ? String(new Date(m.releaseDate).getFullYear()) : "",
  rating: m.uaCertification || m.rating || "",
  duration: formatDuration(m.duration),
  language: namesOf(m.PopularLanguages, m.languages)[0] ?? "",
  description: m.shortDesc || m.description || "",
  genres: namesOf(m.PopularGenres, m.genres),
});

const has = (list: string[], wanted: string[]) =>
  wanted.length === 0 ||
  wanted.some((w) => list.some((v) => v.toLowerCase() === w.toLowerCase()));

// Applies the TopFilter selections (language, genre, sort) in the browser
const applyFilters = (movies: IMovies[], filters?: MovieFilters) => {
  if (!filters) return movies;

  const filtered = movies.filter((m) => {
    const languages = namesOf(m.PopularLanguages, m.languages);
    const genres = namesOf(m.PopularGenres, m.genres);
    return has(languages, filters.languages) && has(genres, filters.genres);
  });

  const time = (m: IMovies) => new Date(m.releaseDate || 0).getTime();
  const score = (m: IMovies) => m.averageRating || m.imdbRating || 0;

  switch (filters.sort) {
    case "latest":
      return [...filtered].sort((a, b) => time(b) - time(a));
    case "rating":
      return [...filtered].sort((a, b) => score(b) - score(a));
    case "az":
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    default:
      return filtered; // "popular": keep the API order
  }
};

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
      aria-label={error ? "Something went wrong" : "No movies found"}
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

      {/* clapperboard body */}
      <rect
        x="48"
        y="86"
        width="130"
        height="86"
        rx="12"
        fill="#1a1a26"
        stroke={`url(#${grad})`}
        strokeWidth="2.5"
      />
      {/* lower clapper bar */}
      <rect x="48" y="86" width="130" height="18" rx="4" fill="#2a2a3a" />
      <g fill="#ffffff" opacity="0.9">
        <path d="M60 86 h14 l-10 18 h-14z" />
        <path d="M92 86 h14 l-10 18 h-14z" />
        <path d="M124 86 h14 l-10 18 h-14z" />
        <path d="M156 86 h14 l-10 18 h-14z" />
      </g>
      {/* upper (open) clapper */}
      <g transform="rotate(-14 48 86)">
        <rect
          x="48"
          y="64"
          width="130"
          height="20"
          rx="5"
          fill={`url(#${grad})`}
        />
        <g fill="#ffffff" opacity="0.9">
          <path d="M62 64 h14 l-10 20 h-14z" />
          <path d="M94 64 h14 l-10 20 h-14z" />
          <path d="M126 64 h14 l-10 20 h-14z" />
          <path d="M158 64 h14 l-10 20 h-14z" />
        </g>
      </g>

      {/* play icon on the board */}
      <circle cx="100" cy="138" r="18" fill={`url(#${grad})`} opacity="0.18" />
      <path d="M94 126 L94 150 L114 138 Z" fill={`url(#${grad})`} />
      {/* text lines */}
      <rect x="130" y="128" width="34" height="5" rx="2.5" fill="#ffffff" opacity="0.25" />
      <rect x="130" y="140" width="24" height="5" rx="2.5" fill="#ffffff" opacity="0.15" />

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

const EmptyState = ({ title, text, error = false, children }: EmptyStateProps) => (
  <div className="flex flex-col items-center px-4 py-10 text-center md:py-16">
    <EmptyIllustration error={error} />
    <h3 className="mt-4 text-lg font-semibold text-white sm:text-xl">{title}</h3>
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
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

interface MoviesListProps extends Omit<NewOnMoviemartProps, "items"> {
  /**
   * Optional. Limit the list to one Home Page Section (e.g. "Film Trade").
   * Leave it out to show ALL movies.
   */
  sectionName?: string;
  /** Selections from TopFilter. Optional. */
  filters?: MovieFilters;
}

type Loaded = { scope: string; pages: Record<number, IMovies[]> };

const MoviesList = ({ sectionName, filters, onItemClick }: MoviesListProps) => {
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState<Loaded>({ scope: "", pages: {} });

  // Only look the section up when a section name was given
  const {
    data: options,
    isLoading: optionsLoading,
    isError: optionsError,
  } = useGetMovieFormOptionsQuery(undefined, { skip: !sectionName });

  const sectionId = useMemo(
    () =>
      sectionName
        ? options?.homeSection.find(
            (o) => o.label.trim().toLowerCase() === sectionName.toLowerCase(),
          )?.value
        : undefined,
    [options, sectionName],
  );

  const sectionMissing = !!sectionName && !!options && !sectionId;
  const waitingForSection = !!sectionName && !sectionId && !sectionMissing;
  const scope = sectionId ?? "all";

  const { data, isFetching, isError, refetch } = useGetMoviesQuery(
    { page, limit: PAGE_SIZE, homeSection: sectionId },
    { skip: waitingForSection || sectionMissing },
  );

  // Collect every page that has been loaded so "Load more" appends cards
  useEffect(() => {
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded((prev) => ({
      scope,
      pages: {
        ...(prev.scope === scope ? prev.pages : {}),
        [data.meta.page ?? page]: data.data,
      },
    }));
  }, [data, scope, page]);

  const allMovies = useMemo(() => {
    if (loaded.scope !== scope) return [];
    const seen = new Set<string>();
    return Object.keys(loaded.pages)
      .map(Number)
      .sort((a, b) => a - b)
      .flatMap((p) => loaded.pages[p])
      .filter((m) => !seen.has(m._id) && !!seen.add(m._id));
  }, [loaded, scope]);

  const items = useMemo(
    () => applyFilters(allMovies, filters).map(toCardMovie),
    [allMovies, filters],
  );

  const hasMore = !!data && data.meta.page < data.meta.totalPages;
  const initialLoading =
    optionsLoading ||
    waitingForSection ||
    (allMovies.length === 0 && isFetching);
  const failed = optionsError || (isError && allMovies.length === 0);

  // The card is a <Link> to the movie page, so no navigation is needed here.
  const handleClick = (item: Movie) => onItemClick?.(item);

  // Text for the empty state
  const empty = failed
    ? {
        title: "Something went wrong",
        text: "Could not load movies. Please check your connection and try again.",
      }
    : sectionMissing
      ? {
          title: "Section not found",
          text: `No home page section named “${sectionName}” was found.`,
        }
      : allMovies.length === 0
        ? {
            title: "No movies available",
            text: "There are no movies here right now. Please check back soon.",
          }
        : {
            title: "No movies match your filters",
            text: "Try changing or clearing the language and genre filters.",
          };

  return (
    <section className="theme-color min-h-screen py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-14 lg:pl-25">
        <Title
          title="Film Trade"
          subtitle="Discover the latest movies and shows"
          watermark="Search Movies"
          href=""
        />

        {/* Cards per row: 3 (mobile) -> 4 (sm) -> 5 (md) -> 6 (lg) -> 7 (xl) */}
        {initialLoading && !failed ? (
          <div
            aria-busy="true"
            className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7"
          >
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <div
                key={i}
                className="aspect-2/3 animate-pulse rounded-xl bg-white/6"
              />
            ))}
          </div>
        ) : failed || sectionMissing || items.length === 0 ? (
          <EmptyState title={empty.title} text={empty.text} error={failed}>
            {failed && (
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-5 cursor-pointer rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Try again
              </button>
            )}
            {/* Filters only apply to loaded movies, so keep loading if more exist */}
            {!failed && !sectionMissing && hasMore && (
              <LoadMoreButton
                loading={isFetching}
                onClick={() => setPage((p) => p + 1)}
              />
            )}
          </EmptyState>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
              {items.map((item) => (
                // min-w-0 lets a card shrink with its column instead of overflowing
                <div key={item.id} className="min-w-0">
                  <VerticalCard item={item} onClick={handleClick} />
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 text-center">
                <LoadMoreButton
                  loading={isFetching}
                  onClick={() => setPage((p) => p + 1)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Load more button                                                          */
/* -------------------------------------------------------------------------- */

const LoadMoreButton = ({
  loading,
  onClick,
}: {
  loading: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className="mt-4 cursor-pointer rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {loading ? "Loading..." : "Load more"}
  </button>
);

export default MoviesList;