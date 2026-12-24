import { NextResponse } from "next/server";
import { getAnalyticsData } from "@/lib/analyticsQueries";

export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await getAnalyticsData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to compute analytics.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
