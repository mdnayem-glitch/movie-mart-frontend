import { Metadata } from "next";
import TopBanner from "./components/TopBanner";
import WatchMoviesDetails from "./components/WatchMoviesDetails";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const WatchMoviesDetailsPage = () => {
  return (
    <>
      <TopBanner />
      <WatchMoviesDetails />
    </>
  );
};

export default WatchMoviesDetailsPage;
