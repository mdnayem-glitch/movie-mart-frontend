import { Metadata } from "next";
import EventTickets from "./components/EventTickets";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const EventTicketsPage = () => {
  return (
    <>
      <EventTickets />
    </>
  );
};

export default EventTicketsPage;
