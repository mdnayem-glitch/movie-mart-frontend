/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import { useAuth } from "@/context/AuthContext";
import {
  formatVideoDuration,
  getUserCountryCode,
} from "@/lib/watchVideoPayment";
import Image from "next/image";
import {
  getVisitorId,
  useGetReactionQuery,
  useSetReactionMutation,
} from "@/store/reactionApi";
import {
  useAddVideoReviewMutation,
  useCheckSubscriptionQuery,
  useGetChannelByIdQuery,
  useGetVideoReviewsQuery,
  useGetWatchVideoByIdQuery,
  useSubscribeToChannelMutation,
  useUnsubscribeFromChannelMutation,
  type IVideoReview,
} from "@/store/watchVideosApi";
import {
  useAddToWatchlistMutation,
  useCheckWatchlistQuery,
  useRemoveFromWatchlistMutation,
} from "@/store/watchListApi";
import { useParams } from "next/navigation";
import {
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  HiBell,
  HiBookmark,
  HiCheck,
  HiChevronDown,
  HiChevronUp,
  HiClock,
  HiHandThumbDown,
  HiHandThumbUp,
  HiOutlineStar,
  HiPencilSquare,
  HiShare,
  HiStar,
  HiXMark,
} from "react-icons/hi2";

const PREVIEW_COUNT = 3;
const MIN_REVIEW = 10;
const MAX_REVIEW = 500;
const noSubscribe = () => () => {};

/** 12840 -> "12.8K" */
const compact = (n: number) => {
  const trim = (v: number) => v.toFixed(1).replace(/\.0$/, "");
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trim(n / 1_000)}K`;
  return String(n);
};

/** ISO date -> "10 Dec 2026" */
const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

/** Hands a URL to the browser as a file download. */

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-5 flex items-center gap-3 text-xl font-bold tracking-tight text-white md:text-2xl">
    <span className="h-5 w-1 rounded-full bg-linear-to-b from-[#6B2D5C] to-[#F0983E]" />
    {children}
  </h2>
);

const Stars = ({ value, size = 16 }: { value: number; size?: number }) => (
  <span
    className="flex items-center gap-0.5"
    role="img"
    aria-label={`${value} out of 5 stars`}
  >
    {[1, 2, 3, 4, 5].map((n) =>
      n <= value ? (
        <HiStar key={n} size={size} className="text-[#F0983E]" />
      ) : (
        <HiOutlineStar key={n} size={size} className="text-white/25" />
      ),
    )}
  </span>
);

const ActionBtn = ({
  label,
  ariaLabel,
  icon,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
  ariaLabel: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={active}
    aria-label={ariaLabel}
    className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-300 disabled:opacity-60 md:text-sm ${
      active
        ? "bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white"
        : "text-white/75 hover:bg-white/10 hover:text-white"
    }`}
  >
    {icon}
    {label}
  </button>
);

