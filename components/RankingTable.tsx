"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Clock,
  Database,
  Globe2,
  Search,
  Trophy,
  X,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { VisitorCounter } from "@/components/VisitorCounter";
import { iso2ToFlagEmoji, matchesCountrySearch } from "@/lib/countries";
import { cn } from "@/lib/utils";
import type { PassportRankingRow, DataSourceMode } from "@/types/database";

type SortKey =
  | "rank"
  | "country_name"
  | "mobility_score"
  | "visa_free_count"
  | "visa_on_arrival_count"
  | "e_visa_count"
  | "visa_required_count";

interface RankingTableProps {
  rankings: PassportRankingRow[];
  totalPassports: number;
  lastUpdated: string | null;
  dataSource: DataSourceMode;
}

export function RankingTable({
  rankings,
  totalPassports,
  lastUpdated,
  dataSource,
}: RankingTableProps) {
  const router = useRouter();
  const { dict, t, getCountryName, translateRegion, formatDate } = useLocale();
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rankings) {
      if (r.region) set.add(r.region);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rankings]);

  const topThree = useMemo(() => rankings.slice(0, 3), [rankings]);

  const filteredAndSorted = useMemo(() => {
    const filtered = rankings.filter((r) => {
      if (regionFilter !== "all" && r.region !== regionFilter) return false;
      if (!search.trim()) return true;
      return matchesCountrySearch(r.passport_iso3, search, [
        r.country_name,
        r.region,
      ]);
    });

    return filtered.toSorted((a, b) => {
      let cmp = 0;
      if (sortKey === "country_name") {
        cmp = a.country_name.localeCompare(b.country_name);
      } else {
        cmp = a[sortKey] - b[sortKey];
        if (cmp === 0) {
          cmp = a.country_name.localeCompare(b.country_name);
        }
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rankings, search, regionFilter, sortKey, sortDir]);

  function handleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === "rank" || nextKey === "country_name" ? "asc" : "desc");
    }
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400/70" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-indigo-500" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-indigo-500" />
    );
  }

  function getRankBadgeClass(rank: number) {
    if (rank === 1) {
      return "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40";
    }
    if (rank === 2) {
      return "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-600/40 dark:text-slate-200 dark:border-slate-500/40";
    }
    if (rank === 3) {
      return "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/40";
    }
    return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.liveGlobalIndex}</span>
              </div>
              <VisitorCounter className="inline-flex lg:hidden" alwaysShowLabel />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {dict.rankingTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t("rankingSubtitle", { total: totalPassports })}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 md:self-center dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            <Clock className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {dict.lastUpdated}
              </div>
              <div className="font-medium text-slate-800 dark:text-slate-100">
                {formatDate(lastUpdated)}
              </div>
            </div>
          </div>
        </div>

        {dataSource === "fallback" && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dict.rankingPreviewNotice}</span>
          </div>
        )}
      </section>

      {/* Top 3 Podium Cards */}
      {topThree.length > 0 && (
        <section
          aria-label={dict.rankingTitle}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {topThree.map((entry, idx) => (
            <button
              key={entry.passport_iso3}
              type="button"
              onClick={() => router.push(`/?passport=${entry.passport_iso3}`)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-start shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm sm:p-4 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    "font-mono-tabular inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold",
                    getRankBadgeClass(entry.rank)
                  )}
                >
                  {t("rankBadge", { rank: entry.rank })}
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500" aria-hidden="true" />
              </div>

              <div className="mt-3 flex items-center gap-3">
                <span className="text-3xl leading-none" aria-hidden="true">
                  {iso2ToFlagEmoji(entry.iso2)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold text-slate-900 dark:text-white">
                    {getCountryName(entry.passport_iso3, entry.country_name)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {entry.passport_iso3} &middot; {translateRegion(entry.region)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  {idx === 0 ? dict.leadingMobility : dict.mobilityScore}
                </span>
                <span className="font-mono-tabular font-bold text-indigo-600 dark:text-indigo-400">
                  {t("destinationsCount", { count: entry.mobility_score })}
                </span>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Search & Leaderboard Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800">
          <div className="text-sm text-slate-600 dark:text-slate-400">
            {t("showingPassports", {
              shown: filteredAndSorted.length,
              total: totalPassports,
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                enterKeyHint="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={dict.searchRankingPlaceholder}
                aria-label={dict.searchRankingPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-60 sm:text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={dict.clearSearch}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="relative">
              <Globe2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                aria-label={dict.colRegion}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-44 sm:text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900"
              >
                <option value="all">{dict.allRegions}</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {translateRegion(region)}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative md:hidden">
              <ArrowUpDown className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <select
                value={sortKey}
                onChange={(e) => {
                  const next = e.target.value as SortKey;
                  setSortKey(next);
                  setSortDir(next === "rank" || next === "country_name" ? "asc" : "desc");
                }}
                aria-label={dict.colGlobalRank}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900"
              >
                <option value="rank">{dict.colGlobalRank}</option>
                <option value="mobility_score">{dict.colMobilityScore}</option>
                <option value="visa_free_count">{dict.categories.visa_free.label}</option>
                <option value="country_name">{dict.colCountry}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 md:hidden">
          {filteredAndSorted.length === 0 ? (
            <div className="col-span-full px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t("noPassportsMatch", { query: search })}
            </div>
          ) : (
            filteredAndSorted.map((row, idx) => {
              const total =
                row.visa_free_count +
                  row.visa_on_arrival_count +
                  row.e_visa_count +
                  row.visa_required_count || 1;
              const vfPct = (row.visa_free_count / total) * 100;
              const voaPct = (row.visa_on_arrival_count / total) * 100;
              const evPct = (row.e_visa_count / total) * 100;
              const vrPct = (row.visa_required_count / total) * 100;
              const displayName = getCountryName(
                row.passport_iso3,
                row.country_name
              );

              return (
                <button
                  key={row.passport_iso3}
                  type="button"
                  onClick={() => router.push(`/?passport=${row.passport_iso3}`)}
                  className={cn(
                    "flex flex-col gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-start transition-colors active:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-800/30 dark:active:bg-slate-800",
                    idx >= 8 && "deferred-card"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "font-mono-tabular inline-flex min-w-[2.5rem] shrink-0 items-center justify-center rounded-lg border px-1.5 py-0.5 text-xs font-bold",
                          getRankBadgeClass(row.rank)
                        )}
                      >
                        #{row.rank}
                      </span>
                      <span className="text-xl leading-none" aria-hidden="true">
                        {iso2ToFlagEmoji(row.iso2)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {displayName}
                        </div>
                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{row.passport_iso3}</span>
                          {row.region && (
                            <span> &middot; {translateRegion(row.region)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                      {row.mobility_score}
                    </span>
                  </div>

                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800"
                    aria-hidden="true"
                  >
                    <div className="h-full bg-emerald-500" style={{ width: `${vfPct}%` }} />
                    <div className="h-full bg-sky-500" style={{ width: `${voaPct}%` }} />
                    <div className="h-full bg-amber-500" style={{ width: `${evPct}%` }} />
                    <div className="h-full bg-rose-500" style={{ width: `${vrPct}%` }} />
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                    <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                      <div className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                        {row.visa_free_count}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">VF</div>
                    </div>
                    <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                      <div className="font-mono-tabular font-bold text-sky-600 dark:text-sky-400">
                        {row.visa_on_arrival_count}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">VOA</div>
                    </div>
                    <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                      <div className="font-mono-tabular font-bold text-amber-600 dark:text-amber-400">
                        {row.e_visa_count}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">e-Visa</div>
                    </div>
                    <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                      <div className="font-mono-tabular font-bold text-rose-600 dark:text-rose-400">
                        {row.visa_required_count}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">Req</div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={dict.rankingTitle}
          className="hidden overflow-x-auto md:block"
        >
          <table className="w-full min-w-[760px] text-start text-sm">
            <caption className="sr-only">{dict.rankingTitle}</caption>
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
              <tr>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "rank"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("rank")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>{dict.colGlobalRank}</span>
                    {renderSortIcon("rank")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "country_name"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("country_name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>{dict.colCountry}</span>
                    {renderSortIcon("country_name")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "mobility_score"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("mobility_score")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>{dict.colMobilityScore}</span>
                    {renderSortIcon("mobility_score")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "visa_free_count"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 text-end sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("visa_free_count")}
                    className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    <span>{dict.categories.visa_free.label}</span>
                    {renderSortIcon("visa_free_count")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "visa_on_arrival_count"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 text-end sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("visa_on_arrival_count")}
                    className="inline-flex items-center gap-1 hover:text-sky-600 dark:hover:text-sky-400"
                  >
                    <span>{dict.categories.visa_on_arrival.label}</span>
                    {renderSortIcon("visa_on_arrival_count")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "e_visa_count"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 text-end sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("e_visa_count")}
                    className="inline-flex items-center gap-1 hover:text-amber-600 dark:hover:text-amber-400"
                  >
                    <span>{dict.categories.e_visa.label}</span>
                    {renderSortIcon("e_visa_count")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortKey === "visa_required_count"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 text-end sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("visa_required_count")}
                    className="inline-flex items-center gap-1 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <span>{dict.categories.visa_required.label}</span>
                    {renderSortIcon("visa_required_count")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    {t("noPassportsMatch", { query: search })}
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row) => {
                  const total =
                    row.visa_free_count +
                      row.visa_on_arrival_count +
                      row.e_visa_count +
                      row.visa_required_count || 1;
                  const vfPct = (row.visa_free_count / total) * 100;
                  const voaPct = (row.visa_on_arrival_count / total) * 100;
                  const evPct = (row.e_visa_count / total) * 100;
                  const vrPct = (row.visa_required_count / total) * 100;
                  const displayName = getCountryName(
                    row.passport_iso3,
                    row.country_name
                  );

                  return (
                    <tr
                      key={row.passport_iso3}
                      tabIndex={0}
                      role="link"
                      aria-label={t("clickToExplore", { country: displayName })}
                      onClick={() =>
                        router.push(`/?passport=${row.passport_iso3}`)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          router.push(`/?passport=${row.passport_iso3}`);
                        }
                      }}
                      className="group cursor-pointer transition-colors hover:bg-indigo-50/50 focus:bg-indigo-50/60 focus-visible:outline-2 focus-visible:outline-indigo-500 focus-visible:-outline-offset-2 dark:hover:bg-slate-800/60 dark:focus:bg-slate-800/80"
                    >
                      <td className="px-4 py-3 sm:px-5">
                        <span
                          className={cn(
                            "font-mono-tabular inline-flex min-w-[2.75rem] items-center justify-center rounded-lg border px-2 py-0.5 text-xs font-bold",
                            getRankBadgeClass(row.rank)
                          )}
                        >
                          #{row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl leading-none" aria-hidden="true">
                            {iso2ToFlagEmoji(row.iso2)}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                              <span>{displayName}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                            </div>
                            <div className="text-[11px] text-slate-400">
                              <span className="font-mono">{row.passport_iso3}</span>
                              {row.region && (
                                <span> &middot; {translateRegion(row.region)}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-5">
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular w-9 font-bold text-slate-900 dark:text-white">
                            {row.mobility_score}
                          </span>
                          <div
                            className="flex h-2 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                            title={`${dict.categories.visa_free.label}: ${row.visa_free_count}, ${dict.categories.visa_on_arrival.label}: ${row.visa_on_arrival_count}, ${dict.categories.e_visa.label}: ${row.e_visa_count}, ${dict.categories.visa_required.label}: ${row.visa_required_count}`}
                          >
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${vfPct}%` }}
                            />
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${voaPct}%` }}
                            />
                            <div
                              className="h-full bg-amber-500"
                              style={{ width: `${evPct}%` }}
                            />
                            <div
                              className="h-full bg-rose-500"
                              style={{ width: `${vrPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-end font-semibold text-emerald-600 sm:px-5 dark:text-emerald-400">
                        {row.visa_free_count}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-end font-semibold text-sky-600 sm:px-5 dark:text-sky-400">
                        {row.visa_on_arrival_count}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-end font-semibold text-amber-600 sm:px-5 dark:text-amber-400">
                        {row.e_visa_count}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-end font-semibold text-rose-600 sm:px-5 dark:text-rose-400">
                        {row.visa_required_count}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
