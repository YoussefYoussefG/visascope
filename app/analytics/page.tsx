import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { getAnalyticsData } from "@/lib/analyticsQueries";
import { getCountries } from "@/lib/visaQueries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Global Mobility Analytics — VisaScope",
  description:
    "Explore regional visa mobility charts, compare passports side-by-side, inspect the Destination Openness Index, and monitor BigQuery data quality.",
};

export default async function AnalyticsPage() {
  const [analytics, countries] = await Promise.all([
    getAnalyticsData(),
    getCountries(),
  ]);

  return <AnalyticsDashboard analytics={analytics} countries={countries} />;
}
