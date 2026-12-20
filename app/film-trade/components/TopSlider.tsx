"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaPlay } from "react-icons/fa";

import { useGetMoviesQuery } from "@/store/moviesApi";
import ThemeBtn from "@/app/components/ThemeBtn";
import WatchlistButton from "@/app/components/WatchlistButton";

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const AUTOPLAY_MS = 6000;
const VISIBLE_THUMBS = 5;
const GAP = "0.5rem";

const SECTION = "relative h-screen min-h-225 theme-color text-white";
const CONTENT =
  "relative z-10 mx-auto flex h-full max-w-8xl flex-col justify-end gap-8 px-5 pb-2 sm:pl-5 md:flex-row md:items-end md:justify-between md:pb-14 md:pr-8 lg:pl-25";
const THUMB_VARS = "[--w:2.5rem] sm:[--w:4rem] lg:[--w:6rem]";
const ARROW =
  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition hover:bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

// API se aane wale movie ke fields (sirf jo yahan use hote hain)
interface Movie {
  _id: string;
  title: string;
  MovieNameImg?: string;
  backdropUrl?: string;
  posterUrl?: string;
  shortDesc?: string;
  description?: string;
  releaseDate?: string;
  duration?: number;
  uaCertification?: string;
  rating?: string;
  languages?: string[];
  genres?: string[];
  homeBanner?: boolean;
  isActive?: boolean;
  order?: number;
}

