"use client";

import { useState } from "react";
import { FaDownload } from "react-icons/fa6";
import { LOGIN_PATH, useIsLoggedIn } from "@/lib/auth";
import {
  useLazyGetSecureVideoStreamQuery,
  type IWatchVideo,
} from "@/store/watchVideosApi";

const CLOUDFLARE =
  /^(https:\/\/(?:[^/]+\.cloudflarestream\.com|videodelivery\.net))\/([^/?#]+)/;

/** Hands a URL to the browser as a file download. */
const saveFile = (href: string, filename: string, newTab = false) => {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  // A new tab keeps the player open if the server returns an error page.
  if (newTab) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const DownloadButton = ({ movie }: { movie: IWatchVideo }) => {
  const isLoggedIn = useIsLoggedIn();
  const [getStream] = useLazyGetSecureVideoStreamQuery();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const download = async () => {
    setMessage("");
    if (!isLoggedIn) return setMessage("Please login first");
    if (!movie.isFree)
      return setMessage("Download is not available for paid videos yet.");

    setBusy(true);
    try {
      // Movie file, else first episode, else the stream API. Never the trailer.
      const src =
        movie.videoUrl ||
        movie.seasons?.flatMap((s) => s.episodes ?? []).find((e) => e.videoUrl)
          ?.videoUrl ||
        (await getStream({ videoId: movie._id }).unwrap());

      if (!src) return setMessage("No video file link came from the server.");

      const name =
        movie.title.replace(/[^\w-]+/g, "_").slice(0, 100) || "video";

      // Cloudflare Stream: MP4 downloads must be enabled for the video.
      const cf = src.match(CLOUDFLARE);
      if (cf) {
        saveFile(
          `${cf[1]}/${cf[2]}/downloads/default.mp4?filename=${name}`,
          `${name}.mp4`,
          true,
        );
        return;
      }

      if (/youtube\.com|youtu\.be|vimeo\.com|\.m3u8/i.test(src))
        return setMessage("This is a streaming link, not a video file.");

      if (src.includes("res.cloudinary.com") && src.includes("/upload/")) {
        saveFile(
          src.replace("/upload/", "/upload/fl_attachment/"),
          `${name}.mp4`,
        );
        return;
      }

      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const url = URL.createObjectURL(await response.blob());
      saveFile(url, `${name}.mp4`);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      console.error("[download] failed:", error);
      setMessage("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative ml-auto shrink-0">
      <button
        type="button"
        onClick={download}
        disabled={busy}
        aria-label="Download"
        title="Download"
        className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:animate-pulse disabled:opacity-60"
      >
        <FaDownload size={16} />
      </button>

      {message && (
        <p
          role="status"
          className="absolute right-0 top-12 w-64 rounded-xl bg-black/90 p-3 text-xs text-white"
        >
          {message}
          {message.includes("login") && (
            <a href={LOGIN_PATH} className="ml-2 font-bold underline">
              Login
            </a>
          )}
        </p>
      )}
    </div>
  );
};

export default DownloadButton;
