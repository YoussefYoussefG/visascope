"use client";

import { useEffect, useState } from "react";
import { Coffee, X } from "lucide-react";

const SPONSOR_URL = "https://buymeacoffee.com/focuswithyoussef";
const STORAGE_KEY = "visascope_sponsor_popup_dismissed_v1";
const DELAY_MS = 60_000; // 1 minute

export function SponsorPopup() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "1") {
        return;
      }
    } catch {
      // ignore storage access errors
    }

    const timer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem(STORAGE_KEY) === "1") {
          return;
        }
      } catch {
        // ignore storage access errors
      }
      setVisible(true);
    }, DELAY_MS);

    return () => window.clearTimeout(timer);
  }, []);

  function dismissPermanently() {
    setVisible(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore storage access errors
    }
  }

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Support VisaScope"
      className="fixed bottom-5 left-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border border-amber-200/90 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-md transition-all dark:border-amber-500/30 dark:bg-slate-900/95 dark:shadow-black/40"
    >
      <button
        type="button"
        onClick={dismissPermanently}
        aria-label="Close sponsor message"
        className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3 pr-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <Coffee className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Enjoying VisaScope?
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            If this tool helped you plan your travels or explore passports, consider buying me a coffee to support future updates!
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <a
          href={SPONSOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={dismissPermanently}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-amber-600 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950"
        >
          <Coffee className="h-3.5 w-3.5" />
          <span>Buy me a coffee</span>
        </a>
        <button
          type="button"
          onClick={dismissPermanently}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          No thanks
        </button>
      </div>
    </aside>
  );
}
