"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { HiMagnifyingGlass, HiXMark } from "react-icons/hi2";
import { useGetMoviesQuery, type IMovies } from "@/store/moviesApi";

const DEFAULT_SUGGESTIONS = [
  "Jailer 2",
  "Hindi movies",
  "Action thrillers",
  "Comedy shows",
  "Navratri events",
  "Fashion shows",
  "Stand-up comedy",
];

// Typing speed, delete speed, pause on a full word, pause between words (ms).
const TYPE_MS = 80;
const DELETE_MS = 35;
const HOLD_MS = 1500;
const GAP_MS = 300;

const DEBOUNCE_MS = 350;
const MIN_CHARS = 2;
const RESULT_LIMIT = 6;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Waits until the value stops changing before using it
const useDebounced = <T,>(value: T, delay: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

// Reference fields come back as an id or a populated object
const refTitle = (ref: unknown): string => {
  if (ref && typeof ref === "object") {
    const o = ref as Record<string, unknown>;
    const key = ["title", "name", "label"].find(
      (k) => typeof o[k] === "string" && (o[k] as string).trim() !== "",
    );
    return key ? String(o[key]) : "";
  }
  return "";
};

const namesOf = (refs: unknown, fallback: string[] = []) => {
  const names = [refs].flat().map(refTitle).filter(Boolean);
  return names.length ? names : fallback;
};

// "Jailer 2: The Return!" -> "jailer-2-the-return"
const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumerics -> hyphen
    .replace(/^-+|-+$/g, ""); // trim hyphens

// Default movie page: /movies-details/<title-slug>/<id>
const defaultMovieHref = (m: IMovies) =>
  `/movies-details/${slugify(m.title || "") || "movie"}/${m._id}`;

/* -------------------------------------------------------------------------- */
/*  Typewriter hook                                                           */
/* -------------------------------------------------------------------------- */

// Types each phrase, holds it, deletes it, then moves to the next, forever.
const useTypewriter = (phrases: string[], enabled: boolean) => {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!enabled || phrases.length === 0) return;

    const current = phrases[index % phrases.length];
    let timer: ReturnType<typeof setTimeout>;

    if (!deleting && text === current) {
      timer = setTimeout(() => setDeleting(true), HOLD_MS);
    } else if (deleting && text === "") {
      timer = setTimeout(() => {
        setDeleting(false);
        setIndex((i) => (i + 1) % phrases.length);
      }, GAP_MS);
    } else {
      timer = setTimeout(
        () => setText(current.slice(0, text.length + (deleting ? -1 : 1))),
        deleting ? DELETE_MS : TYPE_MS,
      );
    }

    return () => clearTimeout(timer);
  }, [text, deleting, index, phrases, enabled]);

  return text;
};

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

interface TopSearchInputProps {
  /** Words typed out in the placeholder. Defaults to real movie titles. */
  suggestions?: string[];
  /** Static text before the animated word. */
  prefix?: string;
  defaultValue?: string;
  /** Called on every keystroke. */
  onChange?: (value: string) => void;
  /** Called on Enter (no result highlighted) or "See all results". */
  onSearch?: (value: string) => void;
  /** Called when a movie is picked. Defaults to opening its page. */
  onSelectMovie?: (movie: IMovies) => void;
  /**
   * Page opened when a movie is picked and onSelectMovie is not set.
   * Defaults to /movies-details/<title-slug>/<id>.
   */
  getMovieHref?: (movie: IMovies) => string;
}

