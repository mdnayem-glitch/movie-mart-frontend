import { Metadata } from "next";
import RefundPolicy from "./components/RefundPolicy";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const RefundPolicyPage = () => {
  return (
    <>
      <RefundPolicy />
    </>
  );
};

export default RefundPolicyPage;
