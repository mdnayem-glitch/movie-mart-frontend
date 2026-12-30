"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import { useAuth } from "@/context/AuthContext";
import {
  getUserCountryCode,
  toPlayableVideoUrl,
  useWatchVideoAccess,
} from "@/lib/watchVideoPayment";
import { useGetWatchVideoByIdQuery } from "@/store/watchVideosApi";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  HiCheckBadge,
  HiClock,
  HiEye,
  HiFilm,
  HiLockClosed,
  HiLockOpen,
  HiPause,
  HiPlay,
  HiSpeakerWave,
  HiSpeakerXMark,
  HiStar,
} from "react-icons/hi2";

/** 1245000 -> "1.2M", 45300 -> "45.3K", 870 -> "870" */
const compact = (n: number) => {
  const trim = (v: number) => v.toFixed(1).replace(/\.0$/, "");
  if (n >= 1_000_000_000) return `${trim(n / 1_000_000_000)}B`;
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trim(n / 1_000)}K`;
  return String(n);
};

const Meta = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <span className="flex items-center gap-1.5 text-sm font-semibold text-white/85 md:text-base">
    <span className="text-[#F0983E]">{icon}</span>
    {children}
  </span>
);

const ControlBtn = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="grid size-10 cursor-pointer place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md transition hover:border-[#F0983E]/70 hover:bg-linear-to-r hover:from-[#6B2D5C] hover:to-[#F0983E] md:size-11"
  >
    {children}
  </button>
);

const TopBanner = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const userId =
    user?._id ?? (user as unknown as { id?: string } | null)?.id ?? "";

  const {
    data: movie,
    isLoading,
    isError,
    refetch,
  } = useGetWatchVideoByIdQuery(
    { id, userId: userId || undefined, countryCode: getUserCountryCode() },
    { skip: !id },
  );

  const {
    isFree,
    hasAccess,
    isCheckingAccess,
    formattedPrice,
    paymentLoading,
    paymentError,
    purchaseVideo,
  } = useWatchVideoAccess(movie, id);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  const trailerUrl = movie?.trailerUrl;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVideoFailed(false);
    const v = videoRef.current;
    const src = toPlayableVideoUrl(trailerUrl);
    if (!v || !src) return;

    v.muted = true;
    setMuted(true);

    const start = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        v.pause();
        setPlaying(false);
        return;
      }
      v.play().catch(() => setPlaying(false));
    };

    let cancelled = false;
    let hls: import("hls.js").default | undefined;

    if (
      !src.includes(".m3u8") ||
      v.canPlayType("application/vnd.apple.mpegurl")
    ) {
      v.src = src;
      start();
    } else {
      void import("hls.js").then(({ default: Hls }) => {
        if (cancelled) return;
        if (!Hls.isSupported()) {
          setVideoFailed(true);
          return;
        }
        hls = new Hls();
        hls.loadSource(src);
        hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, start);
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) setVideoFailed(true);
        });
      });
    }

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [trailerUrl]);

  if (isLoading) {
    return (
      <section className="h-150 w-full animate-pulse bg-[#0b0b10] md:h-170" />
    );
  }

  if (isError || !movie) {
    return (
      <section className="grid h-60 w-full place-items-center bg-[#0b0b10] text-white/70">
        Series not found.
      </section>
    );
  }

  const isPremium = !isFree;
  const horizontalSrc = movie.backdropUrl || movie.thumbnailUrl;
  const posterSrc = movie.posterUrl || movie.thumbnailUrl;
  const certificate = movie.certification || movie.ageRating;
  const showVideo = !!movie.trailerUrl && !videoFailed;
  const hasTrailer = !!movie.trailerUrl?.trim();

  const seasons = (movie.seasons ?? [])
    .filter((s) => s.isActive !== false)
    .sort((a, b) => a.seasonNumber - b.seasonNumber);
  const firstSeason = seasons[0];
  const firstEpisode = firstSeason?.episodes
    ?.filter((e) => e.isActive !== false)
    .sort((a, b) => a.episodeNumber - b.episodeNumber)[0];
  const seasonCount = seasons.length;
  const firstEpisodeHref =
    firstSeason && firstEpisode
      ? `/watch-movies-player/${movie._id}?season=${firstSeason.seasonNumber}&episode=${firstEpisode.episodeNumber}`
      : `/watch-movies-player/${movie._id}`;

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setPlaying(false));
    else v.pause();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleBuySeries = () => {
    void purchaseVideo({
      purchaseType: "buy",
      onUnlocked: () => {
        void refetch();
        router.push(firstEpisodeHref);
      },
    });
  };

  return (
    <section className="relative h-150 w-full overflow-hidden bg-[#0b0b10] md:h-170">
      {showVideo ? (
        <video
          ref={videoRef}
          poster={horizontalSrc || undefined}
          muted
          loop
          playsInline
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        horizontalSrc && (
          <Image
            src={horizontalSrc}
            alt={`${movie.title} backdrop`}
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover"
          />
        )
      )}

      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-[#0b0b10] via-[#0b0b10]/45 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-r from-[#0b0b10]/85 via-[#0b0b10]/20 to-transparent"
      />

      <div className="relative z-10 mx-auto flex h-full max-w-8xl items-end justify-between gap-6 px-4 pb-8 sm:px-6 md:pb-24 lg:pl-25">
        <div className="max-w-xl pr-14 md:pr-0">
          <div className="flex flex-wrap items-center gap-2">
            {isFree ? (
              <span className="inline-flex items-center rounded-md bg-emerald-400/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-emerald-300 ring-1 ring-emerald-400/30 md:text-xs">
                Free
              </span>
            ) : hasAccess ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-emerald-300 ring-1 ring-emerald-400/35 md:text-xs">
                <HiCheckBadge size={14} />
                Purchased • Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white md:text-xs">
                <HiLockClosed size={13} />
                Premium • {formattedPrice}
              </span>
            )}

            {showVideo && (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-bold text-white/85 backdrop-blur-md md:text-xs">
                <HiFilm size={12} className="text-[#F0983E]" />
                Trailer Preview
              </span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl">
            {movie.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {certificate && (
              <span className="rounded border border-white/40 px-1.5 py-0.5 text-xs font-bold text-white/90">
                {certificate}
              </span>
            )}
            {seasonCount > 0 && (
              <Meta icon={<HiClock size={18} />}>
                {seasonCount} {seasonCount === 1 ? "Season" : "Seasons"}
              </Meta>
            )}
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#F0983E] md:text-base">
              <HiStar size={18} />
              {(movie.averageRating ?? 0).toFixed(1)}
              <span className="font-semibold text-[#F0983E]/70">/5</span>
            </span>
            <Meta icon={<HiEye size={18} />}>
              {compact(movie.viewCount ?? 0)} views
            </Meta>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(movie.genres ?? []).map((genre) => (
              <span
                key={genre}
                className="rounded-full border border-white/20 bg-white/8 px-3 py-1 text-xs font-semibold text-white/90"
              >
                {genre}
              </span>
            ))}
          </div>

          <div className="mt-5 flex w-full flex-col gap-3 sm:w-fit sm:flex-row">
            {isFree || hasAccess ? (
              firstSeason && firstEpisode ? (
                <ThemeBtn
                  text={`Watch S${firstSeason.seasonNumber} E${firstEpisode.episodeNumber}`}
                  icon={<HiPlay />}
                  url={firstEpisodeHref}
                  className="w-full min-w-0! cursor-pointer rounded-xl border border-white/15 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 text-white shadow-[0_8px_24px_rgba(240,152,62,0.28)] hover:brightness-110 sm:w-auto"
                />
              ) : null
            ) : (
              <ThemeBtn
                text={
                  paymentLoading
                    ? "Processing Payment..."
                    : isCheckingAccess
                      ? "Checking Access..."
                      : `Buy Series • ${formattedPrice}`
                }
                icon={<HiLockOpen />}
                disabled={paymentLoading || isCheckingAccess}
                onClick={handleBuySeries}
                className="w-full min-w-0! cursor-pointer rounded-xl border border-white/15 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 text-white shadow-[0_8px_24px_rgba(240,152,62,0.28)] hover:brightness-110 disabled:opacity-70 sm:w-auto"
              />
            )}

            {hasTrailer && (
              <ThemeBtn
                text="Watch Trailer"
                icon={<HiFilm />}
                url={`/watch-movies-player/${movie._id}?mode=trailer`}
                className="w-full min-w-0! cursor-pointer rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-white backdrop-blur-md hover:border-[#F0983E]/60 hover:bg-white/15 sm:w-auto"
              />
            )}
          </div>

          {isPremium && !hasAccess && (
            <p className="mt-3 text-xs text-white/65">
              {hasTrailer
                ? "Trailer is free to watch for everyone. Buy once to unlock all seasons and episodes."
                : "Buy once to unlock all seasons and episodes instantly."}
            </p>
          )}

          {paymentError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-red-400">
              {paymentError}
            </p>
          )}
        </div>

        {posterSrc && (
          <div className="absolute right-4 top-24 w-28 sm:right-6 sm:w-36 md:static md:top-auto md:w-60 md:shrink-0 lg:w-72">
            <div className="relative aspect-3/4 overflow-hidden rounded-2xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
              <Image
                src={posterSrc}
                alt={`${movie.title} poster`}
                fill
                priority
                unoptimized
                sizes="(min-width: 1024px) 288px, (min-width: 768px) 240px, 144px"
                className="object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {showVideo && (
        <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 sm:right-6 md:bottom-6 md:flex-row">
          <ControlBtn
            label={playing ? "Pause trailer" : "Play trailer"}
            onClick={togglePlay}
          >
            {playing ? <HiPause size={20} /> : <HiPlay size={20} />}
          </ControlBtn>
          <ControlBtn
            label={muted ? "Unmute trailer" : "Mute trailer"}
            onClick={toggleMute}
          >
            {muted ? <HiSpeakerXMark size={20} /> : <HiSpeakerWave size={20} />}
          </ControlBtn>
        </div>
      )}
    </section>
  );
};

export default TopBanner;
