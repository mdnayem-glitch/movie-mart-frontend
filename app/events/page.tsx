import { Metadata } from "next";
import Events from "./components/Events";
import TopSlider from "./components/TopSlider";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const EventsPage = () => {
  return (
    <>
      <TopSlider />
      <Events />
    </>
  );
};

export default EventsPage;
