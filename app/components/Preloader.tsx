"use client";

import { useEffect, useState } from "react";

const MIN_TIME = 1200; // minimum time the loader stays visible (ms)
const FADE_TIME = 600; // fade-out duration (ms)

const Preloader = () => {
  const [progress, setProgress] = useState(0);
  const [hiding, setHiding] = useState(false);
  const [gone, setGone] = useState(false);

  // Fake progress that eases toward 90%, jumps to 100% when the page is ready
  useEffect(() => {
    const start = Date.now();
    let done = false;

    const tick = setInterval(() => {
      setProgress((p) => (done ? 100 : p + (90 - p) * 0.08));
    }, 80);

    const finish = () => {
      const wait = Math.max(0, MIN_TIME - (Date.now() - start));
      setTimeout(() => {
        done = true;
        setProgress(100);
        setTimeout(() => setHiding(true), 250);
        setTimeout(() => setGone(true), 250 + FADE_TIME);
      }, wait);
    };

    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });

    return () => {
      clearInterval(tick);
      window.removeEventListener("load", finish);
    };
  }, []);

  // Lock scroll while loading
  useEffect(() => {
    if (gone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [gone]);

  if (gone) return null;

  return (
    <div
      role="status"
      aria-label="Loading"
      style={{ transitionDuration: `${FADE_TIME}ms` }}
      className={`fixed inset-0 z-9999 flex flex-col items-center justify-center bg-[#0d0512] transition-opacity ease-out ${
        hiding ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* glow */}
      <div className="absolute h-72 w-72 rounded-full bg-[#F0983E]/20 blur-3xl" />

      {/* film reel */}
      <svg
        viewBox="-70 -70 140 140"
        className="relative h-28 w-28 animate-spin motion-reduce:animate-none sm:h-32 sm:w-32"
        style={{ animationDuration: "2.4s", animationTimingFunction: "linear" }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pl-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6B2D5C" />
            <stop offset="100%" stopColor="#F0983E" />
          </linearGradient>
        </defs>
        <circle r="62" fill="url(#pl-grad)" />
        <circle r="62" fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="2" />
        <g fill="#0d0512">
          <circle r="11" />
          <circle cx="0" cy="-36" r="11" />
          <circle cx="34" cy="-11" r="11" />
          <circle cx="21" cy="29" r="11" />
          <circle cx="-21" cy="29" r="11" />
          <circle cx="-34" cy="-11" r="11" />
        </g>
        <circle r="4" fill="#F0983E" />
      </svg>

      {/* brand */}
      <h2 className="relative mt-6 bg-linear-to-r from-[#c15fa6] to-[#F0983E] bg-clip-text text-2xl font-extrabold tracking-wide text-transparent">
        Movie Mart
      </h2>

      {/* progress bar */}
      <div className="relative mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/10 sm:w-56">
        <div
          className="h-full rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="relative mt-3 text-xs tracking-widest text-white/50">
        {Math.round(progress)}%
      </p>
    </div>
  );
};

export default Preloader;