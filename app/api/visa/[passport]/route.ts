import { NextRequest, NextResponse } from "next/server";
import { getExplorerData } from "@/lib/visaQueries";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ passport: string }> }
) {
  const { passport } = await context.params;
  const iso3 = passport.trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(iso3)) {
    return NextResponse.json(
      { error: "Invalid passport ISO3 code. Expected 3 letters (e.g., EGY, USA)." },
      { status: 400 }
    );
  }

  try {
    const data = await getExplorerData(iso3);
    if (!data) {
      return NextResponse.json(
        { error: `Passport '${iso3}' was not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load visa data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
