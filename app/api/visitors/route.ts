import { NextResponse } from "next/server";
import { createPublicSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ count: 1 }, { headers: NO_CACHE_HEADERS });
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from("site_metrics")
      .select("count")
      .eq("key", "total_visitors")
      .maybeSingle();

    if (error) {
      console.warn("[api/visitors] GET error:", error.message);
      return NextResponse.json(
        { count: 0, error: error.message },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { count: Number(data?.count ?? 0) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch visitor count.";
    return NextResponse.json(
      { count: 0, error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ count: 1 }, { headers: NO_CACHE_HEADERS });
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase.rpc("increment_site_visitors");

    if (error) {
      console.warn("[api/visitors] POST rpc error:", error.message);
      return NextResponse.json(
        { count: 0, error: error.message },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { count: Number(data ?? 1) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to increment visitor count.";
    return NextResponse.json(
      { count: 0, error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
