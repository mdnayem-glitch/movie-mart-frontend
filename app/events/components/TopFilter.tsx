"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FaChevronDown } from "react-icons/fa6";
import { HiCheck, HiXMark } from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Options                                                                   */
/* -------------------------------------------------------------------------- */

const DATE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This Weekend" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
] as const;

const PRICE_OPTIONS = [
  { value: "free", label: "Free" },
  { value: "under-500", label: "Under ₹500" },
  { value: "500-1000", label: "₹500 – ₹1000" },
  { value: "1000-2000", label: "₹1000 – ₹2000" },
  { value: "above-2000", label: "Above ₹2000" },
] as const;

const SORT_OPTIONS = [
  { value: "popular", label: "Popular" },
  { value: "latest", label: "Latest" },
  { value: "price", label: "Price: low to high" },
  { value: "az", label: "A to Z" },
] as const;

export type DateValue = (typeof DATE_OPTIONS)[number]["value"];
export type PriceValue = (typeof PRICE_OPTIONS)[number]["value"];
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export interface EventFilters {
  date: DateValue | null;
  languages: string[];
  categories: string[];
  price: PriceValue | null;
  sort: SortValue;
}

// Kept so existing imports of the old name don't break.
export type MovieFilters = EventFilters;

export const initialFilters: EventFilters = {
  date: null,
  languages: [],
  categories: [],
  price: null,
  sort: "popular",
};

type MenuId = "date" | "languages" | "categories" | "price" | "sort";