const TopSearchInput = ({
  suggestions,
  prefix = "Search ",
  defaultValue = "",
  onChange,
  onSearch,
  onSelectMovie,
  getMovieHref = defaultMovieHref,
}: TopSearchInputProps) => {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [reducedMotion, setReducedMotion] = useState(false);

  /* ---------- Live search ---------- */

  const term = value.trim();
  const debounced = useDebounced(term, DEBOUNCE_MS);
  const canSearch = debounced.length >= MIN_CHARS;

  const { data, isFetching, isError } = useGetMoviesQuery(
    { page: 1, limit: RESULT_LIMIT, search: debounced },
    { skip: !canSearch },
  );
  const results: IMovies[] = canSearch ? (data?.data ?? []) : [];

  // Typed but the debounce has not fired yet
  const waiting = term.length >= MIN_CHARS && term !== debounced;
  const loading = waiting || (canSearch && isFetching);

  /* ---------- Dynamic placeholder words ---------- */

  const { data: topMovies } = useGetMoviesQuery(
    { page: 1, limit: 7, sortBy: "createdAt", sortOrder: "desc" },
    { skip: !!suggestions?.length },
  );

  const phrases = useMemo(() => {
    if (suggestions?.length) return suggestions;
    const titles = (topMovies?.data ?? []).map((m) => m.title).filter(Boolean);
    return titles.length ? titles : DEFAULT_SUGGESTIONS;
  }, [suggestions, topMovies]);

  // Respect "reduce motion": show a static placeholder instead of animating.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  // Only animate while the box is empty (the placeholder isn't visible otherwise).
  const typed = useTypewriter(phrases, !value && !reducedMotion);
  const placeholder = prefix + (reducedMotion ? (phrases[0] ?? "") : typed);

  /* ---------- Page-level behaviour ---------- */

  // Press "/" anywhere on the page to jump to the search box.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close the dropdown when clicking outside
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  // New results -> nothing highlighted
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(-1);
  }, [debounced, data]);

  /* ---------- Actions ---------- */

  const handleChange = (next: string) => {
    setValue(next);
    setOpen(true);
    onChange?.(next);
  };

  const handleClear = () => {
    handleChange("");
    setOpen(false);
    inputRef.current?.focus();
  };

  const pickMovie = (movie: IMovies) => {
    setOpen(false);
    if (onSelectMovie) onSelectMovie(movie);
    else router.push(getMovieHref(movie));
  };

  const runSearch = () => {
    setOpen(false);
    onSearch?.(term);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (active >= 0 && results[active]) pickMovie(results[active]);
    else runSearch();
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!results.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    }
  };

  /* ---------- Dropdown content ---------- */

  const showPanel = open && term.length >= MIN_CHARS;

  const panel = (() => {
    if (loading && results.length === 0) {
      return <p className="px-4 py-3 text-sm text-white/60">Searching...</p>;
    }
    if (isError) {
      return (
        <p className="px-4 py-3 text-sm text-red-400">
          Could not search right now. Please try again.
        </p>
      );
    }
    if (!loading && results.length === 0) {
      return (
        <p className="px-4 py-3 text-sm text-white/60">
          No results for “{term}”
        </p>
      );
    }
    return (
      <>
        <ul id="movie-search-results" role="listbox" className="py-1">
          {results.map((movie, i) => {
            const genres = namesOf(movie.PopularGenres, movie.genres).slice(
              0,
              2,
            );
            const language = namesOf(
              movie.PopularLanguages,
              movie.languages,
            )[0];
            const year = movie.releaseDate
              ? new Date(movie.releaseDate).getFullYear()
              : "";
            const meta = [year, language, ...genres]
              .filter(Boolean)
              .join(" • ");
            const image = movie.backdropUrl || movie.posterUrl;

            return (
              <li
                key={movie._id}
                id={`movie-option-${i}`}
                role="option"
                aria-selected={i === active}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pickMovie(movie)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors ${
                    i === active ? "bg-white/10" : "hover:bg-white/5"
                  }`}
                >
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt=""
                      className="h-14 w-10 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="h-14 w-10 shrink-0 rounded-md bg-white/10" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">
                      {movie.title}
                    </span>
                    {meta && (
                      <span className="block truncate text-xs text-white/50">
                        {meta}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {onSearch && (
          <button
            type="button"
            onClick={runSearch}
            className="w-full cursor-pointer border-t border-white/10 px-4 py-2.5 text-left text-sm font-medium text-[#F0983E] transition-colors hover:bg-white/5"
          >
            See all results for “{term}”
          </button>
        )}
      </>
    );
  })();

  return (
    <section className="theme-color pt-30 md:py-10">
      <div className="mx-auto max-w-8xl px-2 pb-2 sm:px-6 md:pb-4 lg:pl-25">
        <div ref={wrapRef} className="relative">
          <form
            role="search"
            onSubmit={handleSubmit}
            className="group relative flex items-center gap-2 rounded-2xl bg-white/4 p-1.5 backdrop-blur-xl transition-all duration-300 focus-within:bg-white/6 focus-within:shadow-[0_8px_30px_rgba(240,152,62,0.25)] md:p-2
    before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:p-px before:content-['']
    before:bg-linear-to-r before:from-[#6B2D5C] before:to-[#F0983E]
    before:mask-[linear-gradient(#000,#000),linear-gradient(#000,#000)]
    before:[mask-clip:content-box,border-box]
    before:mask-exclude"
          >
            {/* Search icon */}
            <HiMagnifyingGlass
              aria-hidden="true"
              size={20}
              className="ml-2.5 shrink-0 text-white/40 transition-colors duration-300 group-focus-within:text-fuchsia-400 md:ml-3"
            />

            {/* Input */}
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={showPanel}
              aria-controls="movie-search-results"
              aria-activedescendant={
                active >= 0 ? `movie-option-${active}` : undefined
              }
              value={value}
              onChange={(e) => handleChange(e.target.value)}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label="Search"
              enterKeyHint="search"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white placeholder:text-white/35 outline-none md:py-2.5 md:text-base"
            />

            {/* Loading spinner */}
            {loading && (
              <span
                aria-hidden="true"
                className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/20 border-t-[#F0983E]"
              />
            )}

            {/* Clear button */}
            {value && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              >
                <HiXMark size={18} />
              </button>
            )}

            {/* Shortcut hint: desktop only, hidden while typing */}
            {!value && (
              <kbd
                aria-hidden="true"
                className="mr-1 hidden shrink-0 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-white/40 md:block"
              >
                /
              </kbd>
            )}
          </form>

          {/* Results dropdown */}
          {showPanel && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#1a1020]/95 shadow-2xl backdrop-blur-xl">
              {panel}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default TopSearchInput;
