"use client";

import dynamic from "next/dynamic";
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import Title from "@/app/components/Title";
import { useGetMoviesQuery, type IMovies } from "@/store/moviesApi";

const VerticalCard = dynamic(() => import("@app/components/VerticalCard"));

/* -------------------------------------------------------------------------- */
/*  Helpers: API movie -> card item                                           */
/* -------------------------------------------------------------------------- */

const REF_LABEL_KEYS = ["title", "name", "genre", "language", "label"];

// Reference fields come back as an id or a populated object
const refTitle = (ref: unknown): string => {
  if (ref && typeof ref === "object") {
    const obj = ref as Record<string, unknown>;
    const key = REF_LABEL_KEYS.find(
      (k) => typeof obj[k] === "string" && (obj[k] as string).trim() !== "",
    );
    return key ? String(obj[key]) : "";
  }
  return "";
};

// Selected names from a multi-select reference; older movies use the saved text
const preferred = (refs: unknown, fallback: string[] = []): string[] => {
  const names = [refs].flat().map(refTitle).filter(Boolean);
  return Array.from(new Set(names.length ? names : fallback));
};

// 152 -> "2h 32min"
const formatDuration = (minutes?: number) => {
  if (!minutes || minutes <= 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
};

const toCardItem = (m: IMovies): Movie =>
  ({
    id: m._id,
    title: m.title,
    // vertical image first, horizontal image as fallback
    poster: m.backdropUrl || m.posterUrl,
    hoverPoster: m.posterUrl || m.backdropUrl,
    badge: m.status === "upcoming" ? "COMING SOON" : "",
    year: m.releaseDate ? String(new Date(m.releaseDate).getFullYear()) : "",
    rating: m.uaCertification || m.rating || "",
    duration: formatDuration(m.duration),
    language:
      preferred(m.PopularLanguages, m.languages)[0] || m.originalLanguage || "",
    description: m.shortDesc || m.description || "",
    genres: preferred(m.PopularGenres, m.genres).slice(0, 3),
  }) as unknown as Movie;

/* -------------------------------------------------------------------------- */
/*  Loading placeholder                                                       */
/* -------------------------------------------------------------------------- */

const CARD_LIMIT = 7;

const SkeletonCard = () => (
  <div className="min-w-0 animate-pulse">
    <div className="aspect-2/3 w-full rounded-lg bg-white/10" />
    <div className="mt-2 h-3 w-3/4 rounded bg-white/10" />
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

const PopularSearches = ({ items, onItemClick }: NewOnMoviemartProps) => {
  // Skipped when the parent passes its own items
  const { data, isLoading, isError } = useGetMoviesQuery(
    {
      page: 1,
      limit: CARD_LIMIT,
      sortBy: "imdbRating",
      sortOrder: "desc",
    },
    { skip: !!items?.length },
  );

  const list: Movie[] = items?.length
    ? items
    : (data?.data ?? []).map(toCardItem);

  return (
    <section className="theme-color min-h-screen py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-14 lg:pl-25">
        <Title
          title="Popular Searches"
          subtitle="Discover the latest movies and shows"
          watermark="Search Movies"
          href=""
        />

        {/* Cards per row: 3 (mobile) -> 4 (sm) -> 5 (md) -> 6 (lg) -> 7 (xl) */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {isLoading &&
            Array.from({ length: CARD_LIMIT }, (_, i) => (
              <SkeletonCard key={i} />
            ))}

          {/* min-w-0 lets a card shrink with its column instead of overflowing */}
          {!isLoading &&
            list.map((item) => (
              <div key={item.id} className="min-w-0">
                <VerticalCard item={item} onClick={onItemClick} />
              </div>
            ))}
        </div>

        {isError && !isLoading && (
          <p className="py-8 text-center text-sm text-red-400">
            Could not load movies. Please try again later.
          </p>
        )}
        {!isLoading && !isError && list.length === 0 && (
          <p className="py-8 text-center text-sm opacity-70">
            No movies available yet.
          </p>
        )}
      </div>
    </section>
  );
};

export default PopularSearches;
