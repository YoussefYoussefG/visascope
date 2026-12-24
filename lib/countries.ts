import worldCountries from "world-countries";
import { getLocaleOption, type Locale } from "@/lib/i18n";
import type { CountryRow } from "@/types/database";

export interface CountryMetadata extends CountryRow {
  numericId: string | null;
  /** GeoJSON coordinate order: [longitude, latitude] */
  coordinates: [number, number] | null;
  areaKm2: number | null;
  areaRank: number | null;
  subregion: string | null;
  capital: string | null;
}

interface RawNamePair {
  common?: string;
  official?: string;
}

interface RawWorldCountry {
  cca3?: string;
  cca2?: string;
  ccn3?: string;
  name?: {
    common?: string;
    official?: string;
    native?: Record<string, RawNamePair>;
  };
  region?: string;
  subregion?: string;
  altSpellings?: string[];
  translations?: Record<string, RawNamePair>;
  latlng?: [number, number];
  area?: number;
  capital?: string[];
}

interface CountrySearchEntry {
  rawTerms: string[];
  normalizedTerms: string[];
  englishNormalized: string;
}

const CUSTOM_COUNTRY_OVERRIDES: Record<string, CountryMetadata> = {
  XKX: {
    iso3: "XKX",
    iso2: "XK",
    name: "Kosovo",
    region: "Europe",
    numericId: null,
    coordinates: [20.903, 42.6026],
    areaKm2: 10908,
    areaRank: null,
    subregion: "Southeast Europe",
    capital: "Pristina",
  },
};

// Map geometries in world-atlas/countries-110m.json that lack an ISO numeric `id`
const GEO_NAME_TO_ISO3: Record<string, string> = {
  Kosovo: "XKX",
  "N. Cyprus": "CYP",
  Somaliland: "SOM",
};

// Colloquial, native, and alternate spellings across Arabic & major world languages
const EXTRA_MULTILINGUAL_ALIASES: Record<string, string[]> = {
  EGY: ["مصر", "ام الدنيا", "Misr", "Masr", "Egypte"],
  USA: ["أمريكا", "امريكا", "الولايات المتحدة الامريكية", "America", "US", "USA"],
  GBR: ["بريطانيا", "إنجلترا", "انجلترا", "المملكة المتحدة", "UK", "Britain", "England"],
  ARE: ["الإمارات", "الامارات", "UAE", "Emirates", "دبي"],
  SAU: ["السعودية", "السعوديه", "المملكة العربية السعودية", "KSA", "Saudi"],
  DEU: ["ألمانيا", "المانيا", "Deutschland", "Allemagne"],
  FRA: ["فرنسا", "France"],
  ITA: ["إيطاليا", "ايطاليا", "Italia"],
  ESP: ["إسبانيا", "اسبانيا", "España"],
  TUR: ["تركيا", "Turkey", "Türkiye"],
  NLD: ["هولندا", "Holland", "Netherlands"],
  KOR: ["كوريا", "كوريا الجنوبية", "South Korea", "한국"],
  PRK: ["كوريا الشمالية", "North Korea"],
  JPN: ["اليابان", "日本", "Nippon", "Nihon"],
  CHN: ["الصين", "中国"],
  RUS: ["روسيا", "Россия"],
  GRC: ["اليونان", "Ελλάδα"],
  CHE: ["سويسرا", "Schweiz", "Suisse"],
  AUT: ["النمسا", "Österreich"],
  CZE: ["التشيك", "Czech Republic"],
  PSE: ["فلسطين", "Palestine"],
  XKX: ["كوسوفو", "Kosovo", "Kosova"],
  MAR: ["المغرب"],
  DZA: ["الجزائر"],
  TUN: ["تونس"],
  LBY: ["ليبيا"],
  SDN: ["السودان"],
  JOR: ["الأردن", "الاردن"],
  LBN: ["لبنان"],
  SYR: ["سوريا"],
  IRQ: ["العراق"],
  KWT: ["الكويت"],
  QAT: ["قطر"],
  BHR: ["البحرين"],
  OMN: ["عمان", "سلطنة عمان"],
  YEM: ["اليمن"],
};

