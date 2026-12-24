"use client";

import { useEffect, useState } from "react";
import { Coffee, X } from "lucide-react";

const SPONSOR_URL = "https://buymeacoffee.com/focuswithyoussef";
const DISMISS_KEY = "visascope_sponsor_popup_dismissed_v2";
const SESSION_START_KEY = "visascope_session_start_v1";
const DELAY_MS = 45_000; // 45 seconds cumulative session time

export function SponsorPopup() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // ignore storage errors
    }

    // Track cumulative session start time so navigating or refreshing
    // never resets the countdown back to zero.
    let sessionStart = Date.now();
    try {
      const stored = window.sessionStorage.getItem(SESSION_START_KEY);
      if (stored && !Number.isNaN(Number(stored))) {
        sessionStart = Number(stored);
      } else {
        window.sessionStorage.setItem(SESSION_START_KEY, String(sessionStart));
      }
    } catch {
      // ignore storage errors
    }

    const elapsed = Date.now() - sessionStart;
    const remaining = Math.max(0, DELAY_MS - elapsed);

    const timer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem(DISMISS_KEY) === "1") {
          return;
        }
      } catch {
        // ignore storage errors
      }
      setVisible(true);
    }, remaining);

    return () => window.clearTimeout(timer);
  }, []);

  function dismissPermanently() {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Support VisaScope on Buy Me a Coffee"
      className="fixed bottom-5 left-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border-2 border-amber-400/90 bg-white/95 p-4 shadow-2xl shadow-amber-500/15 backdrop-blur-md transition-all dark:border-amber-400/60 dark:bg-slate-900/95 dark:shadow-black/50"
    >
      <button
        type="button"
        onClick={dismissPermanently}
        aria-label="Close support message"
        className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3 pr-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-xs">
          <Coffee className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Like my work?
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            VisaScope is built and maintained independently for free. If it helped you explore visas or plan a trip, you can support me on Buy Me a Coffee!
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <a
          href={SPONSOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={dismissPermanently}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xs shadow-amber-500/20 transition-colors hover:bg-amber-500"
        >
          <Coffee className="h-3.5 w-3.5 shrink-0" />
          <span>Support me on Buy Me a Coffee</span>
        </a>
        <button
          type="button"
          onClick={dismissPermanently}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Close
        </button>
      </div>
    </aside>
  );
}
