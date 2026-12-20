import { Metadata } from "next";
import BecomeAVendor from "./components/BecomeAVendor";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const BecomeAVendorPage = () => {
  return (
    <>
      <BecomeAVendor />
    </>
  );
};

export default BecomeAVendorPage;
