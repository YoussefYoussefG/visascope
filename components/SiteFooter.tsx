"use client";

import { useLocale } from "@/components/LocaleProvider";
import { VisitorCounter } from "@/components/VisitorCounter";

export function SiteFooter() {
  const { dict } = useLocale();

  return (
    <footer className="border-t border-slate-200/80 bg-white/60 pb-[max(6rem,env(safe-area-inset-bottom))] pt-6 text-xs text-slate-500 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] dark:border-slate-800/80 dark:bg-slate-950/60 dark:text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p>
          {dict.footerTagline} &middot;{" "}
          <a
            href="https://github.com/ilyankou/passport-index-dataset"
            target="_blank"
            rel="noreferrer"
            className="font-medium underline decoration-slate-300 underline-offset-2 hover:text-slate-900 dark:decoration-slate-700 dark:hover:text-slate-200"
          >
            Passport Index Dataset
          </a>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <VisitorCounter className="inline-flex lg:hidden" alwaysShowLabel />
          <a
            href="https://buymeacoffee.com/focuswithyoussef"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/90 px-3 py-1 text-xs font-bold text-slate-950 shadow-xs transition-colors hover:bg-amber-400"
          >
            <span aria-hidden="true">☕</span>
            <span>{dict.sponsorCta}</span>
          </a>
          <p>{dict.footerDisclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
