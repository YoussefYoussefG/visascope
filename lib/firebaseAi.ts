"use client";

import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { findCountryIso3InText } from "@/lib/countries";
import { getFirebaseApp, isFirebaseConfigured } from "@/lib/firebase";
import { formatRequirementDetail, VISA_CATEGORIES } from "@/lib/utils";
import type { ExplorerData, VisaDestinationItem } from "@/types/database";

export const DEFAULT_FIREBASE_AI_MODEL =
  process.env.NEXT_PUBLIC_FIREBASE_AI_MODEL || "gemini-4-hydrogen";

export interface ChatTurn {
  role: "user" | "model";
  text: string;
}

export function isFirebaseAiAvailable(): boolean {
  return isFirebaseConfigured() && typeof window !== "undefined";
}

function buildPassportContextPrompt(
  explorerData: ExplorerData,
  watchlist: string[],
  combinedLabels: string[]
): string {
  const byCategory: Record<string, VisaDestinationItem[]> = {
    visa_free: [],
    visa_on_arrival: [],
    e_visa: [],
    visa_required: [],
  };

  for (const d of explorerData.destinations) {
    if (d.category !== "own_country" && byCategory[d.category]) {
      byCategory[d.category].push(d);
    }
  }

  const formatList = (items: VisaDestinationItem[], limit = 120) =>
    items
      .slice(0, limit)
      .map((d) =>
        d.days
          ? `${d.destination_name} (${d.destination_iso3}, ${d.days}d)`
          : `${d.destination_name} (${d.destination_iso3})`
      )
      .join(", ");

  const watchlistItems = explorerData.destinations.filter((d) =>
    watchlist.includes(d.destination_iso3)
  );
  const watchlistText =
    watchlistItems.length > 0
      ? watchlistItems
          .map(
            (d) =>
              `${d.destination_name}: ${VISA_CATEGORIES[d.category].label} (${formatRequirementDetail(d.category, d.requirement, d.days)})`
          )
          .join("; ")
      : "None saved yet.";

  const passportDesc =
    combinedLabels.length > 1
      ? `Combined passports: ${combinedLabels.join(" + ")}`
      : `${explorerData.passport.name} (${explorerData.passport.iso3})`;

  return [
    `You are VisaScope AI, a concise, accurate travel & visa advisor grounded strictly in the active passport dataset below.`,
    `Active traveler profile: ${passportDesc}.`,
    `Global rank (primary passport): #${explorerData.ranking.rank} of ${explorerData.totalPassports}.`,
    `Summary: ${explorerData.summary.visa_free} Visa-Free, ${explorerData.summary.visa_on_arrival} Visa on Arrival, ${explorerData.summary.e_visa} e-Visa/eTA, ${explorerData.summary.visa_required} Visa Required (Mobility Score: ${explorerData.summary.mobility_score}).`,
    `Visa-Free destinations: ${formatList(byCategory.visa_free)}`,
    `Visa on Arrival destinations: ${formatList(byCategory.visa_on_arrival)}`,
    `e-Visa / eTA destinations: ${formatList(byCategory.e_visa)}`,
    `Visa Required destinations (sample): ${formatList(byCategory.visa_required, 80)}`,
    `Traveler's Watchlist: ${watchlistText}`,
    `Always answer concisely with bullet points where helpful. Always remind travelers to verify final entry rules with official embassies before booking.`,
  ].join("\n");
}

