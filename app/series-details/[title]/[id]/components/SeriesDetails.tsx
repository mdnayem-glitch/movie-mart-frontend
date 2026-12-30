"use client";

import { useAuth } from "@/context/AuthContext";
import {
  formatVideoDuration,
  getUserCountryCode,
  useWatchVideoAccess,
} from "@/lib/watchVideoPayment";
import { useGetWatchVideoByIdQuery } from "@/store/watchVideosApi";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  HiBookmark,
  HiCheck,
  HiClock,
  HiHandThumbDown,
  HiHandThumbUp,
  HiLockClosed,
  HiPlay,
  HiShare,
  HiUser,
} from "react-icons/hi2";

interface Episode {
  number: number;
  title: string;
  duration: string;
  description: string;
  thumbnail?: string;
  unlocked: boolean;
  isFree: boolean;
  href: string;
}

interface Person {
  name: string;
  role: string;
  image?: string;
}

const compact = (n: number) => {
  const trim = (v: number) => v.toFixed(1).replace(/\.0$/, "");
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trim(n / 1_000)}K`;
  return String(n);
};

const Heading = ({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) => (
  <div className="mb-5 flex items-end justify-between gap-3">
    <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight text-white md:text-2xl">
      <span className="h-5 w-1 rounded-full bg-linear-to-b from-[#6B2D5C] to-[#F0983E]" />
      {children}
    </h2>
    {aside}
  </div>
);

const ActionBtn = ({
  label,
  ariaLabel,
  icon,
  active = false,
  onClick,
}: {
  label: string;
  ariaLabel: string;
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    aria-label={ariaLabel}
    className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-300 md:text-sm ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "text-white/75 hover:bg-white/10 hover:text-white"
    }`}
  >
    {icon}
    {label}
  </button>
);

const EpisodeRow = ({
  episode,
  priceLabel,
  onLockedClick,
}: {
  episode: Episode;
  priceLabel: string;
  onLockedClick: (href: string) => void;
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = episode.thumbnail && !failed;

  const content = (
    <>
      <span className="relative block aspect-video w-36 shrink-0 overflow-hidden rounded-xl bg-linear-to-br from-[#6B2D5C]/60 via-[#1a1b24] to-[#F0983E]/30 sm:w-52">
        {showImage && (
          <Image
            src={episode.thumbnail as string}
            alt=""
            fill
            unoptimized
            sizes="208px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setFailed(true)}
          />
        )}
        <span className="absolute inset-0 grid place-items-center bg-black/25 transition group-hover:bg-black/40">
          <span className="grid size-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur-sm transition group-hover:bg-linear-to-r group-hover:from-[#6B2D5C] group-hover:to-[#F0983E]">
            {episode.unlocked ? <HiPlay size={20} /> : <HiLockClosed size={18} />}
          </span>
        </span>
      </span>

      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-bold text-white md:text-base">
            {episode.number}. {episode.title}
          </span>
          {episode.isFree ? (
            <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Free
            </span>
          ) : episode.unlocked ? (
            <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Unlocked
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-1.5 py-0.5 text-[10px] font-bold text-white">
              <HiLockClosed size={10} /> Unlock • {priceLabel}
            </span>
          )}
        </span>
        {episode.duration && (
          <span className="mt-1 flex items-center gap-1 text-xs text-white/50">
            <HiClock size={13} /> {episode.duration}
          </span>
        )}
        <span className="mt-2 line-clamp-2 block text-xs leading-relaxed text-white/65 md:text-sm">
          {episode.description}
        </span>
      </span>
    </>
  );

  const rowClass =
    "group flex w-full cursor-pointer gap-3 rounded-2xl border border-white/10 bg-white/4 p-3 transition duration-300 hover:border-[#F0983E]/50 hover:bg-white/6 md:gap-4 md:p-4";

  return (
    <li>
      {episode.unlocked ? (
        <Link href={episode.href} className={rowClass}>
          {content}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onLockedClick(episode.href)}
          className={rowClass}
        >
          {content}
        </button>
      )}
    </li>
  );
};

