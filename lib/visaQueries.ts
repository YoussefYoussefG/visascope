import {
  fetchAndParsePassportDataset,
  type ParsedPassportDataset,
} from "@/lib/syncVisaData";
import {
  createPublicSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import type {
  CountryRow,
  ExplorerData,
  PassportRankingRow,
  PassportSummary,
  RankingsData,
  VisaDestinationItem,
} from "@/types/database";

// In-memory cache for CSV fallback mode (when Supabase env vars are not yet configured).
const FALLBACK_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

interface FallbackDatasetCache {
  dataset: ParsedPassportDataset;
  countriesByIso3: Map<string, CountryRow>;
  rankings: PassportRankingRow[];
  rankingsByIso3: Map<string, PassportRankingRow>;
  requirementsByPassport: Map<string, VisaDestinationItem[]>;
  expiresAt: number;
}

let cachedFallback: FallbackDatasetCache | null = null;
let inflightFallback: Promise<FallbackDatasetCache> | null = null;

function computeRankingsFromDataset(
  countries: CountryRow[],
  requirementsByPassport: Map<string, VisaDestinationItem[]>,
  fetchedAt: string
): PassportRankingRow[] {
  const rows: Array<Omit<PassportRankingRow, "rank">> = countries.map(
    (country) => {
      const list = requirementsByPassport.get(country.iso3) ?? [];
      let visaFree = 0;
      let visaOnArrival = 0;
      let eVisa = 0;
      let visaRequired = 0;

      for (const item of list) {
        if (item.category === "visa_free") visaFree++;
        else if (item.category === "visa_on_arrival") visaOnArrival++;
        else if (item.category === "e_visa") eVisa++;
        else if (item.category === "visa_required") visaRequired++;
      }

      return {
        passport_iso3: country.iso3,
        iso2: country.iso2,
        country_name: country.name,
        region: country.region,
        visa_free_count: visaFree,
        visa_on_arrival_count: visaOnArrival,
        e_visa_count: eVisa,
        visa_required_count: visaRequired,
        mobility_score: visaFree + visaOnArrival,
        last_updated: fetchedAt,
      };
    }
  );

  rows.sort((a, b) => {
    if (b.mobility_score !== a.mobility_score) {
      return b.mobility_score - a.mobility_score;
    }
    if (b.visa_free_count !== a.visa_free_count) {
      return b.visa_free_count - a.visa_free_count;
    }
    return a.country_name.localeCompare(b.country_name);
  });

  // Match SQL: DENSE_RANK() OVER (ORDER BY (visa_free + visa_on_arrival) DESC, visa_free DESC)
  let currentRank = 0;
  let prevMobility: number | null = null;
  let prevVisaFree: number | null = null;

  return rows.map((row) => {
    if (
      row.mobility_score !== prevMobility ||
      row.visa_free_count !== prevVisaFree
    ) {
      currentRank++;
      prevMobility = row.mobility_score;
      prevVisaFree = row.visa_free_count;
    }
    return {
      rank: currentRank,
      ...row,
    };
  });
}

async function getFallbackCache(): Promise<FallbackDatasetCache> {
  if (cachedFallback && Date.now() < cachedFallback.expiresAt) {
    return cachedFallback;
  }

  if (inflightFallback) {
    return inflightFallback;
  }

  inflightFallback = (async () => {
    const dataset = await fetchAndParsePassportDataset();
    const countriesByIso3 = new Map<string, CountryRow>();
    for (const c of dataset.countries) {
      countriesByIso3.set(c.iso3, c);
    }

    const requirementsByPassport = new Map<string, VisaDestinationItem[]>();
    for (const req of dataset.requirements) {
      const dest = countriesByIso3.get(req.destination_iso3);
      const item: VisaDestinationItem = {
        destination_iso3: req.destination_iso3,
        destination_iso2: dest?.iso2 ?? null,
        destination_name: dest?.name ?? req.destination_iso3,
        destination_region: dest?.region ?? "Other",
        requirement: req.requirement,
        category: req.category,
        days: req.days,
        updated_at: req.updated_at,
      };
      const existing = requirementsByPassport.get(req.passport_iso3);
      if (existing) {
        existing.push(item);
      } else {
        requirementsByPassport.set(req.passport_iso3, [item]);
      }
    }

    for (const list of requirementsByPassport.values()) {
      list.sort((a, b) => a.destination_name.localeCompare(b.destination_name));
    }

    const rankings = computeRankingsFromDataset(
      dataset.countries,
      requirementsByPassport,
      dataset.fetchedAt
    );
    const rankingsByIso3 = new Map<string, PassportRankingRow>();
    for (const r of rankings) {
      rankingsByIso3.set(r.passport_iso3, r);
    }

    const cache: FallbackDatasetCache = {
      dataset,
      countriesByIso3,
      rankings,
      rankingsByIso3,
      requirementsByPassport,
      expiresAt: Date.now() + FALLBACK_CACHE_TTL_MS,
    };
    cachedFallback = cache;
    return cache;
  })();

  try {
    return await inflightFallback;
  } finally {
    inflightFallback = null;
  }
}

function buildSummary(destinations: VisaDestinationItem[]): PassportSummary {
  let visaFree = 0;
  let visaOnArrival = 0;
  let eVisa = 0;
  let visaRequired = 0;

  for (const d of destinations) {
    if (d.category === "visa_free") visaFree++;
    else if (d.category === "visa_on_arrival") visaOnArrival++;
    else if (d.category === "e_visa") eVisa++;
    else if (d.category === "visa_required") visaRequired++;
  }

  return {
    visa_free: visaFree,
    visa_on_arrival: visaOnArrival,
    e_visa: eVisa,
    visa_required: visaRequired,
    total_destinations: visaFree + visaOnArrival + eVisa + visaRequired,
    mobility_score: visaFree + visaOnArrival,
  };
}

export async function getCountries(): Promise<CountryRow[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from("countries")
        .select("iso3, iso2, name, region")
        .order("name", { ascending: true });

      if (!error && data && data.length > 0) {
        return data;
      }
      if (error) {
        console.warn("[visaQueries] Supabase countries query failed, using fallback:", error.message);
      }
    } catch (err) {
      console.warn("[visaQueries] Supabase countries error, using fallback:", err);
    }
  }

  const cache = await getFallbackCache();
  return cache.dataset.countries;
}

