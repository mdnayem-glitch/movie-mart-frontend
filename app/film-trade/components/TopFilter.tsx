"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FaChevronDown } from "react-icons/fa6";
import { HiCheck, HiXMark } from "react-icons/hi2";
import { useGetMovieFormOptionsQuery } from "@/store/moviesApi";

/* -------------------------------------------------------------------------- */
/*  Options                                                                   */
/* -------------------------------------------------------------------------- */

// Shown only until the API options arrive (or if the request fails).
const FALLBACK_LANGUAGES = [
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

const FALLBACK_GENRES = [
  "Action",
  "Comedy",
  "Drama",
  "Thriller",
  "Suspense",
  "Romance",
  "Horror",
  "Sci-Fi",
  "Animation",
];

const SORT_OPTIONS = [
  { value: "popular", label: "Popular" },
  { value: "latest", label: "Latest" },
  { value: "rating", label: "Top rated" },
  { value: "az", label: "A to Z" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export interface MovieFilters {
  languages: string[];
  genres: string[];
  sort: SortValue;
}

const initialFilters: MovieFilters = {
  languages: [],
  genres: [],
  sort: "popular",
};

type MenuId = "languages" | "genres" | "sort";

// Unique, non-empty labels from API options, falling back to a static list
const labelsOf = (
  options: { label: string }[] | undefined,
  fallback: string[],
) => {
  const labels = [
    ...new Set((options ?? []).map((o) => o.label?.trim()).filter(Boolean)),
  ];
  return labels.length ? labels : fallback;
};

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
  count?: number;
  open: boolean;
  onToggle: () => void;
  alignRight?: boolean;
  children: ReactNode;
}

const FilterMenu = ({
  label,
  count = 0,
  open,
  onToggle,
  alignRight = false,
  children,
}: FilterMenuProps) => (
  // Not `relative` on mobile, so the panel spans the whole bar there.
  <div className="md:relative">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all duration-300 md:gap-2 md:px-4 md:text-sm ${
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
      <div
        className={`absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12131a]/95 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl md:inset-x-auto md:w-80 ${
          alignRight ? "md:right-0" : "md:left-0"
        }`}
      >
        {children}
      </div>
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

  // Language and genre lists come from the API (same call MoviesList uses,
  // so RTK Query shares one request).
  const { data: formOptions } = useGetMovieFormOptionsQuery();

  const languages = useMemo(
    () => labelsOf(formOptions?.PopularLanguages, FALLBACK_LANGUAGES),
    [formOptions],
  );
  const genres = useMemo(
    () => labelsOf(formOptions?.PopularGenres, FALLBACK_GENRES),
    [formOptions],
  );

  // Close the open dropdown on outside click or Escape.
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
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

  const update = (next: MovieFilters) => {
    setFilters(next);
    onChange?.(next);
  };

  const toggle = (key: "languages" | "genres", value: string) => {
    const current = filters[key];
    update({
      ...filters,
      [key]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    });
  };

  const toggleMenu = (id: MenuId) =>
    setOpenMenu((current) => (current === id ? null : id));

  const activeCount = filters.languages.length + filters.genres.length;
  const sortLabel =
    SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? "Sort";

  return (
    <section className="theme-color py-2 md:py-1 z-99">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-6 lg:pl-25">
        {/* One row: filters on the left, sort on the right */}
        <div
          ref={barRef}
          className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/4 p-2 backdrop-blur-xl md:gap-3 md:p-2.5"
        >
          <FilterMenu
            label="Language"
            count={filters.languages.length}
            open={openMenu === "languages"}
            onToggle={() => toggleMenu("languages")}
          >
            <div className="grid grid-cols-2 gap-1">
              {languages.map((language) => (
                <Option
                  key={language}
                  label={language}
                  active={filters.languages.includes(language)}
                  onClick={() => toggle("languages", language)}
                />
              ))}
            </div>
          </FilterMenu>

          <FilterMenu
            label="Genre"
            count={filters.genres.length}
            open={openMenu === "genres"}
            onToggle={() => toggleMenu("genres")}
          >
            <div className="grid grid-cols-2 gap-1">
              {genres.map((genre) => (
                <Option
                  key={genre}
                  label={genre}
                  active={filters.genres.includes(genre)}
                  onClick={() => toggle("genres", genre)}
                />
              ))}
            </div>
          </FilterMenu>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => update({ ...initialFilters, sort: filters.sort })}
              aria-label="Clear all filters"
              className="flex cursor-pointer items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-[#F0983E] transition-colors hover:bg-white/8 hover:text-[#F0983E]/80 md:px-3 md:text-sm"
            >
              <HiXMark size={16} />
              <span className="hidden md:inline">Clear</span>
            </button>
          )}

          <div className="ml-auto">
            <FilterMenu
              label={sortLabel}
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
