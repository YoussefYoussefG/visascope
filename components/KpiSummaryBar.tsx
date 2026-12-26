"use client";

import Link from "next/link";
import { ArrowUpRight, FileCheck2, Globe, Plane, ShieldAlert, Trophy } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { cn, VISA_CATEGORIES } from "@/lib/utils";
import type { PassportRankingRow, PassportSummary, VisaCategory } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;

interface KpiSummaryBarProps {
  ranking: PassportRankingRow;
  totalPassports: number;
  summary: PassportSummary;
  activeCategory: FilterCategory;
  onSelectCategory: (category: FilterCategory) => void;
}

export function KpiSummaryBar({
  ranking,
  totalPassports,
  summary,
  activeCategory,
  onSelectCategory,
}: KpiSummaryBarProps) {
  const { dict, t } = useLocale();
  const total = Math.max(summary.total_destinations, 1);

  const cards: Array<{
    key: Exclude<VisaCategory, "own_country">;
    count: number;
    icon: typeof Plane;
  }> = [
    { key: "visa_free", count: summary.visa_free, icon: Plane },
    { key: "visa_on_arrival", count: summary.visa_on_arrival, icon: Globe },
    { key: "e_visa", count: summary.e_visa, icon: FileCheck2 },
    { key: "visa_required", count: summary.visa_required, icon: ShieldAlert },
  ];

  return (
    <section
      aria-label="Passport summary statistics"
      className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5"
    >
      {/* Global Rank Card */}
      <Link
        href="/ranking"
        className="group relative col-span-2 flex flex-col justify-between overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-600 to-indigo-700 p-3.5 text-white shadow-sm transition-all hover:shadow-md sm:p-4 lg:col-span-1 dark:border-indigo-500/30 dark:from-indigo-600/90 dark:to-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-100">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.globalRank}</span>
          </div>
          <ArrowUpRight className="h-4 w-4 text-indigo-200 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono-tabular text-3xl font-bold tracking-tight">
            #{ranking.rank}
          </span>
          <span className="text-xs font-medium text-indigo-200">
            {t("ofTotal", { total: totalPassports })}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-indigo-100/90">
          <span>{dict.mobilityScore}</span>
          <span className="font-mono-tabular font-semibold text-white">
            {ranking.mobility_score}
          </span>
        </div>
      </Link>

      {/* 4 Category KPI Cards */}
      {cards.map(({ key, count, icon: Icon }) => {
        const meta = VISA_CATEGORIES[key];
        const pct = Math.round((count / total) * 100);
        const isActive = activeCategory === key;

        return (
          <button
            key={key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectCategory(isActive ? "all" : key)}
            className={cn(
              "flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-start shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-sm sm:p-4 dark:border-slate-800 dark:bg-slate-900",
              isActive && meta.cardBorderActive
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span
                  className={cn("h-2.5 w-2.5 rounded-full", meta.dotClass)}
                  aria-hidden="true"
                />
                {dict.categories[key].label}
              </span>
              <Icon className={cn("h-4 w-4", meta.textClass)} aria-hidden="true" />
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-mono-tabular text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                {count}
              </span>
              <span className={cn("font-mono-tabular text-xs font-semibold", meta.textClass)}>
                {pct}%
              </span>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={cn("h-full rounded-full transition-all duration-500", meta.barClass)}
                style={{ width: `${pct}%` }}
              />
            </div>
          </button>
        );
      })}
    </section>
  );
}
