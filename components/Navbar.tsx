"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bookmark,
  Coffee,
  Globe2,
  Languages,
  Moon,
  Sun,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";
import { VisitorCounter } from "@/components/VisitorCounter";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SPONSOR_URL = "https://buymeacoffee.com/focuswithyoussef";

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, dict } = useLocale();
  const { watchlist, hubOpen, openHub } = useAuth();

  const navItems = [
    { href: "/", label: dict.navExplorer, icon: Globe2 },
    { href: "/ranking", label: dict.navRanking, icon: Trophy },
    { href: "/analytics", label: dict.navAnalytics, icon: BarChart3 },
  ];

  return (
    <>
      <a href="#main-content" className="skip-link">
        {dict.skipToMain}
      </a>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2 text-slate-900 dark:text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm shadow-indigo-500/20 transition-transform duration-200 group-hover:scale-105">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="hidden flex-col leading-none md:flex">
                <span className="text-sm font-bold tracking-tight sm:text-base">
                  VisaScope
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {dict.brandTagline}
                </span>
              </div>
            </Link>
            <VisitorCounter />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav
              aria-label="Primary"
              className="flex items-center gap-0.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 sm:gap-1 dark:border-slate-800 dark:bg-slate-900/80"
            >
              {navItems.map(({ href, label, icon: Icon }) => {
                const isActive =
                  href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all sm:px-3 sm:text-sm",
                      isActive
                        ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-white dark:ring-slate-700"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Language Switcher */}
            <div className="relative flex h-9 items-center">
              <Languages
                className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-indigo-500"
                aria-hidden="true"
              />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                aria-label={dict.languageLabel}
                title={dict.languageLabel}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white pe-2.5 ps-8 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <a
              href={SPONSOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              title={dict.sponsorCta}
              aria-label={dict.sponsorCta}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-2.5 text-xs font-bold text-slate-950 shadow-xs shadow-amber-500/25 transition-all hover:bg-amber-500 sm:px-3"
            >
              <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">{dict.supportFull}</span>
              <span className="hidden sm:inline xl:hidden">{dict.supportShort}</span>
            </a>

            <button
              type="button"
              onClick={openHub}
              aria-label={dict.openHubAria}
              aria-expanded={hubOpen}
              aria-controls="travel-hub-dialog"
              className="relative flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Bookmark className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <span className="hidden lg:inline">{dict.hub}</span>
              {watchlist.length > 0 && (
                <span className="font-mono-tabular inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {watchlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? dict.switchToLight : dict.switchToDark
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
