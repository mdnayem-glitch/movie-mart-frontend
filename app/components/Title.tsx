import Link from "next/link";
import { HiArrowUpRight } from "react-icons/hi2";

interface TitleProps {
  title?: string;
  subtitle?: string;
  watermark?: string;
  className?: string;
  href?: string;
  linkLabel?: string;
}

const Title = ({
  title = "Featured Movies",
  subtitle,
  watermark,
  className = "",
  href,
  linkLabel = "View All",
}: TitleProps) => {
  return (
    <div className={`relative mb-4 overflow-hidden ${className}`}>
      {/* Background Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute hidden md:block left-0 top-1 select-none text-5xl font-black uppercase tracking-widest text-white/6.5 sm:text-6xl md:text-7xl"
      >
        {watermark || title}
      </span>

      <div className="relative z-10 flex items-end justify-between gap-4 pt-5">
        {/* Heading */}
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-wider text-white md:text-5xl">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-1 text-xs text-white/50 sm:text-sm">{subtitle}</p>
          )}

          {/* Bottom Accent */}
          <div className="mt-2 h-px w-20 bg-linear-to-r from-blue-500/80 to-transparent" />
        </div>

        {/* Right side link */}
        {href && (
          <Link
            href={href}
            className="group/link flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/4 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-fuchsia-400/40 hover:bg-fuchsia-500/10 hover:text-white sm:px-4 sm:text-sm"
          >
            {linkLabel}
            <HiArrowUpRight
              size={16}
              className="transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
            />
          </Link>
        )}
      </div>
    </div>
  );
};

export default Title;