/**
 * Normalizes text across Latin diacritics, Turkish dotted/dotless i,
 * and Arabic orthographic variants (tashkeel, alef, taa marbuta, yaa, hamza).
 */
export function normalizeSearchText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ");
}

function buildSearchEntry(
  iso3: string,
  meta: CountryMetadata,
  extraRawTerms: string[],
  subregion?: string
): CountrySearchEntry {
  const rawSet = new Set<string>();
  const normSet = new Set<string>();

  const pushTerm = (term?: string | null) => {
    if (!term) return;
    const trimmed = term.trim();
    if (!trimmed) return;
    rawSet.add(trimmed);
    const norm = normalizeSearchText(trimmed);
    if (norm) normSet.add(norm);
  };

  pushTerm(meta.name);
  for (const t of extraRawTerms) pushTerm(t);
  for (const t of EXTRA_MULTILINGUAL_ALIASES[iso3] ?? []) pushTerm(t);

  // Add codes & geographic tags to normalized matching only
  for (const codeOrTag of [iso3, meta.iso2, meta.region, subregion]) {
    if (!codeOrTag) continue;
    const norm = normalizeSearchText(codeOrTag);
    if (norm) normSet.add(norm);
  }

  return {
    rawTerms: Array.from(rawSet),
    normalizedTerms: Array.from(normSet),
    englishNormalized: normalizeSearchText(meta.name),
  };
}

const countryByIso3 = new Map<string, CountryMetadata>();
const iso3ByNumericId = new Map<string, string>();
const searchIndexByIso3 = new Map<string, CountrySearchEntry>();

for (const entry of worldCountries as unknown as RawWorldCountry[]) {
  const iso3 = entry.cca3?.toUpperCase();
  if (!iso3) continue;

  const numericId = entry.ccn3 ? String(entry.ccn3).padStart(3, "0") : null;
  const coordinates: [number, number] | null =
    Array.isArray(entry.latlng) && entry.latlng.length === 2
      ? [entry.latlng[1], entry.latlng[0]]
      : null;
  const meta: CountryMetadata = {
    iso3,
    iso2: entry.cca2 ? entry.cca2.toUpperCase() : null,
    name: entry.name?.common || iso3,
    region: entry.region || "Other",
    numericId,
    coordinates,
    areaKm2: typeof entry.area === "number" && entry.area > 0 ? entry.area : null,
    areaRank: null,
    subregion: entry.subregion || null,
    capital:
      Array.isArray(entry.capital) && entry.capital[0] ? entry.capital[0] : null,
  };

  countryByIso3.set(iso3, meta);
  if (numericId) {
    iso3ByNumericId.set(numericId, iso3);
  }

  const rawTerms: string[] = [];
  if (entry.name?.official) rawTerms.push(entry.name.official);
  if (entry.name?.native) {
    for (const pair of Object.values(entry.name.native)) {
      if (pair?.common) rawTerms.push(pair.common);
      if (pair?.official) rawTerms.push(pair.official);
    }
  }
  if (entry.translations) {
    for (const pair of Object.values(entry.translations)) {
      if (pair?.common) rawTerms.push(pair.common);
      if (pair?.official) rawTerms.push(pair.official);
    }
  }
  if (entry.altSpellings) {
    for (const spelling of entry.altSpellings) {
      if (spelling) rawTerms.push(spelling);
    }
  }
  // Enrich search index with localized names in our 5 supported languages (incl. Hindi)
  if (meta.iso2) {
    for (const langTag of ["hi", "zh-Hans", "ar", "es"] as const) {
      try {
        const dn = new Intl.DisplayNames([langTag], { type: "region" });
        const localized = dn.of(meta.iso2);
        if (localized && localized !== meta.iso2) rawTerms.push(localized);
      } catch {
        // ignore environments missing Intl.DisplayNames for a locale
      }
    }
  }

  searchIndexByIso3.set(
    iso3,
    buildSearchEntry(iso3, meta, rawTerms, entry.subregion)
  );
}

for (const [iso3, meta] of Object.entries(CUSTOM_COUNTRY_OVERRIDES)) {
  countryByIso3.set(iso3, meta);
  if (meta.numericId) {
    iso3ByNumericId.set(meta.numericId, iso3);
  }
  searchIndexByIso3.set(
    iso3,
    buildSearchEntry(iso3, meta, ["Kosovo", "Kosova", "Republika e Kosovës"], "Southeast Europe")
  );
}

