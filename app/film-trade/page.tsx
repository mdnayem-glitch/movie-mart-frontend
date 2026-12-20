import { Metadata } from "next";
import TopSlider from "./components/TopSlider";
import FilmTradeContent from "./components/FilmTradeContent";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const FilmTradePage = () => {
  return (
    <>
      <TopSlider />
      <FilmTradeContent />
    </>
  );
};

export default FilmTradePage;
