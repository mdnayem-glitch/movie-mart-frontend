import { Metadata } from "next";
import VendorPolicy from "./components/VendorPolicy";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const VendorPolicyPage = () => {
  return (
    <>
      <VendorPolicy />
    </>
  );
};

export default VendorPolicyPage;
