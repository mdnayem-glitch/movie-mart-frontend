import { Metadata } from "next";
import Faq from "./components/Faq";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const FaqPage = () => {
  return (
    <>
      <Faq />
    </>
  );
};

export default FaqPage;
