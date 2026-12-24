"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getLocalizedCountryName } from "@/lib/countries";
import {
  detectBrowserLocale,
  formatLocalizedRequirement,
  formatLocalizedTimestamp,
  getLocaleOption,
  interpolate,
  isLocale,
  LOCALE_STORAGE_KEY,
  translateRegionName,
  TRANSLATIONS,
  type Locale,
  type TranslationDict,
} from "@/lib/i18n";
import type { VisaCategory } from "@/types/database";

interface LocaleContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  bcp47: string;
  setLocale: (next: Locale) => void;
  dict: TranslationDict;
  t: (
    key: keyof {
      [K in keyof TranslationDict as TranslationDict[K] extends string ? K : never]: TranslationDict[K];
    },
    vars?: Record<string, string | number>
  ) => string;
  getCountryName: (iso3: string, fallbackName?: string) => string;
  translateRegion: (region: string | null | undefined) => string;
  formatRequirement: (
    category: VisaCategory,
    requirement: string,
    days: number | null
  ) => string;
  formatDate: (isoString: string | null) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function applyDocumentLocale(next: Locale) {
  const option = getLocaleOption(next);
  document.documentElement.lang = option.bcp47;
  document.documentElement.dir = option.dir;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  // Always start on "en" during SSR + initial hydration to avoid mismatches
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    let initial: Locale = "en";
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(stored)) {
        initial = stored;
      } else {
        initial = detectBrowserLocale();
      }
    } catch {
      initial = detectBrowserLocale();
    }
    setLocaleState(initial);
    applyDocumentLocale(initial);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === LOCALE_STORAGE_KEY && isLocale(event.newValue)) {
        setLocaleState(event.newValue);
        applyDocumentLocale(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyDocumentLocale(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const value = useMemo<LocaleContextValue>(() => {
    const option = getLocaleOption(locale);
    const dict = TRANSLATIONS[locale];
    return {
      locale,
      dir: option.dir,
      bcp47: option.bcp47,
      setLocale,
      dict,
      t: (key, vars) => interpolate(dict[key] as string, vars),
      getCountryName: (iso3, fallbackName) =>
        getLocalizedCountryName(iso3, locale, fallbackName),
      translateRegion: (region) => translateRegionName(region, locale),
      formatRequirement: (category, requirement, days) =>
        formatLocalizedRequirement(category, requirement, days, locale),
      formatDate: (isoString) => formatLocalizedTimestamp(isoString, locale),
    };
  }, [locale, setLocale]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside <LocaleProvider />");
  }
  return ctx;
}
