import { Metadata } from "next";
import { Suspense } from "react";
import WatchMoviesPlayer from "./components/WatchMoviesPlayer";

export const metadata: Metadata = {
  title: "Movie Mart | Watch Player",
  description:
    "Stream free trailers, purchased movies, and web series episodes on Movie Mart.",
};

const WatchMoviesPlayerPage = () => {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-9999 grid place-items-center bg-black text-white/70">
          Loading player...
        </div>
      }
    >
      <WatchMoviesPlayer />
    </Suspense>
  );
};

export default WatchMoviesPlayerPage;
