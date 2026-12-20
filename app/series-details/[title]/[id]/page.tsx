import { Metadata } from "next";
import SeriesDetails from "./components/SeriesDetails";
import TopBanner from "./components/TopBanner";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const SeriesDetailsPage = () => {
  return (
    <>
      <TopBanner />
      <SeriesDetails />
    </>
  );
};

export default SeriesDetailsPage;
