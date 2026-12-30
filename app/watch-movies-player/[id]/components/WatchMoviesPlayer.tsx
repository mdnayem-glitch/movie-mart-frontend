/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/purity */
/* eslint-disable react-hooks/refs */
"use client";

import DownloadButton from "@/app/watch-movies/[title]/[id]/components/DownloadBtn";
import { useAuth } from "@/context/AuthContext";
import {
  getUserCountryCode,
  getWatchVideoDetailsHref,
  toPlayableVideoUrl,
  useWatchVideoAccess,
} from "@/lib/watchVideoPayment";
import {
  useGetWatchVideoByIdQuery,
  useLazyGetSecureVideoStreamQuery,
  type IEpisode,
  type ISeason,
} from "@/store/watchVideosApi";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  FaArrowLeft,
  FaCompress,
  FaExpand,
  FaFilm,
  FaForwardStep,
  FaGear,
  FaLock,
  FaLockOpen,
  FaPause,
  FaPlay,
  FaRotate,
  FaRotateLeft,
  FaRotateRight,
  FaUpRightAndDownLeftFromCenter,
  FaVolumeHigh,
  FaVolumeLow,
  FaVolumeXmark,
  FaWindowRestore,
} from "react-icons/fa6";

/* -------------------------------------------------------------------------- */
/*  Config & helpers                                                          */
/* -------------------------------------------------------------------------- */

