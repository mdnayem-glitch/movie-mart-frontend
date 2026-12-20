/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import {
  COUNTRIES,
  DEFAULT_COUNTRY,
  type Country,
} from "@/app/components/countries";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { FcGoogle } from "react-icons/fc";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCheck,
  HiChevronDown,
  HiEnvelope,
  HiMagnifyingGlass,
} from "react-icons/hi2";

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

const INPUT =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F0983E]/70 focus:bg-white/8";

const THEME_BTN =
  "w-full min-w-0! cursor-pointer rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] hover:brightness-110";

const SCROLLBAR =
  "[scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const MIN_PHONE = 6;

type Mode = "login" | "register";
type Method = "phone" | "email";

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

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block space-y-1.5">
    <span className="text-xs font-semibold text-white/60">{label}</span>
    {children}
  </label>
);

// Flag image (works on every OS, unlike emoji flags on Windows).
const Flag = ({ iso }: { iso: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={`https://flagcdn.com/w40/${iso.toLowerCase()}.png`}
    alt=""
    width={20}
    height={15}
    loading="lazy"
    className="h-4 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-white/10"
  />
);

// Searchable country dropdown.
const CountrySelect = ({
  value,
  onChange,
}: {
  value: Country;
  onChange: (c: Country) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase() === q ||
        c.dial.startsWith(q),
    );
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const select = (c: Country) => {
    onChange(c);
    close();
  };

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const handler = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [open]);

  // Focus search when opened, and start on the selected country.
  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const idx = COUNTRIES.findIndex((c) => c.iso === value.iso);
    setActive(Math.max(idx, 0));
  }, [open, value.iso]);

  // Keep the highlighted row visible.
  useEffect(() => {
    if (!open) return;
    (
      listRef.current?.children[active] as HTMLElement | undefined
    )?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) select(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Country code"
        className={`flex h-12 w-full cursor-pointer items-center gap-2 rounded-xl border bg-white/5 px-3 text-sm font-semibold text-white outline-none transition hover:bg-white/10 ${
          open ? "border-[#F0983E]/70 bg-white/8" : "border-white/10"
        }`}
      >
        <Flag iso={value.iso} />
        <span>+{value.dial}</span>
        <HiChevronDown
          size={14}
          className={`ml-auto shrink-0 text-white/40 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(19rem,calc(100vw-4rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#12131a]/95 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl">
          {/* Search */}
          <div className="relative border-b border-white/10 p-2">
            <HiMagnifyingGlass
              size={16}
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-white/40"
            />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder="Search country or code"
              aria-label="Search country"
              className="w-full rounded-xl bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/30 outline-none focus:bg-white/8"
            />
          </div>

          {/* List */}
          <ul
            ref={listRef}
            role="listbox"
            className={`max-h-64 overflow-y-auto p-1.5 ${SCROLLBAR}`}
          >
            {results.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-white/40">
                No country found
              </li>
            ) : (
              results.map((c, i) => {
                const selected = c.iso === value.iso;
                return (
                  <li
                    key={c.iso}
                    role="option"
                    aria-selected={selected}
                    onClick={() => select(c)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                      i === active ? "bg-white/10" : ""
                    }`}
                  >
                    <Flag iso={c.iso} />
                    <span
                      className={`flex-1 truncate ${
                        selected ? "font-semibold text-white" : "text-white/80"
                      }`}
                    >
                      {c.name}
                    </span>
                    <span className="text-xs text-white/40">+{c.dial}</span>
                    {selected && (
                      <HiCheck size={14} className="shrink-0 text-[#F0983E]" />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

// Country + mobile number, shared by the login and register forms.
const PhoneField = ({
  country,
  setCountry,
  phone,
  setPhone,
}: {
  country: Country;
  setCountry: (c: Country) => void;
  phone: string;
  setPhone: (v: string) => void;
}) => (
  <div className="space-y-1.5">
    <span className="block text-xs font-semibold text-white/60">
      Mobile Number
    </span>
    <div className="grid grid-cols-[6.5rem_1fr] gap-2">
      <CountrySelect value={country} onChange={setCountry} />

      <input
        type="tel"
        inputMode="numeric"
        value={phone}
        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
        placeholder="Mobile number"
        aria-label="Mobile number"
        autoComplete="tel-national"
        className="h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 px-4 text-lg font-semibold tracking-wider text-white outline-none transition placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-white/30 focus:border-[#F0983E]/70 focus:bg-white/8"
      />
    </div>
  </div>
);

// Password input with its own Show / Hide toggle.
const PasswordField = ({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
}) => {
  const [show, setShow] = useState(false);
  return (
    <Field label={label}>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={INPUT}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-xs text-white/50 hover:text-white"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </Field>
  );
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

interface LoginProps {
  loading?: boolean;
  serverError?: string;
  onGoogle?: () => void;
  onEmail?: (data: { email: string; password: string }) => void;
  onRegister?: (data: {
    name: string;
    email: string;
    mobile: string;
    password: string;
  }) => void;
  // return false if sending failed, so we don't jump to the OTP screen
  onSendOtp?: (data: {
    mode: Mode;
    name: string;
    phone: string;
  }) => Promise<boolean | void> | boolean | void;
  onVerifyOtp?: (data: { mode: Mode; phone: string; otp: string }) => void;
}

const Login = ({
  loading = false,
  serverError = "",
  onGoogle,
  onEmail,
  onRegister,
  onSendOtp,
  onVerifyOtp,
}: LoginProps) => {
  const [mode, setMode] = useState<Mode>("login");
  const [method, setMethod] = useState<Method>("phone");

  // Shared fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  // Mobile (used by register form and OTP login)
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [phone, setPhone] = useState("");

  // OTP
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const register = mode === "register";
  const fullPhone = `+${country.dial} ${phone}`;
  const otpValue = otp.join("");

  const canRegister =
    name.trim() !== "" &&
    email.trim() !== "" &&
    phone.length >= MIN_PHONE &&
    password !== "" &&
    confirmPassword !== "";

  // Resend countdown.
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setOtpSent(false);
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  const sendOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    const ok = await onSendOtp?.({ mode, name, phone: fullPhone });
    if (ok === false) return;
    setOtp(Array(OTP_LENGTH).fill(""));
    setOtpSent(true);
    setSeconds(RESEND_SECONDS);
    setTimeout(() => otpRefs.current[0]?.focus(), 0);
  };

  const verifyOtp = (e: FormEvent) => {
    e.preventDefault();
    onVerifyOtp?.({ mode, phone: fullPhone, otp: otpValue });
  };

  const submitLoginEmail = (e: FormEvent) => {
    e.preventDefault();
    onEmail?.({ email, password });
  };

  const submitRegister = (e: FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    onRegister?.({ name, email, mobile: fullPhone, password });
  };

  /* ---- OTP input handlers ---- */

  const setDigit = (i: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((prev) => prev.map((d, idx) => (idx === i ? digit : d)));
    if (digit && i < OTP_LENGTH - 1) otpRefs.current[i + 1]?.focus();
  };

  const onOtpKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[i] && i > 0)
      otpRefs.current[i - 1]?.focus();
  };

  const onOtpPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const text = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!text) return;
    e.preventDefault();
    setOtp(Array.from({ length: OTP_LENGTH }, (_, i) => text[i] ?? ""));
    otpRefs.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
  };

  /* ---- Left-side buttons ---- */

  const social =
    "flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold text-white transition";

  return (
    <section className="theme-color relative overflow-x-clip py-20 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />

      <div className="relative mx-auto w-full max-w-4xl px-3 sm:px-6">
        <div className="rounded-3xl border border-white/10 bg-white/4 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-10">
          {/* Header */}
          <div className="text-center">
            <span
              className={`mx-auto mb-4 block h-1 w-14 rounded-full ${GRADIENT}`}
            />
            <h1 className="text-2xl font-extrabold text-white md:text-3xl">
              {register ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-white/50">
              {register
                ? "Join Movie Mart to trade, watch and experience entertainment."
                : "Login to continue to Movie Mart."}
            </p>

            {/* Login / Register switch */}
            <div className="mx-auto mt-6 inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  aria-pressed={mode === m}
                  className={`cursor-pointer rounded-lg px-6 py-2 text-sm font-semibold capitalize transition ${
                    mode === m
                      ? `${GRADIENT} text-white`
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-[1fr_auto_1fr] md:gap-8">
            {/* Left: Google + Email */}
            <div className="flex flex-col justify-center gap-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/40">
                {register ? "Sign up with" : "Continue with"}
              </p>

              <button
                type="button"
                onClick={onGoogle}
                className={`${social} border-white/10 bg-white/5 hover:bg-white/10`}
              >
                <FcGoogle size={20} /> Google
              </button>

              {/* Register always uses the full form, so this only applies to login */}
              {!register && (
                <button
                  type="button"
                  onClick={() => setMethod("email")}
                  aria-pressed={method === "email"}
                  className={`${social} ${
                    method === "email"
                      ? "border-[#F0983E]/60 bg-white/10"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <HiEnvelope size={20} className="text-[#F0983E]" /> Email
                  &amp; Password
                </button>
              )}

              <p className="mt-2 text-[11px] leading-5 text-white/40">
                By continuing you agree to our{" "}
                <a href="/terms" className="text-[#F0983E] hover:underline">
                  Terms
                </a>{" "}
                and{" "}
                <a href="/privacy" className="text-[#F0983E] hover:underline">
                  Privacy Policy
                </a>
                .
              </p>
            </div>

            {/* Middle: OR line */}
            <div className="flex items-center gap-3 md:flex-col">
              <span className="h-px flex-1 bg-white/10 md:h-auto md:w-px" />
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold tracking-widest text-white/50">
                OR
              </span>
              <span className="h-px flex-1 bg-white/10 md:h-auto md:w-px" />
            </div>

            {/* Right */}
            <div className="flex flex-col justify-center">
              {register ? (
                /* ---------- Register: all fields ---------- */
                <form onSubmit={submitRegister} className="space-y-4">
                  <h2 className="font-bold text-white">Register</h2>

                  <Field label="Full Name">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      className={INPUT}
                    />
                  </Field>

                  <Field label="Email Address">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className={INPUT}
                    />
                  </Field>

                  <PhoneField
                    country={country}
                    setCountry={setCountry}
                    phone={phone}
                    setPhone={setPhone}
                  />

                  <PasswordField
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    placeholder="Enter password"
                    autoComplete="new-password"
                  />

                  <PasswordField
                    label="Confirm Password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />

                  {error && (
                    <p role="alert" className="text-xs text-red-400">
                      {error}
                    </p>
                  )}

                  <ThemeBtn
                    text="Create account"
                    type="submit"
                    disabled={!canRegister || loading}
                    icon={<HiArrowRight className="h-3.5 w-3.5" />}
                    className={THEME_BTN}
                  />
                </form>
              ) : method === "email" ? (
                /* ---------- Login: email + password ---------- */
                <form onSubmit={submitLoginEmail} className="space-y-4">
                  <h2 className="font-bold text-white">Login with email</h2>

                  <Field label="Email Address">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className={INPUT}
                    />
                  </Field>

                  <PasswordField
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    placeholder="Enter password"
                    autoComplete="current-password"
                  />

                  <a
                    href="/forgot-password"
                    className="block text-right text-xs text-[#F0983E] hover:underline"
                  >
                    Forgot password?
                  </a>

                  <ThemeBtn
                    text="Login"
                    type="submit"
                    disabled={!email.trim() || !password || loading}
                    icon={<HiArrowRight className="h-3.5 w-3.5" />}
                    className={THEME_BTN}
                  />

                  <button
                    type="button"
                    onClick={() => setMethod("phone")}
                    className="w-full cursor-pointer text-center text-xs text-white/50 hover:text-white"
                  >
                    Use mobile number instead
                  </button>
                </form>
              ) : otpSent ? (
                /* ---------- Login: OTP verify ---------- */
                <form onSubmit={verifyOtp} className="space-y-5">
                  <div>
                    <h2 className="font-bold text-white">
                      Enter verification code
                    </h2>
                    <p className="mt-1 text-xs text-white/50">
                      We sent a 6-digit code to{" "}
                      <span className="font-semibold text-white">
                        {fullPhone}
                      </span>
                    </p>
                  </div>

                  <div
                    className="flex justify-between gap-2"
                    onPaste={onOtpPaste}
                  >
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        value={digit}
                        onChange={(e) => setDigit(i, e.target.value)}
                        onKeyDown={(e) => onOtpKeyDown(i, e)}
                        inputMode="numeric"
                        maxLength={1}
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        aria-label={`Digit ${i + 1}`}
                        className={`size-11 rounded-xl border bg-white/5 text-center text-lg font-bold text-white outline-none transition focus:border-[#F0983E] focus:bg-white/8 md:size-12 ${
                          digit ? "border-[#F0983E]/70" : "border-white/10"
                        }`}
                      />
                    ))}
                  </div>

                  <ThemeBtn
                    text="Verify & Login"
                    type="submit"
                    disabled={otpValue.length < OTP_LENGTH || loading}
                    icon={<HiArrowRight className="h-3.5 w-3.5" />}
                    className={THEME_BTN}
                  />

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="flex cursor-pointer items-center gap-1 text-white/50 hover:text-white"
                    >
                      <HiArrowLeft size={14} /> Change number
                    </button>

                    {seconds > 0 ? (
                      <span className="text-white/40">
                        Resend in 0:{String(seconds).padStart(2, "0")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendOtp()}
                        className="cursor-pointer font-semibold text-[#F0983E] hover:underline"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                /* ---------- Login: mobile number ---------- */
                <form onSubmit={sendOtp} className="space-y-4">
                  <h2 className="font-bold text-white">Login with mobile</h2>

                  <PhoneField
                    country={country}
                    setCountry={setCountry}
                    phone={phone}
                    setPhone={setPhone}
                  />

                  <ThemeBtn
                    text="Send OTP"
                    type="submit"
                    disabled={phone.length < MIN_PHONE || loading}
                    icon={<HiArrowRight className="h-3.5 w-3.5" />}
                    className={THEME_BTN}
                  />

                  <p className="text-center text-[11px] text-white/40">
                    We&rsquo;ll text you a 6-digit code to verify your number.
                  </p>
                </form>
              )}
            </div>
          </div>

          {serverError && (
            <p
              role="alert"
              className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300"
            >
              {serverError}
            </p>
          )}

          {/* Footer switch */}
          <p className="mt-8 text-center text-sm text-white/50">
            {register ? "Already have an account?" : "New to Movie Mart?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(register ? "login" : "register")}
              className="cursor-pointer font-semibold text-[#F0983E] hover:underline"
            >
              {register ? "Login" : "Register"}
            </button>
          </p>
        </div>
      </div>
    </section>
  );
};

export default Login;
