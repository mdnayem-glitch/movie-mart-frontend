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
import { useGetPopularGenersQuery } from "@/store/popularGenersApi";
import { useGetMovieFormOptionsQuery } from "@/store/moviesApi";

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
      aria-label={isPrev ? "Previous genres" : "Next genres"}
      className={`absolute top-1/2 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white opacity-0 shadow-xl backdrop-blur-xl transition-all duration-300 hover:scale-110 group-hover:opacity-100 ${
        isPrev ? "-left-3" : "-right-2"
      } ${disabled ? "hidden!" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={13} /> : <FaAnglesRight size={13} />}
    </button>
  );
};

// mobile 2 | tablet 3 | small laptop 5 | desktop 7
const getCols = (width: number) =>
  width < 640 ? 2 : width < 1024 ? 3 : width < 1280 ? 5 : 7;

const PopularGeners = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(7);
  const mobile = cols === 2;

  const {
    data: genres = [],
    isLoading,
    isError,
    refetch,
  } = useGetPopularGenersQuery();

  // genre ka title: pehle API ke apne title se, na ho to form-options ke label se
  const { data: options } = useGetMovieFormOptionsQuery();
  const titleOf = useMemo(() => {
    const labels = new Map(
      (options?.PopularGenres ?? []).map((o) => [o.value, o.label]),
    );
    return (g: { _id: string }) =>
      (g as { title?: string }).title || labels.get(g._id) || "";
  }, [options]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const observer = new ResizeObserver(([entry]) =>
      setCols(getCols(entry.contentRect.width)),
    );
    observer.observe(box);

    return () => observer.disconnect();
  }, []);

  const settings = {
    dots: false,
    infinite: false,
    speed: 600,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: cols,
    slidesToScroll: cols - 1,
    swipeToSlide: true,
    arrows: !mobile,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  const gap = mobile ? "pr-2" : "pr-3";
  const pull = mobile ? "-mr-2" : "-mr-3";

  // Nothing to show: hide the whole section
  if (!isLoading && !isError && genres.length === 0) return null;

  return (
    <section className="theme-color py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="Popular Genres"
          subtitle="Watch what you love"
          watermark="GENRES"
        />

        {/* Always rendered, so the ResizeObserver can attach on first mount */}
        <div ref={boxRef} className="group relative">
          {isLoading ? (
            <div className="flex gap-3 py-1">
              {Array.from({ length: cols }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-video flex-1 animate-pulse rounded-xl bg-white/7"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="py-6 text-center text-sm text-white/70">
              Could not load genres.{" "}
              <button
                type="button"
                onClick={refetch}
                className="cursor-pointer underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className={pull}>
              <Slider {...settings}>
                {genres.map((genre, index) => {
                  const title = titleOf(genre);

                  return (
                    <div key={genre._id} className={`py-1 ${gap}`}>
                      <Link
                        href={`/movies-list?genre=${encodeURIComponent(title)}`}
                        draggable={false}
                        aria-label={title || `Genre ${index + 1}`}
                        className="group/card relative block overflow-hidden rounded-xl bg-white/7 p-[1.5px] outline-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(168,85,247,0.25)] focus-visible:ring-2 focus-visible:ring-fuchsia-500"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 animate-spin bg-[conic-gradient(from_0deg,transparent_0_65%,#8b5cf6_82%,#d946ef_100%)] opacity-0 transition-opacity duration-300 [animation-duration:2.5s] group-hover/card:opacity-100"
                        />
                        <div className="relative aspect-video overflow-hidden rounded-[calc(0.75rem-1.5px)] bg-[#12131a]">
                          <Image
                            src={genre.img}
                            alt={title}
                            fill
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

export default PopularGeners;
