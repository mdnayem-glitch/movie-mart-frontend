import { Metadata } from "next";
import FilmTradeEnquiry from "./components/FilmTradeEnquiry";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const FilmTradeEnquiryPage = () => {
  return (
    <>
      <FilmTradeEnquiry />
    </>
  );
};

export default FilmTradeEnquiryPage;
