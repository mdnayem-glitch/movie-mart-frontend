import { Metadata } from "next";
import WatchMoviesPlayer from "./components/WatchMoviesPlayer";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const WatchMoviesPlayerPage = () => {
  return (
    <>
      <WatchMoviesPlayer />
    </>
  );
};

export default WatchMoviesPlayerPage;
