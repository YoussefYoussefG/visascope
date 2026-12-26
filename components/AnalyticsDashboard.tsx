"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Database,
  GitCompare,
  Globe2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { VisitorCounter } from "@/components/VisitorCounter";
import type { AnalyticsData } from "@/lib/analyticsQueries";
import { iso2ToFlagEmoji, matchesCountrySearch } from "@/lib/countries";
import { combineExplorerDatasets } from "@/lib/passportCombiner";
import { cn } from "@/lib/utils";
import type { CountryRow, ExplorerData } from "@/types/database";

interface AnalyticsDashboardProps {
  analytics: AnalyticsData;
  countries: CountryRow[];
}

export function AnalyticsDashboard({
  analytics,
  countries,
}: AnalyticsDashboardProps) {
  const { dict, t, getCountryName, translateRegion, formatDate } = useLocale();
  const { globalStats, regionalStats, opennessRankings, dataQuality } = analytics;

  const [regionMetric, setRegionMetric] = useState<"breakdown" | "mobility">(
    "breakdown"
  );
  const [opennessSearch, setOpennessSearch] = useState("");
  const [opennessRegion, setOpennessRegion] = useState("all");

  // Passport vs Passport Comparator state
  const [isoA, setIsoA] = useState("EGY");
  const [isoB, setIsoB] = useState("USA");
  const [dataA, setDataA] = useState<ExplorerData | null>(null);
  const [dataB, setDataB] = useState<ExplorerData | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPair() {
      setComparing(true);
      try {
        const [resA, resB] = await Promise.all([
          fetch(`/api/visa/${encodeURIComponent(isoA)}`),
          fetch(`/api/visa/${encodeURIComponent(isoB)}`),
        ]);
        if (!active) return;
        if (resA.ok && resB.ok) {
          const [jA, jB] = (await Promise.all([
            resA.json(),
            resB.json(),
          ])) as [ExplorerData, ExplorerData];
          setDataA(jA);
          setDataB(jB);
        }
      } finally {
        if (active) setComparing(false);
      }
    }
    void loadPair();
    return () => {
      active = false;
    };
  }, [isoA, isoB]);

  const comparison = useMemo(() => {
    if (!dataA || !dataB) return null;
    const combined = combineExplorerDatasets([dataA, dataB]);
    const mapA = new Map(dataA.destinations.map((d) => [d.destination_iso3, d]));
    const mapB = new Map(dataB.destinations.map((d) => [d.destination_iso3, d]));

    const easy = (cat: string) => cat === "visa_free" || cat === "visa_on_arrival";
    const uniqueA: string[] = [];
    const uniqueB: string[] = [];

    for (const [iso, dA] of mapA.entries()) {
      const dB = mapB.get(iso);
      if (!dB || dA.category === "own_country" || dB.category === "own_country") continue;
      if (easy(dA.category) && !easy(dB.category)) uniqueA.push(dA.destination_name);
      if (easy(dB.category) && !easy(dA.category)) uniqueB.push(dB.destination_name);
    }

    return {
      combinedScore: combined.summary.mobility_score,
      scoreDiff: dataA.summary.mobility_score - dataB.summary.mobility_score,
      uniqueA: uniqueA.sort(),
      uniqueB: uniqueB.sort(),
    };
  }, [dataA, dataB]);

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const r of opennessRankings) {
      if (r.region) set.add(r.region);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [opennessRankings]);

  const filteredOpenness = useMemo(() => {
    return opennessRankings.filter((row) => {
      if (opennessRegion !== "all" && row.region !== opennessRegion) return false;
      if (!opennessSearch.trim()) return true;
      return matchesCountrySearch(row.destination_iso3, opennessSearch, [
        row.destination_name,
        row.region,
      ]);
    });
  }, [opennessRankings, opennessSearch, opennessRegion]);

  const maxRegionAvg = Math.max(
    ...regionalStats.map((r) => r.avgMobilityScore),
    1
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.analyticsBadge}</span>
              </div>
              <VisitorCounter className="inline-flex lg:hidden" alwaysShowLabel />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {dict.analyticsTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {dict.analyticsSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Database className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
              {dict.sourceLabel}: {analytics.dataSource === "supabase" ? "Supabase" : "Live CSV"}
            </span>
          </div>
        </div>
      </section>

      {/* Global KPI Cards */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict.avgMobilityScore}
          </div>
          <div className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {globalStats.avgMobilityScore}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {dict.medianLabel}: <span className="font-mono-tabular font-semibold">{globalStats.medianMobilityScore}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict.strongestPassport}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xl leading-none" aria-hidden="true">
              {iso2ToFlagEmoji(globalStats.maxMobility.iso2)}
            </span>
            <span className="truncate text-lg font-bold text-slate-900 dark:text-white">
              {getCountryName(globalStats.maxMobility.iso3, globalStats.maxMobility.name)}
            </span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            <span className="font-mono-tabular font-semibold">{globalStats.maxMobility.score}</span> {dict.easyEntryDestinations}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict.mostWelcomingCountry}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xl leading-none" aria-hidden="true">
              {iso2ToFlagEmoji(globalStats.mostWelcoming.iso2)}
            </span>
            <span className="truncate text-lg font-bold text-slate-900 dark:text-white">
              {getCountryName(globalStats.mostWelcoming.iso3, globalStats.mostWelcoming.name)}
            </span>
          </div>
          <div className="mt-1 text-xs text-sky-600 dark:text-sky-400">
            <span className="font-mono-tabular font-semibold">{globalStats.mostWelcoming.score}</span> {dict.passportsWelcomed}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict.datasetCompleteness}
          </div>
          <div className="font-mono-tabular mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {dataQuality.completenessPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular font-semibold">
              {dataQuality.totalPairs.toLocaleString()}
            </span>{" "}
            / {dataQuality.expectedPairs.toLocaleString()} {dict.pairsLabel}
          </div>
        </div>
      </section>

      {/* Regional Mobility Comparison Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {dict.regionalBreakdownTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dict.regionalBreakdownSubtitle}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              aria-pressed={regionMetric === "breakdown"}
              onClick={() => setRegionMetric("breakdown")}
              className={cn(
                "rounded-lg px-3 py-1 font-semibold transition-all",
                regionMetric === "breakdown"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
              )}
            >
              {dict.stackedPct}
            </button>
            <button
              type="button"
              aria-pressed={regionMetric === "mobility"}
              onClick={() => setRegionMetric("mobility")}
              className={cn(
                "rounded-lg px-3 py-1 font-semibold transition-all",
                regionMetric === "mobility"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
              )}
            >
              {dict.avgScore}
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {regionalStats.map((reg) => {
            const total =
              reg.avgVisaFree +
                reg.avgVisaOnArrival +
                reg.avgEVisa +
                reg.avgVisaRequired || 1;
            return (
              <div key={reg.region} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {translateRegion(reg.region)}
                    </span>
                    <span className="text-xs text-slate-400">
                      ({t("passportsCount", { count: reg.countryCount })})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
                      {dict.topLabel}: {iso2ToFlagEmoji(reg.topPassport.iso2)}{" "}
                      <strong>{getCountryName(reg.topPassport.iso3, reg.topPassport.name)}</strong> ({reg.topPassport.score})
                    </span>
                    <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {reg.avgMobilityScore} {dict.avgLabel}
                    </span>
                  </div>
                </div>

                {regionMetric === "breakdown" ? (
                  <div className="flex h-6 w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    <div
                      className="flex h-full items-center justify-center bg-emerald-500 text-[10px] font-semibold text-white transition-all duration-500"
                      style={{ width: `${(reg.avgVisaFree / total) * 100}%` }}
                      title={`${dict.categories.visa_free.label}: ${reg.avgVisaFree}`}
                    >
                      {reg.avgVisaFree >= 22 ? Math.round(reg.avgVisaFree) : ""}
                    </div>
                    <div
                      className="flex h-full items-center justify-center bg-sky-500 text-[10px] font-semibold text-white transition-all duration-500"
                      style={{ width: `${(reg.avgVisaOnArrival / total) * 100}%` }}
                      title={`${dict.categories.visa_on_arrival.label}: ${reg.avgVisaOnArrival}`}
                    >
                      {reg.avgVisaOnArrival >= 18
                        ? Math.round(reg.avgVisaOnArrival)
                        : ""}
                    </div>
                    <div
                      className="flex h-full items-center justify-center bg-amber-500 text-[10px] font-semibold text-white transition-all duration-500"
                      style={{ width: `${(reg.avgEVisa / total) * 100}%` }}
                      title={`${dict.categories.e_visa.label}: ${reg.avgEVisa}`}
                    >
                      {reg.avgEVisa >= 18 ? Math.round(reg.avgEVisa) : ""}
                    </div>
                    <div
                      className="flex h-full items-center justify-center bg-rose-500 text-[10px] font-semibold text-white transition-all duration-500"
                      style={{ width: `${(reg.avgVisaRequired / total) * 100}%` }}
                      title={`${dict.categories.visa_required.label}: ${reg.avgVisaRequired}`}
                    >
                      {reg.avgVisaRequired >= 22
                        ? Math.round(reg.avgVisaRequired)
                        : ""}
                    </div>
                  </div>
                ) : (
                  <div className="h-6 w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    <div
                      className="flex h-full items-center justify-end rounded-lg bg-gradient-to-r from-indigo-500 to-blue-500 pe-2.5 font-mono-tabular text-[11px] font-bold text-white transition-all duration-500"
                      style={{
                        width: `${Math.max(8, (reg.avgMobilityScore / maxRegionAvg) * 100)}%`,
                      }}
                    >
                      {reg.avgMobilityScore}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            {dict.categories.visa_free.label}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            {dict.categories.visa_on_arrival.label}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            {dict.categories.e_visa.shortLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            {dict.categories.visa_required.label}
          </span>
        </div>
      </section>

      {/* Passport vs Passport Comparator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {dict.comparatorTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dict.comparatorSubtitle}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 items-center gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <select
              value={isoA}
              onChange={(e) => setIsoA(e.target.value)}
              aria-label={dict.comparatorTitle}
              className="w-full max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-auto sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {countries.map((c) => (
                <option key={c.iso3} value={c.iso3}>
                  {getCountryName(c.iso3, c.name)} ({c.iso3})
                </option>
              ))}
            </select>
            <span className="text-center text-xs font-bold uppercase text-slate-400">{dict.vsLabel}</span>
            <select
              value={isoB}
              onChange={(e) => setIsoB(e.target.value)}
              aria-label={dict.comparatorTitle}
              className="w-full max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-auto sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {countries.map((c) => (
                <option key={c.iso3} value={c.iso3}>
                  {getCountryName(c.iso3, c.name)} ({c.iso3})
                </option>
              ))}
            </select>
          </div>
        </div>

        {comparing || !dataA || !dataB || !comparison ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {dict.comparingPassports}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Passport A */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden="true">{iso2ToFlagEmoji(dataA.passport.iso2)}</span>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {getCountryName(dataA.passport.iso3, dataA.passport.name)}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {t("rankBadge", { rank: dataA.ranking.rank })}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {dataA.summary.mobility_score}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_free.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-emerald-600">
                    {dataA.summary.visa_free}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_on_arrival.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-sky-600">
                    {dataA.summary.visa_on_arrival}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.e_visa.label}</div>
                  <div className="font-mono-tabular font-bold text-amber-600">
                    {dataA.summary.e_visa}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_required.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-rose-600">
                    {dataA.summary.visa_required}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">
                  +{comparison.uniqueA.length}
                </strong>{" "}
                {t("exclusiveOver", { iso: dataB.passport.iso3 })}
                {comparison.uniqueA.length > 0 &&
                  `: ${comparison.uniqueA.slice(0, 4).join(", ")}${
                    comparison.uniqueA.length > 4 ? "…" : ""
                  }`}
              </p>
            </div>

            {/* Combined Synergy Center Card */}
            <div className="flex flex-col items-center justify-center rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-sky-50 p-5 text-center dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-sky-500/10">
              <div className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {dict.combinedDualPower}
              </div>
              <div className="font-mono-tabular mt-3 text-4xl font-extrabold text-indigo-700 dark:text-indigo-300">
                {comparison.combinedScore}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {dict.easyEntryTogether}
              </div>
              <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                {dict.scoreDifference}:{" "}
                <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                  {comparison.scoreDiff === 0
                    ? dict.tied
                    : `${comparison.scoreDiff > 0 ? dataA.passport.iso3 : dataB.passport.iso3} +${Math.abs(comparison.scoreDiff)}`}
                </strong>
              </div>
              <Link
                href={`/?passport=${isoA}`}
                className="mt-4 inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
              >
                <span>{dict.openOnMap}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Passport B */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden="true">{iso2ToFlagEmoji(dataB.passport.iso2)}</span>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {getCountryName(dataB.passport.iso3, dataB.passport.name)}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {t("rankBadge", { rank: dataB.ranking.rank })}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {dataB.summary.mobility_score}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_free.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-emerald-600">
                    {dataB.summary.visa_free}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_on_arrival.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-sky-600">
                    {dataB.summary.visa_on_arrival}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.e_visa.label}</div>
                  <div className="font-mono-tabular font-bold text-amber-600">
                    {dataB.summary.e_visa}
                  </div>
                </div>
                <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">{dict.categories.visa_required.shortLabel}</div>
                  <div className="font-mono-tabular font-bold text-rose-600">
                    {dataB.summary.visa_required}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">
                  +{comparison.uniqueB.length}
                </strong>{" "}
                {t("exclusiveOver", { iso: dataA.passport.iso3 })}
                {comparison.uniqueB.length > 0 &&
                  `: ${comparison.uniqueB.slice(0, 4).join(", ")}${
                    comparison.uniqueB.length > 4 ? "…" : ""
                  }`}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Data Quality & BigQuery Warehouse Pipeline Monitor */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {dict.dataQualityTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {dict.dataQualitySubtitle}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              dataQuality.bigQueryConfigured
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {dataQuality.bigQueryConfigured
              ? t("bigQueryActive", { dataset: dataQuality.bigQueryDataset ?? "" })
              : dict.bigQueryReady}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] text-slate-500">{dict.matrixCoverage}</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {dataQuality.totalCountries} &times; {dataQuality.totalCountries}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] text-slate-500">{dict.nullRegions}</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {dataQuality.nullRegions}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] text-slate-500">{dict.nullIso2}</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {dataQuality.nullIso2}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] text-slate-500">{dict.lastSynced}</div>
            <div className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">
              {formatDate(dataQuality.lastUpdated)}
            </div>
          </div>
        </div>
      </section>

      {/* Destination Openness Index Table */}
      <section className="deferred-section overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {dict.opennessTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dict.opennessSubtitle}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                enterKeyHint="search"
                aria-label={dict.searchOpennessPlaceholder}
                value={opennessSearch}
                onChange={(e) => setOpennessSearch(e.target.value)}
                placeholder={dict.searchOpennessPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-base focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-52 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {opennessSearch && (
                <button
                  type="button"
                  onClick={() => setOpennessSearch("")}
                  aria-label={dict.clearSearch}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="relative">
              <Globe2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <select
                value={opennessRegion}
                onChange={(e) => setOpennessRegion(e.target.value)}
                aria-label={dict.colRegion}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-base focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-40 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">{dict.allRegions}</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {translateRegion(r)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 md:hidden">
          {filteredOpenness.slice(0, 60).map((row, idx) => (
            <Link
              key={row.destination_iso3}
              href={`/?passport=${row.destination_iso3}`}
              className={cn(
                "flex flex-col gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition-colors active:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-800/30 dark:active:bg-slate-800",
                idx >= 8 && "deferred-card"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-mono-tabular shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">
                    #{row.rank}
                  </span>
                  <span className="text-xl leading-none" aria-hidden="true">
                    {iso2ToFlagEmoji(row.destination_iso2)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {getCountryName(row.destination_iso3, row.destination_name)}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      <span className="font-mono">{row.destination_iso3}</span> &middot;{" "}
                      {translateRegion(row.region)}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular shrink-0 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {row.welcoming_score}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500"
                  style={{
                    width: `${(row.welcoming_score / Math.max(globalStats.totalPassports - 1, 1)) * 100}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                  <div className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                    {row.visa_free_inbound}
                  </div>
                  <div className="truncate text-[9px] text-slate-400">VF</div>
                </div>
                <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                  <div className="font-mono-tabular font-bold text-sky-600 dark:text-sky-400">
                    {row.visa_on_arrival_inbound}
                  </div>
                  <div className="truncate text-[9px] text-slate-400">VOA</div>
                </div>
                <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                  <div className="font-mono-tabular font-bold text-amber-600 dark:text-amber-400">
                    {row.e_visa_inbound}
                  </div>
                  <div className="truncate text-[9px] text-slate-400">e-Visa</div>
                </div>
                <div className="rounded-lg bg-white px-1.5 py-1 dark:bg-slate-900">
                  <div className="font-mono-tabular font-bold text-rose-600 dark:text-rose-400">
                    {row.visa_required_inbound}
                  </div>
                  <div className="truncate text-[9px] text-slate-400">Req</div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={dict.opennessTitle}
          className="hidden overflow-x-auto md:block"
        >
          <table className="w-full min-w-[680px] text-start text-sm">
            <caption className="sr-only">{dict.opennessTitle}</caption>
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-5 py-3">{dict.colRank}</th>
                <th scope="col" className="px-5 py-3">{dict.colDestination}</th>
                <th scope="col" className="px-5 py-3">{dict.colWelcomingScore}</th>
                <th scope="col" className="px-5 py-3 text-end">{dict.colVisaFreeIn}</th>
                <th scope="col" className="px-5 py-3 text-end">{dict.colVoaIn}</th>
                <th scope="col" className="px-5 py-3 text-end">{dict.colEvisaIn}</th>
                <th scope="col" className="px-5 py-3 text-end">{dict.colRequiredIn}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredOpenness.slice(0, 60).map((row) => (
                <tr
                  key={row.destination_iso3}
                  className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="font-mono-tabular px-5 py-3 font-semibold text-slate-600 dark:text-slate-300">
                    #{row.rank}
                  </td>
                  <td className="px-5 py-3">
                    <Link
                      href={`/?passport=${row.destination_iso3}`}
                      className="flex items-center gap-2.5 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <span className="text-xl leading-none" aria-hidden="true">
                        {iso2ToFlagEmoji(row.destination_iso2)}
                      </span>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {getCountryName(row.destination_iso3, row.destination_name)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {row.destination_iso3} &middot; {translateRegion(row.region)}
                        </div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular w-9 font-bold text-slate-900 dark:text-white">
                        {row.welcoming_score}
                      </span>
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500"
                          style={{
                            width: `${(row.welcoming_score / Math.max(globalStats.totalPassports - 1, 1)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="font-mono-tabular px-5 py-3 text-end font-semibold text-emerald-600 dark:text-emerald-400">
                    {row.visa_free_inbound}
                  </td>
                  <td className="font-mono-tabular px-5 py-3 text-end font-semibold text-sky-600 dark:text-sky-400">
                    {row.visa_on_arrival_inbound}
                  </td>
                  <td className="font-mono-tabular px-5 py-3 text-end font-semibold text-amber-600 dark:text-amber-400">
                    {row.e_visa_inbound}
                  </td>
                  <td className="font-mono-tabular px-5 py-3 text-end font-semibold text-rose-600 dark:text-rose-400">
                    {row.visa_required_inbound}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredOpenness.length > 60 && (
          <div className="border-t border-slate-100 px-5 py-2.5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t("showingTop60", { total: filteredOpenness.length })}
          </div>
        )}
      </section>
    </div>
  );
}
