import { Metadata } from "next";
import EventsCheckout from "./components/EventsCheckout";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const EventsCheckoutPage = () => {
  return (
    <>
      <EventsCheckout />
    </>
  );
};

export default EventsCheckoutPage;
