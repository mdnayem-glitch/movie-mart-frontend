"use client";

import { memo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaTicket } from "react-icons/fa6";
import { LOGIN_PATH } from "@/lib/auth";
import { useAuth } from "@/context/AuthContext";
import ThemeBtn from "./ThemeBtn";

export interface EventItem {
  id: number | string;
  title: string;
  poster: string;
  date: string; // "24 Nov"
  location: string;
  sponsor: string;
  price: string; // "₹499" or "Free"
  eventCategories?: string; // first event category, shown as the button text
  href?: string; // detail page, defaults to /events/{id}
  bookHref?: string; // booking page, defaults to /events/book-ticket/{id}
}

interface EventsCardProps {
  item: EventItem;
  horizontal?: boolean; // true: 16:9 card (horizontal section), false: 2:3 poster
}

const EventsCard = ({ item, horizontal = false }: EventsCardProps) => {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [showLoginMsg, setShowLoginMsg] = useState(false);

  const { id, title, poster, date, price, eventCategories, href, bookHref } =
    item;
  const [day, month] = date.split(" ");

  const detailHref = href ?? `/events/${id}`;
  const bookingHref = bookHref ?? `/events/book-ticket/${id}`;
  const canBook = !!user;

  const handleBook = () => {
    if (loading) return;
    if (!canBook) {
      setShowLoginMsg(true);
      setTimeout(() => setShowLoginMsg(false), 4000);
      return;
    }
    router.push(bookingHref);
  };

  return (
    <div
      className={`@container group relative ${
        horizontal ? "aspect-video" : "aspect-2/3"
      } w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:ring-[#F0983E]/50 hover:shadow-[0_18px_40px_rgba(107,45,92,0.45)]`}
    >
      {/* Card link: whole card -> detail page */}
      <Link
        href={detailHref}
        aria-label={`View ${title}`}
        className="absolute inset-0 z-10"
      />

      {poster && (
        <Image
          src={poster}
          alt={title}
          fill
          quality={100}
          sizes="(min-width: 1024px) 400px, (min-width: 768px) 500px, 400px"
          className={`object-cover ${horizontal ? "object-center" : "object-top"}`}
        />
      )}

      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black via-black/85 to-transparent @min-[170px]:h-3/5" />

      {/* Date chip */}
      {date && (
        <div className="absolute left-1.5 top-1.5 @min-[170px]:left-2 @min-[170px]:top-2">
          <div className="flex flex-col items-center rounded-lg bg-black/80 px-1.5 py-1 leading-none text-white shadow-lg @min-[170px]:px-2">
            <span className="text-sm font-extrabold @min-[170px]:text-lg">
              {day}
            </span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#F0983E] @min-[170px]:text-[10px]">
              {month}
            </span>
          </div>
        </div>
      )}

      {/* Price badge */}
      <div className="absolute right-1.5 top-1.5 @min-[170px]:right-2 @min-[170px]:top-2">
        <span className="block rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white shadow-lg @min-[170px]:text-xs">
          {price}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-1 p-1.5 @min-[170px]:p-3">
        <h3 className="line-clamp-2 text-[11px] font-bold leading-tight text-white @min-[170px]:text-sm">
          {title}
        </h3>

        {/* Login message: shown when a logged-out user taps the button */}
        {showLoginMsg && (
          <p
            role="status"
            className="pointer-events-auto relative z-20 text-[9px] font-semibold leading-tight text-[#F0983E] @min-[170px]:text-xs"
          >
            Please login first.{" "}
            <Link href={LOGIN_PATH} className="font-bold underline">
              Login
            </Link>
          </p>
        )}

        {/* Book button: only the booking page, and only when logged in (z-20 sits above the card link) */}
        <div
          className={`pointer-events-auto relative z-20 pt-0.5 ${
            canBook ? "" : "opacity-60"
          }`}
          aria-disabled={!canBook}
          onClick={(e) => {
            e.stopPropagation();
            handleBook();
          }}
        >
          <ThemeBtn
            text={`Book ${eventCategories}`}
            icon={<FaTicket className="h-3 w-3 shrink-0" />}
            className={`h-8! min-h-0! w-full min-w-0! max-w-none justify-center gap-1 overflow-visible whitespace-nowrap! rounded-lg border border-white/30 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-1 py-0 text-center text-[clamp(7px,6cqw,12px)]! font-semibold leading-none! tracking-tight! text-white! opacity-100! shadow-md [&_span]:overflow-visible [&_span]:whitespace-nowrap [&_span]:text-clip [&_svg]:hidden @min-[170px]:[&_svg]:block @min-[170px]:h-9! ${
              canBook
                ? "cursor-pointer hover:brightness-110"
                : "cursor-not-allowed"
            }`}
          />
        </div>
      </div>
    </div>
  );
};

export default memo(EventsCard);
