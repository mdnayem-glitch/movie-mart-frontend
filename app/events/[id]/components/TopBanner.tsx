"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import { useGetEventsByIdQuery, type IEvents } from "@/store/eventsApi"; // adjust path
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  HiCalendarDays,
  HiClock,
  HiMapPin,
  HiPause,
  HiPlay,
  HiSpeakerWave,
  HiSpeakerXMark,
  HiTicket,
} from "react-icons/hi2";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-12-24T00:00:00Z" -> "24 Dec 2026" */
const formatDate = (iso?: string) => {
  const d = new Date(iso ?? "");
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** "19:00" -> "7:00 PM". Other text is returned as is. */
const formatTime = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return t ?? "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

/** Cheapest of seat types, passes and the base ticket price. */
const minPrice = (e: IEvents) => {
  const prices = [
    ...(e.seatTypes ?? []).map((s) => s.price),
    ...(e.eventPasses ?? []).map((p) => p.price),
  ];
  return prices.length ? Math.min(...prices) : (e.ticketPrice ?? 0);
};

/** Cloudflare ".../<id>/iframe" -> ".../<id>/manifest/video.m3u8". Other urls unchanged. */
const toPlayableSrc = (url?: string) => {
  if (!url) return "";
  const clean = url.trim();
  const cf = clean.match(
    /^(https:\/\/[^/]+\.cloudflarestream\.com)\/([^/?#]+)\/(?:iframe|watch)/,
  );
  return cf ? `${cf[1]}/${cf[2]}/manifest/video.m3u8` : clean;
};

const Meta = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <span className="flex items-center gap-2 text-sm font-semibold text-white/85 md:text-base">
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
  const { id } = useParams<{ id: string }>();
  const {
    data: event,
    isLoading,
    isError,
  } = useGetEventsByIdQuery(id, { skip: !id });

  console.log(event);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true); // autoplay needs muted
  const [videoFailed, setVideoFailed] = useState(false);

  const videoUrl = event?.videoUrl;

  // Attach the video (mp4 or Cloudflare HLS). Respects "reduce motion".
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVideoFailed(false);
    const v = videoRef.current;
    const src = toPlayableSrc(videoUrl);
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
        if (!Hls.isSupported()) return setVideoFailed(true);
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
  }, [videoUrl]);

  if (isLoading) {
    return (
      <section className="h-150 w-full animate-pulse bg-[#0b0b10] md:h-170" />
    );
  }

  if (isError || !event) {
    return (
      <section className="grid h-60 w-full place-items-center bg-[#0b0b10] text-white/70">
        Event not found.
      </section>
    );
  }

  const poster = event.posterImage || event.galleryImages?.[0] || "";
  const backdrop = event.galleryImages?.[0] || poster;
  const showVideo = !!videoUrl && !videoFailed;
  const price = minPrice(event);
  const time = [formatTime(event.startTime), formatTime(event.endTime)]
    .filter(Boolean)
    .join(" - ");
  const place = [event.location?.venueName, event.location?.city]
    .filter(Boolean)
    .join(", ");
  const soldOut =
    event.availableSeats <= 0 &&
    !event.eventPasses?.some((p) => p.availablePasses > 0);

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

  return (
    <section className="relative h-150 w-full overflow-hidden bg-[#0b0b10] md:h-170">
      {showVideo ? (
        <video
          ref={videoRef}
          poster={backdrop || undefined}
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
        backdrop && (
          <Image
            src={backdrop}
            alt={`${event.title} backdrop`}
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
            {event.status === "ongoing" && (
              <span className="rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white md:text-xs">
                Live
              </span>
            )}
            {event.category && (
              <span className="rounded-full border border-white/20 bg-white/8 px-3 py-1 text-xs font-semibold text-white/90">
                {event.category}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl">
            {event.title}
          </h1>

          <div className="mt-4 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Meta icon={<HiCalendarDays size={18} />}>
                {formatDate(event.startDate)}
              </Meta>
              {time && <Meta icon={<HiClock size={18} />}>{time}</Meta>}
            </div>
            {place && <Meta icon={<HiMapPin size={18} />}>{place}</Meta>}
            <Meta icon={<HiTicket size={18} />}>
              {price === 0 ? "Free entry" : `From ₹${price}`}
            </Meta>
          </div>

          <div className="mt-5 w-full sm:w-fit">
            {soldOut ? (
              <span className="inline-block rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white/70">
                Sold out
              </span>
            ) : (
              <ThemeBtn
                text={`Book ${event.eventCategories}`}
                icon={<HiTicket />}
                url={`/events/book-ticket/${event._id}`}
                className="w-full min-w-0! cursor-pointer rounded-xl border border-white/15 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 text-white shadow-[0_8px_24px_rgba(240,152,62,0.25)] hover:brightness-110 sm:w-auto"
              />
            )}
          </div>
        </div>

        {poster && (
          <div className="absolute right-4 top-24 w-28 sm:right-6 sm:w-36 md:static md:top-auto md:w-60 md:shrink-0 lg:w-72">
            <div className="relative aspect-3/4 overflow-hidden rounded-2xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
              <Image
                src={poster}
                alt={`${event.title} poster`}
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
            label={playing ? "Pause video" : "Play video"}
            onClick={togglePlay}
          >
            {playing ? <HiPause size={20} /> : <HiPlay size={20} />}
          </ControlBtn>
          <ControlBtn
            label={muted ? "Unmute video" : "Mute video"}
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