const PersonPill = ({ person }: { person: Person }) => {
  const [failed, setFailed] = useState(false);
  const showImage = person.image && !failed;

  return (
    <li className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 py-2 pl-2 pr-5 transition-colors duration-300 hover:border-[#F0983E]/50">
      <span className="inline-flex size-12 shrink-0 rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] p-0.5">
        <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-[#1a1b24]">
          {showImage ? (
            <Image
              src={person.image as string}
              alt={person.name}
              fill
              unoptimized
              sizes="48px"
              className="object-cover"
              onError={() => setFailed(true)}
            />
          ) : (
            <HiUser
              aria-label={`${person.name} (no photo)`}
              size={26}
              className="mt-1 text-white/45"
            />
          )}
        </span>
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">
          {person.name}
        </p>
        <p className="truncate text-xs text-white/50">{person.role}</p>
      </div>
    </li>
  );
};

const SeriesDetails = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const userId =
    user?._id ?? (user as unknown as { id?: string } | null)?.id ?? "";

  const { data: movie, refetch } = useGetWatchVideoByIdQuery(
    { id, userId: userId || undefined, countryCode: getUserCountryCode() },
    { skip: !id },
  );

  const { hasAccess, formattedPrice, purchaseVideo } = useWatchVideoAccess(
    movie,
    id,
  );

  const [picked, setPicked] = useState<number | null>(null);
  const [vote, setVote] = useState<"like" | "dislike" | null>(null);
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);

  // TopBanner already shows loading / not-found states.
  if (!movie) return null;

  const seasons = (movie.seasons ?? [])
    .filter((s) => s.isActive !== false)
    .sort((a, b) => a.seasonNumber - b.seasonNumber);
  const season = seasons.find((s) => s.seasonNumber === picked) ?? seasons[0];

  const episodes: Episode[] = season
    ? (season.episodes ?? [])
        .filter((e) => e.isActive !== false)
        .sort((a, b) => a.episodeNumber - b.episodeNumber)
        .map((e) => {
          const epIsFree = Boolean(movie.isFree || e.isFree);
          return {
            number: e.episodeNumber,
            title: e.title,
            duration: formatVideoDuration(e.duration),
            description: e.description,
            thumbnail: e.thumbnailUrl || movie.backdropUrl || movie.thumbnailUrl,
            isFree: epIsFree,
            unlocked: epIsFree || hasAccess,
            href: `/watch-movies-player/${movie._id}?season=${season.seasonNumber}&episode=${e.episodeNumber}`,
          };
        })
    : [];

  const handleLockedEpisode = (href: string) => {
    void purchaseVideo({
      purchaseType: "buy",
      onUnlocked: () => {
        void refetch();
        router.push(href);
      },
    });
  };

  const cast: Person[] = (movie.cast ?? []).map((c) => ({
    name: c.name,
    role: c.role,
    image: c.image || undefined,
  }));

  const likeCount = movie.likeCount + (vote === "like" ? 1 : 0);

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
      <div className="mx-auto flex max-w-8xl flex-col gap-10 md:gap-14">
        {/* About */}
        {movie.description && (
          <p className="max-w-3xl text-base leading-8 text-white/75 md:text-lg">
            {movie.description}
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
            <ActionBtn
              ariaLabel="Like"
              label={compact(likeCount)}
              icon={<HiHandThumbUp size={18} />}
              active={vote === "like"}
              onClick={() => setVote(vote === "like" ? null : "like")}
            />
            <ActionBtn
              ariaLabel="Dislike"
              label="Dislike"
              icon={<HiHandThumbDown size={18} />}
              active={vote === "dislike"}
              onClick={() => setVote(vote === "dislike" ? null : "dislike")}
            />
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
            <ActionBtn
              ariaLabel="Share this series"
              label={shared ? "Link copied" : "Share"}
              icon={shared ? <HiCheck size={18} /> : <HiShare size={18} />}
              active={shared}
              onClick={handleShare}
            />
            <ActionBtn
              ariaLabel="Save to watchlist"
              label={saved ? "Saved" : "Save"}
              icon={<HiBookmark size={18} />}
              active={saved}
              onClick={() => setSaved((v) => !v)}
            />
          </div>
        </div>

        {/* Seasons + episodes */}
        <div>
          <Heading
            aside={
              <span className="text-xs text-white/50 md:text-sm">
                {episodes.length}{" "}
                {episodes.length === 1 ? "episode" : "episodes"}
              </span>
            }
          >
            Episodes
          </Heading>

          {seasons.length > 1 && (
            <div
              role="tablist"
              aria-label="Seasons"
              className="mb-5 flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden"
            >
              {seasons.map((s) => {
                const active = s.seasonNumber === season?.seasonNumber;
                return (
                  <button
                    key={s.seasonNumber}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPicked(s.seasonNumber)}
                    className={`shrink-0 cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
                        : "border border-white/10 bg-white/5 text-white/75 hover:border-[#F0983E]/50 hover:text-white"
                    }`}
                  >
                    Season {s.seasonNumber}
                  </button>
                );
              })}
            </div>
          )}

          {episodes.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/50">
              No episodes yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {episodes.map((ep) => (
                <EpisodeRow
                  key={`${season?.seasonNumber}-${ep.number}`}
                  episode={ep}
                  priceLabel={formattedPrice}
                  onLockedClick={handleLockedEpisode}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Cast */}
        {cast.length > 0 && (
          <div>
            <Heading>Cast</Heading>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {cast.map((p) => (
                <PersonPill key={`${p.name}-${p.role}`} person={p} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

export default SeriesDetails;
