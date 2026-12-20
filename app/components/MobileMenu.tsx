"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { usePathname } from "next/navigation";
import {
  FiHome,
  FiSearch,
  FiUser,
  FiChevronUp,
  FiChevronDown,
  FiX,
  FiGrid,
} from "react-icons/fi";
import { FaRegHandshake } from "react-icons/fa6";

const categories = [
  { title: "Film Trade", href: "/film-trade" },
  { title: "Events", href: "/events" },
  { title: "Watch Movies", href: "/watch-movies" },
];

const moreLinks = [
  { title: "Categories", href: "/categories", icon: FiGrid },
  { title: "Partner With Us", href: "/become-vendor", icon: FaRegHandshake },
];

const bottomLinks = [
  { title: "Home", href: "/", icon: FiHome },
  { title: "Search", href: "/search", icon: FiSearch },
  { title: "Account", href: "/login", icon: FiUser },
];

const MobileMenuContent = () => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="lg:hidden">
      {/* Top Categories Navigation */}
      <div className="fixed left-1/2 top-4 z-100 flex w-[calc(100%-24px)] max-w-85 -translate-x-1/2 items-center rounded-full border border-white/10 bg-[#111827]/95 p-1.5 shadow-xl shadow-black/30 backdrop-blur-2xl">
        {categories.map((item, index) => {
          const active = pathname === item.href;

          return (
            <div key={item.title} className="flex min-w-0 flex-1 items-center">
              <Link
                href={item.href}
                className={`flex min-h-10 flex-1 items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-semibold transition-all duration-300 sm:text-sm ${
                  active
                    ? "bg-linear-to-b from-blue-500/20 via-blue-500/8 to-transparent text-blue-300 tracking-wider"
                    : "text-white tracking-wider hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                {item.title}
              </Link>

              {/* Partition Line */}
              {index !== categories.length - 1 && (
                <span className="mx-0.5 h-5 w-px shrink-0 bg-linear-to-b from-transparent via-white/25 to-transparent" />
              )}
            </div>
          );
        })}

        {/* More Button */}
        <span className="mx-1 h-5 w-px shrink-0 bg-white/15" />

        <button
          onClick={() => setOpen(!open)}
          aria-label="More navigation"
          className="flex h-9 w-9 shrink-0 items-center cursor-pointer justify-center rounded-full text-white/80 transition hover:bg-blue-500/15 hover:text-blue-300"
        >
          {open ? <FiChevronDown size={18} /> : <FiChevronUp size={18} />}
        </button>
      </div>

      {/* More Menu */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-99 bg-black/30 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />

          <div className="fixed left-1/2 top-18.75 z-100 w-[90%] max-w-sm -translate-x-1/2 rounded-2xl border border-white/10 bg-[#151923]/95 p-4 shadow-2xl backdrop-blur-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Explore More</h3>

              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="text-black cursor-pointer transition bg-rose-100 w-8 h-8 rounded-full flex justify-center items-center"
              >
                <FiX size={19} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {moreLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-medium transition ${
                      active
                        ? "bg-linear-to-b from-blue-500/20 via-blue-500/8 to-transparent text-blue-300 tracking-wider"
                        : "border-white/5 bg-white/4 text-white tracking-wider hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <Icon size={17} />
                    {item.title}
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 z-100 w-full overflow-hidden rounded-t-[26px] border-t border-white/6 bg-[#10141e]/95 px-4 pt-2.5 pb-[max(9px,env(safe-area-inset-bottom))] shadow-[0_-10px_35px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
        {/* Full Width Gradient Border */}
        <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-blue-950/10 via-blue-400 to-blue-950/10" />

        <div className="mx-auto grid max-w-md grid-cols-3 items-center gap-2">
          {bottomLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.title}
                href={item.href}
                className={`relative flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl transition-all duration-300 ${
                  active
                    ? "bg-linear-to-b from-blue-500/20 via-blue-500/8 to-transparent text-blue-300 tracking-wider"
                    : "text-white tracking-wider hover:text-white/80"
                }`}
              >
                {/* Active Top Indicator */}
                {active && (
                  <span className="absolute top-0 h-0.5 w-9 rounded-full bg-linear-to-r from-blue-300 to-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)]" />
                )}

                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />

                <span
                  className={`text-[10px] tracking-wide ${
                    active ? "font-bold text-blue-300" : "font-medium"
                  }`}
                >
                  {item.title}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

const MobileMenu = () => (
  <Suspense fallback={null}>
    <MobileMenuContent />
  </Suspense>
);

export default MobileMenu;
