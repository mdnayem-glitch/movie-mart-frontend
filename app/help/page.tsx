import { Metadata } from "next";
import HelpCenter from "./components/HelpCenter";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const HelpPage = () => {
  return (
    <>
      <HelpCenter />
    </>
  );
};

export default HelpPage;
