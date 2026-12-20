/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import ThemeBtn from "@/app/components/ThemeBtn";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "react-toastify";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCheck,
  HiChevronDown,
} from "react-icons/hi2";
import { useGetMoviesByIdQuery } from "@/store/moviesApi";
import { useAddEnquiryMutation } from "@/store/enquiryApi";

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const INPUT =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F0983E]/70 focus:bg-white/8 disabled:cursor-not-allowed disabled:opacity-60";

const INPUT_ERROR = "border-red-400/60 focus:border-red-400";

const THEME_BTN =
  "w-full min-w-0! cursor-pointer rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60";

const MIN_PHONE = 6;
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 500;

const PURPOSES = [
  "Theatrical distribution",
  "OTT / Streaming rights",
  "Satellite rights",
  "Music rights",
  "Territory / Area rights",
  "Other",
];

export interface EnquiryData {
  name: string;
  email: string;
  phone: string;
  purpose: string;
  message: string;
}

type Errors = Partial<Record<keyof EnquiryData, string>>;

const emptyForm: EnquiryData = {
  name: "",
  email: "",
  phone: "",
  purpose: "",
  message: "",
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

// Decorative concentric rings, coloured through `currentColor`.
const Rings = ({ className = "" }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 200"
    fill="none"
    stroke="currentColor"
    className={`pointer-events-none absolute ${className}`}
  >
    {[20, 40, 60, 80, 98].map((r) => (
      <circle
        key={r}
        cx="100"
        cy="100"
        r={r}
        vectorEffect="non-scaling-stroke"
      />
    ))}
  </svg>
);

const Field = ({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) => (
  <label className={`block space-y-2 ${className}`}>
    <span className="text-xs font-semibold text-white/60">{label}</span>
    {children}
    {error ? (
      <span role="alert" className="block text-[11px] text-red-400">
        {error}
      </span>
    ) : (
      hint && <span className="block text-[11px] text-white/40">{hint}</span>
    )}
  </label>
);

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const FilmTradeEnquiry = () => {
  // URL: /film-trade/enquiry/[id]
  const params = useParams<{ id?: string | string[] }>();
  const movieId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const { data: movieRes, isLoading: movieLoading } = useGetMoviesByIdQuery(
    movieId as string,
    { skip: !movieId },
  );

  console.log(movieRes, "movie");
  // Response shape alag ho sakta hai ({ data: movie } ya direct movie) - dono handle

  const movie: any = (movieRes as any)?.data ?? movieRes ?? null;

  const movieTitle: string = movie?.name ?? movie?.title ?? "";
  const movieBanner: string =
    movie?.poster ?? movie?.posterUrl ?? movie?.posterUrl ?? "";
  const movieBadge: string | undefined = movie?.status || undefined;

  const languages = Array.isArray(movie?.language)
    ? movie.language.join(", ")
    : movie?.language;
  const releaseDate = movie?.releaseDate
    ? new Date(movie.releaseDate).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";
  const movieSubtitle = [languages, releaseDate && `Releasing ${releaseDate}`]
    .filter(Boolean)
    .join(" · ");

  const [addEnquiry, { isLoading: loading }] = useAddEnquiryMutation();

  const [form, setForm] = useState<EnquiryData>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const set = <K extends keyof EnquiryData>(key: K, value: EnquiryData[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      next.email = "Enter a valid email address.";
    if (form.phone.length < MIN_PHONE)
      next.phone = `Enter a valid phone number (at least ${MIN_PHONE} digits).`;
    if (!form.purpose) next.purpose = "Choose a purpose.";
    if (form.message.trim().length < MIN_MESSAGE)
      next.message = `Write at least ${MIN_MESSAGE} characters.`;
    return next;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitError("");
    try {
      await addEnquiry({
        movie: movieId ?? null,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        purpose: form.purpose,
        message: form.message.trim(),
      }).unwrap();

      toast.success("Your enquiry has been sent successfully!");
      setSent(true);
    } catch (err) {
      const msg =
        (err as any)?.data?.message ??
        "Could not send your enquiry. Please try again.";
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  const reset = () => {
    setForm(emptyForm);
    setErrors({});
    setSubmitError("");
    setSent(false);
  };

  return (
    <section className="theme-color relative overflow-x-clip py-26 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />

      <div className="relative mx-auto w-full max-w-3xl px-3 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/4 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl">
          {/* Movie banner inside the card */}
          <div className="relative h-44 w-full bg-white/5 sm:h-56 md:h-64">
            {movieLoading ? (
              <div className="absolute inset-0 animate-pulse bg-white/10" />
            ) : (
              movieBanner && (
                <Image
                  src={movieBanner}
                  alt={`${movieTitle || "Movie"} banner`}
                  fill
                  priority
                  sizes="(min-width: 768px) 768px, 100vw"
                  className="object-cover"
                />
              )
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-[#12131a] via-[#12131a]/40 to-black/20"
            />

            <Link
              href="/film-trade"
              className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur-sm transition hover:text-white"
            >
              <HiArrowLeft size={14} /> Back
            </Link>

            {movieBadge && (
              <span className="absolute right-4 top-4 rounded-md bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-lg md:text-xs">
                {movieBadge}
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 px-6 pb-4 md:px-8">
              {movieLoading ? (
                <div className="space-y-2">
                  <div className="h-7 w-1/2 animate-pulse rounded bg-white/15" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-white/10" />
                </div>
              ) : (
                <>
                  <h1 className="text-2xl font-extrabold leading-tight text-white md:text-4xl">
                    {movieTitle || "Film trade enquiry"}
                  </h1>
                  {movieSubtitle && (
                    <p className="mt-0.5 text-xs text-white/70 md:text-sm">
                      {movieSubtitle}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="border-y border-white/10 bg-linear-to-br from-[#6B2D5C]/35 via-transparent to-[#F0983E]/10 px-6 py-4 md:px-8">
            <h2 className="text-base font-bold text-white md:text-lg">
              Send an enquiry
            </h2>
            <p className="mt-0.5 text-sm text-white/60">
              Tell us what you are looking for and the team will get back to
              you.
            </p>
          </div>

          {sent ? (
            <div className="flex flex-col items-center px-6 py-14 text-center md:px-8">
              <span className="grid size-16 place-items-center rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-white">
                <HiCheck size={32} />
              </span>
              <h3 className="mt-5 text-xl font-bold text-white">
                Enquiry sent
              </h3>
              <p className="mt-2 max-w-sm text-sm text-white/60">
                Thanks, {form.name.split(" ")[0]}. We will contact you on{" "}
                {form.email} soon.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-6 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#F0983E]/50"
              >
                Send another enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={submit}
              noValidate
              className="grid gap-5 p-6 md:grid-cols-2 md:p-8"
            >
              <Field label="Full name" error={errors.name}>
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  className={`${INPUT} ${errors.name ? INPUT_ERROR : ""}`}
                />
              </Field>

              <Field label="Email address" error={errors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  className={`${INPUT} ${errors.email ? INPUT_ERROR : ""}`}
                />
              </Field>

              <Field label="Phone number" error={errors.phone}>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={(e) =>
                    set("phone", e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Mobile number"
                  autoComplete="tel-national"
                  aria-invalid={!!errors.phone}
                  className={`${INPUT} ${errors.phone ? INPUT_ERROR : ""}`}
                />
              </Field>

              <Field label="Purpose" error={errors.purpose}>
                <div className="relative">
                  <select
                    value={form.purpose}
                    onChange={(e) => set("purpose", e.target.value)}
                    aria-invalid={!!errors.purpose}
                    className={`${INPUT} cursor-pointer appearance-none pr-10 [&>option]:bg-[#12131a] ${
                      form.purpose ? "" : "text-white/30"
                    } ${errors.purpose ? INPUT_ERROR : ""}`}
                  >
                    <option value="" disabled>
                      Select purpose
                    </option>
                    {PURPOSES.map((p) => (
                      <option key={p} value={p} className="text-white">
                        {p}
                      </option>
                    ))}
                  </select>
                  <HiChevronDown
                    size={18}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50"
                  />
                </div>
              </Field>

              <Field
                label="Message"
                error={errors.message}
                hint={`${form.message.length}/${MAX_MESSAGE}`}
                className="md:col-span-2"
              >
                <textarea
                  value={form.message}
                  onChange={(e) =>
                    set("message", e.target.value.slice(0, MAX_MESSAGE))
                  }
                  rows={5}
                  placeholder="Write your message"
                  aria-invalid={!!errors.message}
                  className={`${INPUT} resize-none ${
                    errors.message ? INPUT_ERROR : ""
                  }`}
                />
              </Field>

              <div className="space-y-3 md:col-span-2">
                {submitError && (
                  <p role="alert" className="text-xs text-red-400">
                    {submitError}
                  </p>
                )}
                <ThemeBtn
                  text={loading ? "Sending..." : "Send enquiry"}
                  type="submit"
                  disabled={loading}
                  icon={<HiArrowRight className="h-3.5 w-3.5" />}
                  className={THEME_BTN}
                />
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default FilmTradeEnquiry;