/* -------------------------------------------------------------------------- */
/*  Option row inside a dropdown / sheet                                      */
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
    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors duration-200 md:rounded-lg md:py-2 ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "bg-white/5 text-white/70 hover:bg-white/8 hover:text-white md:bg-transparent"
    }`}
  >
    <span className="truncate">{label}</span>
    {active && <HiCheck size={15} className="shrink-0" />}
  </button>
);

/* -------------------------------------------------------------------------- */
/*  Trigger + panel (bottom sheet on mobile, dropdown on desktop)             */
/* -------------------------------------------------------------------------- */

interface FilterMenuProps {
  label: string;
  title: string; // heading shown in the mobile sheet
  count?: number; // number badge for multi-select menus
  active?: boolean; // highlight for single-select menus with a value chosen
  open: boolean;
  onToggle: () => void;
  alignRight?: boolean;
  wide?: boolean; // two-column panels need more width on desktop
  children: ReactNode;
}

const FilterMenu = ({
  label,
  title,
  count = 0,
  active = false,
  open,
  onToggle,
  alignRight = false,
  wide = false,
  children,
}: FilterMenuProps) => {
  const highlighted = open || active || count > 0;

  return (
    // shrink-0 keeps chips from squeezing inside the scroll row.
    // Not `relative` on mobile: the panel is a fixed bottom sheet there.
    <div className="shrink-0 md:relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-300 md:gap-2 md:rounded-xl md:px-4 md:text-sm ${
          highlighted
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
            highlighted ? "text-white/80" : "text-white/50"
          } ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <>
          {/* Mobile-only backdrop; tap to close */}
          <div
            onClick={onToggle}
            aria-hidden
            className="fixed inset-0 z-60 bg-black/60 md:hidden"
          />

          {/* Outer panel does NOT scroll (so the floating X isn't clipped).
              Only the inner list scrolls on mobile. */}
          <div
            className={`fixed inset-x-0 bottom-0 z-70 flex max-h-[75vh] flex-col rounded-t-3xl border-t border-white/10 bg-[#12131a] shadow-[0_-20px_50px_rgba(0,0,0,0.5)] md:absolute md:inset-x-auto md:bottom-auto md:top-full md:z-30 md:mt-2 md:block md:max-h-none md:rounded-2xl md:border md:bg-[#12131a]/95 md:p-2 md:shadow-[0_20px_50px_rgba(0,0,0,0.5)] md:backdrop-blur-xl ${
              wide ? "md:w-80" : "md:w-56"
            } ${alignRight ? "md:right-0" : "md:left-0"}`}
          >
            {/* Mobile: close button centered above the sheet */}
            <button
              type="button"
              onClick={onToggle}
              aria-label="Close"
              className="absolute -top-14 left-1/2 grid size-10 -translate-x-1/2 cursor-pointer place-items-center rounded-full bg-white text-black shadow-lg md:hidden"
            >
              <HiXMark size={22} />
            </button>

            {/* Mobile: pinned title (does not scroll) */}
            <div className="shrink-0 border-b border-white/10 px-4 pb-3 pt-4 md:hidden">
              <span className="text-base font-bold text-white">{title}</span>
            </div>

            {/* Scrollable options */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 md:overflow-visible md:p-0">
              {children}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */

interface TopFilterProps {
  languages?: string[]; // built from the events data
  categories?: string[]; // built from the events data
  onChange?: (filters: EventFilters) => void;
}

const TopFilter = ({
  languages = [],
  categories = [],
  onChange,
}: TopFilterProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<EventFilters>(initialFilters);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);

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

  // Lock page scroll behind the mobile sheet.
  useEffect(() => {
    if (!openMenu) return;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (!isMobile) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [openMenu]);

  const update = (next: EventFilters) => {
    setFilters(next);
    onChange?.(next);
  };

  // Multi-select: languages, categories
  const toggle = (key: "languages" | "categories", value: string) => {
    const current = filters[key];
    update({
      ...filters,
      [key]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    });
  };

  // Single-select: date, price (click the active one again to clear it)
  const selectDate = (value: DateValue) => {
    update({ ...filters, date: filters.date === value ? null : value });
    setOpenMenu(null);
  };

  const selectPrice = (value: PriceValue) => {
    update({ ...filters, price: filters.price === value ? null : value });
    setOpenMenu(null);
  };

  const toggleMenu = (id: MenuId) =>
    setOpenMenu((current) => (current === id ? null : id));

  const activeCount =
    filters.languages.length +
    filters.categories.length +
    (filters.date ? 1 : 0) +
    (filters.price ? 1 : 0);

  const dateLabel =
    DATE_OPTIONS.find((o) => o.value === filters.date)?.label ?? "Date";
  const priceLabel =
    PRICE_OPTIONS.find((o) => o.value === filters.price)?.label ??
    "Price Range";
  const sortLabel =
    SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? "Sort";

  return (
    <section className="theme-color py-2 md:py-1 z-99">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-6 lg:pl-25">
        {/* No backdrop-blur on mobile: it would trap the fixed bottom sheet */}
        <div
          ref={barRef}
          className="relative rounded-2xl border border-white/10 bg-white/4 p-2 md:p-2.5 md:backdrop-blur-xl"
        >
          {/* Mobile: one swipeable row. Desktop: wrapping bar. */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none md:flex-wrap md:gap-3 md:overflow-visible [&::-webkit-scrollbar]:hidden">
            <FilterMenu
              label={dateLabel}
              title="Date"
              active={!!filters.date}
              open={openMenu === "date"}
              onToggle={() => toggleMenu("date")}
            >
              <div className="flex flex-col gap-2 md:gap-1">
                {DATE_OPTIONS.map((option) => (
                  <Option
                    key={option.value}
                    label={option.label}
                    active={filters.date === option.value}
                    onClick={() => selectDate(option.value)}
                  />
                ))}
              </div>
            </FilterMenu>

            {languages.length > 0 && (
              <FilterMenu
                label="Language"
                title="Language"
                count={filters.languages.length}
                open={openMenu === "languages"}
                onToggle={() => toggleMenu("languages")}
                wide
              >
                <div className="grid grid-cols-2 gap-2 md:gap-1">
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
            )}

            {categories.length > 0 && (
              <FilterMenu
                label="Event Category"
                title="Event Category"
                count={filters.categories.length}
                open={openMenu === "categories"}
                onToggle={() => toggleMenu("categories")}
                wide
              >
                <div className="grid grid-cols-2 gap-2 md:gap-1">
                  {categories.map((category) => (
                    <Option
                      key={category}
                      label={category}
                      active={filters.categories.includes(category)}
                      onClick={() => toggle("categories", category)}
                    />
                  ))}
                </div>
              </FilterMenu>
            )}

            <FilterMenu
              label={priceLabel}
              title="Price Range"
              active={!!filters.price}
              open={openMenu === "price"}
              onToggle={() => toggleMenu("price")}
            >
              <div className="flex flex-col gap-2 md:gap-1">
                {PRICE_OPTIONS.map((option) => (
                  <Option
                    key={option.value}
                    label={option.label}
                    active={filters.price === option.value}
                    onClick={() => selectPrice(option.value)}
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
                className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-semibold text-[#F0983E] transition-colors hover:bg-white/8 hover:text-[#F0983E]/80 md:rounded-xl md:px-3 md:text-sm"
              >
                <HiXMark size={16} />
                <span>Clear</span>
              </button>
            )}

            <div className="shrink-0 md:ml-auto">
              <FilterMenu
                label={sortLabel}
                title="Sort by"
                open={openMenu === "sort"}
                onToggle={() => toggleMenu("sort")}
                alignRight
              >
                <div className="flex flex-col gap-2 md:gap-1">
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
      </div>
    </section>
  );
};

export default TopFilter;
