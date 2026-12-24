import { isBigQueryConfigured } from "@/lib/bigquerySync";
import { createPublicSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { fetchAndParsePassportDataset } from "@/lib/syncVisaData";
import type {
  CountryRow,
  DataSourceMode,
  PassportRankingRow,
  VisaCategory,
} from "@/types/database";

export interface RegionalStat {
  region: string;
  countryCount: number;
  avgMobilityScore: number;
  avgVisaFree: number;
  avgVisaOnArrival: number;
  avgEVisa: number;
  avgVisaRequired: number;
  topPassport: { iso3: string; iso2: string | null; name: string; score: number };
  lowestPassport: { iso3: string; iso2: string | null; name: string; score: number };
}

export interface DestinationOpennessRow {
  rank: number;
  destination_iso3: string;
  destination_iso2: string | null;
  destination_name: string;
  region: string;
  welcoming_score: number;
  visa_free_inbound: number;
  visa_on_arrival_inbound: number;
  e_visa_inbound: number;
  visa_required_inbound: number;
}

export interface DataQualityMetrics {
  totalCountries: number;
  totalPairs: number;
  expectedPairs: number;
  completenessPct: number;
  nullRegions: number;
  nullIso2: number;
  categoryCounts: Record<Exclude<VisaCategory, "own_country">, number>;
  lastUpdated: string | null;
  bigQueryConfigured: boolean;
  bigQueryDataset: string;
}

export interface AnalyticsData {
  globalStats: {
    avgMobilityScore: number;
    medianMobilityScore: number;
    maxMobility: { iso3: string; iso2: string | null; name: string; score: number };
    mostWelcoming: { iso3: string; iso2: string | null; name: string; score: number };
    totalPassports: number;
  };
  regionalStats: RegionalStat[];
  opennessRankings: DestinationOpennessRow[];
  dataQuality: DataQualityMetrics;
  dataSource: DataSourceMode;
}

function computeAnalyticsFromRows(params: {
  countries: CountryRow[];
  rankings: PassportRankingRow[];
  requirements: Array<{
    destination_iso3: string;
    category: VisaCategory;
    updated_at: string;
  }>;
  dataSource: DataSourceMode;
}): AnalyticsData {
  const { countries, rankings, requirements, dataSource } = params;
  const countryByIso = new Map(countries.map((c) => [c.iso3, c]));

  // Global Mobility Stats
  const sortedScores = rankings.map((r) => r.mobility_score).sort((a, b) => a - b);
  const avgMobilityScore =
    sortedScores.length > 0
      ? Number(
          (
            sortedScores.reduce((acc, s) => acc + s, 0) / sortedScores.length
          ).toFixed(1)
        )
      : 0;
  const mid = Math.floor(sortedScores.length / 2);
  const medianMobilityScore =
    sortedScores.length === 0
      ? 0
      : sortedScores.length % 2 === 0
        ? Number(((sortedScores[mid - 1] + sortedScores[mid]) / 2).toFixed(1))
        : sortedScores[mid];

  const topPassportRow = rankings[0];

  // Regional Aggregation
  const byRegion = new Map<string, PassportRankingRow[]>();
  for (const r of rankings) {
    const reg = r.region || "Other";
    const arr = byRegion.get(reg);
    if (arr) arr.push(r);
    else byRegion.set(reg, [r]);
  }

  const regionalStats: RegionalStat[] = Array.from(byRegion.entries())
    .map(([region, rows]) => {
      const n = rows.length || 1;
      const sum = rows.reduce(
        (acc, r) => ({
          mob: acc.mob + r.mobility_score,
          vf: acc.vf + r.visa_free_count,
          voa: acc.voa + r.visa_on_arrival_count,
          ev: acc.ev + r.e_visa_count,
          vr: acc.vr + r.visa_required_count,
        }),
        { mob: 0, vf: 0, voa: 0, ev: 0, vr: 0 }
      );
      const sorted = [...rows].sort((a, b) => b.mobility_score - a.mobility_score);
      const top = sorted[0];
      const low = sorted[sorted.length - 1];

      return {
        region,
        countryCount: rows.length,
        avgMobilityScore: Number((sum.mob / n).toFixed(1)),
        avgVisaFree: Number((sum.vf / n).toFixed(1)),
        avgVisaOnArrival: Number((sum.voa / n).toFixed(1)),
        avgEVisa: Number((sum.ev / n).toFixed(1)),
        avgVisaRequired: Number((sum.vr / n).toFixed(1)),
        topPassport: {
          iso3: top.passport_iso3,
          iso2: top.iso2,
          name: top.country_name,
          score: top.mobility_score,
        },
        lowestPassport: {
          iso3: low.passport_iso3,
          iso2: low.iso2,
          name: low.country_name,
          score: low.mobility_score,
        },
      };
    })
    .sort((a, b) => b.avgMobilityScore - a.avgMobilityScore);

  // Inbound Destination Openness & Global Category Counts
  const inboundMap = new Map<
    string,
    { vf: number; voa: number; ev: number; vr: number }
  >();
  const categoryCounts: Record<Exclude<VisaCategory, "own_country">, number> = {
    visa_free: 0,
    visa_on_arrival: 0,
    e_visa: 0,
    visa_required: 0,
  };
  let lastUpdated: string | null = null;

  for (const req of requirements) {
    if (req.updated_at && (!lastUpdated || req.updated_at > lastUpdated)) {
      lastUpdated = req.updated_at;
    }
    if (req.category === "own_country") continue;

    categoryCounts[req.category]++;
    let bucket = inboundMap.get(req.destination_iso3);
    if (!bucket) {
      bucket = { vf: 0, voa: 0, ev: 0, vr: 0 };
      inboundMap.set(req.destination_iso3, bucket);
    }
    if (req.category === "visa_free") bucket.vf++;
    else if (req.category === "visa_on_arrival") bucket.voa++;
    else if (req.category === "e_visa") bucket.ev++;
    else if (req.category === "visa_required") bucket.vr++;
  }

  const rawOpenness = countries.map((c) => {
    const b = inboundMap.get(c.iso3) ?? { vf: 0, voa: 0, ev: 0, vr: 0 };
    return {
      destination_iso3: c.iso3,
      destination_iso2: c.iso2,
      destination_name: c.name,
      region: c.region || "Other",
      welcoming_score: b.vf + b.voa,
      visa_free_inbound: b.vf,
      visa_on_arrival_inbound: b.voa,
      e_visa_inbound: b.ev,
      visa_required_inbound: b.vr,
    };
  });

  rawOpenness.sort((a, b) => {
    if (b.welcoming_score !== a.welcoming_score) {
      return b.welcoming_score - a.welcoming_score;
    }
    if (b.visa_free_inbound !== a.visa_free_inbound) {
      return b.visa_free_inbound - a.visa_free_inbound;
    }
    return a.destination_name.localeCompare(b.destination_name);
  });

  let openRank = 0;
  let prevScore: number | null = null;
  let prevVf: number | null = null;
  const opennessRankings: DestinationOpennessRow[] = rawOpenness.map((row) => {
    if (row.welcoming_score !== prevScore || row.visa_free_inbound !== prevVf) {
      openRank++;
      prevScore = row.welcoming_score;
      prevVf = row.visa_free_inbound;
    }
    return { rank: openRank, ...row };
  });

  const mostWelcomingRow = opennessRankings[0];
  const expectedPairs = countries.length * countries.length;
  const completenessPct =
    expectedPairs > 0
      ? Number(
          Math.min(100, (requirements.length / expectedPairs) * 100).toFixed(2)
        )
      : 0;

  // Ensure countries lookup used if needed
  const nullRegions = countries.filter((c) => !c.region).length;
  const nullIso2 = countries.filter((c) => !c.iso2).length;
  void countryByIso;

  return {
    globalStats: {
      avgMobilityScore,
      medianMobilityScore,
      maxMobility: topPassportRow
        ? {
            iso3: topPassportRow.passport_iso3,
            iso2: topPassportRow.iso2,
            name: topPassportRow.country_name,
            score: topPassportRow.mobility_score,
          }
        : { iso3: "—", iso2: null, name: "Unavailable", score: 0 },
      mostWelcoming: mostWelcomingRow
        ? {
            iso3: mostWelcomingRow.destination_iso3,
            iso2: mostWelcomingRow.destination_iso2,
            name: mostWelcomingRow.destination_name,
            score: mostWelcomingRow.welcoming_score,
          }
        : { iso3: "—", iso2: null, name: "Unavailable", score: 0 },
      totalPassports: rankings.length,
    },
    regionalStats,
    opennessRankings,
    dataQuality: {
      totalCountries: countries.length,
      totalPairs: requirements.length,
      expectedPairs,
      completenessPct,
      nullRegions,
      nullIso2,
      categoryCounts,
      lastUpdated,
      bigQueryConfigured: isBigQueryConfigured(),
      bigQueryDataset: process.env.BIGQUERY_DATASET || "visascope_analytics",
    },
    dataSource,
  };
}

export async function getAnalyticsData(): Promise<AnalyticsData> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      const [countriesRes, rankingsRes] = await Promise.all([
        supabase
          .from("countries")
          .select("iso3, iso2, name, region")
          .order("name", { ascending: true }),
        supabase
          .from("live_passport_rankings")
          .select(
            "rank, passport_iso3, iso2, country_name, region, visa_free_count, visa_on_arrival_count, e_visa_count, visa_required_count, mobility_score, last_updated"
          )
          .order("rank", { ascending: true })
          .order("country_name", { ascending: true }),
      ]);

      if (
        !countriesRes.error &&
        !rankingsRes.error &&
        countriesRes.data &&
        rankingsRes.data &&
        rankingsRes.data.length > 0
      ) {
        // PostgREST defaults to 1,000 rows per request — paginate cleanly in 5,000-row chunks
        const allReqs: Array<{
          destination_iso3: string;
          category: VisaCategory;
          updated_at: string;
        }> = [];
        const pageSize = 1000;
        // Fetch pages in parallel batches (total ~40 pages for 39,601 rows)
        const countRes = await supabase
          .from("visa_requirements")
          .select("id", { count: "exact", head: true });
        const totalCount = countRes.count ?? 0;

        if (totalCount > 0) {
          const offsets: number[] = [];
          for (let offset = 0; offset < totalCount; offset += pageSize) {
            offsets.push(offset);
          }

          const batchSize = 8;
          for (let i = 0; i < offsets.length; i += batchSize) {
            const slice = offsets.slice(i, i + batchSize);
            const pages = await Promise.all(
              slice.map((from) =>
                supabase
                  .from("visa_requirements")
                  .select("destination_iso3, category, updated_at")
                  .range(from, from + pageSize - 1)
              )
            );
            for (const page of pages) {
              if (page.error) throw page.error;
              if (page.data) {
                for (const row of page.data) {
                  allReqs.push(row);
                }
              }
            }
          }

          return computeAnalyticsFromRows({
            countries: countriesRes.data,
            rankings: rankingsRes.data,
            requirements: allReqs,
            dataSource: "supabase",
          });
        }
      }
    } catch (err) {
      console.warn("[analyticsQueries] Supabase analytics failed, using CSV fallback:", err);
    }
  }

  // Fallback to CSV dataset
  const dataset = await fetchAndParsePassportDataset();
  const byPassport = new Map<
    string,
    { vf: number; voa: number; ev: number; vr: number }
  >();
  for (const r of dataset.requirements) {
    let b = byPassport.get(r.passport_iso3);
    if (!b) {
      b = { vf: 0, voa: 0, ev: 0, vr: 0 };
      byPassport.set(r.passport_iso3, b);
    }
    if (r.category === "visa_free") b.vf++;
    else if (r.category === "visa_on_arrival") b.voa++;
    else if (r.category === "e_visa") b.ev++;
    else if (r.category === "visa_required") b.vr++;
  }

  const rows = dataset.countries
    .map((c) => {
      const b = byPassport.get(c.iso3) ?? { vf: 0, voa: 0, ev: 0, vr: 0 };
      return {
        passport_iso3: c.iso3,
        iso2: c.iso2,
        country_name: c.name,
        region: c.region,
        visa_free_count: b.vf,
        visa_on_arrival_count: b.voa,
        e_visa_count: b.ev,
        visa_required_count: b.vr,
        mobility_score: b.vf + b.voa,
        last_updated: dataset.fetchedAt,
      };
    })
    .sort((a, b) =>
      b.mobility_score !== a.mobility_score
        ? b.mobility_score - a.mobility_score
        : b.visa_free_count - a.visa_free_count
    );

  let rank = 0;
  let prevMob: number | null = null;
  let prevVf: number | null = null;
  const rankings: PassportRankingRow[] = rows.map((row) => {
    if (row.mobility_score !== prevMob || row.visa_free_count !== prevVf) {
      rank++;
      prevMob = row.mobility_score;
      prevVf = row.visa_free_count;
    }
    return { rank, ...row };
  });

  return computeAnalyticsFromRows({
    countries: dataset.countries,
    rankings,
    requirements: dataset.requirements,
    dataSource: "fallback",
  });
}
