import { Metadata } from "next";
import Watchlist from "./components/Watchlist";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const WatchlistPage = () => {
  return (
    <>
      <Watchlist />
    </>
  );
};

export default WatchlistPage;
