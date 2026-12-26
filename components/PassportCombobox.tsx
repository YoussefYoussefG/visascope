"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import {
  getMatchedLocalizedLabel,
  iso2ToFlagEmoji,
  matchesCountrySearch,
  POPULAR_PASSPORTS,
} from "@/lib/countries";
import { cn } from "@/lib/utils";
import type { CountryRow } from "@/types/database";

interface PassportComboboxProps {
  countries: CountryRow[];
  selectedIso3: string;
  onSelect: (iso3: string) => void;
  disabled?: boolean;
}

export function PassportCombobox({
  countries,
  selectedIso3,
  onSelect,
  disabled = false,
}: PassportComboboxProps) {
  const { dict, t, getCountryName, translateRegion } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.iso3 === selectedIso3) ?? null,
    [countries, selectedIso3]
  );

  const filteredCountries = useMemo(() => {
    if (!query.trim()) return countries;
    return countries.filter((c) =>
      matchesCountrySearch(c.iso3, query, [c.name, c.iso2, c.region])
    );
  }, [countries, query]);

  const popularCountries = useMemo(() => {
    const byIso = new Map(countries.map((c) => [c.iso3, c]));
    return POPULAR_PASSPORTS.map((code) => byIso.get(code)).filter(
      (c): c is CountryRow => Boolean(c)
    );
  }, [countries]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, open]);

  useEffect(() => {
    function handleOutsidePointer(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => document.removeEventListener("pointerdown", handleOutsidePointer);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.children[highlightedIndex] as
      | HTMLElement
      | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  function handleSelect(iso3: string) {
    setOpen(false);
    setQuery("");
    if (iso3 !== selectedIso3) {
      onSelect(iso3);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        Math.min(prev + 1, Math.max(filteredCountries.length - 1, 0))
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredCountries[highlightedIndex];
      if (target) {
        handleSelect(target.iso3);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div ref={containerRef} className="relative w-full max-w-md">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={dict.selectPassportAria}
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-start shadow-xs transition-all hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600",
            open && "border-indigo-500 ring-2 ring-indigo-500/20"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-2xl leading-none" aria-hidden="true">
              {iso2ToFlagEmoji(selectedCountry?.iso2)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                {getCountryName(
                  selectedCountry?.iso3 ?? selectedIso3,
                  selectedCountry?.name
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-medium">
                  {selectedCountry?.iso3 ?? selectedIso3}
                </span>
                {selectedCountry?.region && (
                  <>
                    <span>&middot;</span>
                    <span className="truncate">
                      {translateRegion(selectedCountry.region)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
              open && "rotate-180 text-indigo-500"
            )}
          />
        </button>

        {open && (
          <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40">
            <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={dict.searchAnyLanguage}
                aria-label={dict.searchAnyLanguage}
                className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm dark:text-white dark:placeholder:text-slate-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={dict.clearSearch}
                  className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <ul
              ref={listRef}
              role="listbox"
              aria-label={dict.navExplorer}
              className="max-h-[min(18rem,45dvh)] overflow-y-auto overscroll-contain p-1.5"
            >
              {filteredCountries.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t("noPassportFound", { query })}
                </li>
              ) : (
                filteredCountries.map((country, idx) => {
                  const isSelected = country.iso3 === selectedIso3;
                  const isHighlighted = idx === highlightedIndex;
                  const localizedMatch = query.trim()
                    ? getMatchedLocalizedLabel(country.iso3, query)
                    : null;
                  return (
                    <li key={country.iso3} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => handleSelect(country.iso3)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-sm transition-colors",
                          isHighlighted
                            ? "bg-slate-100 dark:bg-slate-800"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/60",
                          isSelected &&
                            "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="text-lg leading-none" aria-hidden="true">
                            {iso2ToFlagEmoji(country.iso2)}
                          </span>
                          <span className="truncate font-medium">
                            {getCountryName(country.iso3, country.name)}
                          </span>
                          {localizedMatch && (
                            <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {localizedMatch}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">
                            {country.iso3}
                          </span>
                          {isSelected && (
                            <Check className="h-4 w-4 text-indigo-500" />
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="me-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          {dict.quickPick}
        </span>
        {popularCountries.map((country) => {
          const active = country.iso3 === selectedIso3;
          return (
            <button
              key={country.iso3}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => handleSelect(country.iso3)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                active
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-100"
              )}
            >
              <span aria-hidden="true">{iso2ToFlagEmoji(country.iso2)}</span>
              <span>{country.iso3}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
