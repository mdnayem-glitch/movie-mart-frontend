"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaChevronDown } from "react-icons/fa6";
import { HiCheck, HiXMark } from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Options                                                                   */
/* -------------------------------------------------------------------------- */

const TYPES = [
  { value: "movie", label: "Movies" },
  { value: "series", label: "Web Series" },
] as const;

const PRICING = [
  { value: "free", label: "Free" },
  { value: "premium", label: "Premium" },
] as const;

const CATEGORIES = [
  { value: "full-movie", label: "Full Movie" },
  { value: "short-video", label: "Short Videos" },
] as const;

const LANGUAGES = [
  "Hindi",
  "English",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Kannada",
  "Marathi",
  "Punjabi",
  "Bengali",
];

const SORT_OPTIONS = [
  { value: "popular", label: "Popular" },
  { value: "latest", label: "Latest" },
  { value: "rating", label: "Top rated" },
  { value: "az", label: "A to Z" },
] as const;

export type TypeValue = (typeof TYPES)[number]["value"];
export type PricingValue = (typeof PRICING)[number]["value"];
export type CategoryValue = (typeof CATEGORIES)[number]["value"];
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export interface MovieFilters {
  types: TypeValue[];
  pricing: PricingValue[];
  categories: CategoryValue[];
  languages: string[];
  sort: SortValue;
}

export const initialFilters: MovieFilters = {
  types: [],
  pricing: [],
  categories: [],
  languages: [],
  sort: "popular",
};

type MenuId = "types" | "pricing" | "categories" | "languages" | "sort";
type MultiKey = "types" | "pricing" | "categories" | "languages";

/* -------------------------------------------------------------------------- */
/*  Option row inside a dropdown                                              */
/* -------------------------------------------------------------------------- */

