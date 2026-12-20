import Link from "next/link";
import { FiCalendar, FiFilm, FiHome, FiSearch } from "react-icons/fi";
import { NavbarItem } from "../types/navbar";
import { GiPopcorn } from "react-icons/gi";
import { FaRegHandshake } from "react-icons/fa6";

const mainNavItems: NavbarItem[] = [
  { title: "Home", href: "/", icon: FiHome },
  { title: "Search", href: "/search", icon: FiSearch },
  { title: "Film Trade", href: "/film-trade", icon: FiFilm },
  { title: "Events", href: "/events", icon: FiCalendar },
  { title: "Watch Movies", href: "/watch-movies", icon: GiPopcorn },
  { title: "Partner With Us", href: "/become-vendor", icon: FaRegHandshake },
];

const NavLinks = () => {
  return (
    <nav className="flex flex-col items-center gap-3">
      {mainNavItems.map(({ title, href, icon: Icon }) => (
        <Link
          key={title}
          href={href}
          aria-label={title}
          className="group relative flex h-12 w-12 items-center justify-center rounded-xl text-white/65 transition-all duration-300 hover:bg-white/10 hover:text-white"
        >
          <Icon size={21} strokeWidth={1.8} />

          {/* Hover Tooltip */}
          <span className="pointer-events-none absolute left-15.5 top-1/2 z-200 -translate-x-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#17171b]/95 px-4 py-2.5 text-xs font-semibold text-white opacity-0 shadow-xl backdrop-blur-xl transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
            {title}
            <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-b border-l border-white/10 bg-[#17171b]" />
          </span>
        </Link>
      ))}
    </nav>
  );
};

export default NavLinks;
