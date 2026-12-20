import Link from "next/link";
import { FaFilm } from "react-icons/fa";
import { FiHome, FiSearch } from "react-icons/fi";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0610] px-4 text-white">
      {/* glow background */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[#6B2D5C] opacity-40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#F0983E] opacity-30 blur-3xl" />

      <div className="relative z-10 max-w-xl text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-[#6B2D5C] to-[#F0983E] shadow-lg">
          <FaFilm className="text-4xl text-white" />
        </div>

        <h1 className="bg-linear-to-r from-[#6B2D5C] via-[#c2586a] to-[#F0983E] bg-clip-text text-8xl font-extrabold text-transparent sm:text-9xl">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
          Scene Not Found
        </h2>
        <p className="mt-3 text-sm text-white/70 sm:text-base">
          Looks like this page left the theatre early. The link may be broken or
          the page may have been moved.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3 text-sm font-semibold transition hover:opacity-90"
          >
            <FiHome className="text-base" />
            Back to Home
          </Link>
          <Link
            href="/watch-movies"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold transition hover:bg-white/10"
          >
            <FiSearch className="text-base" />
            Browse Movies
          </Link>
        </div>
      </div>
    </main>
  );
}
