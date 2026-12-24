import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { syncRankingsSnapshotToBigQuery } from "@/lib/bigquerySync";
import { syncVisaData } from "@/lib/syncVisaData";
import { getLivePassportRankings } from "@/lib/visaQueries";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function isAuthorizedCronRequest(request: NextRequest): {
  authorized: boolean;
  reason?: string;
  status?: number;
} {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return {
      authorized: false,
      reason: "CRON_SECRET is not configured on the server.",
      status: 500,
    };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken = (request.headers.get("x-cron-secret") ?? "").trim();

  const provided = bearerToken || headerToken;
  if (!provided) {
    return {
      authorized: false,
      reason: "Missing authorization token.",
      status: 401,
    };
  }

  if (!secretsMatch(provided, cronSecret)) {
    return {
      authorized: false,
      reason: "Invalid authorization token.",
      status: 401,
    };
  }

  return { authorized: true };
}

async function handleSync(request: NextRequest) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.reason },
      { status: auth.status ?? 401 }
    );
  }

  try {
    const summary = await syncVisaData();

    // Non-blocking historical snapshot sync to Google BigQuery (if configured)
    let bigQuery: { synced: boolean; rowsInserted?: number; table?: string; reason?: string } = {
      synced: false,
      reason: "Skipped",
    };
    try {
      const rankingsData = await getLivePassportRankings();
      bigQuery = await syncRankingsSnapshotToBigQuery(rankingsData.rankings);
    } catch (bqErr) {
      const bqMessage =
        bqErr instanceof Error ? bqErr.message : "Unknown BigQuery sync error";
      console.warn("[cron/sync] BigQuery snapshot sync warning:", bqMessage);
      bigQuery = { synced: false, reason: bqMessage };
    }

    revalidatePath("/");
    revalidatePath("/ranking");
    revalidatePath("/analytics");

    return NextResponse.json({
      ok: true,
      ...summary,
      bigQuery,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown sync error";
    console.error("[cron/sync] Failed:", message);
    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}
