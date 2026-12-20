import type { IMovies } from "@/store/moviesApi";
import { STATUS_LABEL } from "@app/movies-list/components/movieCard";
import type { BannerMovie } from "./TopBanner";
import type { MovieDetailsData } from "./MoviesDetails";

const formatDuration = (min: number) =>
  min ? `${Math.floor(min / 60)}h ${min % 60} min` : "";

const formatDate = (date: string) =>
  date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

// ---------- TopBanner ----------

export const toBanner = (m: IMovies): BannerMovie => ({
  _id: m._id,
  title: m.title,
  description: m.shortDesc || m.description,
  backdrop: m.backdropUrl || m.posterUrl,
  poster: m.posterUrl || m.backdropUrl,
  badge: STATUS_LABEL[m.status] ?? "",
  rating: m.imdbRating || m.averageRating || 0,
  formats: m.formats ?? [],
  languages: m.languages?.length
    ? m.languages
    : [m.originalLanguage].filter(Boolean),
  duration: formatDuration(m.duration),
  categories: m.genres ?? [],
  releaseDate: formatDate(m.releaseDate),
});

// ---------- MoviesDetails ----------

export const toDetails = (m: IMovies): MovieDetailsData => {
  const people = m.castCrew ?? [];
  const directorEntry = people.find((p) => p.role === "director");

  // admin ke cast/crew fields pehle, na ho to castCrew se
  const cast = m.cast?.length
    ? m.cast.map((c) => ({ name: c.name, role: c.type, image: c.image }))
    : people
        .filter((p) => p.role === "actor" || p.role === "actress")
        .map((p) => ({
          name: p.name,
          role: p.characterName || "Cast",
          image: p.profileImage,
        }));

  const crew = m.crew?.length
    ? m.crew.map((c) => ({ name: c.name, role: c.designation, image: c.image }))
    : people
        .filter((p) => !["actor", "actress", "director"].includes(p.role))
        .map((p) => ({
          name: p.name,
          role: p.role.replace(/_/g, " "),
          image: p.profileImage,
        }));

  return {
    title: m.title,
    synopsis: m.description || m.shortDesc,
    director: {
      name: m.director || directorEntry?.name || "",
      role: "Director",
      image: directorEntry?.profileImage,
      bio: directorEntry?.bio,
    },
    cast,
    crew,
    company: {
      productionHouse:
        m.company?.productionHouse || m.productionCompanies?.[0] || "",
      address: m.company?.address ?? "",
      state: m.company?.state ?? "",
      country: m.country ?? "",
      email: m.company?.email ?? "",
    },
    likes: 0, // backend mein likes field nahi hai
  };
};
