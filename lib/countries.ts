import worldCountries from "world-countries";
import type { CountryRow } from "@/types/database";

export interface CountryMetadata extends CountryRow {
  numericId: string | null;
}

const CUSTOM_COUNTRY_OVERRIDES: Record<string, CountryMetadata> = {
  XKX: {
    iso3: "XKX",
    iso2: "XK",
    name: "Kosovo",
    region: "Europe",
    numericId: null,
  },
};

// Map geometries in world-atlas/countries-110m.json that lack an ISO numeric `id`
const GEO_NAME_TO_ISO3: Record<string, string> = {
  Kosovo: "XKX",
  "N. Cyprus": "CYP",
  Somaliland: "SOM",
};

const countryByIso3 = new Map<string, CountryMetadata>();
const iso3ByNumericId = new Map<string, string>();

for (const entry of worldCountries) {
  const iso3 = entry.cca3?.toUpperCase();
  if (!iso3) continue;

  const numericId = entry.ccn3 ? String(entry.ccn3).padStart(3, "0") : null;
  const meta: CountryMetadata = {
    iso3,
    iso2: entry.cca2 ? entry.cca2.toUpperCase() : null,
    name: entry.name?.common || iso3,
    region: entry.region || "Other",
    numericId,
  };

  countryByIso3.set(iso3, meta);
  if (numericId) {
    iso3ByNumericId.set(numericId, iso3);
  }
}

for (const [iso3, meta] of Object.entries(CUSTOM_COUNTRY_OVERRIDES)) {
  countryByIso3.set(iso3, meta);
  if (meta.numericId) {
    iso3ByNumericId.set(meta.numericId, iso3);
  }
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
  };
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

export const POPULAR_PASSPORTS = ["EGY", "USA", "SGP", "DEU", "JPN", "GBR", "ARE"] as const;
