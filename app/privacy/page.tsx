import { Metadata } from "next";
import PrivacyPolicy from "./components/PrivacyPolicy";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const PrivacyPage = () => {
  return (
    <>
      <PrivacyPolicy />
    </>
  );
};

export default PrivacyPage;
