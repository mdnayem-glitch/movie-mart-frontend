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
  if (newTab) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const DownloadButton = ({
  movie,
  hasAccess = false,
  userId,
  episodeDownloadUrl,
  episodeVideoUrl,
}: {
  movie: IWatchVideo;
  hasAccess?: boolean;
  userId?: string;
  episodeDownloadUrl?: string | null;
  episodeVideoUrl?: string | null;
}) => {
  const isLoggedIn = useIsLoggedIn();
  const [getStream] = useLazyGetSecureVideoStreamQuery();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const canDownload = Boolean(
    movie.isFree || hasAccess || movie.canWatch || movie.hasPurchased,
  );

  const download = async () => {
    setMessage("");
    if (!isLoggedIn) return setMessage("Please login first");
    if (!canDownload) {
      return setMessage("Please purchase this video before downloading.");
    }

    setBusy(true);
    try {
      const name =
        movie.title.replace(/[^\w-]+/g, "_").slice(0, 100) || "video";

      // Direct Cloudflare download URL returned by backend when authorized
      const directDownload = episodeDownloadUrl || movie.downloadUrl;
      if (directDownload) {
        const sep = directDownload.includes("?") ? "&" : "?";
        saveFile(
          `${directDownload}${sep}filename=${encodeURIComponent(name)}`,
          `${name}.mp4`,
          true,
        );
        return;
      }

      // Otherwise resolve from episode URL, movie URL, or secure stream endpoint (never trailer)
      let src = episodeVideoUrl || movie.videoUrl || "";
      if (!src) {
        const streamResp = await getStream({
          videoId: movie._id,
          userId: userId || undefined,
        }).unwrap();
        if (streamResp.downloadUrl) {
          const sep = streamResp.downloadUrl.includes("?") ? "&" : "?";
          saveFile(
            `${streamResp.downloadUrl}${sep}filename=${encodeURIComponent(name)}`,
            `${name}.mp4`,
            true,
          );
          return;
        }
        src = streamResp.streamUrl || "";
      }

      if (!src) return setMessage("No video file link came from the server.");

      const cf = src.match(CLOUDFLARE);
      if (cf) {
        saveFile(
          `${cf[1]}/${cf[2]}/downloads/default.mp4?filename=${encodeURIComponent(name)}`,
          `${name}.mp4`,
          true,
        );
        return;
      }

      if (/youtube\.com|youtu\.be|vimeo\.com|\.m3u8/i.test(src)) {
        return setMessage("This is a streaming link, not a downloadable file.");
      }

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
