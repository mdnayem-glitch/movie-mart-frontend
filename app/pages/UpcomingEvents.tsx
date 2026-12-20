/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
// @ts-ignore
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
const VerticalCard = dynamic(() => import("@app/components/VerticalCard"));
import type { Movie, NewOnMoviemartProps } from "@app/types/NewOnMoviemart";
import Title from "../components/Title";
import { FaAnglesLeft, FaAnglesRight } from "react-icons/fa6";
import Image from "next/image";

const defaultItems: Movie[] = [
  {
    id: 1,
    title: "Jailer 2",
    poster: "/img/events/e2.jpg",
    hoverPoster: "/img/events/e2.jpg",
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
    poster: "/img/events/e3.webp",
    hoverPoster: "/img/events/e3.webp",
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
    poster: "/img/events/e4.jpg",
    hoverPoster: "/img/events/e4.jpg",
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
    poster: "/img/events/e5.jpg",
    hoverPoster: "/img/events/e5.jpg",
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
    poster: "/img/events/e6.jpg",
    hoverPoster: "/img/events/e6.jpg",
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
    poster: "/img/events/e2.jpg",
    hoverPoster: "/img/events/e2.jpg",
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
    poster: "/img/events/e2.jpg",
    hoverPoster: "/img/events/e2.jpg",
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

// Custom arrow: centred on the posters, hidden at the ends of the list.
const Arrow = ({ dir, className = "", onClick }: ArrowProps) => {
  const isPrev = dir === "prev";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrev ? "Previous events" : "Next events"}
      className={`absolute top-1/2 z-10 hidden h-12 w-9 -translate-y-1/2 cursor-pointer place-items-center bg-black/70 text-white opacity-0 transition hover:bg-black md:grid md:group-hover:opacity-100 ${
        isPrev ? "left-0 rounded-r-lg" : "right-0 rounded-l-lg"
      } ${className.includes("slick-disabled") ? "md:hidden" : ""}`}
    >
      {isPrev ? <FaAnglesLeft size={12} /> : <FaAnglesRight size={12} />}
    </button>
  );
};

const UpcomingEvents = ({
  items = defaultItems,
  onItemClick,
}: NewOnMoviemartProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  // null = not measured yet (avoids a 7-card flash before switching to 3 on mobile)
  const [mobile, setMobile] = useState<boolean | null>(null);

  // Decide 3 or 7 cards from the slider's own width, so it works in any frame.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    // Measure right away so the first visible render is already correct.
    setMobile(box.getBoundingClientRect().width < 768);

    const observer = new ResizeObserver(([entry]) =>
      setMobile(entry.contentRect.width < 768),
    );
    observer.observe(box);

    return () => observer.disconnect();
  }, []);

  const isMobile = !!mobile;

  const settings = {
    dots: false,
    infinite: false,
    speed: isMobile ? 350 : 600,
    cssEase: isMobile ? "ease-out" : "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: isMobile ? 3 : 7,
    slidesToScroll: isMobile ? 1 : 3, // 1 at a time on touch feels natural
    swipeToSlide: true,
    waitForAnimate: false, // accept the next swipe while still animating
    touchThreshold: 8, // starts moving with a shorter drag
    edgeFriction: 0.2, // soft bounce at the ends
    useTransform: true,
    arrows: !isMobile, // no arrows on touch screens
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  // Same gap everywhere: each slide pads its right side, and the slider is
  // pulled back by the same amount so the last card meets the edge.
  const gap = isMobile ? "pr-2" : "pr-3";
  const pull = isMobile ? "-mr-2" : "-mr-3";

  return (
    <section className="relative  isolate  theme-color py-2  md:py-1">
      {/* Background image */}
      <Image
        src="/img/banner/bg.avif"
        alt=""
        aria-hidden="true"
        width={400}
        height={400}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-[70%_top]"
      />
      {/* Top gradient */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-3 h-32 bg-linear-to-b from-[#070707]/70 to-transparent" />
      {/* Bottom gradient */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-3 h-48 bg-linear-to-t from-[#08090d] via-[#031126]/60 to-transparent" />

      {/* z-10 keeps the content above the gradients */}
      <div className="relative z-10 mx-auto max-w-8xl px-2 pb-2 sm:pl-6  md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="Upcoming Events"
          subtitle="Entertainment ka roz ka dose!"
          watermark="Upcoming Events"
          href="/events-list"
        />

        <div ref={boxRef} className="group relative">
          <div
            className={`${pull} touch-pan-y [&_.slick-track]:will-change-transform ${
              mobile === null ? "invisible" : ""
            }`}
          >
            <Slider {...settings}>
              {items.map((item) => (
                <div key={item.id} className={gap}>
                  <VerticalCard item={item} onClick={onItemClick} />
                </div>
              ))}
            </Slider>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UpcomingEvents;