export async function streamVisaAdvice(params: {
  prompt: string;
  history: ChatTurn[];
  explorerData: ExplorerData;
  watchlist: string[];
  combinedLabels: string[];
  onChunk: (fullText: string) => void;
}): Promise<{ text: string; engine: "firebase_ai" }> {
  const app = getFirebaseApp();
  if (!app) {
    throw new Error("Firebase AI Logic is not configured.");
  }

  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const systemInstruction = buildPassportContextPrompt(
    params.explorerData,
    params.watchlist,
    params.combinedLabels
  );

  const model = getGenerativeModel(ai, {
    model: DEFAULT_FIREBASE_AI_MODEL,
    systemInstruction,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
    },
  });

  const chat = model.startChat({
    history: params.history.map((turn) => ({
      role: turn.role,
      parts: [{ type: "text" as const, text: turn.text }],
    })),
  });

  const result = await chat.sendMessageStream(params.prompt);
  let accumulated = "";
  for await (const chunk of result.stream) {
    const piece = chunk.text();
    if (piece) {
      accumulated += piece;
      params.onChunk(accumulated);
    }
  }

  return { text: accumulated.trim(), engine: "firebase_ai" };
}

/**
 * Instant deterministic travel advisor backed directly by the live visa dataset.
 * Used when Firebase AI Logic env vars are not yet connected.
 */
