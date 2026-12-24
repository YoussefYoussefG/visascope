"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Clock, Database, Loader2 } from "lucide-react";
import { DestinationDirectory } from "@/components/DestinationDirectory";
import { KpiSummaryBar } from "@/components/KpiSummaryBar";
import { PassportCombobox } from "@/components/PassportCombobox";
import { WorldMap } from "@/components/WorldMap";
import { iso2ToFlagEmoji } from "@/lib/countries";
import { formatTimestamp } from "@/lib/utils";
import type { CountryRow, ExplorerData, VisaCategory } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;

interface ExplorerClientProps {
  countries: CountryRow[];
  initialData: ExplorerData;
}

export function ExplorerClient({ countries, initialData }: ExplorerClientProps) {
  const [data, setData] = useState<ExplorerData>(initialData);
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
        setActiveCategory("all");

        // Keep URL synchronized without triggering a full page reload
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

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero / Passport Picker Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <span aria-hidden="true">{iso2ToFlagEmoji(data.passport.iso2)}</span>
                {data.passport.name} Passport
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Updated {formatTimestamp(data.lastUpdated)}
              </span>
              {loading && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading…
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Global Visa Requirements Explorer
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Select any passport to instantly visualize visa-free access, visas on arrival, e-Visas, and embassy requirements across{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {data.summary.total_destinations}
              </span>{" "}
              destinations worldwide.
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

        {data.dataSource === "fallback" && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <Database className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>Preview mode:</strong> Supabase environment variables are not configured yet, so live data is served directly from the Passport Index GitHub CSV. See <code className="rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-900/50">README.md</code> to connect Supabase.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* KPI Summary Bar */}
      <KpiSummaryBar
        ranking={data.ranking}
        totalPassports={data.totalPassports}
        summary={data.summary}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Interactive World Map */}
      <WorldMap
        passportIso3={data.passport.iso3}
        destinations={data.destinations}
        activeCategory={activeCategory}
        onSelectCountry={handleSelectPassport}
      />

      {/* Searchable & Filterable Destination Directory */}
      <DestinationDirectory
        destinations={data.destinations}
        summary={data.summary}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onExplorePassport={(iso3) => {
          void handleSelectPassport(iso3);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}
