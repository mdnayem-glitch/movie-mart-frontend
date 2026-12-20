"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FiGrid, FiLogIn, FiLogOut, FiChevronRight } from "react-icons/fi";
import ThemeBtn from "./ThemeBtn";

import { FaAnglesRight } from "react-icons/fa6";
import { BsGear } from "react-icons/bs";

import { toSlug } from "@app/movies-list/components/movieCard";
import { useGetMovieCategoriesQuery } from "@/store/movieCategory";
import { useAuth } from "@/context/AuthContext";

// dropdown mein kitni categories dikhani hain (baaki "View All" mein)
const MAX_CATEGORIES = 8;

const DEFAULT_AVATAR = "/img/nav-icons/2.jpg";

const panel =
  "relative isolate overflow-hidden rounded-2xl border border-blue-400/30 bg-gradient-to-br from-[#6B2D5C] via-[#050b1b] to-[#020611] shadow-[0_15px_50px_rgba(0,80,255,0.18)] backdrop-blur-2xl";

const BTN =
  "w-full min-w-0! rounded-xl cursor-pointer border border-blue-400/40 bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-3 py-3 text-white shadow-[0_0_20px_rgba(0,100,255,0.2)] hover:from-blue-500 hover:to-cyan-400";

const NavActions = () => {
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // dynamic categories (admin se add/edit hone par yahan apne aap aayengi)
  const { data: categoryData, isLoading: categoriesLoading } =
    useGetMovieCategoriesQuery();

  const categories = useMemo(
    () =>
      (categoryData ?? [])
        .filter((c) => c?.title && (!c.status || c.status === "active"))
        .slice(0, MAX_CATEGORIES),
    [categoryData],
  );

  // auth
  const { user, loading: authLoading, logout } = useAuth();
  const isLoggedIn = !!user;
  const avatar = user?.img || DEFAULT_AVATAR;
  const displayName = user?.name || user?.email || user?.phone || "My Account";
  const subText = user?.name
    ? user.email || user.phone || "Manage your account"
    : "Manage your account";

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
  };

  return (
    <div className="flex w-full flex-col items-center gap-3 pb-5">
      {/* Categories */}
      <div
        className="group relative w-full"
        onMouseEnter={() => setCategoriesOpen(true)}
        onMouseLeave={() => setCategoriesOpen(false)}
      >
        <button
          type="button"
          aria-label="Categories"
          aria-expanded={categoriesOpen}
          onClick={() => setCategoriesOpen((v) => !v)}
          className="flex h-12 w-full items-center cursor-pointer justify-center rounded-xl text-white/70 transition hover:bg-blue-500/10 hover:text-cyan-300"
        >
          <FiGrid className="h-6 w-6 transition-transform duration-300 group-hover:rotate-90" />
        </button>

        <div
          className={`absolute -bottom-23 left-19 z-300 w-[min(700px,calc(100vw-100px))] origin-bottom-left transition-all duration-300 ${
            categoriesOpen
              ? "visible translate-x-0 scale-100 opacity-100"
              : "invisible -translate-x-3 scale-95 opacity-0"
          }`}
        >
          <div className={`${panel} p-5 sm:p-7`}>
            <div className="relative z-10">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[3px] text-cyan-300/60">
                    Discover
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-white">
                    Explore Categories
                  </h3>
                </div>

                <Link
                  href="/categories"
                  onClick={() => setCategoriesOpen(false)}
                  className="text-xs flex gap-2 items-center text-white/60 transition hover:text-cyan-300"
                >
                  View All <FaAnglesRight />
                </Link>
              </div>

              {categories.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {categories.map((cat) => (
                    <Link
                      key={cat._id}
                      // category par click -> us category ka data movies-list par
                      href={`/movies-list?category=${toSlug(cat.title)}`}
                      onClick={() => setCategoriesOpen(false)}
                      className="group/card relative h-20 overflow-hidden rounded-xl border border-blue-400/20 bg-white/5 sm:h-24"
                    >
                      {cat.categoryImg ? (
                        <Image
                          src={cat.categoryImg}
                          alt={cat.title}
                          fill
                          unoptimized
                          sizes="150px"
                          className="object-cover transition-transform duration-500 group-hover/card:scale-110"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-linear-to-br from-[#6B2D5C] to-[#F0983E]/60" />
                      )}

                      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-transparent" />

                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-2.5">
                        <span className="truncate text-xs font-semibold text-white sm:text-sm">
                          {cat.title}
                        </span>
                        <FiChevronRight className="h-4 w-4 shrink-0 text-cyan-300 opacity-0 transition group-hover/card:translate-x-1 group-hover/card:opacity-100" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-white/60">
                  {categoriesLoading
                    ? "Loading categories..."
                    : "No categories found"}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile */}
      <div
        className="group relative w-full"
        onMouseEnter={() => setProfileOpen(true)}
        onMouseLeave={() => setProfileOpen(false)}
      >
        <button
          type="button"
          aria-label="Profile menu"
          aria-expanded={profileOpen}
          onClick={() => setProfileOpen((v) => !v)}
          className="flex h-12 w-full cursor-pointer items-center justify-center rounded-xl transition hover:bg-blue-500/10"
        >
          <div className="group relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-blue-400/50 bg-[#172033] p-0.5 shadow-[0_0_12px_rgba(59,130,246,0.12)] transition-all duration-300 group-hover:border-cyan-300 group-hover:shadow-[0_0_16px_rgba(0,150,255,0.35)]">
            <div className="relative h-full w-full overflow-hidden rounded-full">
              <Image
                src={avatar}
                alt={isLoggedIn ? displayName : "Profile"}
                fill
                unoptimized
                sizes="40px"
                className="rounded-full object-cover object-center"
              />
            </div>
          </div>
        </button>

        <div
          className={`absolute bottom-0 left-16.5 z-300 w-60 origin-bottom-left transition-all duration-300 ${
            profileOpen
              ? "visible translate-x-0 scale-100 opacity-100"
              : "invisible -translate-x-3 scale-95 opacity-0"
          }`}
        >
          <div className={`${panel} p-3`}>
            <div className="relative z-10">
              <div className="mb-3 flex items-center gap-3 border-b border-blue-300/15 px-1 pb-4 pt-2">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-blue-300/30">
                  <Image
                    src={avatar}
                    alt={isLoggedIn ? displayName : "Profile"}
                    fill
                    unoptimized
                    sizes="44px"
                    loading="lazy"
                    className="object-cover object-center"
                  />
                </div>

                <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {isLoggedIn ? displayName : "Welcome"}
                    </p>
                    <p className="mt-1 truncate text-xs text-white/50">
                      {isLoggedIn ? subText : "Sign in to continue"}
                    </p>
                  </div>

                  {isLoggedIn && (
                    <div className="group relative shrink-0">
                      <Link
                        href="/account-settings"
                        aria-label="Account Settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-white transition-all duration-300 hover:bg-white/15"
                      >
                        <BsGear className="text-xl transition-transform duration-300 group-hover:rotate-45" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {authLoading ? (
                // session restore hone tak flicker se bachne ke liye
                <div className="h-12 animate-pulse rounded-xl bg-white/5" />
              ) : isLoggedIn ? (
                <ThemeBtn
                  text="Logout"
                  icon={<FiLogOut className="h-4 w-4" />}
                  onClick={handleLogout}
                  className={BTN}
                />
              ) : (
                <ThemeBtn
                  text="Login / Sign Up"
                  icon={<FiLogIn className="h-4 w-4" />}
                  onClick={() => setProfileOpen(false)}
                  url="/login"
                  className={BTN}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NavActions;
