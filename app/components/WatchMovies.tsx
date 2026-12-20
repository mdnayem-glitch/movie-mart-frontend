"use client";

import { memo, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import type { VerticalCardProps } from "@app/types/NewOnMoviemart";
import { FaLock } from "react-icons/fa6";

// Desktop hover preview size. PREVIEW_HEIGHT is used only to keep the popup
// inside the viewport, so keep it close to the real rendered height
// (image h-48 = 192px + details block).
const PREVIEW_WIDTH = 400;
const PREVIEW_HEIGHT = 410;
const VIEWPORT_MARGIN = 12;

const WatchMovies = ({ item, onClick }: VerticalCardProps) => {
  const [preview, setPreview] = useState<{ left: number; top: number } | null>(
    null,
  );

  // MoviesList sets badge to "FREE" or "PAID".
  const isFree = item.badge === "FREE";

  const openPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(hover: hover)").matches) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const width = Math.min(
      PREVIEW_WIDTH,
      window.innerWidth - 2 * VIEWPORT_MARGIN,
    );

    setPreview({
      left: Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.left, window.innerWidth - width - VIEWPORT_MARGIN),
      ),
      top: Math.max(
        VIEWPORT_MARGIN,
        Math.min(
          rect.top - 10,
          window.innerHeight - PREVIEW_HEIGHT - VIEWPORT_MARGIN,
        ),
      ),
    });
  };

  const href = item.href || `/watch-movies/${item.title}/${item.id}`;

  return (
    <>
      {/* Movie Poster: fills its slide, the slider controls the width */}
      <Link
        href={href}
        draggable={false}
        onMouseEnter={openPreview}
        onMouseLeave={() => setPreview(null)}
        onBlur={() => setPreview(null)}
        onClick={() => onClick?.(item)}
        aria-label={`View ${item.title}`}
        className="group relative block aspect-2/3 w-full overflow-hidden rounded-lg bg-zinc-900"
      >
        <Image
          src={item.poster}
          alt={item.title}
          fill
          quality={85}
          sizes="(max-width: 767px) 33vw, 16vw"
          draggable={false}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {item.badge && (
          <span
            className={`absolute right-2 top-0 rounded-b-md px-2 py-1 text-[10px] font-bold text-white ${
              isFree
                ? "bg-emerald-600"
                : "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>

      {/* Floating Preview (desktop only) */}
      {preview &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-9999 hidden w-[min(400px,calc(100vw-24px))] overflow-hidden rounded-xl border border-white/10 bg-[#080808] shadow-2xl animate-[moviePreview_250ms_ease-out_both] md:block"
            style={preview}
          >
            {/* Preview Image: fixed height keeps the popup compact */}
            <div className="relative h-48 w-full bg-zinc-900">
              <Image
                src={item.hoverPoster || item.poster}
                alt=""
                fill
                sizes="400px"
                draggable={false}
                className="object-cover"
              />

              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
            </div>

            {/* Movie Details */}
            <div className="space-y-2 p-4">
              <div>
                <h3 className="text-xl font-bold text-white">{item.title}</h3>

                {isFree ? (
                  <p className="text-xs font-semibold text-emerald-400">
                    Free to watch
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-xs font-semibold text-yellow-400">
                    <FaLock /> {item.subscription || "Premium"}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-white/60">
                {item.rating && (
                  <span className="rounded border border-white/30 px-1.5">
                    {item.rating}
                  </span>
                )}
                {item.year && <span>{item.year}</span>}
                {item.duration && <span>{item.duration}</span>}
                {item.language && <span>{item.language}</span>}
              </div>

              {/* Up to 4 lines of description */}
              <p className="line-clamp-4 text-sm leading-5 text-white/80">
                {item.description}
              </p>

              <p className="text-xs text-white/50">
                {item.genres?.join(" • ")}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default memo(WatchMovies);
