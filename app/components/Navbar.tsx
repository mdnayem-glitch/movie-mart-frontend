"use client";

import dynamic from "next/dynamic";

const Logo = dynamic(() => import("./Logo"));
const NavLinks = dynamic(() => import("./NavLinks"));
const NavActions = dynamic(() => import("./NavActions"));

const Navbar = () => {
  return (
    <>
      {/* Desktop Vertical Navbar */}
      <aside className="fixed left-0 top-0 z-100 hidden h-screen w-19 flex-col items-center border-r border-white/8 bg-black/30 backdrop-blur-md lg:flex">
        {/* Top Logo */}
        <Logo />

        {/* Separator */}
        <div className="h-px w-9 bg-white/10" />

        {/* Middle Navigation */}
        <div className="flex flex-1 flex-col items-center justify-center">
          <NavLinks />
        </div>

        {/* Bottom Navigation */}
        <NavActions />
      </aside>
    </>
  );
};

export default Navbar;
