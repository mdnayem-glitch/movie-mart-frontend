"use client";

import { useGetSettingsQuery } from "@/store/settingApi";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  HiArrowRight,
  HiBriefcase,
  HiChatBubbleLeftRight,
  HiCheck,
  HiClock,
  HiEnvelope,
  HiLifebuoy,
  HiMapPin,
  HiPhone,
  HiScale,
} from "react-icons/hi2";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const FALLBACK_EMAIL = "info@moviemart.org";
const FALLBACK_PHONE = "+91 99209 81880";

const COMPANY = "ARIGC TECH PRIVATE LIMITED";

// Shown only when no address has been saved in the admin General Settings
const FALLBACK_ADDRESS = [
  "Flat No. 201, 2nd Floor",
  "Oshiwara MHADA Complex",
  "Jogeshwari West",
  "Mumbai – 400102",
  "Maharashtra, India",
];

const HOURS = [
  { day: "Monday to Saturday", time: "10:00 AM – 7:00 PM" },
  { day: "Sunday & Public Holidays", time: "Closed" },
];

const SOCIALS = [
  { key: "facebook", label: "Facebook", icon: FaFacebookF },
  { key: "instagram", label: "Instagram", icon: FaInstagram },
  { key: "linkedin", label: "LinkedIn", icon: FaLinkedinIn },
  { key: "twitter", label: "Twitter", icon: FaXTwitter },
  { key: "youtube", label: "YouTube", icon: FaYoutube },
] as const;

interface QuickLink {
  icon: IconType;
  label: string;
  value: string;
  href: string;
}

interface Enquiry {
  icon: IconType;
  title: string;
  text: string;
  list?: string[];
  action: { label: string; href: string };
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const mailto = (email: string, subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;

// Admin enters the address in a textarea: each line break becomes its own line
const toAddressLines = (address?: string) =>
  (address ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

const getQuickLinks = (
  email: string,
  phone: string,
  phoneHref: string,
): QuickLink[] => [
  {
    icon: HiEnvelope,
    label: "Email us",
    value: email,
    href: `mailto:${email}`,
  },
  {
    icon: HiPhone,
    label: "Customer support",
    value: phone,
    href: phoneHref,
  },
  {
    icon: HiClock,
    label: "Support hours",
    value: "Mon – Sat, 10 AM – 7 PM",
    href: "#hours",
  },
];

const getEnquiries = (
  email: string,
  phone: string,
  phoneHref: string,
): Enquiry[] => [
  {
    icon: HiBriefcase,
    title: "Business & Partnership",
    text: "Content partnerships, movie trading, event listings or business collaborations.",
    action: {
      label: "Email our team",
      href: mailto(email, "Business / Partnership Enquiry"),
    },
  },
  {
    icon: HiLifebuoy,
    title: "Customer Support",
    text: "Our support team can help you with:",
    list: [
      "Account & login issues",
      "Ticket booking & refunds",
      "Subscription or payment queries",
      "Content streaming issues",
    ],
    action: { label: `Call ${phone}`, href: phoneHref },
  },
  {
    icon: HiScale,
    title: "Legal & Policy",
    text: "Legal notices, copyright claims or policy-related queries.",
    action: {
      label: "Email legal team",
      href: mailto(email, "Legal / Policy Enquiry"),
    },
  },
  {
    icon: HiChatBubbleLeftRight,
    title: "Feedback & Suggestions",
    text: "We value your feedback. Tell us how we can improve our platform and services.",
    action: { label: "Share feedback", href: "/feedback" },
  },
];

/* -------------------------------------------------------------------------- */
/*  Styles                                                                    */
/* -------------------------------------------------------------------------- */

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

const CARD =
  "rounded-2xl border border-white/10 bg-white/4 p-6 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#F0983E]/40";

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

const IconTile = ({ icon: Icon }: { icon: IconType }) => (
  <span
    className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${GRADIENT}`}
  >
    <Icon size={22} />
  </span>
);

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 backdrop-blur-xl">
    <span className="size-1.5 rounded-full bg-[#F0983E]" />
    <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#FFC8A2]">
      {children}
    </span>
  </span>
);

// Placeholder lines shown in the address card while settings load
const AddressSkeleton = () => (
  <div aria-hidden="true" className="mt-4 space-y-2">
    {[70, 55, 40, 60].map((width) => (
      <div
        key={width}
        className="h-3 animate-pulse rounded bg-white/10"
        style={{ width: `${width}%` }}
      />
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const ContactUs = () => {
  const { data: settings, isLoading } = useGetSettingsQuery();

  const email = settings?.email || FALLBACK_EMAIL;
  const phone = settings?.number || FALLBACK_PHONE;
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, "")}`;

  const addressLines = toAddressLines(settings?.address);
  const address = addressLines.length ? addressLines : FALLBACK_ADDRESS;

  const quickLinks = getQuickLinks(email, phone, phoneHref);
  const enquiries = getEnquiries(email, phone, phoneHref);

  return (
    <section className="theme-color relative overflow-x-clip py-10 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />

      <div className="relative z-10 mx-auto max-w-6xl space-y-16 px-2 py-16 sm:pl-6 md:space-y-24 md:pr-6 lg:pl-25">
        {/* Hero */}
        <header className="mx-auto max-w-3xl pt-6 text-center md:pt-10">
          <Eyebrow>Contact Movie Mart</Eyebrow>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Contact{" "}
            <span className={`bg-clip-text text-transparent ${GRADIENT}`}>
              Us
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-base">
            We&rsquo;re here to help you with any questions, support needs or
            business enquiries related to Movie Mart. Whether you are a viewer,
            content partner, event organiser or movie trader, our team is ready
            to assist you.
          </p>
        </header>

        {/* Quick contact */}
        <div className="grid gap-4 md:grid-cols-3" aria-busy={isLoading}>
          {isLoading
            ? Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className="h-24 animate-pulse rounded-2xl bg-white/5"
                />
              ))
            : quickLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className={`${CARD} flex items-center gap-4`}
                >
                  <IconTile icon={link.icon} />
                  <span className="min-w-0">
                    <span className="block text-xs text-white/50">
                      {link.label}
                    </span>
                    <span className="block truncate font-semibold text-white">
                      {link.value}
                    </span>
                  </span>
                </a>
              ))}
        </div>