const ReviewCard = ({ review }: { review: IVideoReview }) => {
  const populatedName =
    typeof review.userId === "object" ? review.userId?.name : undefined;
  const name = review.userName || populatedName || "User";
  const text = review.reviewText || review.review || review.comment || "";

  return (
    <li className="rounded-2xl border border-white/10 bg-white/4 p-4 md:p-5">
      <div className="flex items-start gap-3">
        {review.userImage ? (
          <Image
            src={review.userImage}
            alt={name}
            width={40}
            height={40}
            unoptimized
            className="size-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] text-sm font-bold text-white"
          >
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="truncate text-sm font-bold text-white">{name}</p>
            <span className="text-xs text-white/40">
              {formatDate(review.createdAt)}
            </span>
          </div>
          <div className="mt-1">
            <Stars value={review.rating} size={14} />
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-white/75">{text}</p>
    </li>
  );
};

const WatchMoviesDetails = () => {
  const { id } = useParams<{ id: string }>();

  // Save, Subscribe and Write a review: login required
  const isLoggedIn = useIsLoggedIn();
  const { user } = useAuth();
  const userId: string = user?._id ?? (user as any)?.id ?? "";
  const { data: movie } = useGetWatchVideoByIdQuery(
    { id, userId: userId || undefined, countryCode: getUserCountryCode() },
    { skip: !id },
  );
  const [message, setMessage] = useState("");
  const item = { itemType: "watch-video" as const, itemId: id };
  const { data: saved = false } = useCheckWatchlistQuery(item, {
    skip: !isLoggedIn || !id,
  });
  const [addToWatchlist, { isLoading: isAdding }] = useAddToWatchlistMutation();
  const [removeFromWatchlist, { isLoading: isRemoving }] =
    useRemoveFromWatchlistMutation();

  // Channel subscription
  const channelRef = movie?.channelId;
  const channelId =
    typeof channelRef === "string" ? channelRef : (channelRef?._id ?? "");
  const { data: fetchedChannel } = useGetChannelByIdQuery(channelId, {
    skip: !channelId,
  });
  const channel =
    fetchedChannel ?? (typeof channelRef === "object" ? channelRef : undefined);
  const { data: subscribed = false, isFetching: isChecking } =
    useCheckSubscriptionQuery(
      { channelId, userId },
      { skip: !isLoggedIn || !channelId || !userId },
    );
  const [subscribe, { isLoading: isSubscribing }] =
    useSubscribeToChannelMutation();
  const [unsubscribe, { isLoading: isUnsubscribing }] =
    useUnsubscribeFromChannelMutation();
  // Remembers the last click, so the button changes immediately and stays.
  const [subOverride, setSubOverride] = useState<Record<string, boolean>>({});
  const isSubscribed = isLoggedIn && (subOverride[channelId] ?? subscribed);

  // Like / dislike: no login needed
  const visitorId = useSyncExternalStore(noSubscribe, getVisitorId, () => "");
  const { data: reaction } = useGetReactionQuery(
    { id, visitorId },
    { skip: !id || !visitorId, refetchOnMountOrArgChange: true },
  );
  const [setReaction, { isLoading: isVoting }] = useSetReactionMutation();
  const vote = reaction?.myReaction ?? null;

  // Reviews: loaded from the watch-videos API
  const {
    data: reviewsData,
    isLoading: isReviewsLoading,
    isError: isReviewsError,
    refetch: refetchReviews,
  } = useGetVideoReviewsQuery({ videoId: id, limit: 100 }, { skip: !id });
  const [addReview, { isLoading: isPosting }] = useAddVideoReviewMutation();
  const serverReviews = reviewsData?.reviews ?? [];
  // The review just posted, shown even before the list API returns it.
  const [posted, setPosted] = useState<
    (IVideoReview & { videoId: string }) | null
  >(null);
  const authorId = (r: IVideoReview) =>
    typeof r.userId === "object" ? r.userId?._id : r.userId;
  const missing =
    !!posted &&
    posted.videoId === id &&
    !serverReviews.some(
      (r) =>
        authorId(r) === posted.userId &&
        (r.reviewText || r.review || r.comment) === posted.reviewText,
    );
  const others = missing
    ? serverReviews.filter((r) => authorId(r) !== posted!.userId)
    : serverReviews;
  const reviews = missing ? [posted!, ...others] : serverReviews;

  const [shared, setShared] = useState(false);

  const [expanded, setExpanded] = useState(false);

  const [showAll, setShowAll] = useState(false);
  const [writing, setWriting] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [myText, setMyText] = useState("");
  const [formError, setFormError] = useState("");
  const [thanks, setThanks] = useState(false);

  // TopBanner already shows loading / not-found states.
  if (!movie) return null;

  const likeCount = (movie.likeCount ?? 0) + (reaction?.likes ?? 0);
  const certificate = movie.certification || movie.ageRating;
  const year = new Date(movie.releaseDate).getFullYear();

  const count = Math.max(reviewsData?.total ?? 0, reviews.length);
  // No reviews in the list means 0.0, not a stale rating from the movie.
  const average =
    reviews.length > 0
      ? (!missing && movie.averageRating) ||
        reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));
  const distributionTotal = reviews.length;
  const visibleReviews = showAll ? reviews : reviews.slice(0, PREVIEW_COUNT);
  const shownRating = hoverRating || myRating;

  const run = async (action: () => Promise<unknown>) => {
    setMessage("");
    try {
      await action();
    } catch (error) {
      const { status, data } = error as {
        status?: number;
        data?: { message?: string };
      };
      setMessage(
        status === 401
          ? "Please login first"
          : (data?.message ?? "Something went wrong"),
      );
    }
  };

  const toggleSave = () =>
    run(() =>
      (saved ? removeFromWatchlist(item) : addToWatchlist(item)).unwrap(),
    );

  const toggleSubscribe = () => {
    if (!isLoggedIn || !userId) return setMessage("Please login first");
    const args = { channelId, userId };
    const nextValue = !isSubscribed;
    void run(async () => {
      await (nextValue ? subscribe(args) : unsubscribe(args)).unwrap();
      setSubOverride((s) => ({ ...s, [channelId]: nextValue }));
    });
  };

  // Pressing the same button again removes the reaction
  const handleVote = (type: "like" | "dislike") =>
    run(() =>
      setReaction({
        id,
        visitorId,
        type: vote === type ? null : type,
      }).unwrap(),
    );

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed: nothing to do.
    }
  };

  const submitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn || !user) return setFormError("Please login first");
    if (myRating < 1) return setFormError("Tap a star to rate this movie.");
    if (myText.trim().length < MIN_REVIEW)
      return setFormError(`Write at least ${MIN_REVIEW} characters.`);

    try {
      await addReview({
        videoId: id,
        reviewData: {
          userId,
          userName: user.name || "User",
          userImage: user.img || undefined,
          rating: myRating,
          reviewText: myText.trim(),
        },
      }).unwrap();

      // The mutation invalidates the reviews and movie, so both refetch.
      setPosted({
        videoId: id,
        userId,
        userName: user.name || "User",
        userImage: user.img || undefined,
        rating: myRating,
        reviewText: myText.trim(),
        createdAt: new Date().toISOString(),
      });
      setMyRating(0);
      setMyText("");
      setFormError("");
      setWriting(false);
      setShowAll(false);
      setThanks(true);
      setTimeout(() => setThanks(false), 4000);
    } catch (error) {
      const { status, data } = error as {
        status?: number;
        data?: { message?: string };
      };
      setFormError(
        status === 401
          ? "Please login first"
          : (data?.message ?? "Could not post your review. Try again."),
      );
    }
  };

  return (
    <section className="theme-color px-3 py-8 sm:px-6 lg:pl-25">
      <div className="mx-auto flex max-w-8xl flex-col gap-10 md:gap-14">
        {/* Title info on the left, channel on the right */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          {/* Movie details */}
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-extrabold leading-tight text-white md:text-5xl">
              {movie.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-white/80 md:text-base">
              {certificate && (
                <span className="rounded border border-white/40 px-1.5 py-0.5 text-xs font-bold text-white/90">
                  {certificate}
                </span>
              )}
              {!Number.isNaN(year) && <span>{year}</span>}
              {formatVideoDuration(movie.duration) && (
                <span className="flex items-center gap-1.5">
                  <HiClock size={18} className="text-[#F0983E]" />
                  {formatVideoDuration(movie.duration)}
                </span>
              )}
              <span>{movie.languages.join(", ")}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {movie.genres.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-semibold text-white/90"
                >
                  {g}
                </span>
              ))}
            </div>

            <p
              className={`mt-5 max-w-3xl text-base leading-8 text-white/75 md:text-lg ${
                expanded ? "" : "line-clamp-3"
              }`}
            >
              {movie.description}
            </p>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 cursor-pointer text-sm font-semibold text-[#F0983E] transition-colors hover:text-[#F0983E]/80"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          </div>

          {/* Channel + subscribe */}
          {channel && (
            <div className="flex shrink-0 flex-wrap items-center gap-4 self-start">
              {channel.logoUrl ? (
                <Image
                  src={channel.logoUrl}
                  alt={channel.name}
                  width={48}
                  height={48}
                  unoptimized
                  className="size-12 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="grid size-12 place-items-center rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] font-bold text-white"
                >
                  {channel.name?.charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="font-bold text-white">{channel.name}</p>
                <p className="text-xs text-white/50">
                  {compact(channel.subscriberCount ?? 0)}{" "}
                  {channel.subscriberCount === 1 ? "subscriber" : "subscribers"}
                </p>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 p-1">
                <ActionBtn
                  ariaLabel="Subscribe to channel"
                  label={isSubscribed ? "Subscribed" : "Subscribe"}
                  icon={
                    isSubscribed ? <HiCheck size={18} /> : <HiBell size={18} />
                  }
                  // @ts-ignore
                  active={isSubscribed}
                  disabled={isChecking || isSubscribing || isUnsubscribing}
                  onClick={toggleSubscribe}
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
            <ActionBtn
              ariaLabel="Like"
              label={compact(likeCount)}
              icon={<HiHandThumbUp size={18} />}
              active={vote === "like"}
              disabled={isVoting}
              onClick={() => handleVote("like")}
            />
            <ActionBtn
              ariaLabel="Dislike"
              label={compact(reaction?.dislikes ?? 0)}
              icon={<HiHandThumbDown size={18} />}
              active={vote === "dislike"}
              disabled={isVoting}
              onClick={() => handleVote("dislike")}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
            <ActionBtn
              ariaLabel="Share this movie"
              label={shared ? "Link copied" : "Share"}
              icon={shared ? <HiCheck size={18} /> : <HiShare size={18} />}
              active={shared}
              onClick={handleShare}
            />
            {isLoggedIn && (
              <ActionBtn
                ariaLabel="Save to watchlist"
                label={saved ? "Saved" : "Save"}
                icon={<HiBookmark size={18} />}
                active={saved}
                disabled={isAdding || isRemoving}
                onClick={toggleSave}
              />
            )}
            {/* <ActionBtn
              ariaLabel="Download"
              label={downloading ? "Downloading..." : "Download"}
              icon={<HiArrowDownTray size={18} />}
              disabled={downloading}
              onClick={handleDownload}
            /> */}
          </div>

          {message && (
            <p role="status" className="w-full text-sm text-[#F0983E]">
              {message}
              {message.includes("login") && (
                <a href={LOGIN_PATH} className="ml-2 font-bold underline">
                  Login
                </a>
              )}
            </p>
          )}
        </div>

        {/* Reviews */}
        <div>
          <Heading>Reviews</Heading>

          <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:gap-10">
            <div className="flex flex-col gap-4 self-start">
              <div className="rounded-3xl border border-white/10 bg-white/4 p-5 md:p-6">
                <div className="flex items-center gap-4">
                  <p className="text-5xl font-extrabold text-white">
                    {average.toFixed(1)}
                  </p>
                  <div>
                    <Stars value={Math.round(average)} size={18} />
                    <p className="mt-1 text-xs text-white/50">
                      {count} {count === 1 ? "review" : "reviews"}
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2">
                  {distribution.map(({ star, count: c }) => (
                    <li key={star} className="flex items-center gap-3 text-xs">
                      <span className="w-3 text-white/60">{star}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                        <span
                          className="block h-full rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E]"
                          style={{
                            width: `${
                              distributionTotal
                                ? (c / distributionTotal) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </span>
                      <span className="w-5 text-right text-white/50">{c}</span>
                    </li>
                  ))}
                </ul>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      setWriting((v) => !v);
                      setFormError("");
                    }}
                    aria-expanded={writing}
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110"
                  >
                    {writing ? (
                      <HiXMark size={18} />
                    ) : (
                      <HiPencilSquare size={18} />
                    )}
                    {writing ? "Cancel" : "Write a review"}
                  </button>
                )}

                {isLoggedIn && thanks && (
                  <p
                    role="status"
                    className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-300"
                  >
                    <HiCheck size={14} /> Thanks, your review was posted.
                  </p>
                )}
              </div>

              {isLoggedIn && writing && (
                <form
                  onSubmit={submitReview}
                  noValidate
                  className="rounded-3xl border border-white/10 bg-[#12131a]/80 p-5 backdrop-blur-xl md:p-6"
                >
                  <p className="text-sm font-bold text-white">Your rating</p>
                  <div
                    role="radiogroup"
                    aria-label="Your rating"
                    className="mt-2 flex gap-1"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={myRating === n}
                        aria-label={`${n} star${n > 1 ? "s" : ""}`}
                        onMouseEnter={() => setHoverRating(n)}
                        onClick={() => {
                          setMyRating(n);
                          setFormError("");
                        }}
                        className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                      >
                        {n <= shownRating ? (
                          <HiStar size={30} className="text-[#F0983E]" />
                        ) : (
                          <HiOutlineStar size={30} className="text-white/30" />
                        )}
                      </button>
                    ))}
                  </div>

                  <label className="mt-4 block">
                    <span className="text-sm font-bold text-white">
                      Your review
                    </span>
                    <textarea
                      value={myText}
                      onChange={(e) => {
                        setMyText(e.target.value.slice(0, MAX_REVIEW));
                        setFormError("");
                      }}
                      rows={4}
                      placeholder="Share what you liked or disliked"
                      className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#F0983E]/70 focus:bg-white/8"
                    />
                    <span className="mt-1 block text-right text-[11px] text-white/40">
                      {myText.length}/{MAX_REVIEW}
                    </span>
                  </label>

                  {formError && (
                    <p role="alert" className="mt-2 text-xs text-red-400">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isPosting}
                    className="mt-4 w-full cursor-pointer rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
                  >
                    {isPosting ? "Posting..." : "Post review"}
                  </button>
                </form>
              )}
            </div>

            <div>
              {isReviewsLoading ? (
                <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/50">
                  Loading reviews...
                </p>
              ) : isReviewsError && reviews.length === 0 ? (
                <button
                  type="button"
                  onClick={refetchReviews}
                  className="w-full cursor-pointer rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-red-400"
                >
                  Could not load reviews. Retry
                </button>
              ) : reviews.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/50">
                  {isLoggedIn
                    ? "No reviews yet. Be the first to write one."
                    : "No reviews yet."}
                </p>
              ) : (
                <>
                  <ul className="flex flex-col gap-3">
                    {visibleReviews.map((r, i) => (
                      <ReviewCard key={r._id ?? i} review={r} />
                    ))}
                  </ul>

                  {reviews.length > PREVIEW_COUNT && (
                    <button
                      type="button"
                      onClick={() => setShowAll((v) => !v)}
                      aria-expanded={showAll}
                      className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:border-[#F0983E]/60"
                    >
                      {showAll
                        ? "Show fewer reviews"
                        : `Show all reviews (${reviews.length})`}
                      {showAll ? (
                        <HiChevronUp size={18} />
                      ) : (
                        <HiChevronDown size={18} />
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WatchMoviesDetails;