export async function getLivePassportRankings(): Promise<RankingsData> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from("live_passport_rankings")
        .select(
          "rank, passport_iso3, iso2, country_name, region, visa_free_count, visa_on_arrival_count, e_visa_count, visa_required_count, mobility_score, last_updated"
        )
        .order("rank", { ascending: true })
        .order("country_name", { ascending: true });

      if (!error && data && data.length > 0) {
        let latest: string | null = null;
        for (const row of data) {
          if (row.last_updated && (!latest || row.last_updated > latest)) {
            latest = row.last_updated;
          }
        }
        return {
          rankings: data,
          totalPassports: data.length,
          lastUpdated: latest,
          dataSource: "supabase",
        };
      }
      if (error) {
        console.warn("[visaQueries] Supabase rankings query failed, using fallback:", error.message);
      }
    } catch (err) {
      console.warn("[visaQueries] Supabase rankings error, using fallback:", err);
    }
  }

  const cache = await getFallbackCache();
  return {
    rankings: cache.rankings,
    totalPassports: cache.rankings.length,
    lastUpdated: cache.dataset.fetchedAt,
    dataSource: "fallback",
  };
}

export async function getExplorerData(
  passportIso3: string
): Promise<ExplorerData | null> {
  const code = passportIso3.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) {
    return null;
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      const [countryRes, requirementsRes, countriesRes, rankingRes, totalRes] =
        await Promise.all([
          supabase
            .from("countries")
            .select("iso3, iso2, name, region")
            .eq("iso3", code)
            .maybeSingle(),
          supabase
            .from("visa_requirements")
            .select("destination_iso3, requirement, category, days, updated_at")
            .eq("passport_iso3", code),
          supabase.from("countries").select("iso3, iso2, name, region"),
          supabase
            .from("live_passport_rankings")
            .select(
              "rank, passport_iso3, iso2, country_name, region, visa_free_count, visa_on_arrival_count, e_visa_count, visa_required_count, mobility_score, last_updated"
            )
            .eq("passport_iso3", code)
            .maybeSingle(),
          supabase
            .from("countries")
            .select("iso3", { count: "exact", head: true }),
        ]);

      if (
        !countryRes.error &&
        !requirementsRes.error &&
        !countriesRes.error &&
        !rankingRes.error &&
        countryRes.data &&
        requirementsRes.data &&
        requirementsRes.data.length > 0 &&
        countriesRes.data &&
        rankingRes.data
      ) {
        const destMap = new Map<string, CountryRow>();
        for (const c of countriesRes.data) {
          destMap.set(c.iso3, c);
        }

        let lastUpdated: string | null = rankingRes.data.last_updated;
        const destinations: VisaDestinationItem[] = requirementsRes.data
          .map((req) => {
            const dest = destMap.get(req.destination_iso3);
            if (req.updated_at && (!lastUpdated || req.updated_at > lastUpdated)) {
              lastUpdated = req.updated_at;
            }
            return {
              destination_iso3: req.destination_iso3,
              destination_iso2: dest?.iso2 ?? null,
              destination_name: dest?.name ?? req.destination_iso3,
              destination_region: dest?.region ?? "Other",
              requirement: req.requirement,
              category: req.category,
              days: req.days,
              updated_at: req.updated_at,
            };
          })
          .sort((a, b) => a.destination_name.localeCompare(b.destination_name));

        return {
          passport: countryRes.data,
          ranking: rankingRes.data,
          totalPassports: totalRes.count ?? countriesRes.data.length,
          summary: buildSummary(destinations),
          destinations,
          lastUpdated,
          dataSource: "supabase",
        };
      }
    } catch (err) {
      console.warn("[visaQueries] Supabase explorer error, using fallback:", err);
    }
  }

  const cache = await getFallbackCache();
  const passport = cache.countriesByIso3.get(code);
  const ranking = cache.rankingsByIso3.get(code);
  const destinations = cache.requirementsByPassport.get(code);

  if (!passport || !ranking || !destinations) {
    return null;
  }

  return {
    passport,
    ranking,
    totalPassports: cache.rankings.length,
    summary: buildSummary(destinations),
    destinations,
    lastUpdated: cache.dataset.fetchedAt,
    dataSource: "fallback",
  };
}
