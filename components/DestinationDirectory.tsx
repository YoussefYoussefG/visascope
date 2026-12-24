"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Globe2, Search, Star, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { iso2ToFlagEmoji, matchesCountrySearch } from "@/lib/countries";
import {
  cn,
  FILTERABLE_CATEGORIES,
  formatRequirementDetail,
  VISA_CATEGORIES,
} from "@/lib/utils";
import type { PassportSummary, VisaCategory, VisaDestinationItem } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;

interface DestinationDirectoryProps {
  destinations: VisaDestinationItem[];
  summary: PassportSummary;
  activeCategory: FilterCategory;
  onSelectCategory: (category: FilterCategory) => void;
  onExplorePassport: (iso3: string) => void;
  grantedBy?: Record<string, string>;
  isCombined?: boolean;
}

export function DestinationDirectory({
  destinations,
  summary,
  activeCategory,
  onSelectCategory,
  onExplorePassport,
  grantedBy,
  isCombined = false,
}: DestinationDirectoryProps) {
  const { watchlist, toggleWatchlist } = useAuth();
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [watchlistOnly, setWatchlistOnly] = useState(false);

  const nonOwnDestinations = useMemo(
    () => destinations.filter((d) => d.category !== "own_country"),
    [destinations]
  );

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const d of nonOwnDestinations) {
      if (d.destination_region) set.add(d.destination_region);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [nonOwnDestinations]);

  const filteredDestinations = useMemo(() => {
    return nonOwnDestinations.filter((d) => {
      if (watchlistOnly && !watchlist.includes(d.destination_iso3)) {
        return false;
      }
      if (activeCategory !== "all" && d.category !== activeCategory) {
        return false;
      }
      if (regionFilter !== "all" && d.destination_region !== regionFilter) {
        return false;
      }
      if (!search.trim()) return true;
      return matchesCountrySearch(d.destination_iso3, search, [
        d.destination_name,
        d.destination_region,
        d.requirement,
      ]);
    });
  }, [nonOwnDestinations, activeCategory, regionFilter, search, watchlistOnly, watchlist]);

  const tabCounts: Record<FilterCategory, number> = {
    all: summary.total_destinations,
    visa_free: summary.visa_free,
    visa_on_arrival: summary.visa_on_arrival,
    e_visa: summary.e_visa,
    visa_required: summary.visa_required,
  };

  return (
    <section
      aria-label="Destination directory"
      className="deferred-section overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header & Tabs */}
      <div className="space-y-4 border-b border-slate-200/80 p-4 sm:p-5 dark:border-slate-800">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Destination Directory
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                {filteredDestinations.length}
              </span>{" "}
              of {summary.total_destinations} destinations
              {isCombined && " (best access across combined passports)"}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search destination (any language)..."
                aria-label="Search destinations"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-56 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear destination search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                aria-label="Filter by region"
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-44 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900"
              >
                <option value="all">All Regions</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs + Watchlist Toggle */}
        <div
          role="tablist"
          aria-label="Filter destinations by visa category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            onClick={() => onSelectCategory("all")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
              activeCategory === "all"
                ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:text-white"
            )}
          >
            <span>All</span>
            <span className="font-mono-tabular rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] dark:bg-slate-900/20">
              {tabCounts.all}
            </span>
          </button>

          {FILTERABLE_CATEGORIES.map((category) => {
            const meta = VISA_CATEGORIES[category];
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                  isActive
                    ? meta.badgeClass
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", meta.dotClass)} />
                <span>{meta.label}</span>
                <span className="font-mono-tabular rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                  {tabCounts[category]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={watchlistOnly}
            onClick={() => setWatchlistOnly((prev) => !prev)}
            className={cn(
              "ml-auto inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
              watchlistOnly
                ? "border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                : "border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
            )}
          >
            <Star
              className={cn(
                "h-3.5 w-3.5",
                watchlistOnly ? "fill-amber-400 text-amber-500" : "text-slate-400"
              )}
            />
            <span>Watchlist</span>
            <span className="font-mono-tabular rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
              {watchlist.length}
            </span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredDestinations.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {watchlistOnly
              ? "Your watchlist has no matching destinations yet."
              : "No destinations match your current filters."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRegionFilter("all");
              setWatchlistOnly(false);
              onSelectCategory("all");
            }}
            className="mt-3 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Visa requirements by destination country
              </caption>
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-5 py-3">Destination</th>
                  <th scope="col" className="px-5 py-3">Region</th>
                  <th scope="col" className="px-5 py-3">Visa Status</th>
                  <th scope="col" className="px-5 py-3">Stay / Details</th>
                  {isCombined && <th scope="col" className="px-5 py-3">Best Via</th>}
                  <th scope="col" className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredDestinations.map((dest) => {
                  const meta = VISA_CATEGORIES[dest.category];
                  const saved = watchlist.includes(dest.destination_iso3);
                  return (
                    <tr
                      key={dest.destination_iso3}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => void toggleWatchlist(dest.destination_iso3)}
                            aria-label={
                              saved
                                ? `Remove ${dest.destination_name} from watchlist`
                                : `Save ${dest.destination_name} to watchlist`
                            }
                            className="rounded-md p-1 text-slate-300 transition-colors hover:bg-amber-50 hover:text-amber-500 dark:text-slate-600 dark:hover:bg-amber-500/10"
                          >
                            <Star
                              className={cn(
                                "h-4 w-4",
                                saved && "fill-amber-400 text-amber-500"
                              )}
                            />
                          </button>
                          <span className="text-xl leading-none" aria-hidden="true">
                            {iso2ToFlagEmoji(dest.destination_iso2)}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {dest.destination_name}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              {dest.destination_iso3}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        {dest.destination_region ?? "Other"}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                            meta.badgeClass
                          )}
                        >
                          <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        {formatRequirementDetail(
                          dest.category,
                          dest.requirement,
                          dest.days
                        )}
                      </td>
                      {isCombined && (
                        <td className="px-5 py-3">
                          <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                            {grantedBy?.[dest.destination_iso3] ?? "—"}
                          </span>
                        </td>
                      )}
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onExplorePassport(dest.destination_iso3)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                        >
                          <span>Explore</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Grid */}
          <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 md:hidden">
            {filteredDestinations.map((dest, idx) => {
              const meta = VISA_CATEGORIES[dest.category];
              const saved = watchlist.includes(dest.destination_iso3);
              return (
                <div
                  key={dest.destination_iso3}
                  className={cn(
                    "flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/30",
                    idx >= 6 && "deferred-card"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {iso2ToFlagEmoji(dest.destination_iso2)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {dest.destination_name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {dest.destination_region ?? "Other"} &middot;{" "}
                          <span className="font-mono">{dest.destination_iso3}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleWatchlist(dest.destination_iso3)}
                      aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
                      className="rounded-md p-1 text-slate-400"
                    >
                      <Star
                        className={cn(
                          "h-4 w-4",
                          saved && "fill-amber-400 text-amber-500"
                        )}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        meta.badgeClass
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
                      {meta.shortLabel}
                    </span>
                    <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                      {isCombined && grantedBy?.[dest.destination_iso3]
                        ? `via ${grantedBy[dest.destination_iso3]} · `
                        : ""}
                      {formatRequirementDetail(
                        dest.category,
                        dest.requirement,
                        dest.days
                      )}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onExplorePassport(dest.destination_iso3)}
                    className="flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                  >
                    <span>Explore Passport</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
