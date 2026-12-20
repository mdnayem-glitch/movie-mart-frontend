"use client";

import ThemeBtn from "@/app/components/ThemeBtn";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCheck,
  HiEye,
  HiEyeSlash,
  HiLockClosed,
} from "react-icons/hi2";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/auth.service";

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

const INPUT =
  "w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-4 pr-12 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F0983E]/70 focus:bg-white/8";

const THEME_BTN =
  "w-full min-w-0! cursor-pointer rounded-xl border border-[#F0983E]/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_8px_30px_rgba(240,152,62,0.25)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

const MIN_LENGTH = 8;

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-500", text: "text-red-400" },
  { label: "Weak", bar: "bg-orange-500", text: "text-orange-400" },
  { label: "Fair", bar: "bg-amber-400", text: "text-amber-300" },
  { label: "Good", bar: "bg-lime-400", text: "text-lime-300" },
  { label: "Strong", bar: "bg-emerald-400", text: "text-emerald-300" },
];

const PROVIDER_NAME: Record<string, string> = {
  google: "Google",
  phone: "Mobile OTP",
  apple: "Apple",
};

const getRules = (pw: string) => [
  { label: `At least ${MIN_LENGTH} characters`, ok: pw.length >= MIN_LENGTH },
  {
    label: "Upper & lower case letters",
    ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
  },
  { label: "A number", ok: /\d/.test(pw) },
  { label: "A symbol", ok: /[^A-Za-z0-9]/.test(pw) },
];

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
    <label className="block space-y-2">
      <span className="text-xs font-semibold text-white/60">{label}</span>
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
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-white/40 transition hover:text-white"
        >
          {show ? <HiEyeSlash size={18} /> : <HiEye size={18} />}
        </button>
      </div>
    </label>
  );
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const ChangePassword = () => {
  const { user } = useAuth();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const rules = getRules(next);
  const score = rules.filter((r) => r.ok).length;
  const strength = STRENGTH[next ? score : 0];

  const canSubmit =
    current !== "" && next.length >= MIN_LENGTH && confirm !== "" && !saving;

  if (!user) return null; // ProtectedRoute redirects to /login

  // Backend only allows password change for email/password accounts
  const isLocal = user.authProvider === "local";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccess(false);

    if (next === current) {
      setError("New password must be different from your current password.");
      return;
    }
    if (next !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await authService.changePassword(user._id, {
        currentPassword: current,
        newPassword: next,
      });
      setSuccess(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Could not update your password. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="theme-color relative md:min-h-screen overflow-x-clip py-26 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />

      <div className="relative mx-auto w-full max-w-xl px-3 sm:px-6">
        <form
          onSubmit={submit}
          className="overflow-hidden rounded-3xl border border-white/10 bg-white/4 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          {/* Top: back + icon */}
          <div className="relative border-b border-white/10 bg-linear-to-br from-[#6B2D5C]/45 via-transparent to-[#F0983E]/10 px-6 pb-7 pt-5">
            <Rings className="-right-16 -top-16 size-56 text-white/10" />

            <Link
              href="/account-settings"
              className="relative inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-white"
            >
              <HiArrowLeft size={14} /> Back
            </Link>

            <div className="relative mt-2 flex flex-col items-center text-center">
              <span className={`rounded-full p-0.5 ${GRADIENT}`}>
                <span className="grid size-20 place-items-center rounded-full bg-[#12131a] text-[#F0983E]">
                  <HiLockClosed size={34} />
                </span>
              </span>

              <h1 className="mt-4 text-xl font-extrabold text-white">
                Change Password
              </h1>
              <p className="mt-1 text-xs text-white/50">
                Choose a strong password you don&rsquo;t use anywhere else.
              </p>
            </div>
          </div>

          {!isLocal ? (
            /* Google / Phone / Apple accounts have no password to change */
            <div className="space-y-4 p-6">
              <p className="rounded-2xl border border-[#F0983E]/30 bg-[#F0983E]/10 p-4 text-sm leading-6 text-white/80">
                You signed in with{" "}
                <span className="font-semibold text-white">
                  {PROVIDER_NAME[user.authProvider] ?? user.authProvider}
                </span>
                , so there&rsquo;s no password on this account to change. Use
                the same method to log in next time.
              </p>

              <Link
                href="/account-settings"
                className="block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-center text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Back to Account Settings
              </Link>
            </div>
          ) : (
            /* Fields */
            <div className="space-y-5 p-6">
              <PasswordField
                label="Current Password"
                value={current}
                onChange={setCurrent}
                placeholder="Enter current password"
                autoComplete="current-password"
              />

              <div className="space-y-3">
                <PasswordField
                  label="New Password"
                  value={next}
                  onChange={setNext}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                />

                {next && (
                  <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                    {/* Strength meter */}
                    <div className="flex items-center gap-3">
                      <div className="flex flex-1 gap-1.5">
                        {[1, 2, 3, 4].map((n) => (
                          <span
                            key={n}
                            className={`h-1.5 flex-1 rounded-full transition ${
                              score >= n ? strength.bar : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span
                        className={`text-xs font-semibold ${strength.text}`}
                      >
                        {strength.label}
                      </span>
                    </div>

                    {/* Rules */}
                    <ul className="grid gap-1.5 text-[11px] sm:grid-cols-2">
                      {rules.map((r) => (
                        <li
                          key={r.label}
                          className={`flex items-center gap-1.5 transition ${
                            r.ok ? "text-emerald-300/90" : "text-white/40"
                          }`}
                        >
                          <span
                            className={`grid size-4 place-items-center rounded-full ${
                              r.ok ? "bg-emerald-400/20" : "bg-white/10"
                            }`}
                          >
                            {r.ok && <HiCheck size={10} />}
                          </span>
                          {r.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <PasswordField
                label="Confirm New Password"
                value={confirm}
                onChange={setConfirm}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />

              {error && (
                <p role="alert" className="text-xs text-red-400">
                  {error}
                </p>
              )}

              {success && (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs font-semibold text-emerald-300"
                >
                  <HiCheck size={14} /> Your password has been updated.
                </p>
              )}

              <ThemeBtn
                text={saving ? "Updating..." : "Update Password"}
                type="submit"
                disabled={!canSubmit}
                icon={<HiArrowRight className="h-3.5 w-3.5" />}
                className={THEME_BTN}
              />
            </div>
          )}
        </form>
      </div>
    </section>
  );
};

export default ChangePassword;
