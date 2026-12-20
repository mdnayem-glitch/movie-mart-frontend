"use client";

import { useState } from "react";
import { HiCheck, HiChevronDown, HiMagnifyingGlass } from "react-icons/hi2";

// ISO 3166-1 country codes. Names come from the browser's built-in Intl API.
const CODES = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ " +
  "NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW " +
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
  "UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
).split(" ");

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

const COUNTRIES = CODES.map((code) => ({
  code,
  name: regionNames.of(code) ?? code,
})).sort((a, b) => a.name.localeCompare(b.name));

const CountrySelect = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (name: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const term = search.trim().toLowerCase();
  const results = COUNTRIES.filter(
    (c) => c.name.toLowerCase().includes(term) || c.code.toLowerCase() === term,
  );

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  const select = (name: string) => {
    onChange(name);
    close();
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-left text-sm text-white outline-none focus:border-[#F0983E]/70"
      >
        {value || "Select country"}
        <HiChevronDown
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          // Keeps focus on the search box while clicking or scrolling the list
          onMouseDown={(e) => {
            if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
          }}
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#12131a] shadow-2xl"
        >
          {/* Search on top */}
          <div className="flex items-center gap-2 border-b border-white/10 px-3">
            <HiMagnifyingGlass className="text-white/40" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") close();
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (results[0]) select(results[0].name);
                }
              }}
              placeholder="Search country..."
              aria-label="Search country"
              className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-white/30"
            />
          </div>

          <ul className="max-h-60 overflow-y-auto py-1">
            {results.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => select(c.name)}
                  className={`flex w-full cursor-pointer items-center justify-between px-4 py-2 text-left text-sm hover:bg-white/10 ${
                    c.name === value ? "text-[#F0983E]" : "text-white/80"
                  }`}
                >
                  {c.name}
                  {c.name === value && <HiCheck />}
                </button>
              </li>
            ))}
            {!results.length && (
              <li className="px-4 py-3 text-sm text-white/40">
                No country found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CountrySelect;
