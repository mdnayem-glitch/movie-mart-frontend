import { Metadata } from "next";
import AboutUS from "./components/AboutUS";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const AboutUSPage = () => {
  return (
    <>
      <AboutUS />
    </>
  );
};

export default AboutUSPage;