// Compute 1-based global area rank (excluding duplicate UNK when XKX override exists)
const rankedByArea = Array.from(countryByIso3.values())
  .filter(
    (entry) =>
      entry.areaKm2 !== null &&
      !(entry.iso3 === "UNK" && countryByIso3.has("XKX"))
  )
  .toSorted((a, b) => (b.areaKm2 ?? 0) - (a.areaKm2 ?? 0));

rankedByArea.forEach((entry, index) => {
  entry.areaRank = index + 1;
});

if (countryByIso3.has("UNK") && countryByIso3.has("XKX")) {
  const unk = countryByIso3.get("UNK");
  const xkx = countryByIso3.get("XKX");
  if (unk && xkx) {
    unk.areaRank = xkx.areaRank;
  }
}

const SPECIAL_COUNTRY_NAMES: Record<string, Record<Locale, string>> = {
  XKX: {
    en: "Kosovo",
    zh: "科索沃",
    hi: "कोसोवो",
    es: "Kosovo",
    ar: "كوسوفو",
  },
  ATA: {
    en: "Antarctica",
    zh: "南极洲",
    hi: "अंटार्कटिका",
    es: "Antártida",
    ar: "القارة القطبية الجنوبية",
  },
};

const displayNamesCache = new Map<Locale, Intl.DisplayNames | null>();

function getRegionDisplayNames(locale: Locale): Intl.DisplayNames | null {
  if (displayNamesCache.has(locale)) {
    return displayNamesCache.get(locale) ?? null;
  }
  try {
    const bcp47 = getLocaleOption(locale).bcp47;
    const dn = new Intl.DisplayNames([bcp47], { type: "region" });
    displayNamesCache.set(locale, dn);
    return dn;
  } catch {
    displayNamesCache.set(locale, null);
    return null;
  }
}

export function getLocalizedCountryName(
  iso3: string,
  locale: Locale,
  fallbackName?: string
): string {
  const code = iso3.toUpperCase();
  if (SPECIAL_COUNTRY_NAMES[code]) {
    return SPECIAL_COUNTRY_NAMES[code][locale];
  }
  const meta = countryByIso3.get(code);
  if (locale === "en") {
    return meta?.name ?? fallbackName ?? code;
  }
  if (meta?.iso2) {
    const dn = getRegionDisplayNames(locale);
    if (dn) {
      try {
        const localized = dn.of(meta.iso2);
        if (localized && localized !== meta.iso2) {
          return localized;
        }
      } catch {
        // fallback below
      }
    }
  }
  return meta?.name ?? fallbackName ?? code;
}

export function getCountryMeta(iso3: string): CountryMetadata {
  const code = iso3.toUpperCase();
  const found = countryByIso3.get(code);
  if (found) return found;
  return {
    iso3: code,
    iso2: null,
    name: code,
    region: "Other",
    numericId: null,
    coordinates: null,
    areaKm2: null,
    areaRank: null,
    subregion: null,
    capital: null,
  };
}

const EARTH_LAND_AREA_KM2 = 148_940_000;

export function formatAreaKm2(areaKm2: number | null | undefined): string {
  if (typeof areaKm2 !== "number" || !Number.isFinite(areaKm2) || areaKm2 <= 0) {
    return "N/A";
  }
  if (areaKm2 < 10) {
    return `${areaKm2.toLocaleString("en-US", { maximumFractionDigits: 2 })} km²`;
  }
  return `${Math.round(areaKm2).toLocaleString("en-US")} km²`;
}

export function formatAreaSqMi(areaKm2: number | null | undefined): string {
  if (typeof areaKm2 !== "number" || !Number.isFinite(areaKm2) || areaKm2 <= 0) {
    return "N/A";
  }
  const sqMi = areaKm2 * 0.386102;
  if (sqMi < 10) {
    return `${sqMi.toLocaleString("en-US", { maximumFractionDigits: 2 })} mi²`;
  }
  return `${Math.round(sqMi).toLocaleString("en-US")} mi²`;
}

