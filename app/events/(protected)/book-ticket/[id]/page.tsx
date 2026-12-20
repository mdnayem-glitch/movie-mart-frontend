import { Metadata } from "next";
import EventsBookTicket from "./components/EventsBookTicket";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const EventsBookTicketPage = () => {
  return (
    <>
      <ProtectedRoute>
        <EventsBookTicket />
      </ProtectedRoute>
    </>
  );
};

export default EventsBookTicketPage;
