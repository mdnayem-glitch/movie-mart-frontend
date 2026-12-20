/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";

import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import Title from "@/app/components/Title";
import VerticalCard from "@/app/components/VerticalCard";
import { GetMoviesParams, IMovies, useGetMoviesQuery } from "@/store/moviesApi";

/* -------------------------------------------------------------------------- */
/*  Types (derived from VerticalCard, so they always match it)                */
/* -------------------------------------------------------------------------- */

type CardProps = ComponentProps<typeof VerticalCard>;
type CardItem = CardProps["item"];

interface UpcomingMoviesProps {
  onItemClick?: CardProps["onClick"];
}

interface ArrowProps {
  dir: "prev" | "next";
  className?: string; // injected by slick; contains "slick-disabled" at the ends
  onClick?: () => void; // injected by slick
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Stable object: a new object on every render would refetch
const UPCOMING_QUERY: GetMoviesParams = {
  status: "upcoming",
  limit: 20,
  sortBy: "releaseDate",
  sortOrder: "asc",
};

const formatDuration = (minutes?: number): string => {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
};

// Badge text shown on the card. Change the labels here if you want different text.
const getBadge = (m: IMovies): string => {
  if (m.releaseDate) {
    const date = new Date(m.releaseDate);
    if (!Number.isNaN(date.getTime())) {
      const label = date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      return `Releasing ${label}`;
    }
  }
  return "UPCOMING";
};

// API movie -> VerticalCard item
// Card image  = backdropUrl (falls back to posterUrl)
// Hover image = posterUrl   (falls back to backdropUrl)
const toCardMovie = (m: IMovies): CardItem =>
  ({
    // API id is a string; the cast keeps this compiling if the card type says number
    id: m._id as unknown as CardItem["id"],
    title: m.title,
    poster: m.backdropUrl || m.posterUrl,
    hoverPoster: m.posterUrl || m.backdropUrl,
    badge: getBadge(m),
    year: m.releaseDate ? String(new Date(m.releaseDate).getFullYear()) : "",
    rating: m.uaCertification || m.rating,
    duration: formatDuration(m.duration),
    language: m.originalLanguage || m.languages?.[0] || "",
    description: m.shortDesc || m.description,
    genres: m.genres ?? [],
  }) as CardItem;

/* -------------------------------------------------------------------------- */
/*  Arrow                                                                     */
/* -------------------------------------------------------------------------- */

// Custom arrow: centred on the cards, hidden at the ends of the list.
const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrev ? "Previous movies" : "Next movies"}
      className={`absolute top-1/2 z-10 hidden h-12 w-9 -translate-y-1/2 cursor-pointer place-items-center bg-black/70 text-white opacity-0 transition hover:bg-black md:grid md:group-hover:opacity-100 ${
        isPrev ? "left-0 rounded-r-lg" : "right-0 rounded-l-lg"
      } ${className.includes("slick-disabled") ? "md:hidden" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={12} /> : <FaAnglesRight size={12} />}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/*  Responsive slides count                                                   */
/* -------------------------------------------------------------------------- */

// Mobile (<= 767px) = 2, tablet (768px - 1024px) = 3, desktop (> 1024px) = 6
const useSlidesToShow = (): number => {
  const [count, setCount] = useState<number>(6);

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setCount(w <= 767 ? 2 : w <= 1024 ? 3 : 6);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return count;
};

/* -------------------------------------------------------------------------- */
/*  Section wrapper (shared by skeleton, error and data states)               */
/* -------------------------------------------------------------------------- */

const Section = ({ children }: { children: ReactNode }) => (
  <section className="theme-color py-2 md:py-10">
    <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
      <Title
        title="Upcoming Movies"
        subtitle="Discover the latest movies and shows"
        watermark="Upcoming Movies"
        href="/film-trade"
      />
      {children}
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

export const UpcomingMoviesSkeleton = () => {
  const count = useSlidesToShow();

  return (
    <Section>
      <div
        aria-busy="true"
        aria-label="Loading upcoming movies"
        className="flex overflow-hidden"
      >
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="shrink-0 pr-2 md:pr-3"
            style={{ width: `${100 / count}%` }}
          >
            {/* Poster */}
            <div className="aspect-2/3 w-full animate-pulse rounded-xl bg-white/10" />
            {/* Title + meta */}
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded-md bg-white/10" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded-md bg-white/10" />
          </div>
        ))}
      </div>
    </Section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

const UpcomingMovies = ({ onItemClick }: UpcomingMoviesProps) => {
  const slidesToShow = useSlidesToShow();
  const { data, isLoading, isError, refetch } =
    useGetMoviesQuery(UPCOMING_QUERY);

  // Keep the API id as the React key (the card id may be typed as a number)
  const items = useMemo(
    () =>
      (data?.data ?? [])
        .filter((m) => m.status === "upcoming" && m.isActive !== false)
        .map((m) => ({ key: m._id, card: toCardMovie(m) })),
    [data],
  );

  // Loading: skeleton
  if (isLoading) return <UpcomingMoviesSkeleton />;

  // Error
  if (isError) {
    return (
      <Section>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm font-semibold text-white/70">
            Upcoming movies load nahi ho paayi.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-2.5 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
          >
            Try again
          </button>
        </div>
      </Section>
    );
  }

  // No upcoming movies: hide the whole section
  if (items.length === 0) return null;

  const settings = {
    dots: false,
    infinite: false,
    speed: 600,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    variableWidth: false, // slick sets the width, so the card must fill its slide
    slidesToShow,
    slidesToScroll: slidesToShow > 2 ? slidesToShow - 1 : 1,
    swipeToSlide: true,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  return (
    <Section>
      <div className="group relative">
        {/* key remounts the slider when the count changes so widths are recalculated */}
        <Slider key={slidesToShow} {...settings}>
          {items.map(({ key, card }) => (
            <div key={key} className="pr-2 md:pr-3 *:w-full!">
              <VerticalCard item={card} onClick={onItemClick} />
            </div>
          ))}
        </Slider>
      </div>
    </Section>
  );
};

export default UpcomingMovies;