export function answerLocallyWithVisaData(
  question: string,
  explorerData: ExplorerData,
  watchlist: string[],
  combinedLabels: string[]
): string {
  const q = question.toLowerCase();
  const nonOwn = explorerData.destinations.filter(
    (d) => d.category !== "own_country"
  );
  const profileLabel =
    combinedLabels.length > 1
      ? combinedLabels.join(" + ")
      : `${explorerData.passport.name} (${explorerData.passport.iso3})`;

  // Detect region mention
  const regionKeywords: Array<{ match: string[]; region: string }> = [
    { match: ["europe", "eu", "schengen"], region: "Europe" },
    { match: ["asia", "asian"], region: "Asia" },
    { match: ["africa", "african"], region: "Africa" },
    { match: ["america", "latin", "south america", "north america", "caribbean"], region: "Americas" },
    { match: ["oceania", "pacific", "australia"], region: "Oceania" },
  ];
  const matchedRegion = regionKeywords.find((rk) =>
    rk.match.some((kw) => q.includes(kw))
  )?.region;

  // 1. Specific country lookup (supports any language, e.g. مصر, ألمانيا, 日本)
  const detectedIso3 = findCountryIso3InText(question);
  const mentionedCountry = detectedIso3
    ? nonOwn.find((d) => d.destination_iso3 === detectedIso3)
    : undefined;
  if (mentionedCountry) {
    const cat = VISA_CATEGORIES[mentionedCountry.category];
    const detail = formatRequirementDetail(
      mentionedCountry.category,
      mentionedCountry.requirement,
      mentionedCountry.days
    );
    return [
      `For **${profileLabel}** traveling to **${mentionedCountry.destination_name} (${mentionedCountry.destination_iso3})**:`,
      `- **Status:** ${cat.label}`,
      `- **Details:** ${detail}`,
      `- **Region:** ${mentionedCountry.destination_region ?? "Other"}`,
      "",
      `*Verify exact entry conditions with the official embassy before travel. Connect Firebase AI Logic (\`NEXT_PUBLIC_FIREBASE_*\`) for full Gemini itinerary Q&A.*`,
    ].join("\n");
  }

  // 2. Watchlist question
  if (q.includes("watchlist") || q.includes("saved") || q.includes("bucket")) {
    const items = nonOwn.filter((d) => watchlist.includes(d.destination_iso3));
    if (items.length === 0) {
      return `Your watchlist is currently empty. Click the **star icon** next to any destination in the directory to save it and compare entry rules for **${profileLabel}**.`;
    }
    const lines = items.map(
      (d) =>
        `- **${d.destination_name}** (${d.destination_iso3}): ${VISA_CATEGORIES[d.category].label} — ${formatRequirementDetail(d.category, d.requirement, d.days)}`
    );
    return [
      `**Watchlist status for ${profileLabel}** (${items.length} saved):`,
      ...lines,
    ].join("\n");
  }

  // 3. Longest stays
  if (q.includes("longest") || q.includes("stay") || q.includes("days") || q.includes("90") || q.includes("180")) {
    const withDays = nonOwn
      .filter((d) => d.category === "visa_free" && (d.days ?? 0) > 0)
      .sort((a, b) => (b.days ?? 0) - (a.days ?? 0))
      .slice(0, 12);
    if (withDays.length === 0) {
      return `No explicit stay-day durations are listed for visa-free destinations with **${profileLabel}**.`;
    }
    return [
      `**Longest visa-free stays for ${profileLabel}:**`,
      ...withDays.map(
        (d) => `- **${d.destination_name}** (${d.destination_iso3}): up to **${d.days} days**`
      ),
    ].join("\n");
  }

  // 4. Category + optional region filter
  const wantsEvisa = q.includes("e-visa") || q.includes("evisa") || q.includes("eta");
  const wantsVoa = q.includes("arrival") || q.includes("voa");
  const wantsRequired = q.includes("required") || q.includes("embassy") || q.includes("hard");
  const wantsFree = q.includes("visa-free") || q.includes("visa free") || q.includes("without visa") || q.includes("no visa");

  const scoped = matchedRegion
    ? nonOwn.filter((d) => d.destination_region === matchedRegion)
    : nonOwn;
  const scopeLabel = matchedRegion ? ` in **${matchedRegion}**` : "";

  if (wantsEvisa || wantsVoa || wantsRequired || wantsFree) {
    const cat = wantsEvisa
      ? "e_visa"
      : wantsVoa
        ? "visa_on_arrival"
        : wantsRequired
          ? "visa_required"
          : "visa_free";
    const list = scoped.filter((d) => d.category === cat);
    const sample = list.slice(0, 18).map((d) =>
      d.days ? `${d.destination_name} (${d.days}d)` : d.destination_name
    );
    const label = VISA_CATEGORIES[cat].label;

    return [
      `**${profileLabel}** has **${list.length} ${label}** destination${list.length === 1 ? "" : "s"}${scopeLabel}.`,
      sample.length > 0
        ? `\n${sample.join(" · ")}${list.length > sample.length ? ` … (+${list.length - sample.length} more)` : ""}`
        : "",
      `\n*Tip: click the **${label}** KPI card to highlight them directly on the world map.*`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  // 5. Region overview
  if (matchedRegion) {
    const vf = scoped.filter((d) => d.category === "visa_free").length;
    const voa = scoped.filter((d) => d.category === "visa_on_arrival").length;
    const ev = scoped.filter((d) => d.category === "e_visa").length;
    const vr = scoped.filter((d) => d.category === "visa_required").length;
    const best = scoped
      .filter((d) => d.category === "visa_free" || d.category === "visa_on_arrival")
      .slice(0, 12)
      .map((d) => d.destination_name);

    return [
      `**${matchedRegion} snapshot for ${profileLabel}** (${scoped.length} destinations):`,
      `- **Visa-Free:** ${vf}`,
      `- **Visa on Arrival:** ${voa}`,
      `- **e-Visa / eTA:** ${ev}`,
      `- **Visa Required:** ${vr}`,
      best.length > 0 ? `\n**Easy-entry picks:** ${best.join(" · ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  // Default executive overview
  return [
    `**Passport overview for ${profileLabel}** (Rank **#${explorerData.ranking.rank}** of ${explorerData.totalPassports}):`,
    `- **Mobility Score:** ${explorerData.summary.mobility_score} (${explorerData.summary.visa_free} Visa-Free + ${explorerData.summary.visa_on_arrival} Visa on Arrival)`,
    `- **e-Visa / eTA:** ${explorerData.summary.e_visa}`,
    `- **Visa Required:** ${explorerData.summary.visa_required}`,
    "",
    `Try asking about **"visa-free in Europe"**, **"longest stays"**, **"e-Visa options in Asia"**, **"check Japan"**, or **"my watchlist"**.`,
  ].join("\n");
}
