import type {
  CountryRow,
  ExplorerData,
  VisaCategory,
  VisaDestinationItem,
} from "@/types/database";

const CATEGORY_PRIORITY: Record<VisaCategory, number> = {
  own_country: 5,
  visa_free: 4,
  visa_on_arrival: 3,
  e_visa: 2,
  visa_required: 1,
};

export interface CombinedExplorerData extends ExplorerData {
  /** Maps destination_iso3 -> passport_iso3 that grants the best access */
  grantedBy: Record<string, string>;
  /** All passports merged into this view */
  combinedFrom: CountryRow[];
  /** Mobility score of the primary passport alone */
  baseMobilityScore: number;
  /** Extra destinations unlocked (Visa-Free + VoA) compared to primary passport */
  unlockedCount: number;
}

function isBetterRequirement(
  candidate: VisaDestinationItem,
  current: VisaDestinationItem
): boolean {
  const candPrio = CATEGORY_PRIORITY[candidate.category];
  const currPrio = CATEGORY_PRIORITY[current.category];

  if (candPrio !== currPrio) {
    return candPrio > currPrio;
  }

  // Same category: prefer longer numeric stay duration when available
  const candDays = candidate.days ?? 0;
  const currDays = current.days ?? 0;
  if (candDays !== currDays) {
    return candDays > currDays;
  }

  // Prefer explicit 'visa free' or 'eta' details cleanly (tie keeps current/primary)
  return false;
}

export function combineExplorerDatasets(
  datasets: ExplorerData[]
): CombinedExplorerData {
  if (datasets.length === 0) {
    throw new Error("combineExplorerDatasets requires at least one dataset.");
  }

  const primary = datasets[0];
  const grantedBy: Record<string, string> = {};
  const bestByDest = new Map<string, VisaDestinationItem>();

  for (const dataset of datasets) {
    const pIso = dataset.passport.iso3;
    for (const dest of dataset.destinations) {
      const existing = bestByDest.get(dest.destination_iso3);
      if (!existing || isBetterRequirement(dest, existing)) {
        bestByDest.set(dest.destination_iso3, dest);
        grantedBy[dest.destination_iso3] = pIso;
      }
    }
  }

  const destinations = Array.from(bestByDest.values()).sort((a, b) =>
    a.destination_name.localeCompare(b.destination_name)
  );

  let visaFree = 0;
  let visaOnArrival = 0;
  let eVisa = 0;
  let visaRequired = 0;

  for (const d of destinations) {
    if (d.category === "visa_free") visaFree++;
    else if (d.category === "visa_on_arrival") visaOnArrival++;
    else if (d.category === "e_visa") eVisa++;
    else if (d.category === "visa_required") visaRequired++;
  }

  const mobilityScore = visaFree + visaOnArrival;
  const baseMobilityScore = primary.summary.mobility_score;

  return {
    ...primary,
    summary: {
      visa_free: visaFree,
      visa_on_arrival: visaOnArrival,
      e_visa: eVisa,
      visa_required: visaRequired,
      total_destinations: visaFree + visaOnArrival + eVisa + visaRequired,
      mobility_score: mobilityScore,
    },
    ranking: {
      ...primary.ranking,
      visa_free_count: visaFree,
      visa_on_arrival_count: visaOnArrival,
      e_visa_count: eVisa,
      visa_required_count: visaRequired,
      mobility_score: mobilityScore,
    },
    destinations,
    grantedBy,
    combinedFrom: datasets.map((d) => d.passport),
    baseMobilityScore,
    unlockedCount: Math.max(0, mobilityScore - baseMobilityScore),
  };
}
