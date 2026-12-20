"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import React, { useState, useSyncExternalStore } from "react";
import {
  HiArrowTopRightOnSquare,
  HiBuildingOffice2,
  HiCheck,
  HiEnvelope,
  HiHandThumbDown,
  HiHandThumbUp,
  HiMapPin,
  HiPlus,
  HiShare,
  HiUser,
} from "react-icons/hi2";
import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import {
  useAddToWatchlistMutation,
  useCheckWatchlistQuery,
  useRemoveFromWatchlistMutation,
} from "@/store/watchListApi";
import {
  getVisitorId,
  useGetReactionQuery,
  useSetReactionMutation,
} from "@/store/reactionApi";

const noSubscribe = () => () => {};

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

interface Person {
  name: string;
  role: string;
  image?: string; // optional: falls back to an avatar
}

export interface MovieDetailsData {
  title: string;
  synopsis: string;
  director: Person & { bio?: string };
  cast: Person[];
  crew: Person[];
  company: {
    productionHouse: string;
    address: string;
    state: string;
    country: string;
    email: string;
  };
  likes: number;
}

interface MoviesDetailsProps {
  movie?: MovieDetailsData | null;
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "people", label: "Cast & Crew" },
  { id: "company", label: "Company" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

/** Reusable pulse block */
const Bone = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-white/10 ${className}`} />
);

/** Round photo with gradient ring; person icon if there is no photo. */
const Avatar = ({ person, size }: { person: Person; size: number }) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const showImage = person.image && !failed;

  return (
    <span
      className="inline-flex shrink-0 rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] p-0.5"
      style={{ width: size, height: size }}
    >
      <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-[#1a1b24]">
        {showImage ? (
          <>
            {/* Skeleton until the photo loads */}
            {!loaded && (
              <span
                aria-hidden
                className="absolute inset-0 animate-pulse bg-white/10"
              />
            )}
            <Image
              src={person.image as string}
              alt={person.name}
              fill
              sizes={`${size}px`}
              className={`object-cover transition-opacity duration-500 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
            />
          </>
        ) : (
          <HiUser
            aria-label={`${person.name} (no photo)`}
            size={size * 0.55}
            className="mt-[12%] text-white/45"
          />
        )}
      </span>
    </span>
  );
};

/** Pill-shaped person: avatar + name + role. */
const PersonPill = ({ person }: { person: Person }) => (
  <li className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 py-2 pl-2 pr-5 transition-colors duration-300 hover:border-[#F0983E]/50 hover:bg-white/8">
    <Avatar person={person} size={48} />
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-white">{person.name}</p>
      <p className="truncate text-xs text-white/50">{person.role}</p>
    </div>
  </li>
);

const SubHeading = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-4 text-sm font-semibold text-white/50">{children}</h3>
);

interface SideBtnProps {
  label: string;
  ariaLabel?: string;
  icon: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

const SideBtn = ({
  label,
  ariaLabel,
  icon,
  active = false,
  disabled = false,
  onClick,
}: SideBtnProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={active}
    aria-label={ariaLabel ?? label}
    className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-semibold transition-all duration-300 disabled:opacity-60 ${
      active
        ? "bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-white"
        : "bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

/* -------------------------------------------------------------------------- */
/*  Full skeleton (use while data is loading)                                 */
/* -------------------------------------------------------------------------- */

export const MoviesDetailsSkeleton = () => (
  <section
    className="theme-color px-3 py-8 sm:px-6 lg:pl-25"
    aria-busy="true"
    aria-label="Loading movie details"
  >
    <div className="mx-auto grid max-w-8xl gap-6 lg:grid-cols-[1fr_300px] lg:gap-10">
      {/* Side rail */}
      <aside className="order-first lg:order-last">
        <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/4 p-4">
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Bone key={i} className="h-16 rounded-2xl" />
            ))}
          </div>

          <div className="hidden border-t border-white/10 pt-4 lg:block">
            <Bone className="h-3 w-20" />
            <Bone className="mt-2 h-4 w-32" />
            <Bone className="mt-5 h-3 w-24" />
            <Bone className="mt-2 h-4 w-40" />
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="min-w-0">
        {/* Tabs */}
        <div className="mb-8 flex gap-6 border-b border-white/10 pb-3 md:gap-10">
          <Bone className="h-5 w-20" />
          <Bone className="h-5 w-24" />
          <Bone className="h-5 w-20" />
        </div>

