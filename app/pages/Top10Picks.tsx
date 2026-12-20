"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import Title from "../components/Title";
import {
  useGetMovieFormOptionsQuery,
  useGetMoviesQuery,
} from "@/store/moviesApi";
import { idOf, labelOf } from "../movies-list/components/movieCard";

const SECTION_TITLE = "Top 10 Picks";

// "🔥 Top 10  Picks" -> "top10picks"
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const TARGET = normalize(SECTION_TITLE);

// Homepage bhi isse use karta hai, taaki Top 10 Picks dusre slider mein na aaye
export const isTop10Label = (label?: string) =>
  !!label && normalize(label) === TARGET;

const arrowClass =
  "absolute top-1/2 z-20 hidden h-12 w-9 -translate-y-1/2 cursor-pointer place-items-center bg-black/70 text-white opacity-0 transition hover:bg-black group-hover:opacity-100 disabled:pointer-events-none disabled:!opacity-0 md:grid";

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <section className="relative isolate bg-[#556bc6] py-2 md:py-1">
    <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-[#08090d] via-[#08090d]/30 to-[#08090d]" />
    <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
      <Title
        title={SECTION_TITLE}
        subtitle="Discover the latest movies and shows"
        watermark="WATCH MOVIES"
        href="/movies-list"
      />
      {children}
    </div>
  </section>
);

export const Top10PicksSkeleton = () => (
  <Wrapper>
    <div aria-busy="true" className="flex overflow-hidden">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex shrink-0 items-end pr-2 md:pr-4">
          <div className="mr-1 h-20 w-10 animate-pulse rounded-md bg-white/10 md:h-28 md:w-16" />
          <div className="aspect-2/3 w-28 animate-pulse rounded-xl bg-white/10 md:w-48" />
        </div>
      ))}
    </div>
  </Wrapper>
);

const Top10Picks = () => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const { data: options, isLoading: optionsLoading } =
    useGetMovieFormOptionsQuery();

  // Same args as the homepage -> one shared request (RTK cache)
  const { data, isLoading: moviesLoading } = useGetMoviesQuery({ limit: 50 });

  // Ids of every "Top 10 Picks" entry in the Home Page Section Title dropdown
  const titleIds = useMemo(
    () =>
      (options?.homeSectionTitle ?? [])
        .filter((o) => isTop10Label(o.label))
        .map((o) => o.value),
    [options],
  );

  // Only movies whose Home Page Section Title is "Top 10 Picks"
  const items = useMemo(
    () =>
      (data?.data ?? [])
        .filter((m) => {
          if (m.isActive === false) return false;
          const id = idOf(m.homeSectionTitle);
          return (
            (!!id && titleIds.includes(id)) ||
            isTop10Label(labelOf(m.homeSectionTitle))
          );
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .slice(0, 10),
    [data, titleIds],
  );

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, items]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (optionsLoading || moviesLoading) return <Top10PicksSkeleton />;
  if (items.length === 0) return null;

  return (
    <Wrapper>
      <div className="group relative">
        <button
          type="button"
          aria-label="Previous"
          disabled={!canPrev}
          onClick={() => scrollByPage(-1)}
          className={`${arrowClass} left-0 rounded-r-lg`}
        >
          <FaAnglesLeft size={12} />
        </button>

        <div
          ref={scrollerRef}
          onScroll={updateArrows}
          className="-my-4 flex snap-x snap-proximity overflow-x-auto overflow-y-hidden py-4 scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          {items.map((m, index) => (
            <div key={m._id} className="shrink-0 snap-start pr-2 md:pr-4">
              <Link
                href={`/movies-details/${m.title}/${m._id}`}
                draggable={false}
                aria-label={`#${index + 1} ${m.title}`}
                className="group/card flex cursor-pointer items-end outline-hidden"
              >
                <span className="relative z-10 -mr-9 select-none bg-linear-to-b from-white via-white to-white/90 bg-clip-text text-[6rem] font-black leading-none text-transparent md:-mr-17 md:text-[8rem]">
                  {index + 1}
                </span>

                <div className="relative aspect-2/3 w-28 shrink-0 overflow-hidden rounded-xl bg-white/10 transition-transform duration-300 group-hover/card:scale-105 group-focus-visible/card:ring-2 group-focus-visible/card:ring-red-500 md:w-48">
                  <Image
                    // vertical image = backdropUrl (posterUrl is only the fallback)
                    src={m.backdropUrl || m.posterUrl}
                    alt={m.title}
                    fill
                    draggable={false}
                    sizes="(min-width: 768px) 192px, 112px"
                    className="object-cover"
                  />
                </div>
              </Link>
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Next"
          disabled={!canNext}
          onClick={() => scrollByPage(1)}
          className={`${arrowClass} right-0 rounded-l-lg`}
        >
          <FaAnglesRight size={12} />
        </button>
      </div>
    </Wrapper>
  );
};

export default Top10Picks;
