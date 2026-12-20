"use client";

import { IAdvertise, useGetAdvertiseQuery } from "@/store/advertiseApi";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { HiArrowUpRight, HiChevronLeft, HiChevronRight } from "react-icons/hi2";

const GAP = 16;
const SLIDE_WIDTH =
  "w-full md:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]";

const AdSkeleton = ({ className = "" }: { className?: string }) => (
  <div
    aria-hidden
    className={`relative aspect-2/1 shrink-0 animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-[#12131a] ${SLIDE_WIDTH} ${className}`}
  >
    <div className="absolute left-3 top-3 h-5 w-20 rounded-md bg-white/10" />
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-5">
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-white/10 md:h-5" />
        <div className="h-3 w-1/2 rounded bg-white/10" />
      </div>
      <div className="h-8 w-24 shrink-0 rounded-full bg-white/10 md:h-9" />
    </div>
  </div>
);

const AdCard = ({ ad }: { ad: IAdvertise }) => {
  const [failed, setFailed] = useState(false);

  return (
    <a
      href={ad.link || "#"}
      target="_blank"
      rel="sponsored noopener noreferrer"
      draggable={false}
      className={`group relative block aspect-2/1 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#12131a] shadow-[0_16px_40px_rgba(0,0,0,0.4)] transition-colors duration-300 hover:border-[#F0983E]/50 ${SLIDE_WIDTH}`}
    >
      {ad.image && !failed ? (
        <Image
          src={ad.image}
          alt={ad.title}
          fill
          draggable={false}
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-br from-[#6B2D5C] via-[#2a1626] to-[#F0983E]/60"
        />
      )}

      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-transparent"
      />

      <span className="absolute left-3 top-3 rounded-md bg-black/55 px-2 py-1 text-[10px] font-semibold text-white/80 backdrop-blur-sm">
        Ad{ad.badge ? ` · ${ad.badge}` : ""}
      </span>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-5">
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-base font-bold text-white md:text-lg">
            {ad.title}
          </h3>
          {ad.subtitle && (
            <p className="mt-0.5 line-clamp-1 text-xs text-white/70 md:text-sm">
              {ad.subtitle}
            </p>
          )}
        </div>

        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3.5 py-2 text-xs font-bold text-white md:text-sm">
          {ad.btntext || "Learn more"}
          <HiArrowUpRight size={14} />
        </span>
      </div>
    </a>
  );
};

const Arrow = ({
  dir,
  onClick,
}: {
  dir: "prev" | "next";
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={dir === "prev" ? "Previous ads" : "Next ads"}
    className={`absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-linear-to-r hover:from-[#6B2D5C] hover:to-[#F0983E] md:grid ${
      dir === "prev" ? "left-2" : "right-2"
    }`}
  >
    {dir === "prev" ? (
      <HiChevronLeft size={22} />
    ) : (
      <HiChevronRight size={22} />
    )}
  </button>
);

const AdsCards = () => {
  const { data, isLoading } = useGetAdvertiseQuery();
  const ads = (data ?? []).filter((ad) => ad.status === "active");

  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [active, setActive] = useState(0);

  const getStep = () => {
    const el = trackRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + GAP : (el?.clientWidth ?? 0);
  };

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + GAP : el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    setActive(Math.round(el.scrollLeft / step));
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync, ads.length, isLoading]);

  const scrollByItems = (dir: 1 | -1) =>
    trackRef.current?.scrollBy({ left: dir * getStep(), behavior: "smooth" });

  const goTo = (i: number) =>
    trackRef.current?.scrollTo({ left: i * getStep(), behavior: "smooth" });

  if (isLoading) {
    return (
      <section
        aria-label="Sponsored"
        aria-busy="true"
        className="theme-color px-3 pt-20 sm:px-6 lg:pl-25 lg:pt-1"
      >
        <div className="mx-auto flex max-w-8xl gap-4 overflow-hidden">
          <AdSkeleton />
          <AdSkeleton className="hidden md:block" />
          <AdSkeleton className="hidden lg:block" />
        </div>
      </section>
    );
  }

  if (ads.length === 0) return null;

  return (
    <section
      aria-label="Sponsored"
      className="theme-color px-3 pt-20 sm:px-6 lg:pl-25 lg:pt-1"
    >
      <div className="relative mx-auto max-w-8xl">
        {canPrev && <Arrow dir="prev" onClick={() => scrollByItems(-1)} />}
        {canNext && <Arrow dir="next" onClick={() => scrollByItems(1)} />}

        <div
          ref={trackRef}
          onScroll={sync}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          {ads.map((ad) => (
            <AdCard key={ad._id} ad={ad} />
          ))}
        </div>

        {ads.length > 1 && (
          <div className="mt-4 flex justify-center gap-2 md:hidden">
            {ads.map((ad, i) => (
              <button
                key={ad._id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to ad ${i + 1}`}
                aria-current={i === active}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  i === active
                    ? "w-6 bg-linear-to-r from-[#6B2D5C] to-[#F0983E]"
                    : "w-1.5 bg-white/25"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default AdsCards;
