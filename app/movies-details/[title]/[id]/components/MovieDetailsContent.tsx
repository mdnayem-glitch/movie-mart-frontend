"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useGetMoviesByIdQuery } from "@/store/moviesApi";
import TopBanner from "./TopBanner";
import MoviesDetails from "./MoviesDetails";
import { toBanner, toDetails } from "./mapMovie";

const Message = ({ children }: { children: React.ReactNode }) => (
  <div className="relative grid min-h-[60vh] place-items-center px-4 text-white/70">
    {children}
  </div>
);

const MovieDetailsContent = () => {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const {
    data: movie,
    isLoading,
    isError,
  } = useGetMoviesByIdQuery(id, {
    skip: !id,
  });

  const banner = useMemo(() => (movie ? toBanner(movie) : null), [movie]);
  const details = useMemo(() => (movie ? toDetails(movie) : null), [movie]);

  if (isLoading) return <Message>Loading...</Message>;
  if (isError || !banner || !details) return <Message>Movie not found</Message>;

  return (
    <>
      <TopBanner movie={banner} />
      <MoviesDetails movie={details} />
    </>
  );
};

export default MovieDetailsContent;
