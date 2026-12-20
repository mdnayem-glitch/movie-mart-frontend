import { Metadata } from "next";
import EditProfile from "./components/EditProfile";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const EditProfilePage = () => {
  return (
    <>
      <EditProfile />
    </>
  );
};

export default EditProfilePage;
