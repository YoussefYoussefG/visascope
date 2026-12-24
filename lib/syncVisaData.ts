import { getCountryMeta } from "@/lib/countries";
import { createAdminSupabaseClient } from "@/lib/supabase";
import type { CountryRow, VisaCategory } from "@/types/database";

export const PASSPORT_INDEX_CSV_URL =
  "https://raw.githubusercontent.com/ilyankou/passport-index-dataset/master/passport-index-tidy-iso3.csv";

export interface NormalizedVisaRecord {
  passport_iso3: string;
  destination_iso3: string;
  requirement: string;
  category: VisaCategory;
  days: number | null;
  updated_at: string;
}

export interface ParsedPassportDataset {
  countries: CountryRow[];
  requirements: NormalizedVisaRecord[];
  fetchedAt: string;
}

export interface SyncSummary {
  countriesCount: number;
  requirementsCount: number;
  batchesProcessed: number;
  durationMs: number;
  syncedAt: string;
}

/**
 * Normalizes a raw requirement string from the Passport Index tidy CSV into
 * one of the database categories plus optional numeric stay duration.
 */
export function normalizeRequirement(
  rawValue: string,
  passportIso3: string,
  destinationIso3: string
): { requirement: string; category: VisaCategory; days: number | null } {
  const cleaned = rawValue.trim().toLowerCase();

  if (passportIso3 === destinationIso3 || cleaned === "-1") {
    return {
      requirement: "own country",
      category: "own_country",
      days: null,
    };
  }

  // Numeric values (e.g. "90", "30", "180") represent visa-free stay days.
  if (/^\d+$/.test(cleaned)) {
    const parsedDays = Number.parseInt(cleaned, 10);
    return {
      requirement: cleaned,
      category: "visa_free",
      days: Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : null,
    };
  }

  if (cleaned === "visa free") {
    return {
      requirement: "visa free",
      category: "visa_free",
      days: null,
    };
  }

  if (cleaned === "visa on arrival") {
    return {
      requirement: "visa on arrival",
      category: "visa_on_arrival",
      days: null,
    };
  }

  if (cleaned === "e-visa" || cleaned === "eta") {
    return {
      requirement: cleaned,
      category: "e_visa",
      days: null,
    };
  }

  if (cleaned === "no admission" || cleaned === "visa required") {
    return {
      requirement: cleaned,
      category: "visa_required",
      days: null,
    };
  }

  // Fallback for any unexpected label: safely classify as visa_required and preserve raw text.
  return {
    requirement: cleaned || "visa required",
    category: "visa_required",
    days: null,
  };
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }

  fields.push(current);
  return fields;
}

export function parsePassportCsv(
  csvText: string,
  timestamp = new Date().toISOString()
): ParsedPassportDataset {
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error("Passport Index CSV appears empty or malformed.");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const passportIdx = header.indexOf("passport");
  const destinationIdx = header.indexOf("destination");
  const requirementIdx = header.indexOf("requirement");

  if (passportIdx === -1 || destinationIdx === -1 || requirementIdx === -1) {
    throw new Error(
      `Unexpected CSV header: ${lines[0]}. Expected Passport,Destination,Requirement.`
    );
  }

  const countryMap = new Map<string, CountryRow>();
  const requirementMap = new Map<string, NormalizedVisaRecord>();

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    const cols = parseCsvLine(rawLine);
    const passportIso3 = (cols[passportIdx] ?? "").trim().toUpperCase();
    const destinationIso3 = (cols[destinationIdx] ?? "").trim().toUpperCase();
    const rawRequirement = (cols[requirementIdx] ?? "").trim();

    if (!passportIso3 || !destinationIso3) continue;

    if (!countryMap.has(passportIso3)) {
      const meta = getCountryMeta(passportIso3);
      countryMap.set(passportIso3, {
        iso3: meta.iso3,
        iso2: meta.iso2,
        name: meta.name,
        region: meta.region,
      });
    }

    if (!countryMap.has(destinationIso3)) {
      const meta = getCountryMeta(destinationIso3);
      countryMap.set(destinationIso3, {
        iso3: meta.iso3,
        iso2: meta.iso2,
        name: meta.name,
        region: meta.region,
      });
    }

    const normalized = normalizeRequirement(
      rawRequirement,
      passportIso3,
      destinationIso3
    );

    requirementMap.set(`${passportIso3}:${destinationIso3}`, {
      passport_iso3: passportIso3,
      destination_iso3: destinationIso3,
      requirement: normalized.requirement,
      category: normalized.category,
      days: normalized.days,
      updated_at: timestamp,
    });
  }

  const countries = Array.from(countryMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const requirements = Array.from(requirementMap.values());

  return {
    countries,
    requirements,
    fetchedAt: timestamp,
  };
}

export async function fetchAndParsePassportDataset(
  url: string = PASSPORT_INDEX_CSV_URL
): Promise<ParsedPassportDataset> {
  const response = await fetch(url, {
    headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch Passport Index CSV (${response.status} ${response.statusText})`
    );
  }

  const csvText = await response.text();
  return parsePassportCsv(csvText);
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function syncVisaData(options?: {
  onProgress?: (message: string) => void;
}): Promise<SyncSummary> {
  const startedAt = Date.now();
  const log = options?.onProgress ?? (() => {});

  log("Fetching Passport Index dataset from GitHub...");
  const dataset = await fetchAndParsePassportDataset();
  log(
    `Parsed ${dataset.countries.length} countries and ${dataset.requirements.length} visa pairs.`
  );

  const supabase = createAdminSupabaseClient();
  let batchesProcessed = 0;

  // 1. Upsert countries in batches of 500
  const countryBatches = chunkArray(dataset.countries, 500);
  for (let i = 0; i < countryBatches.length; i++) {
    const batch = countryBatches[i];
    const { error } = await supabase
      .from("countries")
      .upsert(batch, { onConflict: "iso3" });

    if (error) {
      throw new Error(
        `Failed to upsert countries batch ${i + 1}/${countryBatches.length}: ${error.message}`
      );
    }
    batchesProcessed++;
    log(`Upserted countries batch ${i + 1}/${countryBatches.length}`);
  }

  // 2. Upsert visa_requirements in batches of 1000
  const requirementBatches = chunkArray(dataset.requirements, 1000);
  for (let i = 0; i < requirementBatches.length; i++) {
    const batch = requirementBatches[i];
    const { error } = await supabase
      .from("visa_requirements")
      .upsert(batch, { onConflict: "passport_iso3,destination_iso3" });

    if (error) {
      throw new Error(
        `Failed to upsert visa_requirements batch ${i + 1}/${requirementBatches.length}: ${error.message}`
      );
    }
    batchesProcessed++;
    if ((i + 1) % 5 === 0 || i + 1 === requirementBatches.length) {
      log(
        `Upserted visa_requirements batch ${i + 1}/${requirementBatches.length}`
      );
    }
  }

  return {
    countriesCount: dataset.countries.length,
    requirementsCount: dataset.requirements.length,
    batchesProcessed,
    durationMs: Date.now() - startedAt,
    syncedAt: dataset.fetchedAt,
  };
}
