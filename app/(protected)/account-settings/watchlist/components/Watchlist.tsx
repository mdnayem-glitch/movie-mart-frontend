"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Movie } from "@app/types/NewOnMoviemart";
import HorizontalCard from "@/app/components/HorizontalCard";
import Title from "@/app/components/Title";
import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import {
  useGetWatchlistQuery,
  useRemoveFromWatchlistMutation,
  WatchlistEntry,
} from "@/store/watchListApi";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Video aur event ke routes apne project ke hisab se check kijiye
const getHref = ({ itemType, item }: WatchlistEntry) => {
  if (itemType === "movie")
    return `/movies-details/${slugify(item.title)}/${item._id}`;
  if (itemType === "event") return `/events/${item._id}`;
  return `/watch/${item._id}`;
};

// API data -> HorizontalCard ka format
const toCard = ({ itemType, item }: WatchlistEntry) => {
  const poster =
    item.posterUrl ||
    item.thumbnailUrl ||
    item.posterImage ||
    item.bannerImage ||
    item.backdropUrl ||
    "";
  const date = item.releaseDate || item.eventDate;

  return {
    id: item._id,
    title: item.title,
    poster,
    hoverPoster: poster,
    badge: "",
    year: date ? String(new Date(date).getFullYear()) : "",
    rating: item.uaCertification || item.rating || "",
    duration:
      itemType === "movie" && item.duration
        ? `${Math.floor(item.duration / 60)}h ${item.duration % 60}min`
        : "",
    language: item.languages?.join(", ") ?? "",
    description:
      item.shortDesc || item.shortDescription || item.description || "",
    genres: item.genres ?? [],
  };
};

const Watchlist = () => {
  const router = useRouter();
  const isLoggedIn = useIsLoggedIn();
  const {
    data = [],
    isLoading,
    error,
    refetch,
  } = useGetWatchlistQuery(undefined, {
    skip: !isLoggedIn,
    refetchOnMountOrArgChange: true,
  });
  const [remove, { isLoading: isRemoving }] = useRemoveFromWatchlistMutation();

  const unauthorized =
    (error as { status?: number } | undefined)?.status === 401;

  const renderContent = () => {
    if (isLoggedIn === null || isLoading)
      return <p className="mt-10 text-white/70">Loading...</p>;

    if (!isLoggedIn || unauthorized)
      return (
        <div className="mt-10 flex flex-col items-center gap-4 text-center text-white">
          <p>Please login first to see your watchlist</p>
          <Link
            href={LOGIN_PATH}
            className="rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 font-semibold"
          >
            Login
          </Link>
        </div>
      );

    if (error)
      return (
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-10 cursor-pointer text-white/70 underline"
        >
          Could not load watchlist. Retry
        </button>
      );

    if (!data.length)
      return (
        <p className="mt-10 text-center text-white/70">
          Your watchlist is empty
        </p>
      );

    return (
      <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 xl:grid-cols-6">
        {data.map((entry) => (
          <div key={entry._id} className="min-w-0 *:w-full!">
            <HorizontalCard
              item={toCard(entry) as unknown as Movie}
              onClick={() => router.push(getHref(entry))}
            />
            <button
              type="button"
              disabled={isRemoving}
              onClick={() =>
                remove({ itemType: entry.itemType, itemId: entry.item._id })
              }
              className="mt-2 cursor-pointer rounded-md bg-white/15 py-2 text-xs font-medium text-white hover:bg-white/30 disabled:opacity-60"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="theme-color relative min-h-screen py-20 md:py-10">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <div className="relative mx-auto max-w-8xl px-2 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        <Title
          title="My Watchlist"
          subtitle="Discover the latest movies and shows"
          watermark="Watchlist"
        />
        {renderContent()}
      </div>
    </section>
  );
};

export default Watchlist;
