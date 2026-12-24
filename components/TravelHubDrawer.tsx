"use client";

import Link from "next/link";
import {
  Bookmark,
  Cloud,
  HardDrive,
  LogIn,
  LogOut,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getCountryMeta, iso2ToFlagEmoji } from "@/lib/countries";
import { cn } from "@/lib/utils";

export function TravelHubDrawer() {
  const {
    user,
    authProvider,
    hubOpen,
    closeHub,
    storageMode,
    savedPassports,
    watchlist,
    removeSavedPassport,
    toggleWatchlist,
    openAuthModal,
    signOutUser,
  } = useAuth();

  if (!hubOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Travel Hub"
      onClick={closeHub}
    >
      <aside
        className="flex h-full w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Travel Hub
            </h2>
          </div>
          <button
            type="button"
            onClick={closeHub}
            aria-label="Close Travel Hub"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sync Status Banner */}
        <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                storageMode !== "local"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              )}
            >
              {storageMode !== "local" ? (
                <Cloud className="h-3 w-3" />
              ) : (
                <HardDrive className="h-3 w-3" />
              )}
              {storageMode === "firestore"
                ? "Cloud Synced · Firestore"
                : storageMode === "supabase"
                  ? "Cloud Synced · Supabase"
                  : "Local Storage"}
            </span>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            ) : authProvider !== "none" ? (
              <button
                type="button"
                onClick={() => {
                  closeHub();
                  openAuthModal();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In to Sync</span>
              </button>
            ) : null}
          </div>
          {user?.email && (
            <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
          )}
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* Saved Passports */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Saved Passports ({savedPassports.length})
              </h3>
            </div>
            {savedPassports.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Save passports from the Explorer header to quickly combine them
                for dual-passport travel access.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {savedPassports.map((iso3) => {
                  const meta = getCountryMeta(iso3);
                  return (
                    <li
                      key={iso3}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <Link
                        href={`/?passport=${iso3}`}
                        onClick={closeHub}
                        className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        <span className="text-lg leading-none">
                          {iso2ToFlagEmoji(meta.iso2)}
                        </span>
                        <span className="truncate">{meta.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {iso3}
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removeSavedPassport(iso3)}
                        aria-label={`Remove ${meta.name}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Trip Watchlist */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Trip Watchlist ({watchlist.length})
            </h3>
            {watchlist.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Click the <Star className="inline h-3 w-3 text-amber-500" />{" "}
                star icon next to any destination to bookmark it here.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {watchlist.map((iso3) => {
                  const meta = getCountryMeta(iso3);
                  return (
                    <li
                      key={iso3}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <Link
                        href={`/?passport=${iso3}`}
                        onClick={closeHub}
                        className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        <span className="text-lg leading-none">
                          {iso2ToFlagEmoji(meta.iso2)}
                        </span>
                        <span className="truncate">{meta.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {iso3}
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void toggleWatchlist(iso3)}
                        aria-label={`Remove ${meta.name} from watchlist`}
                        className="rounded p-1 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                      >
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