export function formatLandSharePct(areaKm2: number | null | undefined): string {
  if (typeof areaKm2 !== "number" || !Number.isFinite(areaKm2) || areaKm2 <= 0) {
    return "—";
  }
  const pct = (areaKm2 / EARTH_LAND_AREA_KM2) * 100;
  if (pct < 0.01) return "<0.01%";
  if (pct < 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

export function getCountryCoordinates(iso3: string): [number, number] | null {
  return countryByIso3.get(iso3.toUpperCase())?.coordinates ?? null;
}

export function numericIdToIso3(
  numericId?: string | number | null,
  geoName?: string | null
): string | null {
  if (numericId !== undefined && numericId !== null && String(numericId).trim() !== "") {
    const padded = String(numericId).trim().padStart(3, "0");
    const mapped = iso3ByNumericId.get(padded);
    if (mapped) return mapped;
  }

  if (geoName && GEO_NAME_TO_ISO3[geoName]) {
    return GEO_NAME_TO_ISO3[geoName];
  }

  return null;
}

export function iso2ToFlagEmoji(iso2?: string | null): string {
  if (!iso2 || iso2.length !== 2) return "🏳️";
  const upper = iso2.toUpperCase();
  const codePoints = [...upper].map((char) => 127397 + char.charCodeAt(0));
  if (codePoints.some((cp) => cp < 127462 || cp > 127487)) return "🏳️";
  return String.fromCodePoint(...codePoints);
}

/**
 * Matches a country by English name, ISO codes, region, native names,
 * 23-language world-countries translations, and Arabic/international aliases.
 */
export function matchesCountrySearch(
  iso3: string,
  query: string,
  extraText?: Array<string | null | undefined>
): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;

  const code = iso3.toUpperCase();
  if (normalizeSearchText(code).includes(q)) return true;

  if (extraText) {
    for (const field of extraText) {
      if (field && normalizeSearchText(field).includes(q)) {
        return true;
      }
    }
  }

  const entry = searchIndexByIso3.get(code);
  if (!entry) return false;
  return entry.normalizedTerms.some((term) => term.includes(q));
}

/**
 * When a query matched a country via a non-English/localized name rather than
 * its English display name or ISO code, returns that localized label for display.
 */
export function getMatchedLocalizedLabel(
  iso3: string,
  query: string
): string | null {
  const q = normalizeSearchText(query);
  if (!q) return null;

  const code = iso3.toUpperCase();
  const meta = countryByIso3.get(code);
  const entry = searchIndexByIso3.get(code);
  if (!meta || !entry) return null;

  if (
    entry.englishNormalized.includes(q) ||
    normalizeSearchText(code).includes(q) ||
    (meta.iso2 && normalizeSearchText(meta.iso2).includes(q))
  ) {
    return null;
  }

  for (const rawTerm of entry.rawTerms) {
    if (normalizeSearchText(rawTerm).includes(q)) {
      return rawTerm;
    }
  }
  return null;
}

const NON_LATIN_REGEX = /[^\u0000-\u024F]/;

/**
 * Detects a country mentioned inside natural-language text in any supported language.
 * Prefers longer matches to avoid short false positives.
 */
export function findCountryIso3InText(text: string): string | null {
  const normalizedText = normalizeSearchText(text);
  if (!normalizedText) return null;

  let bestIso3: string | null = null;
  let bestLen = 0;

  for (const [iso3, entry] of searchIndexByIso3.entries()) {
    for (const rawTerm of entry.rawTerms) {
      const normTerm = normalizeSearchText(rawTerm);
      if (!normTerm) continue;
      const isNonLatin = NON_LATIN_REGEX.test(normTerm);
      const minLen = isNonLatin ? 2 : 4;
      if (normTerm.length < minLen) continue;

      if (normalizedText.includes(normTerm) && normTerm.length > bestLen) {
        bestIso3 = iso3;
        bestLen = normTerm.length;
      }
    }
  }

  return bestIso3 === "UNK" ? "XKX" : bestIso3;
}

export const POPULAR_PASSPORTS = ["EGY", "USA", "SGP", "DEU", "JPN", "GBR", "ARE"] as const;
