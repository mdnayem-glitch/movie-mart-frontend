import { Metadata } from "next";
import TermsOfUse from "./components/TermsOfUse";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const TermsPage = () => {
  return (
    <>
      <TermsOfUse />
    </>
  );
};

export default TermsPage;
