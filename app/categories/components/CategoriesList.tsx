"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Title from "@/app/components/Title";
import type { IconType } from "react-icons";
import {
  FaBolt,
  FaClapperboard,
  FaFaceLaughSquint,
  FaFire,
  FaGhost,
  FaHeart,
  FaLandmark,
  FaMagnifyingGlass,
  FaMasksTheater,
  FaMusic,
  FaRocket,
} from "react-icons/fa6";

import {
  useGetMovieFormOptionsQuery,
  useGetMoviesQuery,
} from "@/store/moviesApi";
import { useGetWatchVideosQuery } from "@/store/watchVideosApi";
import { useGetMovieCategoriesQuery } from "@/store/movieCategory";
import { idOf, labelOf, toSlug } from "@app/movies-list/components/movieCard";

type Ref = Parameters<typeof idOf>[0];

type CategoryStyle = { icon: IconType; gradient: string };

// Full class strings so Tailwind can detect them at build time.
const STYLES: Record<string, CategoryStyle> = {
  action: { icon: FaBolt, gradient: "from-red-600/80 to-orange-500/60" },
  romance: { icon: FaHeart, gradient: "from-pink-600/80 to-rose-400/60" },
  comedy: {
    icon: FaFaceLaughSquint,
    gradient: "from-yellow-500/80 to-amber-400/60",
  },
  drama: {
    icon: FaMasksTheater,
    gradient: "from-purple-600/80 to-fuchsia-500/60",
  },
  thriller: { icon: FaFire, gradient: "from-slate-600/80 to-zinc-400/60" },
  horror: { icon: FaGhost, gradient: "from-emerald-700/80 to-teal-500/60" },
  "sci-fi": { icon: FaRocket, gradient: "from-sky-600/80 to-cyan-400/60" },
  mystery: {
    icon: FaMagnifyingGlass,
    gradient: "from-indigo-600/80 to-blue-400/60",
  },
  historical: {
    icon: FaLandmark,
    gradient: "from-amber-700/80 to-yellow-600/60",
  },
  musical: { icon: FaMusic, gradient: "from-violet-600/80 to-pink-400/60" },
};

const FALLBACK_GRADIENTS = [
  "from-red-600/80 to-orange-500/60",
  "from-purple-600/80 to-fuchsia-500/60",
  "from-sky-600/80 to-cyan-400/60",
  "from-emerald-700/80 to-teal-500/60",
  "from-amber-700/80 to-yellow-600/60",
  "from-indigo-600/80 to-blue-400/60",
];

const GRID_CLASSES =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5";

type CategoryCardProps = {
  title: string;
  slug: string;
  image?: string;
  icon: IconType;
  gradient: string;
  total: number;
};

const CategoryCard = ({
  title,
  slug,
  image,
  icon: Icon,
  gradient,
  total,
}: CategoryCardProps) => (
  <Link
    href={`/movies-list?category=${slug}`}
    draggable={false}
    aria-label={`Browse ${title}`}
    className="group relative flex h-28 flex-col justify-end overflow-hidden rounded-xl border border-white/10 bg-zinc-900 p-3 outline-hidden transition duration-300 hover:-translate-y-1 hover:border-white/30 focus-visible:ring-2 focus-visible:ring-red-500 md:h-32"
  >
    {/* Optional admin image */}
    {image && (
      <Image
        src={image}
        alt=""
        fill
        unoptimized
        sizes="(max-width: 767px) 50vw, 20vw"
        className="object-cover transition-transform duration-500 group-hover:scale-110"
      />
    )}

    {/* Colour wash */}
    <div
      className={`absolute inset-0 bg-linear-to-br ${gradient} ${
        image ? "opacity-60" : "opacity-70"
      } transition-opacity duration-300 group-hover:opacity-90`}
    />

    {/* Big faded icon */}
    <Icon
      aria-hidden="true"
      className="absolute -right-2 -top-2 size-16 rotate-12 text-white/20 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 md:size-20"
    />

    {/* Bottom black gradient so the title is always readable */}
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/90 via-black/50 to-transparent"
    />

    {/* Title + count */}
    <div className="relative">
      <h3
        title={title}
        className="line-clamp-1 text-base font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] md:text-lg"
      >
        {title}
      </h3>
      <p className="text-[11px] font-medium text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] md:text-xs">
        {total > 0 ? `${total} ${total === 1 ? "title" : "titles"}` : "Explore"}
      </p>
    </div>
  </Link>
);

const CategoriesList = () => {
  // Server and first client render both show the skeleton -> no hydration mismatch
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const {
    data: categoryData,
    isLoading,
    isError,
  } = useGetMovieCategoriesQuery();
  const { data: options } = useGetMovieFormOptionsQuery();
  // Same query as Home / MoviesList -> RTK cache is reused, no extra request
  const { data: moviesData } = useGetMoviesQuery({ limit: 50 });
  const { data: videosData } = useGetWatchVideosQuery({
    limit: 50,
    status: "published",
  });

  // category slug -> number of titles (movies + watch videos)
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    const bump = (name?: string) => {
      const key = name ? toSlug(name) : "";
      if (key) map.set(key, (map.get(key) ?? 0) + 1);
    };

    (moviesData?.data ?? []).forEach((m) =>
      bump(
        options?.category?.find((o) => o.value === idOf(m.category as Ref))
          ?.label || labelOf(m.category as Ref),
      ),
    );
    (videosData?.data ?? [])
      .filter((v) => v.isActive !== false && v.status === "published")
      .forEach((v) => bump(v.category));

    return map;
  }, [moviesData, videosData, options]);

  // Active categories only
  const categories = useMemo(
    () =>
      (categoryData ?? []).filter(
        (c) => c?.title && (!c.status || c.status === "active"),
      ),
    [categoryData],
  );

  return (
    <section className="relative isolate bg-[#08090d] py-20 md:py-10">
      {/* Background glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />

      <div className="mx-auto max-w-8xl px-2 pb-6 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="Browse by Category"
          subtitle="Find something for every mood"
          watermark="CATEGORIES"
        />

        {!mounted || isLoading ? (
          <div className={GRID_CLASSES}>
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-white/10 bg-zinc-900 md:h-32"
              />
            ))}
          </div>
        ) : categories.length ? (
          <div className={GRID_CLASSES}>
            {categories.map((cat, i) => {
              const slug = toSlug(cat.title);
              const style = STYLES[slug];

              return (
                <CategoryCard
                  key={cat._id}
                  title={cat.title}
                  slug={slug}
                  image={cat.categoryImg}
                  icon={style?.icon ?? FaClapperboard}
                  gradient={
                    style?.gradient ??
                    FALLBACK_GRADIENTS[i % FALLBACK_GRADIENTS.length]
                  }
                  total={counts.get(slug) ?? 0}
                />
              );
            })}
          </div>
        ) : (
          <p className="py-16 text-center text-white/70">
            {isError
              ? "Failed to load categories. Check the console / Network tab."
              : "No categories found"}
          </p>
        )}
      </div>
    </section>
  );
};

export default CategoriesList;