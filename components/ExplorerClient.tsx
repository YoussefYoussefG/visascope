"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Clock,
  Compass,
  Database,
  Globe2,
  Landmark,
  Layers,
  Loader2,
  Maximize2,
  Plus,
  X,
} from "lucide-react";
import { AiVisaAdvisor } from "@/components/AiVisaAdvisor";
import { useAuth } from "@/components/AuthProvider";
import { DestinationDirectory } from "@/components/DestinationDirectory";
import { KpiSummaryBar } from "@/components/KpiSummaryBar";
import { useLocale } from "@/components/LocaleProvider";
import { PassportCombobox } from "@/components/PassportCombobox";
import { UsStateCapitalsPanel } from "@/components/UsStateCapitalsPanel";
import { VisitorCounter } from "@/components/VisitorCounter";
import { WorldMap } from "@/components/WorldMap";
import {
  formatAreaKm2,
  formatAreaSqMi,
  formatLandSharePct,
  getCountryMeta,
  iso2ToFlagEmoji,
} from "@/lib/countries";
import { combineExplorerDatasets } from "@/lib/passportCombiner";
import type { CountryRow, ExplorerData, VisaCategory } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;

interface ExplorerClientProps {
  countries: CountryRow[];
  initialData: ExplorerData;
}

export function ExplorerClient({ countries, initialData }: ExplorerClientProps) {
  const { watchlist, savedPassports, addSavedPassport, removeSavedPassport } =
    useAuth();
  const { dict, t, getCountryName, translateRegion, formatDate } = useLocale();

  const [data, setData] = useState<ExplorerData>(initialData);
  const [secondaryDatasets, setSecondaryDatasets] = useState<ExplorerData[]>([]);
  const [combiningCode, setCombiningCode] = useState("");
  const [combiningLoading, setCombiningLoading] = useState(false);

  const [activeCategory, setActiveCategory] = useState<FilterCategory>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleSelectPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.toUpperCase();
      if (code === data.passport.iso3 && !error) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/visa/${encodeURIComponent(code)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(payload.error || `Failed to load passport ${code}`);
        }
        const nextData = (await res.json()) as ExplorerData;
        setData(nextData);
        setSecondaryDatasets((prev) =>
          prev.filter((d) => d.passport.iso3 !== nextData.passport.iso3)
        );
        setActiveCategory("all");

        const url = new URL(window.location.href);
        url.searchParams.set("passport", code);
        window.history.replaceState({}, "", url.toString());
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load visa data."
        );
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [data.passport.iso3, error]
  );

  const handleAddCombinedPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!code || code === data.passport.iso3) return;
      if (secondaryDatasets.some((d) => d.passport.iso3 === code)) return;
      if (secondaryDatasets.length >= 2) return;

      setCombiningLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/visa/${encodeURIComponent(code)}`);
        if (!res.ok) throw new Error(`Failed to load passport ${code}`);
        const extra = (await res.json()) as ExplorerData;
        setSecondaryDatasets((prev) => [...prev, extra]);
        setCombiningCode("");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not combine passport."
        );
      } finally {
        setCombiningLoading(false);
      }
    },
    [data.passport.iso3, secondaryDatasets]
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isCombined = secondaryDatasets.length > 0;
  const combinedView = useMemo(() => {
    if (!isCombined) return null;
    return combineExplorerDatasets([data, ...secondaryDatasets]);
  }, [isCombined, data, secondaryDatasets]);

  const activeData = combinedView ?? data;
  const selectedMeta = useMemo(
    () => getCountryMeta(data.passport.iso3),
    [data.passport.iso3]
  );
  const isPrimarySaved = savedPassports.includes(data.passport.iso3);
  const combinedLabels = isCombined
    ? [data.passport.iso3, ...secondaryDatasets.map((d) => d.passport.iso3)]
    : [data.passport.iso3];

  const selectedCountryLabel = getCountryName(data.passport.iso3, data.passport.name);

  return (
    <div className="space-y-6">
      {/* Hero / Passport Picker Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <span aria-hidden="true">
                  {iso2ToFlagEmoji(data.passport.iso2)}
                </span>
                {t("passportBadge", { country: selectedCountryLabel })}
              </span>

              <button
                type="button"
                aria-pressed={isPrimarySaved}
                onClick={() =>
                  void (isPrimarySaved
                    ? removeSavedPassport(data.passport.iso3)
                    : addSavedPassport(data.passport.iso3))
                }
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-indigo-300"
              >
                <Bookmark
                  className={
                    isPrimarySaved
                      ? "h-3 w-3 fill-indigo-500 text-indigo-500"
                      : "h-3 w-3"
                  }
                />
                {isPrimarySaved ? dict.saved : dict.save}
              </button>

              <VisitorCounter className="inline-flex lg:hidden" alwaysShowLabel />

              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.updated} {formatDate(data.lastUpdated)}
              </span>

              {(loading || combiningLoading) && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  {dict.loading}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {dict.explorerTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t("explorerSubtitle", { count: activeData.summary.total_destinations })}
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            <PassportCombobox
              countries={countries}
              selectedIso3={data.passport.iso3}
              onSelect={handleSelectPassport}
              disabled={loading}
            />
          </div>
        </div>

        {/* Selected Country Area & Geography Profile */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3.5 sm:grid-cols-4 dark:border-slate-800">
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Maximize2 className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
              <span>{dict.totalArea}</span>
            </div>
            <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {formatAreaKm2(selectedMeta.areaKm2)}
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
              {formatAreaSqMi(selectedMeta.areaKm2)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Landmark className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>{dict.capital}</span>
            </div>
            <div className="mt-0.5 truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {selectedMeta.capital ?? dict.unavailable}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {selectedMeta.iso3 === "USA" ? (
                dict.federalCapitalHint
              ) : (
                <span className="font-mono">
                  ISO: {selectedMeta.iso3}
                  {selectedMeta.iso2 ? ` · ${selectedMeta.iso2}` : ""}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Globe2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>{dict.globalSizeRank}</span>
            </div>
            <div className="font-mono-tabular mt-0.5 text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {selectedMeta.areaRank
                ? t("largestRank", { rank: selectedMeta.areaRank })
                : dict.unavailable}
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
              {t("ofWorldLand", { pct: formatLandSharePct(selectedMeta.areaKm2) })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Compass className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
              <span>{dict.geographicArea}</span>
            </div>
            <div className="mt-0.5 truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {translateRegion(selectedMeta.subregion ?? selectedMeta.region)}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {selectedMeta.subregion &&
              selectedMeta.region &&
              selectedMeta.subregion !== selectedMeta.region
                ? translateRegion(selectedMeta.region)
                : dict.worldRegion}
            </div>
          </div>
        </div>

        {/* All 50 U.S. State Capitals when United States is selected */}
        {data.passport.iso3 === "USA" && <UsStateCapitalsPanel />}

        {/* Dual / Multi-Passport Combiner Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Layers className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            {dict.dualPassportMode}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            {iso2ToFlagEmoji(data.passport.iso2)} {data.passport.iso3}
          </span>

          {secondaryDatasets.map((extra) => (
            <span
              key={extra.passport.iso3}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              {iso2ToFlagEmoji(extra.passport.iso2)} {extra.passport.iso3}
              <button
                type="button"
                aria-label={`${dict.remove} ${getCountryName(extra.passport.iso3, extra.passport.name)}`}
                onClick={() =>
                  setSecondaryDatasets((prev) =>
                    prev.filter((d) => d.passport.iso3 !== extra.passport.iso3)
                  )
                }
                className="ms-0.5 rounded-full hover:bg-emerald-200/70 dark:hover:bg-emerald-500/30"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}

          {secondaryDatasets.length < 2 && (
            <div className="inline-flex items-center gap-1">
              <select
                value={combiningCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setCombiningCode(val);
                  if (val) void handleAddCombinedPassport(val);
                }}
                disabled={combiningLoading}
                aria-label={dict.addSecondPassport}
                className="max-w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-base font-medium text-slate-700 focus:border-indigo-500 focus:outline-none sm:py-1 sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="">{dict.addSecondPassport}</option>
                {countries
                  .filter(
                    (c) =>
                      c.iso3 !== data.passport.iso3 &&
                      !secondaryDatasets.some((d) => d.passport.iso3 === c.iso3)
                  )
                  .map((c) => (
                    <option key={c.iso3} value={c.iso3}>
                      {getCountryName(c.iso3, c.name)} ({c.iso3})
                    </option>
                  ))}
              </select>
              {combiningLoading && (
                <Plus className="h-3.5 w-3.5 animate-pulse text-indigo-500" aria-hidden="true" />
              )}
            </div>
          )}

          {combinedView && (
            <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-white">
              {t("unlockedVs", {
                count: combinedView.unlockedCount,
                iso: data.passport.iso3,
              })}
            </span>
          )}
        </div>

        {data.dataSource === "fallback" && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dict.previewModeNotice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* KPI Summary Bar */}
      <KpiSummaryBar
        ranking={activeData.ranking}
        totalPassports={activeData.totalPassports}
        summary={activeData.summary}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Interactive World Map */}
      <WorldMap
        passportIso3={data.passport.iso3}
        destinations={activeData.destinations}
        activeCategory={activeCategory}
        onSelectCountry={handleSelectPassport}
        grantedBy={combinedView?.grantedBy}
      />

      {/* Searchable & Filterable Destination Directory */}
      <DestinationDirectory
        destinations={activeData.destinations}
        summary={activeData.summary}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onExplorePassport={(iso3) => {
          void handleSelectPassport(iso3);
          const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;
          window.scrollTo({
            top: 0,
            behavior: reduceMotion ? "auto" : "smooth",
          });
        }}
        grantedBy={combinedView?.grantedBy}
        isCombined={isCombined}
      />

      {/* Floating AI Visa & Trip Advisor */}
      <AiVisaAdvisor
        explorerData={activeData}
        watchlist={watchlist}
        combinedLabels={combinedLabels}
      />
    </div>
  );
}
