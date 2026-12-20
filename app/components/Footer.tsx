"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import type { IconType } from "react-icons";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import {
  IGeneralSettings,
  useGetGeneralSettingsQuery,
} from "@/store/settingApi"; // adjust path

/* ---------- Static content ---------- */

type NavLink = { label: string; href: string };

const company: NavLink[] = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

const help: NavLink[] = [
  { label: "Visit Help Center", href: "/help" },
  { label: "Share Feedback", href: "/feedback" },
];

const legal: NavLink[] = [
  { label: "Terms Of Use", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Vendor Policy", href: "/vendor-privacy" },
  { label: "Cancellation & Refund Policy", href: "/refund-policy" },
];

// Social links come from the API; only the ones with a URL are shown
const SOCIAL_CONFIG: {
  key: "facebook" | "twitter" | "instagram" | "linkedin" | "youtube";
  label: string;
  Icon: IconType;
}[] = [
  { key: "facebook", label: "Facebook", Icon: FaFacebookF },
  { key: "twitter", label: "X", Icon: FaXTwitter },
  { key: "instagram", label: "Instagram", Icon: FaInstagram },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedinIn },
  { key: "youtube", label: "YouTube", Icon: FaYoutube },
];

const linkClass = "text-slate-400 transition-colors hover:text-white";

/* ---------- Helpers ---------- */

const getStores = (settings?: IGeneralSettings) =>
  [
    {
      label: "Get it on Google Play",
      href: settings?.googlePlayUrl,
      src: settings?.googlePlayImg,
    },
    {
      label: "Download on the App Store",
      href: settings?.applePlayUrl,
      src: settings?.applePlayImg,
    },
  ].filter((store) => !!store.src); // hide a badge until its image is uploaded

const getSocials = (settings?: IGeneralSettings) =>
  SOCIAL_CONFIG.map(({ key, label, Icon }) => ({
    label,
    Icon,
    href: settings?.[key]?.trim() || "",
  })).filter((social) => !!social.href);

/* ---------- Small components ---------- */

const Column = ({ title, links }: { title: string; links: NavLink[] }) => (
  <nav aria-label={title}>
    <h3 className="mb-4 text-base font-semibold text-white">{title}</h3>
    <ul className="space-y-3 text-sm">
      {links.map(({ label, href }) => (
        <li key={label}>
          <Link href={href} className={linkClass}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

/* ---------- Component ---------- */

const Footer = () => {
  const { data: settings } = useGetGeneralSettingsQuery();

  const socials = getSocials(settings);
  const stores = getStores(settings);
  const copyright =
    settings?.footercopyright?.trim() ||
    `© ${new Date().getFullYear()} Moviemart. All Rights Reserved.`;

  return (
    <footer className="border-t border-white/10 bg-[#0b0b12] pb-25 text-slate-400 md:pb-0">
      <div className="mx-auto max-w-8xl px-2 py-12 pb-2 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        {/* Top grid */}
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <Column title="Company" links={company} />

          <div>
            <h3 className="mb-4 text-base font-semibold text-white">
              View Website in
            </h3>
            <button
              type="button"
              className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
            >
              <svg
                className="h-4 w-4 text-sky-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12l5 5L20 7" />
              </svg>
              English
            </button>
          </div>

          <Column title="Need Help?" links={help} />

          {socials.length > 0 && (
            <div>
              <h3 className="mb-4 text-base font-semibold text-white">
                Connect with Us
              </h3>
              <div className="flex flex-wrap gap-3">
                {socials.map(({ label, href, Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-r from-[#6B2D5C] to-[#F0983E] text-slate-200 transition hover:brightness-110 hover:text-white"
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col gap-6 border-t border-white/10 pt-8 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3 text-sm">
            <p>{copyright}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {legal.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {stores.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {stores.map(({ label, href, src }) => (
                <Link
                  key={label}
                  href={href || "#"}
                  target={href ? "_blank" : undefined}
                  rel={href ? "noopener noreferrer" : undefined}
                  aria-label={label}
                >
                  <Image
                    src={src as string}
                    alt={label}
                    width={150}
                    height={44}
                    unoptimized
                    className="h-11 w-auto"
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
