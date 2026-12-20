import type { Movie } from "@app/types/NewOnMoviemart";
import type { IWatchVideo } from "@/store/watchVideosApi";

const PLACEHOLDER = "/assets/images/placeholder.png";

// Single Video / Movie -> /watch-movies/${title}/${id}
// Series / Web Series  -> /series-details/${title}/${id}
export const videoHref = (v: IWatchVideo) => {
  const title = encodeURIComponent(v.title);
  return v.videoType === "series"
    ? `/series-details/${title}/${v._id}`
    : `/watch-movies/${title}/${v._id}`;
};

// seconds -> "1h 30m"
export const fmtDuration = (sec?: number) => {
  const s = Number(sec) || 0;
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

// public site par dikhane layak video (published + active + schedule window)
export const isVisibleVideo = (v: IWatchVideo) => {
  if (v.isActive === false) return false;
  if (v.status !== "published") return false;
  if (v.isScheduled) {
    const now = Date.now();
    if (v.visibleFrom && now < new Date(v.visibleFrom).getTime()) return false;
    if (v.visibleUntil && now > new Date(v.visibleUntil).getTime())
      return false;
  }
  return true;
};

// IWatchVideo -> WatchMovies (vertical) card item
export const toVideoCard = (v: IWatchVideo): Movie => {
  const year = v.releaseDate ? new Date(v.releaseDate).getFullYear() : NaN;
  return {
    id: v._id,
    _id: v._id,
    title: v.title,
    poster: v.posterUrl || v.thumbnailUrl || PLACEHOLDER,
    hoverPoster: v.thumbnailUrl || v.posterUrl || PLACEHOLDER,
    badge: v.isFree ? "FREE" : "PAID",
    subscription: v.isFree ? "" : "Premium",
    rating: v.ageRating || "",
    year: isNaN(year) ? "" : String(year),
    duration: fmtDuration(v.duration),
    language: (v.languages ?? []).join(", "),
    description: v.description ?? "",
    genres: v.genres ?? [],
    href: videoHref(v),
  } as unknown as Movie;
};