        <div className="flex flex-col gap-10">
          {/* Synopsis */}
          <div>
            <Bone className="mb-4 h-4 w-20" />
            <div className="flex max-w-3xl flex-col gap-3">
              <Bone className="h-5 w-full" />
              <Bone className="h-5 w-full" />
              <Bone className="h-5 w-11/12" />
              <Bone className="h-5 w-2/3" />
            </div>
          </div>

          {/* Director */}
          <div>
            <Bone className="mb-4 h-4 w-20" />
            <div className="flex w-fit items-center gap-3 rounded-full border border-white/10 bg-white/5 py-2 pl-2 pr-8">
              <div className="size-12 animate-pulse rounded-full bg-white/10" />
              <div>
                <Bone className="h-4 w-28" />
                <Bone className="mt-2 h-3 w-16" />
              </div>
            </div>
            <Bone className="mt-4 h-4 w-72 max-w-full" />
          </div>
        </div>
      </div>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

const MoviesDetails = ({ movie }: MoviesDetailsProps) => {
  // Hooks must run before any early return
  const [tab, setTab] = useState<TabId>("overview");
  const [shared, setShared] = useState(false);

  // URL: /movies-details/<slug>/<id>
  const movieId = usePathname().split("/").filter(Boolean).pop() ?? "";
  const isLoggedIn = useIsLoggedIn();

  const [message, setMessage] = useState("");

  const item = { itemType: "movie" as const, itemId: movieId };
  const { data: inWatchlist = false } = useCheckWatchlistQuery(item, {
    skip: !isLoggedIn,
  });
  const [addToWatchlist, { isLoading: isAdding }] = useAddToWatchlistMutation();
  const [removeFromWatchlist, { isLoading: isRemoving }] =
    useRemoveFromWatchlistMutation();

  const visitorId = useSyncExternalStore(noSubscribe, getVisitorId, () => "");
  const { data: reaction } = useGetReactionQuery(
    { id: movieId, visitorId },
    { skip: !visitorId, refetchOnMountOrArgChange: true },
  );
  const [setReaction, { isLoading: isVoting }] = useSetReactionMutation();
  const vote = reaction?.myReaction ?? null;

  // No data yet -> show skeleton
  if (!movie) return <MoviesDetailsSkeleton />;

  // movie.likes = purana base count, counts = users ke reactions
  const likeCount = (movie.likes ?? 0) + (reaction?.likes ?? 0);
  const { company } = movie;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    company.address,
  )}`;

  const run = async (action: () => Promise<unknown>) => {
    setMessage("");

    try {
      await action();
    } catch (error) {
      const { status } = error as { status?: number };
      setMessage(
        status === 401 ? "Please login first" : "Something went wrong",
      );
    }
  };

  // Watchlist ke liye login zaroori hai
  const toggleWatchlist = () => {
    if (!isLoggedIn) return setMessage("Please login first");
    return run(() =>
      (inWatchlist ? removeFromWatchlist(item) : addToWatchlist(item)).unwrap(),
    );
  };

  // Like / dislike bina login ke; same button dobara dabane par hat jata hai
  const handleVote = (type: "like" | "dislike") =>
    run(() =>
      setReaction({
        id: movieId,
        visitorId,
        type: vote === type ? null : type,
      }).unwrap(),
    );

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed: nothing to do.
    }
  };

  return (
    <section className="theme-color px-3 py-8 sm:px-6 lg:pl-25">
      <div className="mx-auto grid max-w-8xl gap-6 lg:grid-cols-[1fr_300px] lg:gap-10">
        {/* Side rail: actions (top on mobile, sticky on desktop) */}
        <aside className="order-first lg:order-last">
          <div className="top-24 flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/4 p-4 lg:sticky">
            <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
              <SideBtn
                label={inWatchlist ? "Added" : "Watchlist"}
                ariaLabel="Toggle watchlist"
                icon={
                  inWatchlist ? <HiCheck size={20} /> : <HiPlus size={20} />
                }
                active={inWatchlist}
                disabled={isAdding || isRemoving}
                onClick={toggleWatchlist}
              />
              <SideBtn
                label={shared ? "Copied" : "Share"}
                ariaLabel="Share this movie"
                icon={shared ? <HiCheck size={20} /> : <HiShare size={20} />}
                active={shared}
                onClick={handleShare}
              />
              <SideBtn
                label={likeCount.toLocaleString("en-IN")}
                ariaLabel="Like"
                icon={<HiHandThumbUp size={20} />}
                active={vote === "like"}
                disabled={isVoting}
                onClick={() => handleVote("like")}
              />
              <SideBtn
                label={(reaction?.dislikes ?? 0).toLocaleString("en-IN")}
                ariaLabel="Dislike"
                icon={<HiHandThumbDown size={20} />}
                active={vote === "dislike"}
                disabled={isVoting}
                onClick={() => handleVote("dislike")}
              />
            </div>

            {message && (
              <p role="status" className="text-center text-xs text-[#F0983E]">
                {message}
                {message.includes("login") && (
                  <a href={LOGIN_PATH} className="ml-2 font-bold underline">
                    Login
                  </a>
                )}
              </p>
            )}

            <div className="hidden border-t border-white/10 pt-4 lg:block">
              <p className="text-xs text-white/50">Directed by</p>
              <p className="mt-1 text-sm font-bold text-white">
                {movie.director.name}
              </p>
              <p className="mt-3 text-xs text-white/50">Production house</p>
              <p className="mt-1 text-sm font-bold text-white">
                {company.productionHouse}
              </p>
            </div>
          </div>
        </aside>

        {/* Main: tabs */}
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="Movie details"
            className="mb-8 flex gap-6 border-b border-white/10 md:gap-10"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`relative cursor-pointer pb-3 text-sm font-semibold transition-colors duration-300 md:text-base ${
                  tab === t.id
                    ? "text-white"
                    : "text-white/45 hover:text-white/80"
                }`}
              >
                {t.label}
                <span
                  aria-hidden
                  className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] transition-opacity duration-300 ${
                    tab === t.id ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Overview */}
          {tab === "overview" && (
            <div
              role="tabpanel"
              id="panel-overview"
              aria-labelledby="tab-overview"
              className="flex flex-col gap-10"
            >
              <div>
                <SubHeading>Synopsis</SubHeading>
                <p className="max-w-3xl text-base leading-8 text-white/80 md:text-lg">
                  {movie.synopsis}
                </p>
              </div>

              <div>
                <SubHeading>Director</SubHeading>
                <ul className="grid">
                  <PersonPill person={movie.director} />
                </ul>
                {movie.director.bio && (
                  <p className="mt-3 max-w-xl text-sm text-white/60">
                    {movie.director.bio}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Cast & crew */}
          {tab === "people" && (
            <div
              role="tabpanel"
              id="panel-people"
              aria-labelledby="tab-people"
              className="flex flex-col gap-10"
            >
              <div>
                <SubHeading>Cast</SubHeading>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {movie.cast.map((p, i) => (
                    <PersonPill key={`${p.name}-${i}`} person={p} />
                  ))}
                </ul>
              </div>
              <div>
                <SubHeading>Crew</SubHeading>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {movie.crew.map((p, i) => (
                    <PersonPill key={`${p.role}-${p.name}-${i}`} person={p} />
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Company */}
          {tab === "company" && (
            <div
              role="tabpanel"
              id="panel-company"
              aria-labelledby="tab-company"
              className="overflow-hidden rounded-3xl border border-white/10 bg-white/4"
            >
              <div className="flex items-center gap-4 bg-linear-to-r from-[#6B2D5C]/60 to-[#F0983E]/25 p-6 md:p-8">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/12 text-white">
                  <HiBuildingOffice2 size={28} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-white/65">Production house</p>
                  <h3 className="text-lg font-bold text-white md:text-2xl">
                    {company.productionHouse}
                  </h3>
                </div>
              </div>

              <div className="grid gap-6 p-6 md:grid-cols-2 md:p-8">
                <div>
                  <p className="text-xs text-white/50">Address</p>
                  <p className="mt-1 text-sm leading-relaxed font-semibold text-white md:text-base">
                    {company.address}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-white/50">State</p>
                    <p className="mt-1 text-sm font-semibold text-white md:text-base">
                      {company.state}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-white/50">Country</p>
                    <p className="mt-1 text-sm font-semibold text-white md:text-base">
                      {company.country}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-white/10 p-6 md:px-8">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-5 py-2.5 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
                >
                  <HiMapPin size={18} />
                  Open in Maps
                  <HiArrowTopRightOnSquare size={14} />
                </a>
                <a
                  href={`mailto:${company.email}`}
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#F0983E]/50"
                >
                  <HiEnvelope size={18} />
                  {company.email}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default MoviesDetails;
