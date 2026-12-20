/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { useEffect, useState } from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import Title from "../components/Title";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import HorizontalCard from "../components/HorizontalCard";

const defaultItems: Movie[] = [
  {
    id: 1,
    title: "Jailer 2",
    poster: "/img/vertical-movies/1.webp",
    hoverPoster: "/img/vertical-movies/1.webp",
    badge: "TOP 10",
    year: "2026",
    rating: "U/A 13+",
    duration: "2h 32min",
    language: "Tamil",
    description:
      "Retired jailer Muthuvel Pandian returns for another high-stakes showdown.",
    genres: ["Action", "Drama", "Thriller"],
  },
  {
    id: 2,
    title: "Mardaani 3",
    poster: "/img/vertical-movies/v1.jpg",
    hoverPoster: "/img/vertical-movies/v1.jpg",
    badge: "TOP 10",
    year: "2026",
    rating: "U/A 16+",
    duration: "2h 10min",
    language: "Hindi",
    description:
      "Shivani Shivaji Roy is back on a new rescue mission against a ruthless crime network.",
    genres: ["Action", "Crime", "Thriller"],
  },
  {
    id: 3,
    title: "Vidaamuyarchi",
    poster: "/img/vertical-movies/v2.avif",
    hoverPoster: "/img/vertical-movies/v2.avif",
    badge: "TOP 10",
    year: "2025",
    rating: "U/A 13+",
    duration: "2h 30min",
    language: "Tamil",
    description:
      "A husband's road trip turns into a desperate fight when his wife goes missing.",
    genres: ["Action", "Thriller", "Drama"],
  },
  {
    id: 4,
    title: "Mercy",
    poster: "/img/vertical-movies/v3.webp",
    hoverPoster: "/img/vertical-movies/v3.webp",
    badge: "TOP 10",
    year: "2026",
    rating: "U/A 13+",
    duration: "1h 40min",
    language: "Hindi",
    description:
      "A detective has 90 minutes to prove his innocence before an AI judge decides his fate.",
    genres: ["Sci-Fi", "Thriller", "Mystery"],
  },
  {
    id: 5,
    title: "Do Deewane Seher Mein",
    poster: "/img/vertical-movies/v4.avif",
    hoverPoster: "/img/vertical-movies/v4.avif",
    badge: "",
    year: "2026",
    rating: "U/A 13+",
    duration: "2h 15min",
    language: "Hindi",
    description:
      "Two dreamers find love and courage in the chaos of a big city.",
    genres: ["Romance", "Drama"],
  },
  {
    id: 6,
    title: "King",
    poster: "/img/vertical-movies/v5.avif",
    hoverPoster: "/img/vertical-movies/v5.avif",
    badge: "TOP 10",
    year: "2026",
    rating: "A",
    duration: "2h 40min",
    language: "Hindi",
    description:
      "A battle-scarred operative returns to settle an old score in a world of crime.",
    genres: ["Action", "Thriller", "Drama"],
  },
  {
    id: 7,
    title: "Batwara 1947",
    poster: "/img/vertical-movies/v6.avif",
    hoverPoster: "/img/vertical-movies/v6.avif",
    badge: "TOP 10",
    year: "2026",
    rating: "U/A 16+",
    duration: "2h 45min",
    language: "Hindi",
    description:
      "A family's story of survival and loss against the backdrop of the 1947 Partition.",
    genres: ["Drama", "Historical", "Period"],
  },
];

interface ArrowProps {
  dir: "prev" | "next";
  className?: string; // injected by slick; contains "slick-disabled" at the ends
  onClick?: () => void; // injected by slick
}

// Custom arrow: centred on the cards, hidden at the ends of the list.
const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrev ? "Previous movies" : "Next movies"}
      className={`absolute top-1/2 z-10 hidden h-12 w-9 -translate-y-1/2 cursor-pointer place-items-center bg-black/70 text-white opacity-0 transition hover:bg-black md:grid md:group-hover:opacity-100 ${
        isPrev ? "left-0 rounded-r-lg" : "right-0 rounded-l-lg"
      } ${className.includes("slick-disabled") ? "md:hidden" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={12} /> : <FaAnglesRight size={12} />}
    </button>
  );
};

// Mobile (<= 767px) = 2, tablet (768px - 1024px) = 3, desktop (> 1024px) = 6.
// Returns null until measured, so the slider never flashes the desktop layout on mobile.
const useSlidesToShow = () => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setCount(w <= 767 ? 2 : w <= 1024 ? 3 : 6);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return count;
};

const ProfitablePicks = ({
  items = defaultItems,
  onItemClick,
}: NewOnMoviemartProps) => {
  const measured = useSlidesToShow();
  const slidesToShow = measured ?? 6;
  const isMobile = slidesToShow <= 2;

  const settings = {
    dots: false,
    infinite: false,
    speed: isMobile ? 350 : 600,
    cssEase: isMobile ? "ease-out" : "cubic-bezier(0.22, 1, 0.36, 1)",
    variableWidth: false, // slick sets the width, so the card must fill its slide
    slidesToShow,
    slidesToScroll: isMobile ? 1 : slidesToShow - 1, // 1 at a time on touch feels natural
    swipeToSlide: true,
    waitForAnimate: false, // accept the next swipe while still animating
    touchThreshold: 8, // starts moving with a shorter drag
    edgeFriction: 0.2, // soft bounce at the ends
    useTransform: true,
    arrows: !isMobile, // no arrows on touch screens
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  return (
    <section className="theme-color py-2 md:py-1">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="Profitable Picks"
          subtitle="Discover the latest movies and shows"
          watermark="FILMTRADE"
          href="/movies-list"
        />

        <div
          className={`group relative touch-pan-y [&_.slick-track]:will-change-transform ${
            measured === null ? "invisible" : ""
          }`}
        >
          {/* key remounts the slider when the count changes so widths are recalculated */}
          <Slider key={slidesToShow} {...settings}>
            {items.map((item) => (
              <div key={item.id} className="pr-2 md:pr-3 *:w-full!">
                <HorizontalCard item={item} onClick={onItemClick} />
              </div>
            ))}
          </Slider>
        </div>
      </div>
    </section>
  );
};

export default ProfitablePicks;
