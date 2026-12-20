import { Metadata } from "next";
import ContactUS from "./components/ContactUS";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const ContactUSPage = () => {
  return (
    <>
      <ContactUS />
    </>
  );
};

export default ContactUSPage;
