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
    poster: "/img/vertical-movies/11.jpg",
    hoverPoster: "/img/vertical-movies/2.avif",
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
    poster: "/img/vertical-movies/2.jpg",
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
    poster: "/img/vertical-movies/3.jpg",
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
    poster: "/img/vertical-movies/4.webp",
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
    poster: "/img/vertical-movies/5.jpg",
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
    poster: "/img/vertical-movies/6.png",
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
    poster: "/img/vertical-movies/7.avif",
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

// Custom arrow: centred on the posters, hidden at the ends of the list.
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

const ComingMovies = ({
  items = defaultItems,
  onItemClick,
}: NewOnMoviemartProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState(false);

  // Decide 3 or 6 cards from the slider's own width, so it works in any frame.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const observer = new ResizeObserver(([entry]) =>
      setMobile(entry.contentRect.width < 768),
    );
    observer.observe(box);

    return () => observer.disconnect();
  }, []);

  const settings = {
    dots: false,
    infinite: false,
    speed: 600,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: mobile ? 3 : 7,
    slidesToScroll: 3,
    swipeToSlide: true,
    prevArrow: <Arrow dir="prev" />,
    nextArrow: <Arrow dir="next" />,
  };

  // Same gap everywhere: each slide pads its right side, and the slider is
  // pulled back by the same amount so the last card meets the edge.
  const gap = mobile ? "pr-2" : "pr-3";
  const pull = mobile ? "-mr-2" : "-mr-3";

  return (
    <section className="relative  isolate  bg-[#031126] py-2  md:pb-1 md:pt-25">
      {/* Background image */}
      <Image
        src="/img/banner/watch-bg.avif"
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
          title="Upcoming Movies"
          subtitle="Entertainment ka roz ka dose!"
          watermark="Upcoming Movies"
          href="/events-list"
        />

        <div ref={boxRef} className="group relative">
          <div className={pull}>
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

export default ComingMovies;
