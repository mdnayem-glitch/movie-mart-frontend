import { Metadata } from "next";
import ChangePassword from "./components/ChangePassword";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const ChangePasswordPage = () => {
  return (
    <>
      <ChangePassword />
    </>
  );
};

export default ChangePasswordPage;
