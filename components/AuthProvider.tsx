"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";

const LOCAL_STORAGE_KEY = "visascope_travel_hub_v1";

interface LocalHubState {
  savedPassports: string[];
  watchlist: string[];
}

interface AuthContextValue {
  user: User | null;
  firebaseConfigured: boolean;
  authLoading: boolean;
  storageMode: "firestore" | "local";
  savedPassports: string[];
  watchlist: string[];
  authModalOpen: boolean;
  hubOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openHub: () => void;
  closeHub: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  toggleWatchlist: (iso3: string) => Promise<void>;
  addSavedPassport: (iso3: string) => Promise<void>;
  removeSavedPassport: (iso3: string) => Promise<void>;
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
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedPassports, setSavedPassports] = useState<string[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);

  // Initialize local state and Firebase Auth listener
  useEffect(() => {
    const configured = isFirebaseConfigured();
    setFirebaseConfigured(configured);

    const local = readLocalHub();
    setSavedPassports(local.savedPassports);
    setWatchlist(local.watchlist);

    if (!configured) {
      setAuthLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // Sync Firestore users/{uid} document when signed in
  useEffect(() => {
    if (!user || !firebaseConfigured) return;
    const db = getFirebaseDb();
    if (!db) return;

    const userDocRef = doc(db, "users", user.uid);
    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const remotePassports = sanitizeIsoList(data.savedPassports, 5);
        const remoteWatchlist = sanitizeIsoList(data.watchlist, 200);
        setSavedPassports(remotePassports);
        setWatchlist(remoteWatchlist);
      },
      (err) => {
        console.warn("[AuthProvider] Firestore snapshot error:", err);
      }
    );

    return () => unsub();
  }, [user, firebaseConfigured]);

  const persistPartial = useCallback(
    async (patch: Partial<LocalHubState>) => {
      const nextPassports = patch.savedPassports ?? savedPassports;
      const nextWatchlist = patch.watchlist ?? watchlist;

      if (patch.savedPassports !== undefined) setSavedPassports(nextPassports);
      if (patch.watchlist !== undefined) setWatchlist(nextWatchlist);

      writeLocalHub({
        savedPassports: nextPassports,
        watchlist: nextWatchlist,
      });

      if (user && firebaseConfigured) {
        const db = getFirebaseDb();
        if (db) {
          const userDocRef = doc(db, "users", user.uid);
          const payload: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (patch.savedPassports !== undefined) {
            payload.savedPassports = nextPassports;
          }
          if (patch.watchlist !== undefined) {
            payload.watchlist = nextWatchlist;
          }
          await setDoc(userDocRef, payload, { merge: true });
        }
      }
    },
    [savedPassports, watchlist, user, firebaseConfigured]
  );

  const toggleWatchlist = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      const exists = watchlist.includes(code);
      const next = exists
        ? watchlist.filter((item) => item !== code)
        : [code, ...watchlist].slice(0, 200);
      await persistPartial({ watchlist: next });
    },
    [watchlist, persistPartial]
  );

  const addSavedPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      if (savedPassports.includes(code)) return;
      const next = [...savedPassports, code].slice(0, 5);
      await persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  const removeSavedPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      const next = savedPassports.filter((item) => item !== code);
      await persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Firebase is not configured yet.");
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    setAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Firebase is not configured yet.");
    await signInWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Firebase is not configured yet.");
    await createUserWithEmailAndPassword(auth, email, password);
    setAuthModalOpen(false);
  }, []);

  const signOutUser = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  }, []);

  const storageMode: "firestore" | "local" =
    user && firebaseConfigured ? "firestore" : "local";

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseConfigured,
        authLoading,
        storageMode,
        savedPassports,
        watchlist,
        authModalOpen,
        hubOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        openHub: () => setHubOpen(true),
        closeHub: () => setHubOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOutUser,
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
