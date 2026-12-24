import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { VisaCategory } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CategoryMeta {
  key: VisaCategory;
  label: string;
  shortLabel: string;
  description: string;
  hex: string;
  hoverHex: string;
  badgeClass: string;
  dotClass: string;
  cardBorderActive: string;
  textClass: string;
  barClass: string;
}

export const VISA_CATEGORIES: Record<VisaCategory, CategoryMeta> = {
  visa_free: {
    key: "visa_free",
    label: "Visa-Free",
    shortLabel: "Visa-Free",
    description: "No visa required prior to arrival",
    hex: "#10b981",
    hoverHex: "#059669",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    dotClass: "bg-emerald-500",
    cardBorderActive: "ring-2 ring-emerald-500 border-emerald-500",
    textClass: "text-emerald-600 dark:text-emerald-400",
    barClass: "bg-emerald-500",
  },
  visa_on_arrival: {
    key: "visa_on_arrival",
    label: "Visa on Arrival",
    shortLabel: "On Arrival",
    description: "Visa issued at the port of entry",
    hex: "#3b82f6",
    hoverHex: "#2563eb",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    dotClass: "bg-sky-500",
    cardBorderActive: "ring-2 ring-sky-500 border-sky-500",
    textClass: "text-sky-600 dark:text-sky-400",
    barClass: "bg-sky-500",
  },
  e_visa: {
    key: "e_visa",
    label: "e-Visa",
    shortLabel: "e-Visa / eTA",
    description: "Electronic visa or travel authorization online",
    hex: "#f59e0b",
    hoverHex: "#d97706",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    dotClass: "bg-amber-500",
    cardBorderActive: "ring-2 ring-amber-500 border-amber-500",
    textClass: "text-amber-600 dark:text-amber-400",
    barClass: "bg-amber-500",
  },
  visa_required: {
    key: "visa_required",
    label: "Visa Required",
    shortLabel: "Required",
    description: "Embassy visa or restricted entry before travel",
    hex: "#ef4444",
    hoverHex: "#dc2626",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
    dotClass: "bg-rose-500",
    cardBorderActive: "ring-2 ring-rose-500 border-rose-500",
    textClass: "text-rose-600 dark:text-rose-400",
    barClass: "bg-rose-500",
  },
  own_country: {
    key: "own_country",
    label: "Home Country",
    shortLabel: "Home",
    description: "Your selected passport country",
    hex: "#6366f1",
    hoverHex: "#4f46e5",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
    dotClass: "bg-indigo-500",
    cardBorderActive: "ring-2 ring-indigo-500 border-indigo-500",
    textClass: "text-indigo-600 dark:text-indigo-400",
    barClass: "bg-indigo-500",
  },
};

export const FILTERABLE_CATEGORIES: Array<Exclude<VisaCategory, "own_country">> = [
  "visa_free",
  "visa_on_arrival",
  "e_visa",
  "visa_required",
];

export function formatRequirementDetail(
  category: VisaCategory,
  requirement: string,
  days: number | null
): string {
  if (category === "own_country") {
    return "Home passport country";
  }
  if (days !== null && days > 0) {
    return `Up to ${days} days`;
  }
  const normalized = requirement.trim().toLowerCase();
  if (normalized === "eta") return "eTA required";
  if (normalized === "no admission") return "No admission";
  if (normalized === "e-visa") return "Online e-Visa";
  if (normalized === "visa on arrival") return "Issued on arrival";
  if (normalized === "visa free") return "Freedom of movement";
  if (normalized === "visa required") return "Embassy visa required";
  return requirement;
}

export function formatTimestamp(isoString: string | null): string {
  if (!isoString) return "Unavailable";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}
