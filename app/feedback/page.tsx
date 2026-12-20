import { Metadata } from "next";
import Feedback from "./components/Feedback";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const FeedbackPage = () => {
  return (
    <>
      <Feedback />
    </>
  );
};

export default FeedbackPage;
