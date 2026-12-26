"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Landmark, Maximize2, Search, X } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { formatAreaKm2 } from "@/lib/countries";
import { US_STATE_CAPITALS, type UsRegion } from "@/lib/usStates";
import { cn } from "@/lib/utils";

type RegionFilter = "All" | UsRegion;

const REGION_FILTERS: readonly RegionFilter[] = [
  "All",
  "South",
  "West",
  "Midwest",
  "Northeast",
];

export function UsStateCapitalsPanel() {
  const { dict, t } = useLocale();
  const [expanded, setExpanded] = useState(true);
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("All");

  const regionLabels: Record<RegionFilter, string> = {
    All: dict.usRegionAll,
    South: dict.usRegionSouth,
    West: dict.usRegionWest,
    Midwest: dict.usRegionMidwest,
    Northeast: dict.usRegionNortheast,
  };

  const filteredStates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return US_STATE_CAPITALS.filter((state) => {
      if (regionFilter !== "All" && state.region !== regionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        state.name.toLowerCase().includes(q) ||
        state.abbr.toLowerCase().includes(q) ||
        state.capital.toLowerCase().includes(q) ||
        state.region.toLowerCase().includes(q)
      );
    });
  }, [search, regionFilter]);

  return (
    <section
      aria-label={dict.usCapitalsTitle}
      className="mt-4 overflow-hidden rounded-xl border border-amber-200/80 bg-amber-50/40 dark:border-amber-500/25 dark:bg-amber-500/5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <Landmark className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>{dict.usCapitalsTitle}</span>
          </span>
          <span className="rounded-full border border-amber-300/80 bg-white px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-slate-900 dark:text-amber-300">
            {dict.us50States}
          </span>
          <span className="rounded-full border border-slate-200 bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
            {dict.usFederalCapital}: <strong className="font-semibold text-slate-900 dark:text-white">Washington, D.C.</strong>
          </span>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <span>{expanded ? dict.collapse : dict.show}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-amber-200/70 p-3.5 dark:border-amber-500/20">
          {/* Search & Region Filter Toolbar */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                enterKeyHint="search"
                aria-label={dict.usSearchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={dict.usSearchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pe-8 ps-8 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:py-1.5 sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={dict.clearSearch}
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {REGION_FILTERS.map((region) => {
                const isActive = regionFilter === region;
                const count =
                  region === "All"
                    ? US_STATE_CAPITALS.length
                    : US_STATE_CAPITALS.filter((s) => s.region === region).length;
                return (
                  <button
                    key={region}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setRegionFilter(region)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      isActive
                        ? "border-amber-400 bg-amber-500 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-amber-500/40"
                    )}
                  >
                    {regionLabels[region]}{" "}
                    <span className="font-mono-tabular opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 50-State Responsive Grid */}
          {filteredStates.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
              {t("usNoMatch", { query: search })}
            </div>
          ) : (
            <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2 lg:grid-cols-4">
              {filteredStates.map((state) => (
                <div
                  key={state.abbr}
                  className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {state.name}
                    </span>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {state.abbr}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
                    <span className="inline-flex min-w-0 items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                      <Landmark
                        className="h-3 w-3 shrink-0 text-amber-500"
                        aria-hidden="true"
                      />
                      <span className="truncate">{state.capital}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                      <Maximize2
                        className="h-2.5 w-2.5 text-indigo-500"
                        aria-hidden="true"
                      />
                      <span>{formatAreaKm2(state.areaKm2)}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
