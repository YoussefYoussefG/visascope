import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { syncVisaData } from "@/lib/syncVisaData";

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
    revalidatePath("/");
    revalidatePath("/ranking");

    return NextResponse.json({
      ok: true,
      ...summary,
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
