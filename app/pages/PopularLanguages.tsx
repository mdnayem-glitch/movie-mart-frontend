/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import Title from "../components/Title";
import { useGetPopularLanguagesQuery } from "@/store/popularLanguagesApi";
import { useGetMovieFormOptionsQuery } from "@/store/moviesApi";

/* ---------- Arrows ---------- */

interface ArrowProps {
  dir: "prev" | "next";
  className?: string; // injected by slick; contains "slick-disabled" at the ends
  onClick?: () => void; // injected by slick
}

const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";
  const disabled = className.includes("slick-disabled");

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isPrev ? "Previous languages" : "Next languages"}
      className={`absolute top-1/2 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#1b1b25]/90 text-white opacity-0 shadow-xl backdrop-blur-xl transition-all duration-300 hover:scale-110 hover:bg-linear-to-r hover:from-[#6B2D5C] hover:to-[#F0983E] group-hover:opacity-100 ${
        isPrev ? "-left-3" : "-right-2"
      } ${disabled ? "hidden!" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={13} /> : <FaAnglesRight size={13} />}
    </button>
  );
};

/* ---------- Layout helpers ---------- */

// Cards per view for a given slider width (px).
// mobile 2 | tablet 3 | small laptop 5 | desktop 7
const getCols = (width: number) =>
  width < 640 ? 2 : width < 1024 ? 3 : width < 1280 ? 5 : 7;

// Placeholder cards shown while the languages load
const SkeletonRow = ({ cols, gap }: { cols: number; gap: string }) => (
  <div
    aria-hidden="true"
    className={`grid ${gap}`}
    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
  >
    {Array.from({ length: cols }, (_, i) => (
      <div
        key={i}
        className="aspect-video animate-pulse rounded-xl bg-white/7"
      />
    ))}
  </div>
);

/* ---------- Component ---------- */

const PopularLanguages = () => {
  const { data, isLoading, isError } = useGetPopularLanguagesQuery();
  const languages = data ?? [];

  // language ka title: pehle API ke apne title se, na ho to form-options ke label se
  const { data: options } = useGetMovieFormOptionsQuery();
  const titleOf = useMemo(() => {
    const labels = new Map(
      (options?.PopularLanguages ?? []).map((o) => [o.value, o.label]),
    );
    return (l: { _id: string }) =>
      (l as { title?: string }).title || labels.get(l._id) || "";
  }, [options]);

  const boxRef = useRef<HTMLDivElement>(null);
  // Initial value matches desktop so there's no layout jump on first render.
  const [cols, setCols] = useState(7);
  const mobile = cols === 2;

  // Hide the whole section when there is nothing to show
  const isHidden = !isLoading && (isError || languages.length === 0);

  // Decide the layout from the slider's own width, so it works in any frame.
  // Re-runs when the section appears, because the box isn't mounted while hidden.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const observer = new ResizeObserver(([entry]) =>
      setCols(getCols(entry.contentRect.width)),
    );
    observer.observe(box);

    return () => observer.disconnect();
  }, [isHidden]);

  if (isHidden) return null;

  const settings = {
    dots: false,
    infinite: false,
    speed: 600,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: cols,
    slidesToScroll: Math.max(cols - 1, 1),
    swipeToSlide: true,
    arrows: !mobile,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  // Same gap everywhere: each slide pads its right side, and the slider is
  // pulled back by the same amount so the last card meets the edge.
  const gap = mobile ? "pr-2" : "pr-3";
  const pull = mobile ? "-mr-2" : "-mr-3";
  const skeletonGap = mobile ? "gap-2" : "gap-3";

  return (
    <section className="theme-color py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="Popular Languages"
          subtitle="Watch in the language you love"
          watermark="LANGUAGES"
        />

        <div ref={boxRef} className="group relative" aria-busy={isLoading}>
          {isLoading ? (
            <SkeletonRow cols={cols} gap={skeletonGap} />
          ) : (
            <div className={pull}>
              <Slider {...settings}>
                {languages.map((language, index) => {
                  const title = titleOf(language);

                  return (
                    <div key={language._id} className={`py-1 ${gap}`}>
                      {/* Outer shell: clips the spinning gradient into a 1.5px "snake" border */}
                      <Link
                        href={`/movies-list?language=${encodeURIComponent(title)}`}
                        draggable={false}
                        aria-label={title || `Language ${index + 1}`}
                        className="group/card relative block overflow-hidden rounded-xl bg-white/7 p-[1.5px] outline-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(168,85,247,0.25)] focus-visible:ring-2 focus-visible:ring-fuchsia-500"
                      >
                        {/* Spinning gradient, visible only on hover */}
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 animate-spin bg-[conic-gradient(from_0deg,transparent_0_65%,#8b5cf6_82%,#d946ef_100%)] opacity-0 transition-opacity duration-300 [animation-duration:2.5s] group-hover/card:opacity-100"
                        />

                        {/* Image only */}
                        <div className="relative aspect-video overflow-hidden rounded-[calc(0.75rem-1.5px)] bg-[#12131a]">
                          <Image
                            src={language.img}
                            alt={title}
                            fill
                            unoptimized
                            sizes="(min-width: 1280px) 14vw, (min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
                            draggable={false}
                            className="object-cover"
                          />
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </Slider>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default PopularLanguages;
