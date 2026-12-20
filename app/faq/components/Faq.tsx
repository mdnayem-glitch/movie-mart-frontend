"use client";

import { useState } from "react";
import { HiPlus, HiMinus, HiArrowUpRight } from "react-icons/hi2";
import ThemeBtn from "@app/components/ThemeBtn";
import { IFaq, useGetFaqsQuery } from "@/store/faqApi";
import { useGetSettingsQuery } from "@/store/settingApi";

const GRADIENT = "bg-linear-to-r from-[#6B2D5C] to-[#F0983E]";
const GRADIENT_TEXT = `${GRADIENT} bg-clip-text text-transparent`;

const Rings = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 200"
    fill="none"
    stroke="currentColor"
    className="pointer-events-none absolute left-0 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 text-[#6B2D5C]/70 md:size-176"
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

const Skeleton = ({ className }: { className: string }) => (
  <div aria-hidden="true" className={`animate-pulse bg-white/5 ${className}`} />
);

const FaqSkeleton = () => (
  <>
    {Array.from({ length: 6 }, (_, i) => (
      <div
        key={i}
        className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 px-5 py-5 sm:px-6"
      >
        <Skeleton className="h-4 w-2/3 rounded" />
        <Skeleton className="size-8 shrink-0 rounded-full" />
      </div>
    ))}
  </>
);

const SupportSkeleton = () => (
  <>
    <Skeleton className="mt-5 h-12 w-44 rounded-xl" />
    <div className="mt-10 space-y-3 border-t border-white/10 pt-6">
      <Skeleton className="h-3 w-32 rounded" />
      <Skeleton className="h-4 w-48 rounded" />
    </div>
  </>
);

type FaqItemProps = {
  faq: IFaq;
  index: number;
  isOpen: boolean;
  onToggle: () => void;
};

const FaqItem = ({ faq, index, isOpen, onToggle }: FaqItemProps) => (
  <div
    className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
      isOpen
        ? "border-[#F0983E]/30 bg-linear-to-br from-[#1a1425] to-[#11111a] shadow-[0_8px_30px_rgba(240,152,62,0.07)]"
        : "border-white/8 bg-white/2.5 hover:border-white/20 hover:bg-white/4"
    }`}
  >
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-start sm:px-6"
    >
      <span className="flex items-center gap-4">
        <span
          className={`hidden text-xs font-bold sm:block ${isOpen ? "text-[#F0983E]" : "text-white/25"}`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          className={`text-sm font-semibold leading-6 sm:text-base ${isOpen ? "text-white" : "text-white/75"}`}
        >
          {faq.question}
        </span>
      </span>

      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
          isOpen
            ? `border-[#F0983E] text-white ${GRADIENT}`
            : "border-white/10 bg-white/5 text-white/60"
        }`}
      >
        {isOpen ? <HiMinus size={16} /> : <HiPlus size={16} />}
      </span>
    </button>

    <div
      className={`grid transition-all duration-300 ease-in-out ${
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        <p className="border-t border-white/6 px-5 pb-6 pt-4 text-sm leading-7 text-white/50 sm:px-6 sm:ps-14">
          {faq.answer}
        </p>
      </div>
    </div>
  </div>
);

const Faq = () => {
  // undefined = first item open by default, null = all closed
  const [activeId, setActiveId] = useState<string | null>();

  const { data = [], isLoading, isError } = useGetFaqsQuery();
  const { data: settings, isLoading: isSettingsLoading } =
    useGetSettingsQuery();

  const email = settings?.email;
  const faqs = [...data].sort((a, b) => a.order - b.order);
  const openId = activeId === undefined ? faqs[0]?._id : activeId;

  const renderFaqs = () => {
    if (isLoading) return <FaqSkeleton />;

    if (isError || !faqs.length) {
      return (
        <p className="py-10 text-center text-sm text-white/50">
          {isError
            ? "Couldn't load FAQs. Please try again later."
            : "No FAQs available yet."}
        </p>
      );
    }

    return faqs.map((faq, index) => (
      <FaqItem
        key={faq._id}
        faq={faq}
        index={index}
        isOpen={openId === faq._id}
        onToggle={() => setActiveId(openId === faq._id ? null : faq._id)}
      />
    ));
  };

  return (
    <section className="theme-color relative overflow-x-clip px-4 py-26 text-white sm:px-6 lg:px-10 lg:py-24">
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_28rem_at_10%_0%,rgba(107,45,92,0.45),transparent),radial-gradient(50rem_28rem_at_90%_100%,rgba(240,152,62,0.25),transparent)]"
      />
      <Rings />

      <div className="relative mx-auto max-w-7xl px-2 pb-2 sm:ps-6 md:pb-14 md:pe-6 lg:ps-25">
        {/* Heading */}
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F0983E]/20 bg-[#F0983E]/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#F0983E]">
            <span className={`size-1.5 rounded-full ${GRADIENT}`} />
            Got Questions?
          </span>

          <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Frequently Asked <span className={GRADIENT_TEXT}>Questions</span>
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/45 sm:text-base">
            Everything you need to know about discovering events and experiences
            with Moviemart
          </p>
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          {/* Support card */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-linear-to-br from-[#191326] via-[#11111a] to-[#0d0e15] p-7 sm:p-9">
            <div className="absolute -inset-e-12 -top-12 size-44 rounded-full bg-[#F0983E]/10 blur-3xl" />

            <div className="relative">
              <div className="mb-8 flex size-14 items-center justify-center rounded-2xl border border-[#F0983E]/20 bg-[#F0983E]/10 text-2xl font-bold">
                <span className={GRADIENT_TEXT}>?</span>
              </div>

              <h3 className="text-2xl font-bold leading-snug sm:text-3xl">
                Still have
                <br />
                questions?
              </h3>

              <p className="mt-4 text-sm leading-7 text-white/50">
                Can&apos;t find the answer you&apos;re looking for? Our team is
                always happy to help you.
              </p>

              {isSettingsLoading ? (
                <SupportSkeleton />
              ) : (
                email && (
                  <>
                    <ThemeBtn
                      text="Contact Support"
                      icon={<HiArrowUpRight size={18} />}
                      url={`mailto:${email}`}
                      className={`mt-5 max-w-xl min-w-0! cursor-pointer rounded-xl border border-[#F0983E]/40 px-3 py-3 text-white shadow-[0_0_20px_rgba(240,152,62,0.2)] hover:opacity-90 ${GRADIENT}`}
                    />

                    <div className="mt-10 border-t border-white/10 pt-6">
                      <p className="text-xs font-semibold uppercase tracking-widest text-white/30">
                        Email us anytime
                      </p>
                      <a
                        href={`mailto:${email}`}
                        className="mt-2 inline-block break-all text-sm font-semibold text-[#F0983E] transition hover:text-[#f5b06b]"
                      >
                        {email}
                      </a>
                    </div>
                  </>
                )
              )}
            </div>
          </div>

          {/* Accordion */}
          <div className="space-y-3" aria-busy={isLoading}>
            {renderFaqs()}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Faq;
