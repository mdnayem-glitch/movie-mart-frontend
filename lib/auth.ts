"use client";

import { useSyncExternalStore } from "react";
import { getToken } from "./auth-storage"; // aapka purana token logic (mm_token cookie)

export { getToken };
export const LOGIN_PATH = "/login";

const subscribe = (onChange: () => void) => {
  window.addEventListener("focus", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    window.removeEventListener("storage", onChange);
  };
};

// null = abhi check ho raha hai, true/false = login status
export const useIsLoggedIn = () =>
  useSyncExternalStore<boolean | null>(
    subscribe,
    () => !!getToken(),
    () => null,
  );
