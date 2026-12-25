"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { cn } from "@/lib/utils";

const SESSION_KEY = "visascope_visit_counted_v1";

// Module-level promise prevents React StrictMode double-counting and avoids
// extra requests while navigating across pages in the same session.
let inFlightCountPromise: Promise<number | null> | null = null;

function fetchOrIncrementVisitors(): Promise<number | null> {
  if (inFlightCountPromise) return inFlightCountPromise;

  let alreadyCounted = false;
  try {
    alreadyCounted = window.sessionStorage.getItem(SESSION_KEY) === "1";
    if (!alreadyCounted) {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    }
  } catch {
    // ignore sessionStorage errors
  }

  inFlightCountPromise = fetch("/api/visitors", {
    method: alreadyCounted ? "GET" : "POST",
    cache: "no-store",
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as { count?: number };
      return typeof data.count === "number" ? data.count : null;
    })
    .catch(() => null);

  return inFlightCountPromise;
}

interface VisitorCounterProps {
  className?: string;
  alwaysShowLabel?: boolean;
}

export function VisitorCounter({
  className,
  alwaysShowLabel = false,
}: VisitorCounterProps = {}) {
  const { bcp47, dict, t } = useLocale();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void fetchOrIncrementVisitors().then((value) => {
      if (active && value !== null) {
        setCount(value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (count === null) return null;

  const formatted = new Intl.NumberFormat(bcp47).format(count);
  const label = t("totalVisitors", { count: formatted });

  return (
    <div
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
        className
      )}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="font-mono-tabular">{formatted}</span>
      <span className={alwaysShowLabel ? "inline" : "hidden xl:inline"}>
        {dict.visits}
      </span>
    </div>
  );
}
