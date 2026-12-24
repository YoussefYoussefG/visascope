import crypto from "node:crypto";
import type { PassportRankingRow } from "@/types/database";

export interface BigQuerySyncResult {
  synced: boolean;
  rowsInserted?: number;
  table?: string;
  reason?: string;
}

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export function isBigQueryConfigured(): boolean {
  return Boolean(
    process.env.BIGQUERY_PROJECT_ID &&
      process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON
  );
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function getGoogleAccessToken(sa: ServiceAccountKey): Promise<string> {
  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const now = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/bigquery.insertdata",
      aud: tokenUri,
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(sa.private_key));
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Google OAuth token exchange failed: ${tokenRes.status} ${errText}`);
  }

  const payload = (await tokenRes.json()) as { access_token?: string };
  if (!payload.access_token) {
    throw new Error("Google OAuth response did not include access_token.");
  }
  return payload.access_token;
}

/**
 * Streams a daily snapshot of passport rankings into Google BigQuery
 * (`<BIGQUERY_PROJECT_ID>.<BIGQUERY_DATASET>.raw_passport_rankings_snapshots`).
 * Uses built-in Node crypto for RS256 JWT signing with zero extra SDK dependencies.
 */
export async function syncRankingsSnapshotToBigQuery(
  rankings: PassportRankingRow[],
  snapshotDate: string = new Date().toISOString().slice(0, 10)
): Promise<BigQuerySyncResult> {
  if (!isBigQueryConfigured()) {
    return {
      synced: false,
      reason:
        "BigQuery not configured (set BIGQUERY_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS_JSON).",
    };
  }

  const projectId = process.env.BIGQUERY_PROJECT_ID!;
  const datasetId = process.env.BIGQUERY_DATASET || "visascope_analytics";
  const tableId = "raw_passport_rankings_snapshots";

  let serviceAccount: ServiceAccountKey;
  try {
    serviceAccount = JSON.parse(
      process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON!
    ) as ServiceAccountKey;
  } catch {
    return {
      synced: false,
      reason: "GOOGLE_APPLICATION_CREDENTIALS_JSON is not valid JSON.",
    };
  }

  const accessToken = await getGoogleAccessToken(serviceAccount);
  const ingestedAt = new Date().toISOString();

  const endpoint = `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(
    projectId
  )}/datasets/${encodeURIComponent(datasetId)}/tables/${encodeURIComponent(
    tableId
  )}/insertAll`;

  const body = {
    kind: "bigquery#tableDataInsertAllRequest",
    skipInvalidRows: false,
    ignoreUnknownValues: false,
    rows: rankings.map((r) => ({
      insertId: `${snapshotDate}-${r.passport_iso3}`,
      json: {
        snapshot_date: snapshotDate,
        passport_iso3: r.passport_iso3,
        iso2: r.iso2,
        country_name: r.country_name,
        region: r.region ?? "Other",
        rank: r.rank,
        mobility_score: r.mobility_score,
        visa_free_count: r.visa_free_count,
        visa_on_arrival_count: r.visa_on_arrival_count,
        e_visa_count: r.e_visa_count,
        visa_required_count: r.visa_required_count,
        ingested_at: ingestedAt,
      },
    })),
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`BigQuery insertAll failed (${res.status}): ${errText}`);
  }

  const result = (await res.json()) as {
    insertErrors?: Array<{ index: number; errors: Array<{ message: string }> }>;
  };
  if (result.insertErrors && result.insertErrors.length > 0) {
    const sampleErr = result.insertErrors[0].errors?.[0]?.message ?? "Unknown row error";
    throw new Error(
      `BigQuery rejected ${result.insertErrors.length} rows: ${sampleErr}`
    );
  }

  return {
    synced: true,
    rowsInserted: rankings.length,
    table: `${projectId}.${datasetId}.${tableId}`,
  };
}
