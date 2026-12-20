import { Metadata } from "next";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AccountSettings from "./components/AccountSettings";

export const metadata: Metadata = {
  title: "Movie Mart | Film Trade",
  description:
    "Explore film trading, movie distribution, and industry opportunities.",
};

const AccountSettingsPage = () => {
  return (
    <>
      <ProtectedRoute>
        <AccountSettings />
      </ProtectedRoute>
    </>
  );
};

export default AccountSettingsPage;
