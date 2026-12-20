"use client";

import { useGetSettingsQuery } from "@/store/settingApi";
import DOMPurify from "isomorphic-dompurify";
import { useGetPrivacyQuery } from "@/store/privacyPolicyApi";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { HiArrowUpRight } from "react-icons/hi2";

const BRAND = "Moviemart";
const FALLBACK_EMAIL = "support@moviemart.com";

interface PolicySection {
  id: string;
  title: string;
  html: string;
}

// Splits the editor HTML at each h1–h3, so headings drive the navigation.
const toSections = (content: string): PolicySection[] => {
  const parts = DOMPurify.sanitize(content).split(
    /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i,
  );
  // parts = [intro, heading, body, heading, body, ...]
  const sections: PolicySection[] = [];
  const add = (title: string, html: string) =>
    sections.push({ id: `section-${sections.length + 1}`, title, html });

  const intro = parts[0].trim();
  if (intro) add(parts.length > 1 ? "Introduction" : BRAND + " Privacy", intro);

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i]
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .trim();
    const html = parts[i + 1].trim();
    if (title || html) add(title || "Privacy Policy", html);
  }

  return sections;
};

const formatDate = (value?: string) => {
  if (!value) return "";
  // ISO strings are formatted; "19/1/2026, 11:01 am" keeps its date part.
  return /^\d{4}-/.test(value)
    ? new Date(value).toLocaleDateString("en-IN", {
        dateStyle: "long",
        timeZone: "Asia/Kolkata",
      })
    : value.split(",")[0];
};

const pad = (i: number) => String(i + 1).padStart(2, "0");

const PrivacyPolicy = () => {
  const [active, setActive] = useState("");
  const manualRef = useRef(false);

  const { data, isLoading, isError } = useGetPrivacyQuery();
  const { data: settings } = useGetSettingsQuery();

  const policy = data?.find((item) => !item.isDeleted);
  const sections = useMemo(
    () => toSections(policy?.content ?? ""),
    [policy?.content],
  );

  const activeId = active || sections[0]?.id;
  const lastUpdated = formatDate(policy?.updatedAt);
  const supportEmail = settings?.email || FALLBACK_EMAIL;

  useEffect(() => {
    if (!sections.length) return;

    const update = () => {
      if (manualRef.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;

      if (atBottom) {
        setActive(sections[sections.length - 1].id);
        return;
      }

      const line = window.innerHeight * 0.3;
      let current = sections[0].id;
      for (const { id } of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };

    const release = () => {
      manualRef.current = false;
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("keydown", release);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("keydown", release);
    };
  }, [sections]);

  const goTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    manualRef.current = true;
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative theme-color pt-28 pb-16 md:pt-16 md:pb-24">
      <div className="mx-auto max-w-8xl px-2 pb-0 sm:pl-6 md:pb-14 md:pr-6 lg:pl-25">
        {/* Header */}
        <header className="mb-10 border-b border-white/10 pb-8 md:mb-14 md:pb-12">
          <div className="mb-5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F0983E]" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FFC8A2]">
              Legal & Information
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Privacy{" "}
            <span className="bg-linear-to-r from-[#F0983E] via-[#E8638B] to-[#FFC8A2] bg-clip-text text-transparent">
              Policy.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/55 sm:text-base">
            Your privacy matters to us. This policy explains what information{" "}
            {BRAND} collects, why we collect it and how you can control it.
          </p>

          {lastUpdated && (
            <span className="mt-7 inline-block rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/45">
              Last updated: {lastUpdated}
            </span>
          )}
        </header>

        {/* Mobile navigation */}
        <nav
          aria-label="Table of contents"
          className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-none [&::-webkit-scrollbar]:hidden lg:hidden"
        >
          {sections.map((s, i) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={(e) => goTo(e, s.id)}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition-all ${
                activeId === s.id
                  ? "border-[#F0983E] bg-[#F0983E] text-white"
                  : "border-white/10 bg-white/5 text-white/65 hover:text-white"
              }`}
            >
              {pad(i)} · {s.title}
            </a>
          ))}
        </nav>

        {/* Layout */}
        <div className="grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)] xl:gap-12">
          {/* Sticky sidebar */}
          <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
            <nav
              aria-label="Table of contents"
              className="max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-white/10 bg-[#111116]/90 p-4 backdrop-blur-xl scrollbar-thin [scrollbar-color:#444_transparent]"
            >
              <p className="mb-4 border-b border-white/10 px-2 pb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFC8A2]">
                Navigation
              </p>

              <ul className="space-y-1">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => goTo(e, s.id)}
                      aria-current={activeId === s.id ? "location" : undefined}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-[13px] transition-all ${
                        activeId === s.id
                          ? "border-[#F0983E]/20 bg-[#6B2D5C]/30 font-semibold text-white"
                          : "border-transparent text-white/50 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span
                        className={`text-[11px] font-bold ${
                          activeId === s.id ? "text-[#F0983E]" : "text-white/25"
                        }`}
                      >
                        {pad(i)}
                      </span>
                      <span className="min-w-0 flex-1">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Content */}
          <main className="min-w-0 space-y-5 md:space-y-6">
            {isLoading &&
              Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className="h-52 animate-pulse rounded-2xl bg-white/5"
                />
              ))}

            {!isLoading && !sections.length && (
              <p className="py-10 text-center text-sm text-white/50">
                {isError
                  ? "Couldn't load the privacy policy. Please try again later."
                  : "No privacy policy available yet."}
              </p>
            )}

            {sections.map((s, i) => (
              <article
                key={s.id}
                id={s.id}
                className="scroll-mt-28 rounded-2xl border border-white/8 bg-[#111116]/85 p-5 transition-colors hover:border-[#F0983E]/25 sm:p-7 md:p-8"
              >
                <div className="flex items-start gap-4">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#F0983E]/20 bg-linear-to-br from-[#6B2D5C]/60 to-[#F0983E]/20 text-sm font-extrabold text-[#FFC8A2]">
                    {pad(i)}
                  </div>
                  <h2 className="pt-2 text-lg font-bold leading-snug text-white sm:text-xl">
                    {s.title}
                  </h2>
                </div>

                <div
                  className="mt-6 space-y-4 text-[13px] leading-7 text-white/60 sm:text-sm sm:leading-8 [&_a]:text-[#F0983E] [&_a]:underline [&_ol]:list-decimal [&_ol]:ps-5 [&_strong]:text-white/85 [&_ul]:list-disc [&_ul]:ps-5"
                  dangerouslySetInnerHTML={{ __html: s.html }}
                />
              </article>
            ))}

            {/* Contact */}
            <div className="flex flex-col gap-6 rounded-2xl border border-[#F0983E]/25 bg-linear-to-br from-[#6B2D5C]/30 via-[#17121a] to-[#F0983E]/10 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 className="text-xl font-bold text-white sm:text-2xl">
                  Questions about your privacy?
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-white/50">
                  Reach out for any request or concern about how your data is
                  handled.
                </p>
              </div>

              <a
                href={`mailto:${supportEmail}`}
                className="group inline-flex shrink-0 items-center justify-center gap-3 rounded-xl bg-linear-to-r from-[#6B2D5C] to-[#F0983E] px-6 py-3.5 text-sm font-bold text-white transition-all hover:-translate-y-1 active:scale-95"
              >
                Contact Support
                <HiArrowUpRight
                  size={17}
                  className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                />
              </a>
            </div>
          </main>
        </div>
      </div>
    </section>
  );
};

export default PrivacyPolicy;