        {/* Enquiry types */}
        <div className="grid gap-4 md:grid-cols-2">
          {enquiries.map((enquiry) => (
            <div key={enquiry.title} className={`${CARD} flex flex-col`}>
              <div className="flex items-center gap-4">
                <IconTile icon={enquiry.icon} />
                <h2 className="text-lg font-bold text-white">
                  {enquiry.title}
                </h2>
              </div>
              <p className="mt-4 text-sm leading-6 text-white/55">
                {enquiry.text}
              </p>

              {enquiry.list && (
                <ul className="mt-3 space-y-2">
                  {enquiry.list.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-sm text-white/70"
                    >
                      <HiCheck size={14} className="shrink-0 text-[#F0983E]" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              <a
                href={enquiry.action.href}
                className="mt-auto flex items-center gap-2 pt-6 text-sm font-semibold text-[#F0983E] transition hover:gap-3 hover:text-[#FFC8A2]"
              >
                {enquiry.action.label} <HiArrowRight size={16} />
              </a>
            </div>
          ))}
        </div>

        {/* Company + hours */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className={CARD}>
            <div className="flex items-center gap-4">
              <IconTile icon={HiMapPin} />
              <div>
                <p className="text-xs text-white/50">Registered office</p>
                <h2 className="font-bold text-white">{COMPANY}</h2>
              </div>
            </div>

            {isLoading ? (
              <AddressSkeleton />
            ) : (
              <address className="mt-4 space-y-0.5 text-sm not-italic leading-6 text-white/60">
                {address.map((line, i) => (
                  <p key={`${i}-${line}`}>{line}</p>
                ))}
              </address>
            )}
          </div>

          <div id="hours" className={CARD}>
            <div className="flex items-center gap-4">
              <IconTile icon={HiClock} />
              <h2 className="font-bold text-white">Support hours</h2>
            </div>
            <dl className="mt-4 divide-y divide-white/10 text-sm">
              {HOURS.map((hour) => (
                <div
                  key={hour.day}
                  className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <dt className="text-white/60">{hour.day}</dt>
                  <dd className="font-semibold text-white">{hour.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Brand banner */}
        <div className={`rounded-3xl p-px ${GRADIENT}`}>
          <div className="rounded-[23px] bg-[#12131a] px-6 py-10 text-center">
            {settings?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo}
                alt="Movie Mart"
                className="mx-auto h-16 w-auto object-contain"
              />
            ) : (
              <p className="text-2xl font-extrabold text-white md:text-3xl">
                Movie Mart
              </p>
            )}
            <p className="mt-2 bg-linear-to-r from-[#F0983E] to-[#FFC8A2] bg-clip-text text-sm font-semibold tracking-wide text-transparent md:text-base">
              Trade. Watch. Experience Entertainment.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {SOCIALS.map(({ key, label, icon: Icon }) => {
                const url = settings?.[key];

                return url ? (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-10 place-items-center rounded-full border border-white/10 text-white/70 transition hover:border-[#F0983E] hover:text-[#F0983E]"
                  >
                    <Icon size={16} />
                  </a>
                ) : null;
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactUs;
