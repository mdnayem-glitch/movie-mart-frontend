"use client";

import { useCreateFeedbackMutation } from "@/store/feedbackApi";
import React, { useId, useState } from "react";
import { FaSave } from "react-icons/fa";

/* ---------- Types & constants ---------- */

type FormState = {
  name: string;
  email: string;
  rating: number;
  message: string;
};
type FormErrors = Partial<Record<keyof FormState, string>>;

const INITIAL_FORM: FormState = { name: "", email: "", rating: 0, message: "" };
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const MIN_MESSAGE_LENGTH = 10;
const STARS = [1, 2, 3, 4, 5];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#F0983E] focus:ring-2 focus:ring-[#F0983E]/30";

/* ---------- Helpers ---------- */

const validate = (form: FormState): FormErrors => {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!EMAIL_REGEX.test(form.email.trim()))
    errors.email = "Enter a valid email";
  if (!form.rating) errors.rating = "Select a rating";
  if (form.message.trim().length < MIN_MESSAGE_LENGTH)
    errors.message = `Min ${MIN_MESSAGE_LENGTH} characters`;
  return errors;
};

const getErrorMessage = (err: unknown): string => {
  const message = (err as { data?: { message?: string } })?.data?.message;
  return message || "Something went wrong. Please try again.";
};

/* ---------- Vector icons ---------- */

const Clapperboard = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
    <rect
      x="6"
      y="22"
      width="52"
      height="34"
      rx="4"
      fill="currentColor"
      opacity="0.15"
    />
    <rect
      x="6"
      y="22"
      width="52"
      height="34"
      rx="4"
      stroke="currentColor"
      strokeWidth="3"
    />
    <path
      d="M6 22 L58 12 L58 22"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M16 20 L24 30 M30 18 L38 28 M44 16 L52 26"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M26 36 L40 44 L26 52 Z" fill="currentColor" />
  </svg>
);

// Decorative concentric rings, coloured through `currentColor`.
const Rings = ({ className = "" }: { className?: string }) => (
  <svg
    aria-hidden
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

const FilmStrip = ({ className = "" }: { className?: string }) => {
  // unique pattern id, so two strips on one page never clash
  const patternId = useId();
  return (
    <svg
      viewBox="0 0 400 24"
      preserveAspectRatio="none"
      className={className}
      aria-hidden
    >
      <defs>
        <pattern
          id={patternId}
          width="20"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <rect
            x="5"
            y="9"
            width="10"
            height="6"
            rx="1.5"
            fill="currentColor"
          />
        </pattern>
      </defs>
      <rect width="400" height="24" fill={`url(#${patternId})`} />
    </svg>
  );
};

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
    <path
      d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9L12 2.5z"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/* ---------- Small UI pieces ---------- */

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1.5 text-xs text-rose-400">{message}</p> : null;

const StarRating = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) => {
  const [hover, setHover] = useState(0);
  const active = hover || value;

  return (
    <div
      className="flex gap-1"
      role="radiogroup"
      aria-label="Rating"
      onMouseLeave={() => setHover(0)}
    >
      {STARS.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className={`rounded transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#F0983E] ${
            n <= active ? "text-amber-400" : "text-white/25"
          }`}
        >
          <StarIcon filled={n <= active} />
        </button>
      ))}
    </div>
  );
};

const SuccessMessage = ({ onReset }: { onReset: () => void }) => (
  <div className="flex h-full flex-col items-center justify-center text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F0983E]/15 text-[#F0983E]">
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 13l4 4L19 7" />
      </svg>
    </div>
    <h3 className="mt-4 text-xl font-semibold text-white">
      That&apos;s a wrap!
    </h3>
    <p className="mt-1 text-sm text-white/60">
      Thanks, your feedback has been received.
    </p>
    <button
      type="button"
      onClick={onReset}
      className="mt-6 cursor-pointer rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-110"
    >
      Send another
    </button>
  </div>
);

/* ---------- Component ---------- */

const Feedback = () => {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [createFeedback, { isLoading }] = useCreateFeedbackMutation();

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const reset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setServerError("");
    setSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setServerError("");
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    try {
      // map form fields to the backend field names
      await createFeedback({
        fullname: form.name.trim(),
        email: form.email.trim(),
        rating: form.rating,
        msg: form.message.trim(),
      }).unwrap();

      setSubmitted(true);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <section className="theme-color relative min-h-screen overflow-x-clip py-10 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />

      <div className="mx-auto w-full max-w-5xl px-4 pb-6 sm:px-6 md:pb-14">
        <div className="relative mx-auto mt-16 w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-neutral-950 shadow-2xl">
          <FilmStrip className="h-5 w-full text-white/15" />

          <div className="grid md:grid-cols-5">
            {/* Left: cinematic panel */}
            <div className="relative flex flex-col justify-center overflow-hidden bg-linear-to-br from-[#6B2D5C]/40 via-neutral-900 to-neutral-950 p-8 md:col-span-2">
              <Clapperboard className="absolute -bottom-6 -right-6 h-44 w-44 rotate-12 text-white/5" />
              <Clapperboard className="mb-5 h-14 w-14 text-[#F0983E]" />
              <h2 className="text-2xl font-bold text-white">
                Roll the <span className="text-[#F0983E]">feedback</span>
              </h2>
              <p className="mt-2 text-sm text-white/60">
                Loved a movie? Found a bug? Tell us what you think and help us
                make the next show even better.
              </p>
            </div>

            {/* Right: form / success */}
            <div className="p-8 md:col-span-3">
              {submitted ? (
                <SuccessMessage onReset={reset} />
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <input
                        className={inputClass}
                        placeholder="Name"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setField("name", e.target.value)}
                      />
                      <FieldError message={errors.name} />
                    </div>
                    <div>
                      <input
                        type="email"
                        className={inputClass}
                        placeholder="Email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => setField("email", e.target.value)}
                      />
                      <FieldError message={errors.email} />
                    </div>
                  </div>

                  <div>
                    <StarRating
                      value={form.rating}
                      onChange={(rating) => setField("rating", rating)}
                    />
                    <FieldError message={errors.rating} />
                  </div>

                  <div>
                    <textarea
                      rows={4}
                      className={inputClass}
                      placeholder="Your message"
                      value={form.message}
                      onChange={(e) => setField("message", e.target.value)}
                    />
                    <FieldError message={errors.message} />
                  </div>

                  {serverError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300"
                    >
                      {serverError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-[0_0_20px_rgba(240,152,62,0.2)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FaSave className="h-3.5 w-3.5" aria-hidden />
                    {isLoading ? "Sending..." : "Submit"}
                  </button>
                </form>
              )}
            </div>
          </div>

          <FilmStrip className="h-5 w-full text-white/15" />
        </div>
      </div>
    </section>
  );
};

export default Feedback;
