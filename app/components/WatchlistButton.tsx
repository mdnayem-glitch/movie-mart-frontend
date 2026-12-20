"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FaCheck, FaPlus } from "react-icons/fa";
import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import {
  ItemType,
  useAddToWatchlistMutation,
  useCheckWatchlistQuery,
  useRemoveFromWatchlistMutation,
} from "@/store/watchListApi";

interface Props {
  itemId: string;
  itemType?: ItemType;
  enabled?: boolean; // false ho to status check nahi hoga
}

const LOGIN_MSG = "Please login first to add to watchlist";

const WatchlistButton = ({
  itemId,
  itemType = "movie",
  enabled = true,
}: Props) => {
  const isLoggedIn = useIsLoggedIn();
  const [message, setMessage] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  const arg = { itemType, itemId };
  const { data: inWatchlist = false, isFetching } = useCheckWatchlistQuery(
    arg,
    {
      skip: !isLoggedIn || !enabled,
    },
  );
  const [add, { isLoading: isAdding }] = useAddToWatchlistMutation();
  const [remove, { isLoading: isRemoving }] = useRemoveFromWatchlistMutation();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const show = (text: string, login = false) => {
    setNeedsLogin(login);
    setMessage(text);
  };

  const handleClick = async () => {
    if (!isLoggedIn) return show(LOGIN_MSG, true);

    try {
      if (inWatchlist) {
        await remove(arg).unwrap();
        show("Removed from watchlist");
      } else {
        await add(arg).unwrap();
        show("Added to watchlist");
      }
    } catch (error) {
      const err = error as { status?: number; data?: { message?: string } };
      if (err.status === 401) return show(LOGIN_MSG, true);
      show(err.data?.message || "Something went wrong");
    }
  };

  const label = inWatchlist ? "Remove from Watchlist" : "Add to Watchlist";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isFetching || isAdding || isRemoving}
        aria-label={label}
        title={label}
        className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg bg-white/15 backdrop-blur-md transition-all duration-300 hover:bg-white/30 disabled:opacity-60"
      >
        {inWatchlist ? (
          <FaCheck className="text-lg" />
        ) : (
          <FaPlus className="text-lg" />
        )}
      </button>

      {message && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-100 flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-4 rounded-lg bg-black px-5 py-3 text-sm font-medium text-white shadow-lg"
        >
          <span>{message}</span>
          {needsLogin && (
            <Link
              href={LOGIN_PATH}
              className="rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-1.5"
            >
              Login
            </Link>
          )}
        </div>
      )}
    </>
  );
};

export default WatchlistButton;
