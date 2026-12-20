"use client";

import Link from "next/link";
import { useMemo, type ComponentType, type ReactNode } from "react";
import { FcGoogle } from "react-icons/fc";
import {
  HiArrowRightOnRectangle,
  HiBolt,
  HiChevronRight,
  HiClipboardDocumentList,
  HiDevicePhoneMobile,
  HiEnvelope,
  HiInformationCircle,
  HiLifebuoy,
  HiLockClosed,
  HiPencilSquare,
  HiQuestionMarkCircle,
  HiShieldCheck,
  HiTicket,
  HiUser,
} from "react-icons/hi2";
import { useAuth } from "@/context/AuthContext";

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";

type IconType = ComponentType<{ size?: number; className?: string }>;

interface Item {
  title: string;
  desc: string;
  href: string;
  icon: IconType;
  /** Tailwind text colour for the icon. */
  tone: string;
  /** Highlights the row with the brand gradient. */
  featured?: boolean;
  /** Only show for email/password (local) accounts. */
  localOnly?: boolean;
}

interface Section {
  title: string;
  icon: IconType;
  items: Item[];
}

const SECTIONS: Section[] = [
  {
    title: "My Bookings",
    icon: HiTicket,
    items: [
      {
        title: "Event Tickets",
        desc: "View your event bookings",
        href: "/account-settings/events-tickets",
        icon: HiTicket,
        tone: "text-[#F0983E]",
        featured: true,
      },
    ],
  },
  {
    title: "Quick Actions",
    icon: HiBolt,
    items: [
      {
        title: "My Watchlist",
        desc: "View your saved videos, movies & events",
        href: "/account-settings/watchlist",
        icon: HiClipboardDocumentList,
        tone: "text-sky-300",
      },
    ],
  },
  {
    title: "Account Security",
    icon: HiShieldCheck,
    items: [
      {
        title: "Change Password",
        desc: "Update your account password",
        href: "/account-settings/change-password",
        icon: HiLockClosed,
        tone: "text-amber-400",
        localOnly: true, // backend only allows this for email/password accounts
      },
    ],
  },
  {
    title: "Support & Info",
    icon: HiLifebuoy,
    items: [
      {
        title: "FAQs",
        desc: "Frequently asked questions",
        href: "/faq",
        icon: HiQuestionMarkCircle,
        tone: "text-blue-400",
      },
      {
        title: "About Us",
        desc: "Learn more about Movie Mart",
        href: "/about",
        icon: HiInformationCircle,
        tone: "text-emerald-400",
      },
    ],
  },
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

const Tag = ({ children, tone }: { children: ReactNode; tone: string }) => (
  <span
    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${tone}`}
  >
    {children}
  </span>
);

const Row = ({ item }: { item: Item }) => {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-4 rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:border-[#F0983E]/50 ${
        item.featured
          ? "border-[#F0983E]/30 bg-linear-to-r from-[#6B2D5C]/40 to-[#F0983E]/15"
          : "border-white/10 bg-white/5 hover:bg-white/8"
      }`}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-xl bg-white/8 ${item.tone}`}
      >
        <Icon size={20} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-white">
          {item.title}
        </span>
        <span className="block truncate text-xs text-white/45">
          {item.desc}
        </span>
      </span>

      <HiChevronRight
        size={18}
        className="shrink-0 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-[#F0983E]"
      />
    </Link>
  );
};

// Small badge on the avatar showing how the user signed in.
const ProviderBadge = ({ provider }: { provider?: string }) => {
  if (provider === "google") return <FcGoogle size={14} />;
  if (provider === "phone") return <HiDevicePhoneMobile size={13} />;
  return <HiEnvelope size={13} />;
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const AccountSettings = () => {
  const { user, logout } = useAuth();

  const isLocal = user?.authProvider === "local";

  // Hide items that don't apply to this account (e.g. password for Google users)
  const sections = useMemo(
    () =>
      SECTIONS.map((s) => ({
        ...s,
        items: s.items.filter((i) => !i.localOnly || isLocal),
      })).filter((s) => s.items.length > 0),
    [isLocal],
  );

  if (!user) return null; // ProtectedRoute redirects to /login

  const name = user.name?.trim() || "Movie Mart User";
  const contact = user.email || user.phone || "";
  const tags = [user.role, user.authProvider].filter(Boolean) as string[];

  return (
    <section className="theme-color relative  overflow-x-clip py-26 md:py-16">
      {/* Background: logo-gradient glows + half rings on each edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings className="left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176" />
      <Rings className="right-0 top-2/3 size-72 translate-x-1/2 -translate-y-1/2 text-[#F0983E]/40 md:size-176" />

      <div className="relative mx-auto w-full max-w-xl space-y-5 px-3 sm:px-6">
        {/* Profile card */}
        <div className="relative overflow-hidden rounded-3xl border border-[#F0983E]/25 bg-linear-to-br from-[#6B2D5C]/55 via-white/4 to-[#F0983E]/15 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-6">
          <Rings className="-right-16 -top-16 size-56 text-white/10" />

          <div className="relative flex items-center gap-4">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className={`rounded-full p-0.5 ${GRADIENT}`}>
                <div className="grid size-20 place-items-center overflow-hidden rounded-full bg-[#12131a] text-white/80">
                  {user.img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.img}
                      alt={name}
                      referrerPolicy="no-referrer"
                      className="size-full object-cover"
                    />
                  ) : (
                    <HiUser size={34} />
                  )}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-[#12131a] bg-blue-500 text-white">
                <ProviderBadge provider={user.authProvider} />
              </span>
            </div>

            {/* Details */}
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-extrabold text-white">
                {name}
              </h1>
              {contact && (
                <p className="truncate text-sm text-white/50">{contact}</p>
              )}

              {tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {tags.map((tag, i) => (
                    <Tag
                      key={tag}
                      tone={
                        i % 2 === 0
                          ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                          : "border-[#F0983E]/30 bg-[#F0983E]/10 text-[#F0983E]"
                      }
                    >
                      {tag}
                    </Tag>
                  ))}
                </div>
              )}
            </div>

            {/* Edit */}
            <Link
              href="/account-settings/edit-profile"
              aria-label="Edit profile"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/8 text-[#F0983E] transition hover:bg-white/15"
            >
              <HiPencilSquare size={18} />
            </Link>
          </div>
        </div>

        {/* Menu card */}
        <div className="rounded-3xl border border-white/10 bg-white/4 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl">
          {sections.map((section) => {
            const SectionIcon = section.icon;
            return (
              <div
                key={section.title}
                className="space-y-3 border-b border-white/10 p-5"
              >
                <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-white/45">
                  <SectionIcon size={14} className="text-[#F0983E]" />
                  {section.title}
                </h2>

                <div className="space-y-2.5">
                  {section.items.map((item) => (
                    <Row key={item.title} item={item} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Logout */}
          <div className="p-5">
            <button
              type="button"
              onClick={logout}
              className="group flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-red-500/30 bg-linear-to-r from-red-500/20 to-red-500/5 p-3 text-left transition hover:-translate-y-0.5 hover:border-red-400/60"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-500/20 text-red-400">
                <HiArrowRightOnRectangle size={20} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-red-400">
                  Logout
                </span>
                <span className="block text-xs text-white/45">
                  Sign out from your account
                </span>
              </span>

              <HiChevronRight
                size={18}
                className="shrink-0 text-red-400/60 transition group-hover:translate-x-0.5 group-hover:text-red-400"
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AccountSettings;
