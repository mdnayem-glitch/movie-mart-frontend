/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FaPlus } from "react-icons/fa6";
import type { Movie } from "@app/types/NewOnMoviemart";

interface HorizontalCardProps {
  item: Movie;
  onClick?: (item: Movie) => void;
}

interface OverlayPosition {
  top: number;
  left: number;
  width: number;
}

const SIZES = "(min-width: 768px) 340px, (min-width: 640px) 300px, 260px";

const CLOSE_DELAY = 160;
const VIEWPORT_PADDING = 12;

const SeriesCard = ({ item, onClick }: HorizontalCardProps) => {
  const {
    title,
    poster,
    hoverPoster,
    badge,
    year,
    rating,
    duration,
    language,
    description,
    genres,
  } = item;

  const router = useRouter();

  const cardRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [overlayPosition, setOverlayPosition] =
    useState<OverlayPosition | null>(null);
  const [portalReady, setPortalReady] = useState(false);

  const overlayOpen = isHovered || isFocused;

  // Navigate to the details page. A parent-provided onClick takes priority.
  // Change the route below to match your app (e.g. `/series/${item.slug}`).
  const goToDetails = useCallback(() => {
    if (onClick) {
      onClick(item);
      return;
    }

    router.push(`/series-details/${item.title}/${item.id}`);
  }, [item, onClick, router]);

  // Allow portal rendering only after the component mounts.
  useEffect(() => {
    setPortalReady(true);

    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Update the overlay position relative to the card.
  const updateOverlayPosition = useCallback(() => {
    const card = cardRef.current;

    if (!card) return;

    const rect = card.getBoundingClientRect();

    const width = Math.min(
      rect.width,
      window.innerWidth - VIEWPORT_PADDING * 2,
    );

    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rect.left, window.innerWidth - width - VIEWPORT_PADDING),
    );

    setOverlayPosition({
      top: rect.bottom - 1,
      left,
      width,
    });
  }, []);

  // Position the overlay when opened and keep it aligned during scrolling.
  useEffect(() => {
    if (!overlayOpen) {
      setOverlayPosition(null);
      return;
    }

    updateOverlayPosition();

    const handleScrollOrResize = () => {
      updateOverlayPosition();
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [overlayOpen, updateOverlayPosition]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();

    closeTimerRef.current = setTimeout(() => {
      setIsHovered(false);
      setIsFocused(false);
    }, CLOSE_DELAY);
  };

  const openOverlay = () => {
    clearCloseTimer();

    // The expandable details panel is a desktop interaction.
    if (window.matchMedia("(min-width: 768px)").matches) {
      updateOverlayPosition();
      setIsHovered(true);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goToDetails();
    }

    if (e.key === "Escape") {
      setIsHovered(false);
      setIsFocused(false);
      cardRef.current?.blur();
    }
  };

  const detailsPanel =
    portalReady && overlayOpen && overlayPosition
      ? createPortal(
          <div
            role="region"
            aria-label={`${title} details`}
            onClick={goToDetails}
            onMouseEnter={() => {
              clearCloseTimer();
              setIsHovered(true);
            }}
            onMouseLeave={scheduleClose}
            style={{
              position: "fixed",
              top: overlayPosition.top,
              left: overlayPosition.left,
              width: overlayPosition.width,
              zIndex: 99999,
              pointerEvents: "auto",
            }}
            className="
              hidden md:block cursor-pointer
              overflow-hidden rounded-b-xl
              border border-t-0 border-white/8
              bg-[#14161d]
              shadow-[0_22px_55px_rgba(0,0,0,0.72)]
              animate-[overlayEnter_220ms_ease-out]
            "
          >
            <div className="p-3.5 sm:p-4">
              {/* Title and actions */}
              <div className="flex items-center justify-between gap-3">
                <h3 className="min-w-0 truncate text-sm font-bold text-white sm:text-base">
                  {title}
                </h3>
              </div>

              {/* Metadata */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-gray-300">
                {rating && (
                  <span
                    className="
                      rounded border border-emerald-400/40
                      bg-emerald-400/10 px-1.5 py-0.5
                      font-semibold text-emerald-400
                    "
                  >
                    {rating}
                  </span>
                )}

                {year && <span>{year}</span>}

                {duration && (
                  <>
                    <span className="text-white/30">•</span>
                    <span>{duration}</span>
                  </>
                )}

                {language && (
                  <>
                    <span className="text-white/30">•</span>
                    <span>{language}</span>
                  </>
                )}
              </div>

              {/* Description */}
              {description && (
                <p className="mt-3 line-clamp-2 text-xs leading-5 text-gray-400">
                  {description}
                </p>
              )}

              {/* Genres */}
              {genres && genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {genres.slice(0, 3).map((genre, index) => (
                    <span
                      key={`${genre}-${index}`}
                      className="
                        rounded-full border border-white/10
                        bg-white/4 px-2.5 py-1
                        text-[10px] font-medium text-gray-300
                        transition-colors duration-200
                        hover:border-red-500/40 hover:text-white
                      "
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {/* Main movie card */}
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`View ${title}`}
        aria-haspopup="true"
        aria-expanded={overlayOpen}
        onClick={goToDetails}
        onKeyDown={handleKeyDown}
        onMouseEnter={openOverlay}
        onMouseLeave={scheduleClose}
        onFocus={(e) => {
          if (e.target === e.currentTarget) {
            setIsFocused(true);
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            scheduleClose();
          }
        }}
        className="
          group/card relative z-0
          w-65 shrink-0 snap-start
          cursor-pointer outline-hidden
          transition-[filter] duration-300
          hover:z-30 focus-visible:z-30
          sm:w-75
          md:w-85
          focus-visible:ring-2 focus-visible:ring-red-500
          focus-visible:ring-offset-2
          focus-visible:ring-offset-black
        "
      >
        {/* Poster */}
        <div
          className={`
            relative aspect-video w-full overflow-hidden
            bg-[#111318]
            rounded-xl
            shadow-[0_5px_18px_rgba(0,0,0,0.25)]
            transition-[border-radius,box-shadow] duration-300
            ${
              overlayOpen
                ? "md:rounded-b-none md:shadow-[0_12px_35px_rgba(0,0,0,0.55)]"
                : ""
            }
          `}
        >
          {/* Original poster */}
          <Image
            src={poster}
            alt={title}
            fill
            priority={false}
            sizes={SIZES}
            className={`
              object-cover
              transition-all duration-700 ease-out
              ${
                overlayOpen
                  ? "md:scale-110 md:opacity-0"
                  : "scale-100 opacity-100"
              }
            `}
          />

          {/* Hover poster */}
          <Image
            src={hoverPoster || poster}
            alt=""
            fill
            sizes={SIZES}
            className={`
              object-cover
              transition-all duration-700 ease-out
              ${overlayOpen ? "scale-100 opacity-100" : "scale-105 opacity-0"}
            `}
          />

          {/* Cinematic gradient */}
          <div
            className={`
              absolute inset-0
              bg-linear-to-t
              from-black/90 via-black/15 to-black/25
              transition-opacity duration-300
              ${
                overlayOpen
                  ? "opacity-100"
                  : "opacity-80 group-hover/card:opacity-100"
              }
            `}
          />

          {/* Top badges */}
          <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3">
            {badge ? (
              <span
                className="
                  rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E]
                  px-2.5 py-1
                  text-[10px] font-extrabold uppercase tracking-wide
                  text-white shadow-lg
                "
              >
                {badge}
              </span>
            ) : (
              <span />
            )}

            {/* Small indicator */}
            <span
              className="
                grid size-8 place-items-center rounded-full
                border border-white/20 bg-black/40
                text-white backdrop-blur-md
                opacity-0 translate-y-1
                transition-all duration-300
                group-hover/card:translate-y-0
                group-hover/card:opacity-100
                group-focus-visible/card:translate-y-0
                group-focus-visible/card:opacity-100
              "
            >
              <FaPlus size={11} />
            </span>
          </div>

          {/* Bottom title */}
          <div
            className={`
              absolute inset-x-0 bottom-0 z-10 p-3
              transition-all duration-300
              ${
                overlayOpen
                  ? "md:translate-y-2 md:opacity-0"
                  : "translate-y-0 opacity-100"
              }
            `}
          >
            <h3 className="truncate text-sm font-bold tracking-wide text-white sm:text-base">
              {title}
            </h3>

            <div className="mt-1 flex items-center gap-2 text-[11px] text-white/80">
              {year && <span>{year}</span>}

              {year && duration && (
                <span className="size-1 rounded-full bg-white/60" />
              )}

              {duration && <span>{duration}</span>}
            </div>
          </div>

          {/* Animated bottom accent */}
          <div
            className={`
              absolute inset-x-0 bottom-0 z-10 h-0.75
              origin-left
              bg-linear-to-r from-[#803957] to-fuchsia-600
              transition-transform duration-500
              ${
                overlayOpen
                  ? "scale-x-100"
                  : "scale-x-0 group-hover/card:scale-x-100"
              }
            `}
          />
        </div>
      </div>

      {/* Portal overlay: rendered outside the carousel */}
      {detailsPanel}
    </>
  );
};

export default memo(SeriesCard);
