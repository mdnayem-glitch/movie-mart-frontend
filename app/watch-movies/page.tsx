import { Metadata } from "next";
import TopSlider from "./components/TopSlider";
import MoviesList from "./components/MoviesList";

export const metadata: Metadata = {
  title: "Movie Mart | Watch Movies",
  description:
    "Watch free and premium movies, web series, and trailers on Movie Mart.",
};

const WatchMoviesPage = () => {
  return (
    <>
      <TopSlider />
      <MoviesList />
    </>
  );
};

export default WatchMoviesPage;