interface Slide {
  id: string;
  name: string;
  href: string; // /movies-details/<slug>/<id>
  banner: string;
  titleImg?: string;
  description?: string;
  meta: string; // year • certificate • duration • languages
  tags: string[];
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// "Batware 1947" -> "batware-1947"
const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// 250 -> "4h 10m"
const formatDuration = (mins?: number) => {
  if (!mins) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ");
};

// Response { data: [...] } ya seedha [...] dono chalega
const toMovies = (res: unknown): Movie[] => {
  if (Array.isArray(res)) return res;
  const inner = (res as { data?: unknown } | undefined)?.data;
  return Array.isArray(inner) ? inner : [];
};

const toSlide = (m: Movie): Slide => ({
  id: m._id,
  name: m.title,
  href: `/movies-details/${slugify(m.title)}/${m._id}`,
  banner: m.posterUrl || m.backdropUrl || "",
  titleImg: m.MovieNameImg || undefined,
  description: m.shortDesc || m.description?.trim() || undefined,
  meta: [
    m.releaseDate ? new Date(m.releaseDate).getFullYear() : "",
    m.uaCertification || m.rating,
    formatDuration(m.duration),
    m.languages?.join(", "),
  ]
    .filter(Boolean)
    .join("  •  "),
  tags: (m.genres ?? []).map(capitalize),
});

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

const Bone = ({ className }: { className: string }) => (
  <div className={`rounded-md bg-white/10 ${className}`} />
);

const BannerSkeleton = () => (
  <section className={SECTION} aria-busy="true" aria-label="Loading banner">
    <div className={`${CONTENT} animate-pulse`}>
      <div className="w-full max-w-xl">
        <Bone className="h-32 w-72 max-w-full" />
        <Bone className="mt-4 h-4 w-56" />
        <Bone className="mt-4 h-4 w-full" />
        <Bone className="mt-3 h-4 w-4/5" />
        <Bone className="mt-5 h-4 w-64 max-w-full" />
        <div className="mt-6 flex gap-3">
          <Bone className="h-12 w-36 rounded-xl" />
          <Bone className="h-12 w-12 rounded-lg" />
        </div>
      </div>

      <div className={`flex items-center gap-2 ${THUMB_VARS}`}>
        <Bone className="h-9 w-9 rounded-full" />
        <div className="flex gap-2 p-1">
          {Array.from({ length: VISIBLE_THUMBS }, (_, i) => (
            <Bone key={i} className="aspect-video w-(--w)" />
          ))}
        </div>
        <Bone className="h-9 w-9 rounded-full" />
      </div>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Slide info                                                                */
/* -------------------------------------------------------------------------- */

const SlideInfo = ({
  slide,
  isActive,
}: {
  slide: Slide;
  isActive: boolean;
}) => {
  const router = useRouter();

  return (
    <div
      inert={!isActive}
      className={`col-start-1 row-start-1 transition-all duration-700 ${
        isActive
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      {slide.titleImg ? (
        <Image
          src={slide.titleImg}
          alt={slide.name}
          width={600}
          height={300}
          loading="eager"
          unoptimized
          className="h-auto max-h-50 w-auto max-w-full object-contain object-left"
        />
      ) : (
        <h1 className="text-4xl font-extrabold uppercase leading-tight text-yellow-400 sm:text-5xl lg:text-6xl">
          {slide.name}
        </h1>
      )}

      {slide.meta && (
        <p className="mt-4 whitespace-pre-wrap text-sm font-medium text-white/80">
          {slide.meta}
        </p>
      )}

      {slide.description && (
        <p className="mt-3 line-clamp-3 text-sm leading-7 text-white/70 sm:text-base">
          {slide.description}
        </p>
      )}

      {slide.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-white/80">
          {slide.tags.map((tag, i) => (
            <span key={tag} className="whitespace-nowrap">
              {tag}
              {i < slide.tags.length - 1 && (
                <span className="ml-3 text-blue-400/70">|</span>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-center gap-3">
        <div onClick={() => router.push(slide.href)}>
          <ThemeBtn
            text="Watch Now"
            icon={<FaPlay className="h-3.5 w-3.5" />}
            className="max-w-xl min-w-0! cursor-pointer rounded-xl border border-blue-400/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_0_20px_rgba(0,100,255,0.2)] hover:from-blue-500 hover:to-cyan-400"
          />
        </div>
        <WatchlistButton itemId={slide.id} enabled={isActive} />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Banner                                                                    */
/* -------------------------------------------------------------------------- */

const TopSlider = () => {
  const { data, isLoading, isError, refetch } = useGetMoviesQuery();
  const [index, setIndex] = useState(0);

  const slides = useMemo(
    () =>
      toMovies(data)
        .filter((m) => m.homeBanner === true && m.isActive !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(toSlide)
        .filter((s) => s.banner),
    [data],
  );

  const total = slides.length;
  const active = index < total ? index : 0;
  const visible = Math.min(VISIBLE_THUMBS, total);
  const offset = Math.max(0, Math.min(active - (visible - 1), total - visible));

  const go = (step: number) => setIndex((active + step + total) % total);

  // Autoplay
  useEffect(() => {
    if (total < 2) return;
    const timer = setTimeout(() => setIndex((active + 1) % total), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [active, total]);

  if (isLoading) return <BannerSkeleton />;

  if (isError)
    return (
      <section className={`${SECTION} flex items-center justify-center`}>
        <button
          type="button"
          onClick={() => refetch()}
          className="cursor-pointer text-white/70 underline"
        >
          Could not load banners. Retry
        </button>
      </section>
    );

  if (!total) return null;

  return (
    <section className={SECTION}>
      {/* Background slides */}
      {slides.map((s, i) => (
        <Image
          key={s.id}
          src={s.banner}
          alt=""
          fill
          sizes="100vw"
          quality={100}
          unoptimized
          loading={i === 0 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "auto"}
          className={`object-cover object-top transition-opacity duration-1000 ${
            i === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <div className="absolute inset-0 bg-linear-to-r from-[#08090d] via-[#08090d]/60 to-transparent" />
      <div className="absolute inset-0 bg-linear-to-t from-[#08090d] via-transparent to-[#08090d]/20" />

      <div className={CONTENT}>
        {/* Slide details */}
        <div className="grid max-w-xl">
          {slides.map((s, i) => (
            <SlideInfo key={s.id} slide={s} isActive={i === active} />
          ))}
        </div>

        {/* Thumbnails + arrows */}
        {total > 1 && (
          <div className={`flex items-center gap-2 ${THUMB_VARS}`}>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous slide"
              className={ARROW}
            >
              <FaChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div
              className="overflow-hidden p-1"
              style={{
                width: `calc(${visible} * var(--w) + ${visible - 1} * ${GAP} + 0.5rem)`,
              }}
            >
              <div
                className="flex gap-2 transition-transform duration-500"
                style={{
                  transform: `translateX(calc(${-offset} * (var(--w) + ${GAP})))`,
                }}
              >
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${s.name}`}
                    aria-current={i === active}
                    className={`relative aspect-video w-(--w) shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition ${
                      i === active
                        ? "scale-105 border-white"
                        : "border-transparent opacity-50 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={s.banner}
                      alt=""
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next slide"
              className={ARROW}
            >
              <FaChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default TopSlider;
