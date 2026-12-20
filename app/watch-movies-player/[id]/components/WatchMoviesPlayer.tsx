/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/purity */
/* eslint-disable react-hooks/refs */
"use client";

import DownloadButton from "@/app/watch-movies/[title]/[id]/components/DownloadBtn";
import { useGetWatchVideoByIdQuery } from "@/store/watchVideosApi";
import { useParams, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  FaArrowLeft,
  FaCompress,
  FaExpand,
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

/**
 * Cloudflare Stream:
 * https://customer-xxx.cloudflarestream.com/<id>/iframe
 *   -> https://customer-xxx.cloudflarestream.com/<id>/manifest/video.m3u8
 * Koi aur url (mp4, webm, m3u8) jaisa hai waisa use hota hai.
 */
const toPlayableSrc = (url?: string) => {
  if (!url) return "";
  const clean = url.trim();
  const cf = clean.match(
    /^(https:\/\/[^/]+\.cloudflarestream\.com)\/([^/?#]+)\/(?:iframe|watch)/,
  );
  return cf ? `${cf[1]}/${cf[2]}/manifest/video.m3u8` : clean;
};

const progressKey = (id: string) => `watch-progress:${id}`;
const readProgress = (id: string) => {
  try {
    return Number(localStorage.getItem(progressKey(id))) || 0;
  } catch {
    return 0;
  }
};
const writeProgress = (id: string, t: number | null) => {
  try {
    if (t === null) localStorage.removeItem(progressKey(id));
    else localStorage.setItem(progressKey(id), String(Math.floor(t)));
  } catch {
    /* storage band ho to ignore */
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

// Rotate arrow ke andar "10" wala skip button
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
  const {
    data: movie,
    isLoading,
    isError,
  } = useGetWatchVideoByIdQuery(id, { skip: !id });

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

  // Latest state ko event handlers ke liye refs me rakho
  const showRef = useRef(show);
  const menuRef = useRef(menu);
  const lockedRef = useRef(locked);
  showRef.current = show;
  menuRef.current = menu;
  lockedRef.current = locked;

  // Full video (videoUrl) ho to wo, warna trailerUrl chalega
  const raw = movie as
    | (typeof movie & { videoUrl?: string; trailerUrl?: string })
    | undefined;
  const src = toPlayableSrc(raw?.videoUrl || raw?.trailerUrl);
  const poster = raw?.backdropUrl || raw?.thumbnailUrl || raw?.posterUrl;
  const canPip =
    typeof document !== "undefined" && document.pictureInPictureEnabled;

  /* ------------------------------- actions -------------------------------- */

  // Controls dikhao, playing me 3s baad chhupa do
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
    v.muted = next === 0; // onVolumeChange state sync karta hai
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
    if (hlsRef.current) hlsRef.current.currentLevel = level; // -1 = Auto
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

  // Mobile: fullscreen + landscape lock (sirf supported browsers me chalega)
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
      /* browser support nahi karta */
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

  // Screen tap zones: single tap = controls/play, double tap = seek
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

  // Page setup: scroll lock, keyboard shortcuts, fullscreen events
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (lockedRef.current) return;
      const tag = (e.target as HTMLElement).tagName;
      const v = videoRef.current;

      switch (e.key) {
        case " ":
          // Focused button Space khud handle karta hai (double toggle se bachne ke liye)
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
          else if (!document.fullscreenElement) router.back();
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

  // Video source attach karo (mp4/webm seedha, HLS ke liye hls.js)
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
      v.play().catch(() => setPlaying(false)); // sound ke saath autoplay block ho sakta hai
    };

    let cancelled = false;

    if (
      !src.includes(".m3u8") ||
      v.canPlayType("application/vnd.apple.mpegurl")
    ) {
      // mp4 / webm, ya Safari jo HLS native chalata hai
      v.src = src;
      start();
    } else {
      // Chrome, Firefox, Edge ko HLS ke liye hls.js chahiye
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
    <IconBtn label="Back" onClick={() => router.back()} className="bg-white/10">
      <FaArrowLeft size={16} />
    </IconBtn>
  );

  if (isLoading || isError || !movie || !src || failed) {
    return (
      <div className="fixed inset-0 z-9999 bg-black">
        <div className="p-4">{backBtn}</div>
        <p className="absolute inset-0 grid place-items-center text-white/70">
          {isLoading ? "Loading..." : "This video is not available."}
        </p>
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
          wake();
        }}
        onPause={() => {
          setPlaying(false);
          setShow(true);
        }}
        onEnded={() => {
          writeProgress(id, null);
          setShow(true);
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
          // Resume ke liye har ~3s me position save karo
          if (Date.now() - lastSave.current > 3000) {
            lastSave.current = Date.now();
            writeProgress(id, v.currentTime);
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
          // Pichli baar jahan chhoda tha wahin se shuru karo
          const saved = readProgress(id);
          if (
            saved > 5 &&
            Number.isFinite(v.duration) &&
            saved < v.duration - 10
          ) {
            v.currentTime = saved;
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
      {buffering && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <div className="size-14 animate-spin rounded-full border-4 border-white/20 border-t-[#F0983E]" />
        </div>
      )}

      {/* Locked: sirf unlock button */}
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

      {/* Top: back + title + download. z-30 keeps it above the center cluster */}
      <div
        className={`absolute inset-x-0 top-0 z-30 flex items-center gap-3 bg-linear-to-b from-black/80 to-transparent p-4 pb-10 ${fade}`}
      >
        {backBtn}
        <h1 className="min-w-0 truncate text-lg font-bold text-white">
          {movie.title}
        </h1>
        <DownloadButton movie={movie} />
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

          {/* Volume: hover par slider khulta hai */}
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
