"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import { useGetAboutUsQuery } from "@/store/aboutUsApi";
import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { FaUser } from "react-icons/fa6";
import {
  HiArrowRight,
  HiBanknotes,
  HiBolt,
  HiFilm,
  HiGlobeAlt,
  HiPlayCircle,
  HiShieldCheck,
  HiTicket,
  HiUsers,
} from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

// Maps the icon names saved in the admin panel to icon components.
const ICONS: Record<string, IconType> = {
  film: HiFilm,
  ticket: HiTicket,
  play: HiPlayCircle,
  shield: HiShieldCheck,
  money: HiBanknotes,
  globe: HiGlobeAlt,
  bolt: HiBolt,
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

// Decorative concentric rings, coloured through `currentColor`.
const Rings = ({ className = "" }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 200"
    fill="none"
    stroke="currentColor"
    className={`pointer-events-none absolute ${className}`}
  >
    {[20, 40, 60, 80, 98].map((r) => (
      <circle
        key={r}
        cx="100"
        cy="100"
        r={r}
        vectorEffect="non-scaling-stroke"
      />
    ))}
  </svg>
);

const IconTile = ({ icon: Icon }: { icon: IconType }) => (
  <span
    className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${GRADIENT}`}
  >
    <Icon size={22} />
  </span>
);

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 backdrop-blur-xl">
    <span className="size-1.5 rounded-full bg-[#F0983E]" />
    <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#FFC8A2]">
      {children}
    </span>
  </span>
);

const SectionHead = ({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) => (
  <div className="mx-auto mb-10 max-w-2xl text-center">
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
      {title}
    </h2>
    {text && (
      <p className="mt-3 text-sm leading-7 text-white/55 md:text-base">
        {text}
      </p>
    )}
  </div>
);

const Skeleton = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded-2xl bg-white/5 ${className}`} />
);

const AboutSkeleton = () => (
  <section
    aria-busy="true"
    aria-label="Loading About Us"
    className="theme-color py-16"
  >
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-16">
      <div className="flex flex-col items-center gap-5">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-14 w-full max-w-2xl" />
        <Skeleton className="h-12 w-full max-w-xl" />
      </div>
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    </div>
  </section>
);

const card =
  "rounded-2xl border border-white/10 bg-white/4 p-6 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#F0983E]/40";

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const AboutUS = () => {
  const { data, isLoading, isError } = useGetAboutUsQuery();
  console.log(data, "aboutus");

  if (isLoading) return <AboutSkeleton />;

  const { hero, stats, services, mission, cta } = data ?? {};

  if (isError || !hero || !services || !mission || !cta) {
    return (
      <p className="theme-color py-32 text-center text-sm text-white/55">
        {isError
          ? "Couldn't load this page. Please try again later."
          : "No content available yet."}
      </p>
    );
  }

  return (
    <section className="theme-color relative overflow-x-clip py-10 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />

      <div className="relative space-y-16 md:space-y-24 z-10 mx-auto max-w-6xl px-2 pb-2 sm:pl-6  md:pb-14 md:pr-6 lg:pl-25 py-16">
        {/* Hero */}
        <header className="mx-auto max-w-3xl pt-6 text-center md:pt-10">
          <Eyebrow>{hero.badge}</Eyebrow>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {hero.title}{" "}
            <span className="bg-linear-to-r from-[#6B2D5C] to-[#F0983E] bg-clip-text text-transparent">
              {hero.highlight}
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-base">
            {hero.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ThemeBtn
              text={hero.primaryButton.label}
              icon={<FaUser className="h-3.5 w-3.5" />}
              url={hero.primaryButton.url}
              className="max-w-xl min-w-0! rounded-xl cursor-pointer border border-blue-400/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_0_20px_rgba(0,100,255,0.2)] hover:from-blue-500 hover:to-cyan-400"
            />
            <Link
              href={hero.secondaryButton.url}
              className="rounded-full border border-blue-400/40 bg-white/5 px-6 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {hero.secondaryButton.label}
            </Link>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-white/10 bg-white/4 shadow-[0_30px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl md:grid-cols-4">
          {stats?.map((s, i) => (
            <div
              key={s.label}
              className={`p-6 text-center md:p-8 ${i % 2 === 1 ? "border-l border-white/10" : ""} ${
                i > 1 ? "border-t border-white/10 md:border-t-0" : ""
              } ${i > 0 ? "md:border-l md:border-white/10" : ""}`}
            >
              <p className="bg-linear-to-r from-[#F0983E] to-[#FFC8A2] bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl">
                {s.value}
              </p>
              <p className="mt-1 text-xs text-white/50 md:text-sm">{s.label}</p>
            </div>
          ))}
        </div>

        {/* What we do */}
        <div>
          <SectionHead
            eyebrow={services.badge}
            title={services.title}
            text={services.subtitle}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {services.items.map((s) => (
              <div key={s.title} className={card}>
                <IconTile icon={ICONS[s.icon] ?? HiFilm} />
                <h3 className="mt-5 text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/55">
                  {s.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mission + values */}
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Eyebrow>{mission.badge}</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              {mission.title}
            </h2>
            <p className="mt-4 text-sm leading-7 text-white/55 md:text-base">
              {mission.description}
            </p>
            <div className="mt-6 flex items-center gap-3 text-sm text-white/70">
              <HiUsers size={20} className="text-[#F0983E]" />
              {mission.note}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {mission.values.map((v) => (
              <div key={v.title} className={card}>
                <IconTile icon={ICONS[v.icon] ?? HiShieldCheck} />
                <h3 className="mt-4 font-bold text-white">{v.title}</h3>
                <p className="mt-1 text-sm leading-6 text-white/55">
                  {v.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className={`rounded-3xl p-px ${GRADIENT}`}>
          <div className="flex flex-col items-center gap-6 rounded-[23px] bg-[#12131a] px-6 py-10 text-center md:flex-row md:justify-between md:px-12 md:text-left">
            <div>
              <h2 className="text-2xl font-extrabold text-white md:text-3xl">
                {cta.title}
              </h2>
              <p className="mt-2 text-sm text-white/55">{cta.subtitle}</p>
            </div>

            <ThemeBtn
              text={cta.button.label}
              icon={<HiArrowRight className="h-3.5 w-3.5" />}
              url={cta.button.url}
              className="max-w-xl min-w-0! rounded-xl cursor-pointer border border-blue-400/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_0_20px_rgba(0,100,255,0.2)] hover:from-blue-500 hover:to-cyan-400"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutUS;
