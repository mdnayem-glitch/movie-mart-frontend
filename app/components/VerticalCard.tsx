"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import type { VerticalCardProps } from "@app/types/NewOnMoviemart";
import { FaFilm, FaLock } from "react-icons/fa6";

// PREVIEW_HEIGHT is only used to keep the popup inside the viewport, so keep
// it close to the real rendered height (image h-48 = 192px + details block).
const PREVIEW_WIDTH = 400;
const PREVIEW_HEIGHT = 410;
const VIEWPORT_MARGIN = 12;
const HOVER_DELAY = 150; // ms the pointer must rest before the popup opens

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// "Jailer 2: The Return!" -> "jailer-2-the-return"
const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Images from the API live on other hosts. next/image only optimizes hosts
// listed in next.config `images.remotePatterns` and throws for the rest, so
// remote URLs are served as-is. Local images (/img/...) are still optimized.
const isRemote = (src: string) => /^(https?:)?\/\//i.test(src);

/* -------------------------------------------------------------------------- */
/*  Safe image: never crashes on an empty or broken URL                       */
/* -------------------------------------------------------------------------- */

interface SafeImageProps {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  quality?: number;
}

const SafeImage = ({
  src,
  alt,
  sizes,
  className = "",
  eager = false,
  quality,
}: SafeImageProps) => {
  // Remember which src failed, so a new src gets a fresh try
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = src?.trim();

  if (!url || failedSrc === url) {
    return (
      <span
        role="img"
        aria-label={alt || "No image available"}
        className="absolute inset-0 grid place-items-center bg-zinc-900 text-white/20"
      >
        <FaFilm size={28} />
      </span>
    );
  }

  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      quality={quality}
      loading={eager ? "eager" : undefined}
      unoptimized={isRemote(url)}
      draggable={false}
      onError={() => setFailedSrc(url)}
      className={className}
    />
  );
};

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/* -------------------------------------------------------------------------- */

const VerticalCard = ({ item, onClick }: VerticalCardProps) => {
  const [preview, setPreview] = useState<{ left: number; top: number } | null>(
    null,
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const hidePreview = useCallback(() => {
    clearTimeout(timerRef.current);
    setPreview(null);
  }, []);

  const showPreview = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(hover: hover)").matches) return;

    const el = e.currentTarget;
    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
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
    }, HOVER_DELAY);
  };

  // Close when the page or any scroll container (the slider row) scrolls,
  // or the window resizes, so the popup never floats at a stale position.
  useEffect(() => {
    if (!preview) return;

    window.addEventListener("scroll", hidePreview, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", hidePreview);

    return () => {
      window.removeEventListener("scroll", hidePreview, { capture: true });
      window.removeEventListener("resize", hidePreview);
    };
  }, [preview, hidePreview]);

  // Clear a pending timer if the card unmounts.
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const href =
    item.href || `/movies-details/${slugify(item.title) || "movie"}/${item.id}`;

  return (
    <>
      {/* Movie Poster: fills its slide, the slider controls the width */}
      <Link
        href={href}
        draggable={false}
        onMouseEnter={showPreview}
        onFocus={showPreview}
        onMouseLeave={hidePreview}
        onBlur={hidePreview}
        onMouseDown={hidePreview}
        onClick={() => onClick?.(item)}
        aria-label={`View ${item.title}`}
        className="group relative block aspect-2/3 w-full overflow-hidden rounded-lg bg-zinc-900"
      >
        <SafeImage
          src={item.poster}
          alt={item.title}
          quality={85}
          sizes="(max-width: 767px) 33vw, 16vw"
          className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />

        {item.badge && (
          <span className="absolute right-2 top-0 rounded-b-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2 py-1 text-[10px] font-bold text-white">
            {item.badge}
          </span>
        )}
      </Link>

      {/* Floating Preview (desktop only) */}
      {preview &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-9999 hidden w-[min(400px,calc(100vw-24px))] overflow-hidden rounded-xl border border-white/10 bg-[#080808] shadow-2xl animate-[moviePreview_250ms_ease-out_both] md:block"
            style={preview}
          >
            <div className="relative h-48 w-full bg-zinc-900">
              <SafeImage
                src={item.hoverPoster || item.poster}
                alt=""
                sizes="400px"
                eager
                className="object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
            </div>

            <div className="space-y-2 p-4">
              <div>
                <h3 className="text-xl font-bold text-white">{item.title}</h3>
                <p className="flex items-center gap-2 text-xs font-semibold text-yellow-400">
                  <FaLock /> {item.subscription || "Subscribe"}
                </p>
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

              {item.description && (
                <p className="line-clamp-4 text-sm leading-5 text-white/80">
                  {item.description}
                </p>
              )}

              {!!item.genres?.length && (
                <p className="text-xs text-white/50">
                  {item.genres.join(" • ")}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default memo(VerticalCard);
