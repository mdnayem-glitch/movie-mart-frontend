import { Metadata } from "next";
import TopSlider from "./components/TopSlider";
import MoviesList from "./components/MoviesList";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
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
