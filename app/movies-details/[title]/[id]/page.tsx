import { Metadata } from "next";

import UpcomingMovies from "./components/UpcomingMovies";
import AdsCards from "@/app/components/AdsCards";
import MovieDetailsContent from "./components/MovieDetailsContent";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const MoviesDetailsPage = () => {
  return (
    <>
      <section className="theme-color relative overflow-x-clip ">
        {/* Background: logo-gradient glows + half rings on each edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
        />
        <AdsCards />
        <MovieDetailsContent />
        <UpcomingMovies />
      </section>
    </>
  );
};

export default MoviesDetailsPage;
