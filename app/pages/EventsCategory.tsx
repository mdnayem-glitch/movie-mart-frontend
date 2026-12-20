/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import { HiArrowUpRight } from "react-icons/hi2";
import {
  IEventCategory,
  useGetEventCategoriesQuery,
} from "@/store/eventCategoryApi";

/* ---------- Slider arrow ---------- */

interface ArrowProps {
  dir: "prev" | "next";
  className?: string;
  onClick?: () => void;
}

const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";
  const disabled = className.includes("slick-disabled");

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isPrev ? "Previous categories" : "Next categories"}
      className={`absolute top-1/2 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#1b1b25]/90 text-white shadow-xl backdrop-blur-xl transition-all duration-300 hover:scale-110 hover:border-fuchsia-400/50 hover:bg-fuchsia-600 ${
        isPrev ? "-left-3" : "-right-3"
      } ${disabled ? "hidden!" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={13} /> : <FaAnglesRight size={13} />}
    </button>
  );
};

/* ---------- Category card ---------- */

interface CategoryCardProps {
  category: IEventCategory;
  index: number;
  mobile: boolean;
}

const CategoryCard = ({ category, index, mobile }: CategoryCardProps) => (
  <Link
    href={`/events?categoryId=${category._id}`}
    draggable={false}
    className="group/card relative block overflow-hidden rounded-2xl bg-white/7 p-[1.5px] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_35px_rgba(168,85,247,0.25)]"
  >
    <span
      aria-hidden="true"
      className="absolute left-1/2 top-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 animate-spin bg-[conic-gradient(from_0deg,transparent_0_65%,#8b5cf6_82%,#d946ef_100%)] opacity-0 transition-opacity duration-300 [animation-duration:2.5s] group-hover/card:opacity-100"
    />

    <div
      className={`relative flex items-center rounded-[calc(1rem-1.5px)] bg-[#12131a] transition-colors duration-300 group-hover/card:bg-[#181a24] ${
        mobile ? "min-h-20 gap-2 p-2" : "min-h-28 gap-3.5 p-4"
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10 transition-all duration-300 group-hover/card:rounded-full group-hover/card:ring-fuchsia-400/60 ${
          mobile ? "size-9" : "size-14"
        }`}
      >
        {category.image && (
          <Image
            src={category.image}
            alt={category.name}
            fill
            sizes="56px"
            draggable={false}
            className="object-cover transition-transform duration-500 group-hover/card:scale-125"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        {!mobile && (
          <span className="mb-1 block text-[9px] font-bold tracking-widest text-white/30">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <h3
          className={`line-clamp-2 font-bold leading-snug text-white/90 transition-colors group-hover/card:text-fuchsia-300 ${
            mobile ? "text-[10px]" : "text-sm"
          }`}
        >
          {category.name}
        </h3>
      </div>

      {!mobile && (
        <HiArrowUpRight
          size={15}
          className="absolute bottom-3 right-3 text-white/20 transition-all duration-300 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 group-hover/card:text-fuchsia-400"
        />
      )}
    </div>
  </Link>
);

/* ---------- Section ---------- */

const getCols = (width: number) =>
  width < 768 ? 3 : width < 1100 ? 4 : width < 1300 ? 5 : 6;

const EventsCategory = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);
  const mobile = cols === 3;

  const {
    data: categories = [],
    isLoading,
    isError,
    refetch,
  } = useGetEventCategoriesQuery({ isActive: true });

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
    slidesToScroll: mobile ? 3 : 2,
    swipeToSlide: true,
    arrows: !mobile,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  const gap = mobile ? "pr-2" : "pr-3";
  const pull = mobile ? "-mr-2" : "-mr-3";

  if (!isLoading && !isError && categories.length === 0) return null;

  return (
    <section className="relative overflow-x-clip theme-color py-2 md:py-1">
      <div className="pointer-events-none absolute -right-40 top-0 h-80 w-80 rounded-full bg-purple-600/10 blur-[120px]" />

      <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-8 lg:pl-25">
        <div ref={boxRef} className="group relative">
          {isLoading ? (
            <div className="flex gap-3 py-2">
              {Array.from({ length: cols }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 animate-pulse rounded-2xl bg-white/7 ${
                    mobile ? "h-20" : "h-28"
                  }`}
                />
              ))}
            </div>
          ) : isError ? (
            <div className="py-6 text-center text-sm text-white/70">
              Could not load categories.{" "}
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
                {categories.map((category, index) => (
                  <div key={category._id} className={`py-2 ${gap}`}>
                    <CategoryCard
                      category={category}
                      index={index}
                      mobile={mobile}
                    />
                  </div>
                ))}
              </Slider>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default EventsCategory;
