import path from "node:path";
import dotenv from "dotenv";
import { syncVisaData } from "../lib/syncVisaData";

// Load .env.local first, then fall back to .env
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing required environment variables.\n" +
        "Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }

  console.log("Starting Passport Index database seed...");
  const summary = await syncVisaData({
    onProgress: (msg) => console.log(`[seed] ${msg}`),
  });

  console.log("\nSeed complete!");
  console.log(`  Countries upserted : ${summary.countriesCount}`);
  console.log(`  Visa pairs upserted: ${summary.requirementsCount}`);
  console.log(`  Batches processed  : ${summary.batchesProcessed}`);
  console.log(`  Duration           : ${(summary.durationMs / 1000).toFixed(2)}s`);
  console.log(`  Synced at          : ${summary.syncedAt}`);
}

main().catch((err) => {
  console.error("\nSeed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
