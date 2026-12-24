import type { Metadata } from "next";
import { RankingTable } from "@/components/RankingTable";
import { getLivePassportRankings } from "@/lib/visaQueries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Live Passport Ranking — VisaScope",
  description:
    "View the live Global Passport Ranking leaderboard dynamically calculated from visa-free and visa-on-arrival access scores.",
};

export default async function RankingPage() {
  const data = await getLivePassportRankings();

  return (
    <RankingTable
      rankings={data.rankings}
      totalPassports={data.totalPassports}
      lastUpdated={data.lastUpdated}
      dataSource={data.dataSource}
    />
  );
}
