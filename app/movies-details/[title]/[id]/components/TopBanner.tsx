"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import Image from "next/image";
import React, { useState } from "react";
import { FaPlay } from "react-icons/fa6";
import {
  HiCalendarDays,
  HiClock,
  HiLanguage,
  HiStar,
  HiTag,
} from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface BannerMovie {
  _id: string;
  title: string;
  /** Short description (clamped to 3 lines) */
  description: string;
  /** Image shown INSIDE the card on the right (vertical, 2:3) */
  backdrop: string;
  /** Image used as the full banner BACKGROUND */
  poster: string;
  badge: string; // e.g. "TOP 10", "Premium", "New"
  rating: number; // out of 10
  formats: string[]; // e.g. ["2D", "3D", "Atmos", "Dolby"]
  languages: string[];
  duration: string;
  categories: string[];
  releaseDate: string;
}

interface TopBannerProps {
  movie?: BannerMovie | null;
}

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

const Meta = ({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <span className="flex items-center gap-1.5 text-sm font-semibold text-white/85 md:text-base">
    <span className="text-[#F0983E]">{icon}</span>
    {children}
  </span>
);

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-semibold text-white md:text-sm">
    {children}
  </span>
);

/** Reusable pulse block */
const Bone = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-white/10 ${className}`} />
);

/* -------------------------------------------------------------------------- */
/*  Full banner skeleton (use while data is loading)                          */
/* -------------------------------------------------------------------------- */

export const TopBannerSkeleton = () => (
  <section className="theme-color px-3 pt-3 sm:px-6 lg:pl-25">
    <div className="relative mx-auto flex min-h-115 max-w-8xl items-end overflow-hidden rounded-3xl border border-white/10 bg-[#12131a] md:min-h-130 md:items-center">
      <div
        aria-hidden
        className="absolute inset-0 animate-pulse bg-linear-to-t from-[#0b0b10] to-[#1a1b24]"
      />

      <div className="relative z-10 flex w-full flex-col gap-6 p-5 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10 md:px-12 md:py-10">
        {/* Left: details */}
        <div className="order-2 w-full max-w-xl md:order-1">
          <Bone className="h-10 w-3/4 md:h-12" />

          <div className="mt-4 flex flex-wrap gap-2">
            <Bone className="h-7 w-20 rounded-full" />
            <Bone className="h-7 w-12" />
            <Bone className="h-7 w-12" />
            <Bone className="h-7 w-14" />
          </div>

          <div className="mt-5 flex gap-5">
            <Bone className="h-5 w-28" />
            <Bone className="h-5 w-32" />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Bone className="h-7 w-20 rounded-full" />
            <Bone className="h-7 w-20 rounded-full" />
            <Bone className="h-7 w-24 rounded-full" />
            <Bone className="h-7 w-20 rounded-full" />
          </div>

          <div className="mt-5 border-t border-white/10 pt-4">
            <Bone className="h-4 w-full" />
            <Bone className="mt-2 h-4 w-full" />
            <Bone className="mt-2 h-4 w-2/3" />
            <Bone className="mt-5 h-12 w-full rounded-xl sm:w-44" />
          </div>
        </div>

        {/* Right: card */}
        <div className="order-1 flex w-full justify-center md:order-2 md:w-auto md:shrink-0">
          <div className="aspect-2/3 w-48 animate-pulse rounded-2xl border border-white/15 bg-white/10 sm:w-56 md:w-64 lg:w-72 xl:w-80" />
        </div>
      </div>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

const TopBanner = ({ movie }: TopBannerProps) => {
  const [bgLoaded, setBgLoaded] = useState(false);
  const [cardLoaded, setCardLoaded] = useState(false);

  // No data yet -> show skeleton
  if (!movie) return <TopBannerSkeleton />;

  return (
    <section className="theme-color px-3 pt-3 sm:px-6 lg:pl-25">
      <div className="relative mx-auto flex min-h-115 max-w-8xl items-end overflow-hidden rounded-3xl border border-white/10 bg-[#12131a] md:min-h-130 md:items-center">
        {/* Background skeleton (visible until bg image loads) */}
        {!bgLoaded && (
          <div
            aria-hidden
            className="absolute inset-0 animate-pulse bg-linear-to-t from-[#0b0b10] to-[#1a1b24]"
          />
        )}

        {/* Background image (now uses the POSTER) */}
        <Image
          aria-hidden
          src={movie.poster}
          alt=""
          fill
          priority
          sizes="100vw"
          onLoad={() => setBgLoaded(true)}
          className={`object-cover object-center transition-opacity duration-500 ${
            bgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Readability scrims: left-to-right on desktop, bottom-up on mobile */}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-[#0b0b10] via-[#0b0b10]/80 to-transparent md:bg-linear-to-r md:from-[#0b0b10] md:via-[#0b0b10]/80 md:to-[#0b0b10]/20"
        />
        <div
          aria-hidden
          className="absolute -right-24 -top-24 size-80 rounded-full bg-[#F0983E]/15 blur-3xl"
        />

        <div className="relative z-10 flex w-full flex-col gap-6 p-5 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10 md:px-12 md:py-10">
          {/* Left: details */}
          <div className="order-2 max-w-xl md:order-1">
            <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl">
              {movie.title}
            </h1>

            {/* Rating + formats */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 rounded-full bg-[#F0983E]/15 px-3 py-1 text-sm font-bold text-[#F0983E]">
                <HiStar size={16} />
                {movie.rating.toFixed(1)}
                <span className="font-semibold text-[#F0983E]/70">/10</span>
              </span>
              {movie.formats.map((format) => (
                <span
                  key={format}
                  className="rounded-md border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-bold text-white/90"
                >
                  {format}
                </span>
              ))}
            </div>

            {/* Duration + release date */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Meta icon={<HiClock size={18} />}>{movie.duration}</Meta>
              <Meta icon={<HiCalendarDays size={18} />}>
                {movie.releaseDate}
              </Meta>
            </div>

            {/* Language + category chips */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <HiLanguage size={18} className="text-[#F0983E]" />
              {movie.languages.map((l) => (
                <Chip key={l}>{l}</Chip>
              ))}
              <span className="mx-1 h-4 w-px bg-white/20" />
              <HiTag size={17} className="text-[#F0983E]" />
              {movie.categories.map((c) => (
                <Chip key={c}>{c}</Chip>
              ))}
            </div>

            {/* Bottom: description + action, separated from the meta above */}
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="line-clamp-3 text-sm leading-relaxed text-white/70 md:text-base">
                {movie.description}
              </p>

              <div className="mt-5 flex">
                <ThemeBtn
                  text="Enquiry Now"
                  icon={<FaPlay />}
                  url={`/film-trade/enquiry/${movie._id}`}
                  className="w-full min-w-0! cursor-pointer rounded-xl border border-white/15 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 text-white shadow-[0_8px_24px_rgba(240,152,62,0.25)] transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98] sm:w-auto"
                />
              </div>
            </div>
          </div>

          {/* Right: card (now uses the BACKDROP) + badge */}
          <div className="order-1 flex w-full justify-center md:order-2 md:w-auto md:shrink-0">
            <div className="relative aspect-2/3 w-48 overflow-hidden rounded-2xl border border-white/15 bg-[#12131a] shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:w-56 md:w-64 lg:w-72 xl:w-80">
              {/* Card skeleton (visible until image loads) */}
              {!cardLoaded && (
                <div
                  aria-hidden
                  className="absolute inset-0 animate-pulse bg-white/10"
                />
              )}

              <Image
                src={movie.backdrop}
                alt={`${movie.title} poster`}
                fill
                sizes="(min-width: 1280px) 320px, (min-width: 1024px) 288px, (min-width: 768px) 256px, (min-width: 640px) 224px, 192px"
                priority
                onLoad={() => setCardLoaded(true)}
                className={`object-cover transition-opacity duration-500 ${
                  cardLoaded ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Badge */}
              <span className="absolute left-3 top-3 z-10 rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-lg md:text-xs">
                {movie.badge}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TopBanner;
