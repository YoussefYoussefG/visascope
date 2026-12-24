"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const LOCAL_STORAGE_KEY = "visascope_travel_hub_v1";

interface LocalHubState {
  savedPassports: string[];
  watchlist: string[];
}

interface AuthContextValue {
  savedPassports: string[];
  watchlist: string[];
  hubOpen: boolean;
  openHub: () => void;
  closeHub: () => void;
  toggleWatchlist: (iso3: string) => void;
  addSavedPassport: (iso3: string) => void;
  removeSavedPassport: (iso3: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeIsoList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const code = item.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
      if (out.length >= max) break;
    }
  }
  return out;
}

function readLocalHub(): LocalHubState {
  if (typeof window === "undefined") {
    return { savedPassports: [], watchlist: [] };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { savedPassports: [], watchlist: [] };
    const parsed = JSON.parse(raw) as Partial<LocalHubState>;
    return {
      savedPassports: sanitizeIsoList(parsed.savedPassports, 5),
      watchlist: sanitizeIsoList(parsed.watchlist, 200),
    };
  } catch {
    return { savedPassports: [], watchlist: [] };
  }
}

function writeLocalHub(state: LocalHubState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [savedPassports, setSavedPassports] = useState<string[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [hubOpen, setHubOpen] = useState(false);

  useEffect(() => {
    const local = readLocalHub();
    setSavedPassports(local.savedPassports);
    setWatchlist(local.watchlist);
  }, []);

  const persistPartial = useCallback(
    (patch: Partial<LocalHubState>) => {
      const nextPassports = patch.savedPassports ?? savedPassports;
      const nextWatchlist = patch.watchlist ?? watchlist;

      if (patch.savedPassports !== undefined) setSavedPassports(nextPassports);
      if (patch.watchlist !== undefined) setWatchlist(nextWatchlist);

      writeLocalHub({
        savedPassports: nextPassports,
        watchlist: nextWatchlist,
      });
    },
    [savedPassports, watchlist]
  );

  const toggleWatchlist = useCallback(
    (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      const exists = watchlist.includes(code);
      const next = exists
        ? watchlist.filter((item) => item !== code)
        : [code, ...watchlist].slice(0, 200);
      persistPartial({ watchlist: next });
    },
    [watchlist, persistPartial]
  );

  const addSavedPassport = useCallback(
    (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      if (savedPassports.includes(code)) return;
      const next = [...savedPassports, code].slice(0, 5);
      persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  const removeSavedPassport = useCallback(
    (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      const next = savedPassports.filter((item) => item !== code);
      persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  return (
    <AuthContext.Provider
      value={{
        savedPassports,
        watchlist,
        hubOpen,
        openHub: () => setHubOpen(true),
        closeHub: () => setHubOpen(false),
        toggleWatchlist,
        addSavedPassport,
        removeSavedPassport,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider />");
  }
  return ctx;
}
