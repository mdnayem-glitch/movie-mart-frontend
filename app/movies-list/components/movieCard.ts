import type { Movie } from "@app/types/NewOnMoviemart";
import type { IMovies } from "@/store/moviesApi";

export const STATUS_LABEL: Record<IMovies["status"], string> = {
  upcoming: "Upcoming",
  released: "Released",
  in_production: "In Production",
};

// "Trending Now" -> "trending_now"
export const toSlug = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

// ref id ho ya populated object, dono se id nikalta hai
export const idOf = (ref: unknown): string =>
  ref && typeof ref === "object"
    ? String((ref as { _id?: string })._id ?? "")
    : String(ref ?? "");

// populated ref se title/name
export const labelOf = (ref: unknown): string => {
  if (!ref || typeof ref !== "object") return "";
  const r = ref as { title?: string; name?: string };
  return String(r.title ?? r.name ?? "");
};

/**
 * Base url where uploaded files are served from (your backend origin).
 * e.g. NEXT_PUBLIC_IMAGE_BASE_URL=http://localhost:5000
 */
const IMG_BASE = (
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

/**
 * Turns whatever the backend saved into a loadable url.
 * - ignores empty values and temporary blob: previews
 * - fixes Windows backslashes ("uploads\\a.jpg")
 * - keeps absolute http(s) / data urls as they are
 * - prefixes relative paths with the backend base url
 */
export const resolveImg = (url?: string): string => {
  if (!url) return "";
  const raw = url.trim().replace(/\\/g, "/");
  if (!raw || raw.startsWith("blob:")) return "";
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${IMG_BASE}/${raw.replace(/^\/+/, "")}`;
};

// Field names the admin may have used for a section background image
const BG_KEYS = [
  "bgImg",
  "bgImage",
  "backgroundImage",
  "backgroundImg",
  "bg",
  "background",
  "bannerImage",
  "bannerImg",
  "coverImage",
  "coverImg",
  "image",
  "img",
];
const BG_KEY_RE = /(bg|background|banner|cover|image|img)/i;
const NOT_BG_RE = /(icon|logo|poster|thumb|avatar)/i;
const FILE_RE = /\.(png|jpe?g|webp|avif|gif|svg)(\?.*)?$/i;

// string / { url } / [ ... ] -> usable url ("" when it is not an image path)
const urlFrom = (v: unknown, depth = 0): string => {
  if (!v || depth > 2) return "";

  if (typeof v === "string") {
    const s = v.trim().replace(/\\/g, "/");
    // "#000", "dark", "red" etc. are not images
    const looksLikeFile =
      FILE_RE.test(s) || /^(https?:)?\/\//i.test(s) || s.includes("/");
    return looksLikeFile ? resolveImg(s) : "";
  }

  if (Array.isArray(v)) {
    for (const x of v) {
      const u = urlFrom(x, depth + 1);
      if (u) return u;
    }
    return "";
  }

  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["url", "secure_url", "src", "path", "location"]) {
      const u = urlFrom(o[k], depth + 1);
      if (u) return u;
    }
  }
  return "";
};

// populated homeSection / homeSectionTitle -> background image url ("" when none)
export const bgOf = (ref: unknown): string => {
  if (!ref || typeof ref !== "object") return "";
  const r = ref as Record<string, unknown>;

  // 1) known field names, in priority order
  for (const key of BG_KEYS) {
    const url = urlFrom(r[key]);
    if (url) return url;
  }

  // 2) any other field that looks like an image field
  for (const key of Object.keys(r)) {
    if (BG_KEYS.includes(key) || NOT_BG_RE.test(key) || !BG_KEY_RE.test(key))
      continue;
    const url = urlFrom(r[key]);
    if (url) return url;
  }
  return "";
};

// item (movie / event / video) -> bg from its homeSection, then its homeSectionTitle
export const bgOfItem = (item: {
  homeSection?: unknown;
  homeSectionTitle?: unknown;
}): string => bgOf(item.homeSection) || bgOf(item.homeSectionTitle);

const formatDuration = (min: number) =>
  min ? `${Math.floor(min / 60)}h ${min % 60}min` : "";

// API movie -> card props
export const toCard = (m: IMovies): Movie =>
  ({
    id: m._id,
    title: m.title,
    poster: m.backdropUrl || m.posterUrl, // card mein banner
    hoverPoster: m.posterUrl || m.backdropUrl, // hover par poster
    badge: STATUS_LABEL[m.status] ?? "", // status badge
    year: m.releaseDate ? String(new Date(m.releaseDate).getFullYear()) : "",
    rating: m.uaCertification || m.rating,
    duration: formatDuration(m.duration),
    language: m.languages?.[0] || m.originalLanguage,
    description: m.shortDesc,
    genres: m.genres,
  }) as unknown as Movie;