const SKIP_SEC = 10;
const HIDE_MS = 3000;
const DOUBLE_TAP_MS = 280;
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ASPECTS = [
  { label: "Fit", cls: "object-contain" },
  { label: "Fill", cls: "object-cover" },
  { label: "Stretch", cls: "object-fill" },
] as const;

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(Math.floor(s % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

const progressKey = (key: string) => `watch-progress:${key}`;
const readProgress = (key: string) => {
  try {
    return Number(localStorage.getItem(progressKey(key))) || 0;
  } catch {
    return 0;
  }
};
const writeProgress = (key: string, t: number | null) => {
  try {
    if (t === null) localStorage.removeItem(progressKey(key));
    else localStorage.setItem(progressKey(key), String(Math.floor(t)));
  } catch {
    /* ignore storage failures */
  }
};

type Zone = "left" | "center" | "right";
type HlsInstance = import("hls.js").default;

/* -------------------------------------------------------------------------- */
/*  Small UI pieces                                                           */
/* -------------------------------------------------------------------------- */

const IconBtn = ({
  label,
  onClick,
  className = "",
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-white transition hover:bg-white/15 ${className}`}
  >
    {children}
  </button>
);

const SkipBtn = ({
  dir,
  onClick,
  size = 22,
  className = "",
}: {
  dir: "back" | "forward";
  onClick: () => void;
  size?: number;
  className?: string;
}) => (
  <IconBtn
    label={
      dir === "back"
        ? `Back ${SKIP_SEC} seconds`
        : `Forward ${SKIP_SEC} seconds`
    }
    onClick={onClick}
    className={className}
  >
    <span className="relative grid place-items-center">
      {dir === "back" ? (
        <FaRotateLeft size={size} />
      ) : (
        <FaRotateRight size={size} />
      )}
      <span className="absolute text-[8px] font-bold leading-none">
        {SKIP_SEC}
      </span>
    </span>
  </IconBtn>
);

const Chip = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "bg-white/10 text-white/80 hover:bg-white/20"
    }`}
  >
    {children}
  </button>
);

/* -------------------------------------------------------------------------- */
/*  Player                                                                    */
/* -------------------------------------------------------------------------- */

const WatchMoviesPlayer = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const isTrailerMode = searchParams.get("mode") === "trailer";
  const seasonParam = Number(searchParams.get("season")) || null;
  const episodeParam = Number(searchParams.get("episode")) || null;

  const { user, loading: authLoading } = useAuth();
  const userId =
    user?._id ?? (user as unknown as { id?: string } | null)?.id ?? "";

  const {
    data: movie,
    isLoading,
    isError,
    refetch: refetchVideo,
  } = useGetWatchVideoByIdQuery(
    { id, userId: userId || undefined, countryCode: getUserCountryCode() },
    { skip: !id },
  );

  const {
    isFree,
    hasAccess,
    isCheckingAccess,
    isLoggedIn,
    formattedPrice,
    paymentLoading,
    paymentError,
    purchaseVideo,
    markLocked,
  } = useWatchVideoAccess(movie, id);

  const [fetchSecureStream] = useLazyGetSecureVideoStreamQuery();

  // Resolve series season & episode if applicable
  const seriesState = useMemo(() => {
    if (!movie || movie.videoType !== "series") {
      return {
        isSeries: false,
        season: null as ISeason | null,
        episode: null as IEpisode | null,
        nextHref: "",
      };
    }

    const activeSeasons = (movie.seasons ?? [])
      .filter((s) => s.isActive !== false)
      .sort((a, b) => a.seasonNumber - b.seasonNumber);

    const flat: { season: ISeason; episode: IEpisode }[] = [];
    for (const s of activeSeasons) {
      const eps = (s.episodes ?? [])
        .filter((e) => e.isActive !== false)
        .sort((a, b) => a.episodeNumber - b.episodeNumber);
      for (const e of eps) {
        flat.push({ season: s, episode: e });
      }
    }

    if (!flat.length) {
      return {
        isSeries: true,
        season: null as ISeason | null,
        episode: null as IEpisode | null,
        nextHref: "",
      };
    }

    let idx = 0;
    if (seasonParam && episodeParam) {
      const found = flat.findIndex(
        (x) =>
          x.season.seasonNumber === seasonParam &&
          x.episode.episodeNumber === episodeParam,
      );
      if (found >= 0) idx = found;
    } else if (seasonParam) {
      const found = flat.findIndex(
        (x) => x.season.seasonNumber === seasonParam,
      );
      if (found >= 0) idx = found;
    }

    const current = flat[idx];
    const next = flat[idx + 1];
    return {
      isSeries: true,
      season: current.season,
      episode: current.episode,
      nextHref: next
        ? `/watch-movies-player/${movie._id}?season=${next.season.seasonNumber}&episode=${next.episode.episodeNumber}`
        : "",
    };
  }, [movie, seasonParam, episodeParam]);

  const episodeIsFree = Boolean(seriesState.episode?.isFree);
  const canPlayMain = Boolean(
    movie && (isFree || hasAccess || episodeIsFree),
  );

  // Secure stream resolution for main single-movie playback (mirrors Flutter _fetchSecureStreamUrl)
  const [streamState, setStreamState] = useState<{
    key: string;
    url: string;
    error: string;
  } | null>(null);
  const [unlockNonce, setUnlockNonce] = useState(0);
  const [trailerEndedKey, setTrailerEndedKey] = useState("");

  const playbackKey = `${id}:${isTrailerMode ? "trailer" : "main"}:${seasonParam ?? 0}:${episodeParam ?? 0}`;
  const trailerEnded = trailerEndedKey === playbackKey;

  const directEpisodeUrl =
    seriesState.isSeries && seriesState.episode?.videoUrl
      ? toPlayableVideoUrl(seriesState.episode.videoUrl)
      : "";
  const needsStreamFetch = Boolean(
    !isTrailerMode && id && movie && canPlayMain && !directEpisodeUrl,
  );
  const streamKey = `${id}:${userId}:${unlockNonce}`;

  useEffect(() => {
    if (!needsStreamFetch || !movie) return;

    let cancelled = false;
    const loadStream = async () => {
      try {
        const res = await fetchSecureStream(
          { videoId: id, userId: userId || undefined },
          false,
        ).unwrap();

        if (cancelled) return;
        const playable = toPlayableVideoUrl(
          res.streamUrl || movie.videoUrl,
          res.streamToken,
        );
        if (playable) {
          setStreamState({ key: streamKey, url: playable, error: "" });
        } else {
          setStreamState({
            key: streamKey,
            url: "",
            error: "This video stream is not available yet.",
          });
        }
      } catch (err) {
        if (cancelled) return;
        const status = (err as { status?: number })?.status;
        if (status === 401 || status === 403) {
          // Backend denied access -> show paywall immediately (never fall back to trailer)
          markLocked();
          setStreamState({ key: streamKey, url: "", error: "" });
        } else {
          const fallback = toPlayableVideoUrl(movie.videoUrl);
          if (fallback) {
            setStreamState({ key: streamKey, url: fallback, error: "" });
          } else {
            setStreamState({
              key: streamKey,
              url: "",
              error: "Could not load video stream. Please try again.",
            });
          }
        }
      }
    };

    void loadStream();
    return () => {
      cancelled = true;
    };
  }, [fetchSecureStream, id, markLocked, movie, needsStreamFetch, streamKey, userId]);

  const loadingStream = needsStreamFetch && streamState?.key !== streamKey;
  const secureStreamUrl = directEpisodeUrl
    ? directEpisodeUrl
    : needsStreamFetch && streamState?.key === streamKey
      ? streamState.url
      : "";
  const streamError =
    needsStreamFetch && streamState?.key === streamKey ? streamState.error : "";

  // Final playback source:
  // - Trailer mode -> ONLY trailerUrl (open for everyone)
  // - Main mode -> ONLY authorized main video / episode URL (NEVER silently falls back to trailerUrl!)
  const src = isTrailerMode
    ? toPlayableVideoUrl(movie?.trailerUrl)
    : canPlayMain
      ? secureStreamUrl
      : "";

  const storageId = isTrailerMode
    ? `${id}:trailer`
    : seriesState.isSeries && seriesState.season && seriesState.episode
      ? `${id}:s${seriesState.season.seasonNumber}e${seriesState.episode.episodeNumber}`
      : id;

  const poster =
    seriesState.episode?.thumbnailUrl ||
    movie?.backdropUrl ||
    movie?.thumbnailUrl ||
    movie?.posterUrl ||
    "";

  const displayTitle = isTrailerMode
    ? `${movie?.title ?? ""} — Trailer`
    : seriesState.isSeries && seriesState.season && seriesState.episode
      ? `${movie?.title ?? ""} • S${seriesState.season.seasonNumber} E${seriesState.episode.episodeNumber}: ${seriesState.episode.title}`
      : (movie?.title ?? "");

  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<HlsInstance | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const unlockTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const lastTap = useRef<{ t: number; zone: Zone } | null>(null);
  const lastSave = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [aspect, setAspect] = useState(0);
  const [isFs, setIsFs] = useState(false);
  const [show, setShow] = useState(true);
  const [menu, setMenu] = useState(false);
  const [locked, setLocked] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ripple, setRipple] = useState<{
    side: "left" | "right";
    key: number;
  } | null>(null);
  const [levels, setLevels] = useState<{ index: number; height: number }[]>([]);
  const [quality, setQuality] = useState(-1); // -1 = Auto
  const [autoHeight, setAutoHeight] = useState(0);

  const showRef = useRef(show);
  const menuRef = useRef(menu);
  const lockedRef = useRef(locked);
  showRef.current = show;
  menuRef.current = menu;
  lockedRef.current = locked;

  const canPip =
    typeof document !== "undefined" && document.pictureInPictureEnabled;

  /* ------------------------------- actions -------------------------------- */

  const goBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else if (movie) {
      router.push(getWatchVideoDetailsHref(movie));
    } else {
      router.push("/watch-movies");
    }
  };

  const handlePurchaseUnlock = () => {
    void purchaseVideo({
      purchaseType: "buy",
      onUnlocked: () => {
        setTrailerEndedKey("");
        void refetchVideo();
        setUnlockNonce((n) => n + 1);
        if (isTrailerMode && movie) {
          const target =
            seriesState.isSeries && seriesState.season && seriesState.episode
              ? `/watch-movies-player/${movie._id}?season=${seriesState.season.seasonNumber}&episode=${seriesState.episode.episodeNumber}`
              : `/watch-movies-player/${movie._id}`;
          router.replace(target);
        }
      },
    });
  };

  const switchToTrailer = () => {
    if (!movie) return;
    router.replace(`/watch-movies-player/${movie._id}?mode=trailer`);
  };

  const wake = () => {
    setShow(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      const v = videoRef.current;
      if (v && !v.paused && !menuRef.current) setShow(false);
    }, HIDE_MS);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    setTrailerEndedKey("");
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const skip = (sec: number) => {
    const v = videoRef.current;
    if (!v) return;
    const max = Number.isFinite(v.duration) ? v.duration : Infinity;
    v.currentTime = clamp(v.currentTime + sec, 0, max);
    setTime(v.currentTime);
    setRipple({ side: sec < 0 ? "left" : "right", key: Date.now() });
    clearTimeout(rippleTimer.current);
    rippleTimer.current = setTimeout(() => setRipple(null), 600);
  };

  const changeVolume = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    const next = clamp(val, 0, 1);
    v.volume = next;
    v.muted = next === 0;
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted && v.volume === 0) v.volume = 0.5;
    v.muted = !v.muted;
  };

  const changeSpeed = (rate: number) => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  };

  const stepSpeed = (dir: 1 | -1) => {
    const v = videoRef.current;
    if (!v) return;
    const i = SPEEDS.findIndex((s) => s >= v.playbackRate);
    changeSpeed(
      SPEEDS[
        clamp((i < 0 ? SPEEDS.length - 1 : i) + dir, 0, SPEEDS.length - 1)
      ] ?? 1,
    );
  };

  const changeQuality = (level: number) => {
    if (hlsRef.current) hlsRef.current.currentLevel = level;
    setQuality(level);
  };

  const toggleFs = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void boxRef.current?.requestFullscreen?.()?.catch(() => {});
    }
  };

  const togglePip = () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.pictureInPictureElement) {
      void document.exitPictureInPicture().catch(() => {});
    } else {
      void v.requestPictureInPicture?.().catch(() => {});
    }
  };

  const rotate = async () => {
    try {
      if (!document.fullscreenElement)
        await boxRef.current?.requestFullscreen();
      const o = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      const landscape = o.type.startsWith("landscape");
      if (o.lock) await o.lock(landscape ? "portrait" : "landscape");
    } catch {
      /* unsupported browser */
    }
  };

  const lockScreen = () => {
    setLocked(true);
    setMenu(false);
    setShow(false);
    setShowUnlock(false);
  };

  const unlockScreen = () => {
    setLocked(false);
    setShowUnlock(false);
    wake();
  };

  const onZone = (zone: Zone, e: MouseEvent) => {
    if (lockedRef.current) {
      setShowUnlock(true);
      clearTimeout(unlockTimer.current);
      unlockTimer.current = setTimeout(() => setShowUnlock(false), HIDE_MS);
      return;
    }
    if (menuRef.current) {
      setMenu(false);
      return;
    }

    const isTouch = (e.nativeEvent as PointerEvent).pointerType === "touch";
    const now = Date.now();
    const prev = lastTap.current;

    if (prev && prev.zone === zone && now - prev.t < DOUBLE_TAP_MS) {
      clearTimeout(tapTimer.current);
      lastTap.current = null;
      if (zone === "left") skip(-SKIP_SEC);
      else if (zone === "right") skip(SKIP_SEC);
      else if (isTouch) togglePlay();
      else toggleFs();
      return;
    }

    lastTap.current = { t: now, zone };
    clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => {
      lastTap.current = null;
      if (isTouch) {
        if (showRef.current && !videoRef.current?.paused) setShow(false);
        else wake();
      } else {
        togglePlay();
      }
    }, DOUBLE_TAP_MS);
  };

  /* ------------------------------- effects -------------------------------- */

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (lockedRef.current) return;
      const tag = (e.target as HTMLElement).tagName;
      const v = videoRef.current;

      switch (e.key) {
        case " ":
          if (tag !== "BUTTON") {
            e.preventDefault();
            togglePlay();
          }
          break;
        case "k":
        case "K":
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          skip(-SKIP_SEC);
          break;
        case "ArrowRight":
          e.preventDefault();
          skip(SKIP_SEC);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (v) changeVolume(v.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          if (v) changeVolume(v.volume - 0.1);
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "f":
        case "F":
          toggleFs();
          break;
        case "<":
        case ",":
          stepSpeed(-1);
          break;
        case ">":
        case ".":
          stepSpeed(1);
          break;
        case "Escape":
          if (menuRef.current) setMenu(false);
          else if (!document.fullscreenElement) goBack();
          break;
      }
      wake();
    };
    const onFs = () => setIsFs(!!document.fullscreenElement);

    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      clearTimeout(hideTimer.current);
      clearTimeout(tapTimer.current);
      clearTimeout(rippleTimer.current);
      clearTimeout(unlockTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setFailed(false);
    setBuffering(true);
    setLevels([]);
    setQuality(-1);
    /* eslint-enable react-hooks/set-state-in-effect */

    const v = videoRef.current;
    if (!v || !src) return;

    const start = () => {
      v.play().catch(() => setPlaying(false));
    };

    let cancelled = false;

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
          setFailed(true);
          return;
        }
        const hls = new Hls();
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setLevels(
            hls.levels
              .map((l, index) => ({ index, height: l.height }))
              .sort((a, b) => b.height - a.height),
          );
          start();
        });
        hls.on(Hls.Events.LEVEL_SWITCHED, (_, d) => {
          setAutoHeight(hls.levels[d.level]?.height ?? 0);
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) setFailed(true);
        });
      });
    }

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [src]);

  /* -------------------------------- render -------------------------------- */

  const backBtn = (
    <IconBtn label="Back" onClick={goBack} className="bg-white/10">
      <FaArrowLeft size={16} />
    </IconBtn>
  );

  // 1. Loading movie / auth / access / secure stream
  const waitingForVideo =
    isLoading ||
    (!isTrailerMode && (authLoading || isCheckingAccess)) ||
    (!isTrailerMode && canPlayMain && loadingStream && !src);

  if (waitingForVideo) {
    return (
      <div className="fixed inset-0 z-9999 flex flex-col bg-[#07070c]">
        <div className="p-4">{backBtn}</div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="size-12 animate-spin rounded-full border-4 border-white/15 border-t-[#F0983E]" />
          <p className="text-sm font-medium text-white/75">
            {loadingStream ? "Loading secure stream..." : "Loading..."}
          </p>
        </div>
      </div>
    );
  }

  // 2. Movie missing or error
  if (isError || !movie) {
    return (
      <div className="fixed inset-0 z-9999 bg-[#07070c]">
        <div className="p-4">{backBtn}</div>
        <p className="absolute inset-0 grid place-items-center text-white/70">
          This video is not available.
        </p>
      </div>
    );
  }

  // 3. PAID CONTENT PAYWALL (main video / paid episode locked -> must pay, trailer stays free!)
  if (!isTrailerMode && !canPlayMain) {
    const hasTrailer = Boolean(movie.trailerUrl?.trim());
    return (
      <div className="fixed inset-0 z-9999 overflow-y-auto bg-[#07070c]">
        {poster && (
          <Image
            src={poster}
            alt={movie.title}
            fill
            unoptimized
            sizes="100vw"
            className="object-cover opacity-30 blur-sm"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-b from-black/80 via-[#0b0b12]/85 to-[#07070c]"
        />

        <div className="relative z-10 flex min-h-full flex-col">
          <div className="flex items-center gap-3 p-4">
            {backBtn}
            <p className="min-w-0 truncate text-base font-bold text-white">
              {movie.title}
            </p>
          </div>

          <div className="flex flex-1 items-center justify-center px-4 py-8">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#12121c]/90 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-8">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-white shadow-[0_0_30px_rgba(240,152,62,0.35)]">
                <FaLock size={24} />
              </div>

              <span className="mt-4 inline-flex items-center rounded-full border border-[#F0983E]/40 bg-[#F0983E]/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#F0983E]">
                Premium {seriesState.isSeries ? "Series" : "Movie"}
              </span>

              <h1 className="mt-3 text-2xl font-extrabold text-white">
                {movie.title}
              </h1>

              {seriesState.isSeries &&
                seriesState.season &&
                seriesState.episode && (
                  <p className="mt-1 text-xs font-semibold text-white/60">
                    Season {seriesState.season.seasonNumber} • Episode{" "}
                    {seriesState.episode.episodeNumber}:{" "}
                    {seriesState.episode.title}
                  </p>
                )}

              <p className="mt-3 text-sm leading-relaxed text-white/70">
                {isLoggedIn
                  ? `Unlock instant access to watch ${
                      seriesState.isSeries
                        ? "all seasons & episodes"
                        : "the full movie"
                    } for ${formattedPrice}.`
                  : `Sign in and purchase for ${formattedPrice} to watch ${
                      seriesState.isSeries
                        ? "all seasons & episodes"
                        : "the full movie"
                    }.`}
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  disabled={paymentLoading}
                  onClick={handlePurchaseUnlock}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(240,152,62,0.3)] transition hover:brightness-110 disabled:opacity-65"
                >
                  <FaLockOpen size={15} />
                  {paymentLoading
                    ? "Processing Payment..."
                    : isLoggedIn
                      ? `Buy Now • ${formattedPrice}`
                      : `Sign In to Buy • ${formattedPrice}`}
                </button>

                {hasTrailer && (
                  <button
                    type="button"
                    onClick={switchToTrailer}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/8 px-5 py-3 text-sm font-bold text-white transition hover:border-[#F0983E]/60 hover:bg-white/12"
                  >
                    <FaFilm size={15} className="text-[#F0983E]" />
                    Watch Free Trailer
                  </button>
                )}

                <button
                  type="button"
                  onClick={goBack}
                  className="cursor-pointer py-2 text-xs font-semibold text-white/55 transition hover:text-white"
                >
                  Back to Details
                </button>
              </div>

              {paymentError && (
                <p
                  role="alert"
                  className="mt-3 text-xs font-semibold text-red-400"
                >
                  {paymentError}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. Stream / trailer unavailable or fatal playback error
  if (!src || failed || streamError) {
    return (
      <div className="fixed inset-0 z-9999 flex flex-col bg-black">
        <div className="p-4">{backBtn}</div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-white/75">
            {streamError ||
              (isTrailerMode
                ? "Trailer is not available for this title."
                : "This video is not available.")}
          </p>
          <button
            type="button"
            onClick={goBack}
            className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const fade = `transition-opacity duration-300 ${
    show && !locked ? "opacity-100" : "pointer-events-none opacity-0"
  }`;
  const pct = (n: number) => (duration > 0 ? `${(n / duration) * 100}%` : "0%");
  const VolIcon =
    muted || volume === 0
      ? FaVolumeXmark
      : volume < 0.5
        ? FaVolumeLow
        : FaVolumeHigh;
  const qualityLabel =
    quality === -1
      ? autoHeight
        ? `Auto (${autoHeight}p)`
        : "Auto"
      : `${levels.find((l) => l.index === quality)?.height ?? ""}p`;

  return (
    <div
      ref={boxRef}
      onMouseMove={wake}
      className={`fixed inset-0 z-9999 select-none overflow-hidden bg-black ${
        playing && !show ? "cursor-none" : ""
      }`}
    >
      <video
        ref={videoRef}
        poster={poster || undefined}
        playsInline
        onPlay={() => {
          setPlaying(true);
          setTrailerEndedKey("");
          wake();
        }}
        onPause={() => {
          setPlaying(false);
          setShow(true);
        }}
        onEnded={() => {
          writeProgress(storageId, null);
          setShow(true);
          if (isTrailerMode && !canPlayMain) {
            setTrailerEndedKey(playbackKey);
          }
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onError={() => setFailed(true)}
        onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setTime(v.currentTime);
          if (!isTrailerMode && Date.now() - lastSave.current > 3000) {
            lastSave.current = Date.now();
            writeProgress(storageId, v.currentTime);
          }
        }}
        onProgress={(e) => {
          const v = e.currentTarget;
          const b = v.buffered;
          for (let i = 0; i < b.length; i++) {
            if (b.start(i) <= v.currentTime && v.currentTime <= b.end(i)) {
              setBufferedEnd(b.end(i));
              break;
            }
          }
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          setDuration(v.duration);
          if (!isTrailerMode) {
            const saved = readProgress(storageId);
            if (
              saved > 5 &&
              Number.isFinite(v.duration) &&
              saved < v.duration - 10
            ) {
              v.currentTime = saved;
            }
          }
        }}
        className={`h-full w-full ${ASPECTS[aspect]?.cls ?? "object-contain"}`}
      />

      {/* Tap zones: left / center / right */}
      <div className="absolute inset-0 z-10 grid grid-cols-[1fr_1.2fr_1fr]">
        {(["left", "center", "right"] as const).map((zone) => (
          <div key={zone} onClick={(e) => onZone(zone, e)} />
        ))}
      </div>

      {/* Double-tap seek feedback */}
      {ripple && (
        <div
          key={ripple.key}
          className={`pointer-events-none absolute top-1/2 z-10 grid size-28 -translate-y-1/2 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm ${
            ripple.side === "left" ? "left-[12%]" : "right-[12%]"
          }`}
        >
          <div className="text-center text-sm font-bold">
            {ripple.side === "left" ? (
              <FaRotateLeft className="mx-auto mb-1" size={22} />
            ) : (
              <FaRotateRight className="mx-auto mb-1" size={22} />
            )}
            {SKIP_SEC} sec
          </div>
        </div>
      )}

      {/* Buffering spinner */}
      {buffering && !trailerEnded && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <div className="size-14 animate-spin rounded-full border-4 border-white/20 border-t-[#F0983E]" />
        </div>
      )}

      {/* Trailer end-screen upsell for locked paid videos */}
      {isTrailerMode && trailerEnded && !canPlayMain && (
        <div className="absolute inset-0 z-25 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#12121c] p-6 text-center shadow-2xl">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-white">
              <FaLock size={20} />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-white">
              Enjoyed the trailer?
            </h2>
            <p className="mt-2 text-sm text-white/70">
              Buy <span className="font-bold text-white">{movie.title}</span>{" "}
              for {formattedPrice} to watch the full{" "}
              {seriesState.isSeries ? "series" : "movie"}.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={paymentLoading}
                onClick={handlePurchaseUnlock}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-65"
              >
                <FaLockOpen size={14} />
                {paymentLoading
                  ? "Processing..."
                  : `Buy Full ${seriesState.isSeries ? "Series" : "Movie"} • ${formattedPrice}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  const v = videoRef.current;
                  if (v) {
                    v.currentTime = 0;
                    void v.play().catch(() => {});
                  }
                  setTrailerEndedKey("");
                }}
                className="w-full cursor-pointer rounded-xl border border-white/20 bg-white/8 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/15"
              >
                Replay Trailer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Locked: unlock button */}
      {locked && (
        <button
          type="button"
          onClick={unlockScreen}
          aria-label="Unlock screen"
          className={`absolute left-4 top-1/2 z-20 grid size-14 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/60 text-white backdrop-blur-md transition-opacity duration-300 ${
            showUnlock ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <FaLockOpen size={20} />
        </button>
      )}

      {/* Top: back + title + trailer unlock CTA or download */}
      <div
        className={`absolute inset-x-0 top-0 z-30 flex items-center gap-3 bg-linear-to-b from-black/85 to-transparent p-4 pb-10 ${fade}`}
      >
        {backBtn}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {isTrailerMode && (
              <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F0983E]">
                Trailer
              </span>
            )}
            <h1 className="min-w-0 truncate text-base font-bold text-white sm:text-lg">
              {displayTitle}
            </h1>
          </div>
        </div>

        {isTrailerMode && !canPlayMain ? (
          <button
            type="button"
            disabled={paymentLoading}
            onClick={handlePurchaseUnlock}
            className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-4 py-2 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-65"
          >
            <FaLockOpen size={12} />
            {paymentLoading ? "Processing..." : `Buy • ${formattedPrice}`}
          </button>
        ) : isTrailerMode && canPlayMain ? (
          <button
            type="button"
            onClick={() => {
              const target =
                seriesState.isSeries &&
                seriesState.season &&
                seriesState.episode
                  ? `/watch-movies-player/${movie._id}?season=${seriesState.season.seasonNumber}&episode=${seriesState.episode.episodeNumber}`
                  : `/watch-movies-player/${movie._id}`;
              router.replace(target);
            }}
            className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-4 py-2 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
          >
            <FaPlay size={11} />
            Watch Full {seriesState.isSeries ? "Series" : "Movie"}
          </button>
        ) : (
          <DownloadButton
            movie={movie}
            hasAccess={canPlayMain}
            userId={userId}
            episodeDownloadUrl={seriesState.episode?.downloadUrl}
            episodeVideoUrl={seriesState.episode?.videoUrl}
          />
        )}
      </div>

      {/* Center cluster (mobile) */}
      <div
        className={`absolute inset-0 z-20 flex items-center justify-center gap-8 md:hidden ${fade} pointer-events-none`}
      >
        <SkipBtn
          dir="back"
          size={30}
          onClick={() => skip(-SKIP_SEC)}
          className={`size-14! ${show && !locked ? "pointer-events-auto" : ""}`}
        />
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className={`grid size-16 cursor-pointer place-items-center rounded-full bg-black/50 text-white backdrop-blur-md ${show && !locked ? "pointer-events-auto" : ""}`}
        >
          {playing ? (
            <FaPause size={26} />
          ) : (
            <FaPlay size={26} className="ml-1" />
          )}
        </button>
        <SkipBtn
          dir="forward"
          size={30}
          onClick={() => skip(SKIP_SEC)}
          className={`size-14! ${show && !locked ? "pointer-events-auto" : ""}`}
        />
      </div>

      {/* Bottom: seek + controls */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 space-y-1 bg-linear-to-t from-black/90 to-transparent p-4 pt-14 ${fade}`}
      >
        {/* Seek bar (buffered + played) */}
        <div className="group relative h-5">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/20 transition-all group-hover:h-1.5">
            <div
              className="absolute inset-y-0 left-0 bg-white/35"
              style={{ width: pct(bufferedEnd) }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-linear-to-r from-[#6B2D5C] to-[#F0983E]"
              style={{ width: pct(time) }}
            />
          </div>
          <div
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F0983E] shadow transition-transform group-hover:scale-125"
            style={{ left: pct(time) }}
          />
          <input
            type="range"
            min={0}
            max={Number.isFinite(duration) ? duration : 0}
            step={0.1}
            value={time}
            onChange={(e) => {
              const t = Number(e.target.value);
              if (videoRef.current) videoRef.current.currentTime = t;
              setTime(t);
            }}
            aria-label="Seek"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>

        <div className="flex items-center gap-1 text-white sm:gap-2">
          <IconBtn
            label={locked ? "Unlock screen" : "Lock screen"}
            onClick={lockScreen}
          >
            <FaLock size={16} />
          </IconBtn>

          <IconBtn
            label={playing ? "Pause" : "Play"}
            onClick={togglePlay}
            className="hidden md:grid"
          >
            {playing ? <FaPause size={18} /> : <FaPlay size={18} />}
          </IconBtn>
          <SkipBtn
            dir="back"
            onClick={() => skip(-SKIP_SEC)}
            className="hidden md:grid"
          />
          <SkipBtn
            dir="forward"
            onClick={() => skip(SKIP_SEC)}
            className="hidden md:grid"
          />

          {/* Volume */}
          <div className="group/vol hidden items-center md:flex">
            <IconBtn label={muted ? "Unmute" : "Mute"} onClick={toggleMute}>
              <VolIcon size={18} />
            </IconBtn>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              aria-label="Volume"
              className="h-1 w-0 cursor-pointer accent-[#F0983E] opacity-0 transition-all duration-200 group-hover/vol:mr-2 group-hover/vol:w-24 group-hover/vol:opacity-100 focus:mr-2 focus:w-24 focus:opacity-100"
            />
          </div>

          <span className="ml-1 text-xs tabular-nums text-white/80 sm:text-sm">
            {fmt(time)} / {fmt(duration)}
          </span>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {!isTrailerMode && seriesState.nextHref && (
              <button
                type="button"
                onClick={() => router.replace(seriesState.nextHref)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-linear-to-r hover:from-[#6B2D5C] hover:to-[#F0983E]"
              >
                <span className="hidden sm:inline">Next Ep</span>
                <FaForwardStep size={13} />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                changeSpeed(
                  SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1,
                )
              }
              aria-label="Playback speed"
              title="Playback speed"
              className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold tabular-nums hover:bg-white/15"
            >
              {speed}x
            </button>

            <IconBtn
              label={`Aspect ratio: ${ASPECTS[aspect]?.label}`}
              onClick={() => setAspect((a) => (a + 1) % ASPECTS.length)}
            >
              <FaUpRightAndDownLeftFromCenter size={16} />
            </IconBtn>

            {canPip && (
              <IconBtn
                label="Picture in picture"
                onClick={togglePip}
                className="hidden sm:grid"
              >
                <FaWindowRestore size={16} />
              </IconBtn>
            )}

            <IconBtn
              label="Rotate screen"
              onClick={rotate}
              className="md:hidden"
            >
              <FaRotate size={16} />
            </IconBtn>

            <IconBtn
              label="Settings"
              onClick={() => {
                setMenu((m) => !m);
                wake();
              }}
            >
              <FaGear size={17} />
            </IconBtn>

            <IconBtn
              label={isFs ? "Exit full screen" : "Full screen"}
              onClick={toggleFs}
            >
              {isFs ? <FaCompress size={18} /> : <FaExpand size={18} />}
            </IconBtn>
          </div>
        </div>
      </div>

      {/* Settings menu: speed, quality, aspect */}
      {menu && !locked && (
        <div className="absolute bottom-24 right-4 z-30 w-72 max-w-[calc(100%-2rem)] space-y-4 rounded-2xl border border-white/10 bg-black/90 p-4 text-white shadow-2xl backdrop-blur-md">
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/50">
              Speed
            </p>
            <div className="flex flex-wrap gap-2">
              {SPEEDS.map((s) => (
                <Chip
                  key={s}
                  active={speed === s}
                  onClick={() => changeSpeed(s)}
                >
                  {s === 1 ? "Normal" : `${s}x`}
                </Chip>
              ))}
            </div>
          </section>

          {levels.length > 1 && (
            <section>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/50">
                Quality · {qualityLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                <Chip active={quality === -1} onClick={() => changeQuality(-1)}>
                  Auto
                </Chip>
                {levels.map((l) => (
                  <Chip
                    key={l.index}
                    active={quality === l.index}
                    onClick={() => changeQuality(l.index)}
                  >
                    {l.height}p
                  </Chip>
                ))}
              </div>
            </section>
          )}

          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/50">
              Aspect ratio
            </p>
            <div className="flex flex-wrap gap-2">
              {ASPECTS.map((a, i) => (
                <Chip
                  key={a.label}
                  active={aspect === i}
                  onClick={() => setAspect(i)}
                >
                  {a.label}
                </Chip>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default WatchMoviesPlayer;