interface OptionProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const Option = ({ label, active, onClick }: OptionProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors duration-200 md:text-sm ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "text-white/70 hover:bg-white/8 hover:text-white"
    }`}
  >
    <span className="truncate">{label}</span>
    {active && <HiCheck size={15} className="shrink-0" />}
  </button>
);

/* -------------------------------------------------------------------------- */
/*  Dropdown trigger + panel                                                  */
/* -------------------------------------------------------------------------- */

interface FilterMenuProps {
  label: string;
  title?: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  alignRight?: boolean;
  wide?: boolean;
  children: ReactNode;
}

const FilterMenu = ({
  label,
  title,
  count = 0,
  open,
  onToggle,
  alignRight = false,
  wide = false,
  children,
}: FilterMenuProps) => (
  // Not `relative` on mobile, so the panel spans the whole bar there.
  <div className="md:relative">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all duration-300 md:gap-2 md:px-4 md:text-sm ${
        open || count > 0
          ? "border-transparent bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
          : "border-white/10 bg-white/5 text-white/80 hover:border-[#F0983E]/50 hover:text-white"
      }`}
    >
      {label}
      {count > 0 && (
        <span className="grid size-4 place-items-center rounded-full bg-white text-[10px] font-bold text-[#6B2D5C] md:size-5">
          {count}
        </span>
      )}
      <FaChevronDown
        size={10}
        className={`transition-transform duration-300 ${
          open || count > 0 ? "text-white/80" : "text-white/50"
        } ${open ? "rotate-180" : ""}`}
      />
    </button>

    {open && (
      <>
        {/* Desktop: small dropdown under the button */}
        <div
          className={`absolute top-full z-30 mt-2 hidden rounded-2xl border border-white/10 bg-[#12131a]/95 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl md:block ${
            wide ? "md:w-80" : "md:w-56"
          } ${alignRight ? "md:right-0" : "md:left-0"}`}
        >
          {children}
        </div>

        {/* Mobile: bottom sheet, portalled to <body> so it sits above the bottom nav */}
        {typeof document !== "undefined" &&
          createPortal(
            <div className="fixed inset-0 z-1000 flex flex-col justify-end md:hidden">
              <button
                type="button"
                onClick={onToggle}
                aria-label="Close"
                tabIndex={-1}
                className="sheet-fade absolute inset-0 cursor-default bg-black/65"
              />

              <div className="sheet-up relative flex flex-col items-center">
                <button
                  type="button"
                  onClick={onToggle}
                  aria-label={`Close ${title ?? label}`}
                  className="mb-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-[#12131a] shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
                >
                  <HiXMark size={22} />
                </button>

                <div className="max-h-[70vh] w-full overflow-y-auto rounded-t-3xl border border-b-0 border-white/10 bg-[#12131a] p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
                  <p className="mb-3 text-center text-sm font-bold text-white">
                    {title ?? label}
                  </p>
                  {children}
                </div>
              </div>
            </div>,
            document.body,
          )}
      </>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

interface TopFilterProps {
  onChange?: (filters: MovieFilters) => void;
}

const TopFilter = ({ onChange }: TopFilterProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<MovieFilters>(initialFilters);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);

  // Close the open dropdown on outside click or Escape.
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (window.innerWidth < 768) return;
      if (!barRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Lock page scroll while a bottom sheet is open on mobile.
  useEffect(() => {
    if (!openMenu || window.innerWidth >= 768) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [openMenu]);

  const update = (next: MovieFilters) => {
    setFilters(next);
    onChange?.(next);
  };

  const toggle = (key: MultiKey, value: string) => {
    const current = filters[key] as string[];
    update({
      ...filters,
      [key]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    });
  };

  const toggleMenu = (id: MenuId) =>
    setOpenMenu((current) => (current === id ? null : id));

  const activeCount =
    filters.types.length +
    filters.pricing.length +
    filters.categories.length +
    filters.languages.length;

  const sortLabel =
    SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? "Sort";

  // Simple { value, label } menus share the same markup.
  const simpleMenus: {
    id: MultiKey;
    label: string;
    options: readonly { value: string; label: string }[];
  }[] = [
    { id: "types", label: "Type", options: TYPES },
    { id: "pricing", label: "Pricing", options: PRICING },
    { id: "categories", label: "Category", options: CATEGORIES },
  ];

  return (
    <section className="theme-color relative z-99 pt-3 pb-1 md:py-1">
      <style>{`
        @keyframes sheetUp { from { transform: translateY(100%); } to { transform: none; } }
        @keyframes sheetFade { from { opacity: 0; } to { opacity: 1; } }
        @media (max-width: 767px) {
          .sheet-up { animation: sheetUp .28s cubic-bezier(.2,.8,.2,1); }
          .sheet-fade { animation: sheetFade .2s ease-out; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sheet-up, .sheet-fade { animation: none; }
        }
      `}</style>
      <div className="mx-auto max-w-8xl px-3 pb-4 sm:px-6 md:pb-6 lg:pl-25">
        {/* One row: filters on the left, sort on the right */}
        <div
          ref={barRef}
          className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/4 p-2.5 md:gap-3 md:backdrop-blur-xl md:p-2.5"
        >
          {/* Scrolls sideways on small screens so five filters never wrap */}
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5 pr-6 mask-[linear-gradient(to_right,black_calc(100%-28px),transparent)] md:gap-3 md:overflow-visible md:py-0 md:pr-0 md:mask-none scrollbar-none [&::-webkit-scrollbar]:hidden">
            {simpleMenus.map(({ id, label, options }) => (
              <FilterMenu
                key={id}
                label={label}
                count={filters[id].length}
                open={openMenu === id}
                onToggle={() => toggleMenu(id)}
              >
                <div className="flex flex-col gap-1">
                  {options.map((option) => (
                    <Option
                      key={option.value}
                      label={option.label}
                      active={(filters[id] as string[]).includes(option.value)}
                      onClick={() => toggle(id, option.value)}
                    />
                  ))}
                </div>
              </FilterMenu>
            ))}

            <FilterMenu
              label="Language"
              count={filters.languages.length}
              open={openMenu === "languages"}
              onToggle={() => toggleMenu("languages")}
              wide
            >
              <div className="grid grid-cols-2 gap-1">
                {LANGUAGES.map((language) => (
                  <Option
                    key={language}
                    label={language}
                    active={filters.languages.includes(language)}
                    onClick={() => toggle("languages", language)}
                  />
                ))}
              </div>
            </FilterMenu>

            {activeCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  update({ ...initialFilters, sort: filters.sort })
                }
                aria-label="Clear all filters"
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-[#F0983E] transition-colors hover:bg-white/8 hover:text-[#F0983E]/80 md:px-3 md:text-sm"
              >
                <HiXMark size={16} />
                <span className="hidden md:inline">Clear</span>
              </button>
            )}
          </div>

          <div className="shrink-0 border-l border-white/10 pl-2 md:border-0 md:pl-0">
            <FilterMenu
              label={sortLabel}
              title="Sort by"
              open={openMenu === "sort"}
              onToggle={() => toggleMenu("sort")}
              alignRight
            >
              <div className="flex flex-col gap-1">
                {SORT_OPTIONS.map((option) => (
                  <Option
                    key={option.value}
                    label={option.label}
                    active={filters.sort === option.value}
                    onClick={() => {
                      update({ ...filters, sort: option.value });
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </div>
            </FilterMenu>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TopFilter;
